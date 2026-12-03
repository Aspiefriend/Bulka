const express = require("express");
const router = express.Router();
const { db, FieldValue } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");
const YOOKASSA_API_URL = "http://host.docker.internal:3102/v3/payments";
const { requestRefund, getPayment } = require("../services/yookassa");
const { Timestamp } = require("firebase-admin/firestore");
const authHeader =
  "Basic " +
  Buffer.from(
    `${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`,
  ).toString("base64");
router.post("/create", authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.body;
    const uid = req.user.uid;

    const orderRef = db.collection("orders").doc(orderId);
    const orderDoc = await orderRef.get();

    if (!orderDoc.exists) {
      return res
        .status(404)
        .json({ error: { message: "Заказ не найден", code: "NOT_FOUND" } });
    }
    const order = orderDoc.data();

    if (order.userId !== uid) {
      return res
        .status(403)
        .json({ error: { message: "Доступ запрещен", code: "FORBIDDEN" } });
    }
    if (order.paymentMethod !== "online") {
      return res
        .status(400)
        .json({ error: { message: "Заказ не требует онлайн-оплаты" } });
    }
    if (order.paymentStatus === "succeeded") {
      return res.status(400).json({ error: { message: "Заказ уже оплачен" } });
    }

    if (order.paymentDeadline) {
      const deadline = order.paymentDeadline.toDate();
      if (deadline < new Date()) {
        return res.status(400).json({
          error: { message: "Срок оплаты истек", code: "DEADLINE_EXPIRED" },
        });
      }
    }

    if (order.paymentId) {
      const response = await fetch(`${YOOKASSA_API_URL}/${order.paymentId}`, {
        headers: { Authorization: authHeader },
      });
      if (response.ok) {
        const paymentData = await response.json();
        if (paymentData.status === "pending") {
          return res.json({
            data: {
              confirmation_url: paymentData.confirmation.confirmation_url,
            },
          });
        }
      }
    }

    const response = await fetch(YOOKASSA_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotence-Key": order.idempotencyKey,
        Authorization: authHeader,
      },
      body: JSON.stringify({
        amount: { value: order.total.toFixed(2), currency: "RUB" },
        confirmation: {
          type: "redirect",
          return_url:
            process.env.NODE_ENV === "production"
              ? `http://bulka.localhost.ru/orders/${orderId}`
              : `http://project-test.ru:5173/orders/${orderId}`,
        },
        capture: true,
        description: `Оплата заказа #${orderId}`,
        metadata: { orderId: orderId },
      }),
    });

    const paymentData = await response.json();

    if (!response.ok) {
      console.error("[payments] Ошибка API ЮKassa:", paymentData);
      return res.status(502).json({
        error: {
          message: paymentData.description || "Ошибка платежного шлюза",
        },
      });
    }

    await orderRef.update({ paymentId: paymentData.id });

    res.json({
      data: { confirmation_url: paymentData.confirmation.confirmation_url },
    });
  } catch (err) {
    console.error("[payments] Ошибка создания платежа:", err);
    res.status(500).json({
      error: { message: "Не удалось создать платеж", code: "INTERNAL" },
    });
  }
});

router.post("/webhook", async (req, res) => {
  try {
    const event = req.body;
    if (event.event !== "payment.succeeded") {
      return res.status(200).send("OK");
    }

    const paymentId = event.object.id;
    const ordersSnapshot = await db
      .collection("orders")
      .where("paymentId", "==", paymentId)
      .limit(1)
      .get();

    if (ordersSnapshot.empty) {
      console.error(`[webhook] Платеж без заказа: ${paymentId}`);
      return res.status(200).send("OK");
    }

    const orderDoc = ordersSnapshot.docs[0];
    const orderRef = orderDoc.ref;
    let action = "nothing";

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(orderRef);
      const order = doc.data();
      const paymentDeadline = Timestamp.toDate(order.paymentDeadline);

      if (order.paymentId !== paymentId) return;

      if (
        order.paymentStatus === "succeeded" ||
        order.paymentStatus === "refund_pending"
      ) {
        action = "nothing";
        return;
      }

      if (order.status === "cancelled" || Date.now() > paymentDeadline) {
        tx.update(orderRef, {
          paymentStatus: "refund_pending",
          refundKey: `refund-${doc.id}`,
          updatedAt: FieldValue.serverTimestamp(),
        });
        action = "refund";
        return;
      }

      if (order.status !== "new" && order.status !== "accepted") return;

      tx.update(orderRef, {
        paymentStatus: "succeeded",
        status: "accepted",
        updatedAt: FieldValue.serverTimestamp(),
      });
      action = "paid";
    });

    if (action === "refund") {
      await requestRefund(
        orderDoc.id,
        orderDoc.data().paymentId,
        orderDoc.data().total,
      );
      console.log(
        `[webhook] Запущен возврат для отмененного заказа ${orderDoc.id}`,
      );
    }

    res.status(200).send("OK");
  } catch (err) {
    console.error("[webhook] Ошибка:", err);
    res.status(500).send("Internal error");
  }
});

router.post("/sync/:orderId", authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    const uid = req.user.uid;
    const orderRef = db.collection("orders").doc(orderId);

    const orderDoc = await orderRef.get();
    if (!orderDoc.exists) {
      return res
        .status(404)
        .json({ error: { message: "Заказ не найден", code: "NOT_FOUND" } });
    }

    const order = orderDoc.data();

    if (order.userId !== uid) {
      return res
        .status(403)
        .json({ error: { message: "Доступ запрещен", code: "FORBIDDEN" } });
    }

    if (
      ["succeeded", "refund_pending", "refunded"].includes(order.paymentStatus)
    ) {
      return res.json({ data: { id: orderDoc.id, ...order } });
    }

    if (!order.paymentId) {
      return res.json({ data: { id: orderDoc.id, ...order } });
    }

    const payment = await getPayment(order.paymentId);

    if (payment.status !== "succeeded") {
      return res.json({ data: { id: orderDoc.id, ...order } });
    }

    let action = "nothing";

    await db.runTransaction(async (tx) => {
      const freshDoc = await tx.get(orderRef);
      const freshOrder = freshDoc.data();

      if (
        ["succeeded", "refund_pending", "refunded"].includes(
          freshOrder.paymentStatus,
        )
      ) {
        action = "nothing";
        return;
      }

      const now = new Date();
      const deadline = freshOrder.paymentDeadline?.toDate?.() ?? null;
      const isExpired = deadline && deadline < now;

      if (freshOrder.status === "cancelled" || isExpired) {
        tx.update(orderRef, {
          paymentStatus: "refund_pending",
          refundKey: `refund-${orderId}`,
          updatedAt: FieldValue.serverTimestamp(),
        });
        action = "refund";
        return;
      }

      if (freshOrder.status === "new" || freshOrder.status === "accepted") {
        tx.update(orderRef, {
          paymentStatus: "succeeded",
          status: "accepted",
          updatedAt: FieldValue.serverTimestamp(),
        });
        action = "paid";
      }
    });

    if (action === "refund") {
      try {
        const refund = await requestRefund(
          orderId,
          order.paymentId,
          order.total,
        );
        if (refund.status === "succeeded") {
          await orderRef.update({
            paymentStatus: "refunded",
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      } catch (err) {
        console.error(`[sync] Ошибка возврата для ${orderId}:`, err);
      }
    }

    const updatedDoc = await orderRef.get();
    res.json({ data: { id: updatedDoc.id, ...updatedDoc.data() } });
  } catch (err) {
    console.error("[payments] Ошибка синхронизации:", err);
    res
      .status(500)
      .json({ error: { message: "Ошибка синхронизации", code: "INTERNAL" } });
  }
});

module.exports = router;
