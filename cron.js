const cron = require("node-cron");
const { db } = require("./db/firestore");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");

const { requestRefund, getPayment } = require("./services/yookassa");

const RETRY_REFUND_AFTER_MIN = 2;
const RECONCILE_HOURS = 24;
const MAX_REFUND_ATTEMPTS = 10;

async function runInTx(orderRef, fn) {
  await db.runTransaction(async (tx) => {
    const doc = await tx.get(orderRef);
    if (!doc.exists) return;
    await fn(tx, doc);
  });
}

async function cancelExpiredOrders() {
  const now = Timestamp.now();

  const snapshot = await db
    .collection("orders")
    .where("status", "==", "new")
    .where("paymentStatus", "==", "pending")
    .where("paymentDeadline", "<", now)
    .get();

  for (const doc of snapshot.docs) {
    await runInTx(doc.ref, async (tx, fresh) => {
      const order = fresh.data();

      const deadline = order.paymentDeadline?.toDate?.() ?? null;
      if (!deadline || deadline >= new Date()) return;
      if (order.status !== "new" || order.paymentStatus !== "pending") return;

      tx.update(doc.ref, {
        status: "cancelled",
        paymentStatus: "canceled",
        updatedAt: FieldValue.serverTimestamp(),
      });
      console.log(`[cron] Заказ ${doc.id} отменён (просрочен)`);
    });
  }
}

async function processStuckRefunds() {
  const cutoff = Timestamp.fromDate(
    new Date(Date.now() - RETRY_REFUND_AFTER_MIN * 60 * 1000),
  );

  const snapshot = await db
    .collection("orders")
    .where("paymentStatus", "==", "refund_pending")
    .where("updatedAt", "<", cutoff)
    .get();

  for (const doc of snapshot.docs) {
    const order = doc.data();

    try {
      const refund = await requestRefund(doc.id, order.paymentId, order.total);
      if (refund.status === "succeeded") {
        await doc.ref.update({
          paymentStatus: "refunded",
          updatedAt: FieldValue.serverTimestamp(),
        });
        console.log(`[cron] ✅ Возврат заказа ${doc.id} выполнен`);
      } else {
        console.log(
          `[cron] Возврат заказа ${doc.id} создан, статус: ${refund.status}`,
        );
      }
      console.log(`[cron] ✅ Возврат заказа ${doc.id} выполнен`);
    } catch (err) {
      const attempts = (order.refundAttempts || 0) + 1;
      if (attempts >= MAX_REFUND_ATTEMPTS) {
        await doc.ref.update({
          paymentStatus: "refund_failed",
          refundError: String(err.message || err).slice(0, 500),
          updatedAt: FieldValue.serverTimestamp(),
        });
        console.error(
          `[cron] ⚠ Возврат заказа ${doc.id} не удался ${attempts} раз — нужен человек`,
        );
      } else {
        await doc.ref.update({
          refundAttempts: attempts,
          updatedAt: FieldValue.serverTimestamp(),
        });
        console.error(
          `[cron] Возврат заказа ${doc.id} не прошел (попытка ${attempts})`,
        );
      }
      continue;
    }
  }
}

async function reconcileCancelledPayments() {
  const since = Timestamp.fromDate(
    new Date(Date.now() - RECONCILE_HOURS * 60 * 60 * 1000),
  );

  const snapshot = await db
    .collection("orders")
    .where("status", "==", "cancelled")
    .where("paymentStatus", "==", "pending")
    .where("createdAt", ">=", since)
    .get();

  for (const doc of snapshot.docs) {
    const order = doc.data();
    if (!order.paymentId) continue;

    let payment;
    try {
      payment = await getPayment(order.paymentId);
    } catch (err) {
      console.error(
        `[cron] Не удалось получить платеж ${order.paymentId}:`,
        err,
      );
      continue;
    }

    if (payment.status !== "succeeded") continue;

    await runInTx(doc.ref, async (tx, fresh) => {
      const o = fresh.data();
      if (o.paymentStatus !== "pending" || o.status !== "cancelled") return;

      tx.update(doc.ref, {
        paymentStatus: "refund_pending",
        refundKey: `refund-${doc.id}`,
        updatedAt: FieldValue.serverTimestamp(),
      });
    });

    try {
      const refund = await requestRefund(doc.id, order.paymentId, order.total);
      if (refund.status === "succeeded") {
        await doc.ref.update({
          paymentStatus: "refunded",
          updatedAt: FieldValue.serverTimestamp(),
        });
        console.log(`[cron] ✅ Возврат заказа ${doc.id} выполнен`);
      } else {
        console.log(
          `[cron] Возврат заказа ${doc.id} создан, статус: ${refund.status}`,
        );
      }
    } catch (err) {
      console.error(
        `[cron] Сверка ${doc.id}: возврат запущен, добьет задача 2`,
        err,
      );
    }
  }
}

async function processStats() {
  console.log("[cron] Запуск сбора статистики...");

  try {
    const ordersSnapshot = await db
      .collection("orders")
      .where("statsProcessed", "==", false)
      .where("status", "==", "done")
      .get();

    if (ordersSnapshot.empty) {
      console.log("[cron] Нет новых выполненных заказов.");
      return;
    }

    // Группируем заказы по пользователям
    const ordersByUser = {};
    for (const doc of ordersSnapshot.docs) {
      const uid = doc.data().userId;
      (ordersByUser[uid] ||= []).push(doc);
    }

    const publicUsersRef = db.collection("public_users");
    let processedUsers = 0;
    for (const [uid, orderDocs] of Object.entries(ordersByUser)) {
      await db.runTransaction(async (tx) => {
        const freshDocs = [];
        const snaps = await tx.getAll(...orderDocs.map((d) => d.ref));
        for (const snap of snaps) {
          const data = snap.data();
          if (data.statsProcessed || data.status !== "done") continue;
          freshDocs.push(snap);
        }
        if (freshDocs.length === 0) return;

        const publicUserRef = publicUsersRef.doc(uid);
        const publicDoc = await tx.get(publicUserRef);

        const existingCounters = publicDoc.exists
          ? publicDoc.data()?.productCounters || {}
          : {};
        const existingTotal = publicDoc.exists
          ? publicDoc.data()?.totalOrders || 0
          : 0;

        let newOrders = 0;
        const mergedCounters = { ...existingCounters };

        for (const snap of freshDocs) {
          const order = snap.data();
          newOrders += 1;

          if (order.items && Array.isArray(order.items)) {
            for (const item of order.items) {
              mergedCounters[item.productId] =
                (mergedCounters[item.productId] || 0) + item.quantity;
            }
          }
        }

        const top3 = Object.entries(mergedCounters)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3)
          .map(([productId, count]) => ({ productId, count }));

        tx.set(
          publicUserRef,
          {
            totalOrders: existingTotal + newOrders,
            productCounters: mergedCounters,
            favoriteProducts: top3,
          },
          { merge: true },
        );
        for (const snap of freshDocs) {
          tx.update(snap.ref, { statsProcessed: true });
        }
      });

      processedUsers += 1;
    }

    console.log(
      `[cron] Статистика обновлена для ${processedUsers} пользователей.`,
    );
  } catch (err) {
    console.error("[cron] Ошибка при сборе статистики:", err);
  }
}

cron.schedule("* * * * *", () => {
  cancelExpiredOrders().catch((e) => console.error("[cron] Задача 1:", e));
  processStuckRefunds().catch((e) => console.error("[cron] Задача 2:", e));
  reconcileCancelledPayments().catch((e) =>
    console.error("[cron] Задача 3:", e),
  );
  processStats().catch((e) => console.error("[cron] Задача 4:", e));
});

console.log("[cron] Планировщик задач запущен");
module.exports = { cron };
