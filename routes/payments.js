const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { db, FieldValue } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");

const shopId = process.env.YOOKASSA_SHOP_ID;
const secretKey = process.env.YOOKASSA_SECRET_KEY;
const YOOKASSA_API_URL = "http://localhost:3102/v3/payments";
const authHeader =
  "Basic " + Buffer.from(`${shopId}:${secretKey}`).toString("base64");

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
            NODE_ENV === "production"
              ? `http://bulka.localhost.ru/${orderId}`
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
    const order = orderDoc.data();
    const orderRef = orderDoc.ref;

    if (order.paymentStatus === "succeeded") {
      return res.status(200).send("OK");
    }

    if (order.status === "cancelled") {
      console.log(
        `[webhook] Заказ ${orderDoc.id} отменен, но пришел платеж. Делаем возврат.`,
      );

      const idempotenceKey = crypto.randomUUID();
      const refundResponse = await fetch("http://localhost:3102/v3/refunds", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotence-Key": idempotenceKey,
          Authorization: authHeader,
        },
        body: JSON.stringify({
          payment_id: paymentId,
          amount: { value: order.total.toFixed(2), currency: "RUB" },
        }),
      });

      const refundData = await refundResponse.json();

      if (refundResponse.ok) {
        await orderRef.update({
          paymentStatus: "refunded",
          updatedAt: FieldValue.serverTimestamp(),
        });
        console.log(
          `[webhook] ✅ Возврат для отмененного заказа ${orderDoc.id} выполнен.`,
        );
      } else {
        console.error(`[webhook] ❌ Ошибка возврата:`, refundData);
      }

      return res.status(200).send("OK");
    }

    await orderRef.update({
      paymentStatus: "succeeded",
      status: "accepted",
    });

    console.log(`[webhook] Заказ ${orderDoc.id} успешно оплачен!`);
    res.status(200).send("OK");
  } catch (err) {
    console.error("[webhook] Ошибка:", err);
    res.status(500).send("Внутренняя ошибка сервера");
  }
});

router.post("/sync/:orderId", authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    const orderRef = db.collection("orders").doc(orderId);
    const orderDoc = await orderRef.get();

    if (!orderDoc.exists)
      return res.status(404).json({ error: { message: "Заказ не найден" } });
    const order = orderDoc.data();

    if (!order.paymentId || order.paymentStatus === "succeeded") {
      return res.json({ data: order });
    }

    const response = await fetch(`${YOOKASSA_API_URL}/${order.paymentId}`, {
      headers: { Authorization: authHeader },
    });

    if (response.ok) {
      const paymentData = await response.json();
      if (paymentData.status === "succeeded") {
        await orderRef.update({
          paymentStatus: "succeeded",
          status: "accepted",
        });
      }
    }

    const updatedDoc = await orderRef.get();
    res.json({ data: updatedDoc.data() });
  } catch (err) {
    console.error("[payments] Ошибка синхронизации:", err);
    res.status(500).json({ error: { message: "Ошибка синхронизации" } });
  }
});

module.exports = router;
