const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const { db, FieldValue } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");
const shopId = process.env.YOOKASSA_SHOP_ID;
const secretKey = process.env.YOOKASSA_SECRET_KEY;
const authHeader =
  "Basic " + Buffer.from(`${shopId}:${secretKey}`).toString("base64");
const { Timestamp } = require("firebase-admin/firestore");

router.use(authMiddleware);

router.post("/", async (req, res) => {
  try {
    const uid = req.user.uid;
    const { deliveryMethod, paymentMethod, address, comment, bakeryId } =
      req.body;

    if (!["delivery", "pickup"].includes(deliveryMethod)) {
      return res.status(400).json({
        error: { message: "Неверный способ доставки", code: "VALIDATION" },
      });
    }
    if (!["online", "card", "cash"].includes(paymentMethod)) {
      return res.status(400).json({
        error: { message: "Неверный способ оплаты", code: "VALIDATION" },
      });
    }

    const cartRef = db.collection("users").doc(uid).collection("cart");
    const orderRef = db.collection("orders").doc();

    let finalAddress = address;
    let finalBakeryId = null;

    if (deliveryMethod === "pickup") {
      if (!bakeryId)
        return res.status(400).json({
          error: {
            message: "Необходимо выбрать пекарню",
            code: "VALIDATION",
          },
        });
      const bakeryDoc = await db
        .collection("bakeries")
        .doc(String(bakeryId))
        .get();
      if (!bakeryDoc.exists)
        return res
          .status(404)
          .json({ error: { message: "Пекарня не найдена" } });
      finalAddress = bakeryDoc.data().address;
      finalBakeryId = bakeryId;
    } else if (!address || !address.trim()) {
      return res.status(400).json({
        error: { message: "Необходимо указать адрес", code: "VALIDATION" },
      });
    }

    const orderData = await db.runTransaction(async (transaction) => {
      const cartSnapshot = await transaction.get(cartRef);

      if (cartSnapshot.empty) {
        throw new Error("CART_EMPTY");
      }

      let total = 0;
      const items = [];

      for (const doc of cartSnapshot.docs) {
        const cartItem = doc.data();

        const productRef = db
          .collection("products")
          .doc(String(cartItem.productId));
        const productDoc = await transaction.get(productRef);

        if (!productDoc.exists || !productDoc.data().is_active) {
          throw new Error(`PRODUCT_UNAVAILABLE:${cartItem.name}`);
        }

        const product = productDoc.data();
        const itemTotal = product.price * cartItem.quantity;
        total += itemTotal;

        items.push({
          productId: product.productId,
          name: product.name,
          price: product.price,
          quantity: cartItem.quantity,
          icon: product.icon,
        });
      }

      const idempotencyKey = crypto.randomUUID();
      const paymentDeadline =
        paymentMethod === "online"
          ? Timestamp.fromDate(new Date(Date.now() + 15 * 60 * 1000))
          : null;

      const newOrder = {
        userId: uid,
        status: "new",
        total,
        address: finalAddress,
        bakeryId: finalBakeryId,
        deliveryMethod,
        paymentMethod,
        paymentStatus: paymentMethod === "online" ? "pending" : "succeeded",
        paymentDeadline,
        idempotencyKey,
        comment: comment ? comment.trim() : null,
        createdAt: FieldValue.serverTimestamp(),
        items,
      };
      transaction.set(orderRef, newOrder);

      cartSnapshot.docs.forEach((doc) => {
        transaction.delete(doc.ref);
      });

      return { ...newOrder, orderId: orderRef.id };
    });

    res.status(201).json({ data: orderData });
  } catch (err) {
    console.error("[orders] Ошибка создания заказа:", err);

    if (err.message === "CART_EMPTY") {
      return res
        .status(400)
        .json({ error: { message: "Корзина пуста", code: "CART_EMPTY" } });
    }
    if (err.message.startsWith("PRODUCT_UNAVAILABLE:")) {
      const productName = err.message.split(":")[1];
      return res.status(400).json({
        error: {
          message: `Товар "${productName}" больше не доступен`,
          code: "PRODUCT_UNAVAILABLE",
        },
      });
    }

    res.status(500).json({
      error: { message: "Не удалось создать заказ", code: "INTERNAL" },
    });
  }
});

router.patch("/:id/cancel", async (req, res) => {
  try {
    const { id } = req.params;
    const uid = req.user.uid;

    const orderRef = db.collection("orders").doc(id);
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

    if (!["new", "accepted"].includes(order.status)) {
      return res.status(400).json({
        error: {
          message: "Невозможно отменить этот заказ",
          code: "INVALID_STATUS",
        },
      });
    }

    if (order.paymentStatus === "succeeded" && order.paymentId) {
      const refundIdempotenceKey = crypto.randomUUID();

      const refundResponse = await fetch("http://localhost:3102/v3/refunds", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotence-Key": refundIdempotenceKey,
          Authorization: authHeader,
        },
        body: JSON.stringify({
          payment_id: order.paymentId,
          amount: { value: order.total.toFixed(2), currency: "RUB" },
        }),
      });

      const refundData = await refundResponse.json();

      if (!refundResponse.ok) {
        console.error("[orders] Ошибка возврата:", refundData);
        return res.status(502).json({
          error: { message: "Ошибка возврата средств", code: "REFUND_ERROR" },
        });
      }

      await orderRef.update({
        status: "cancelled",
        paymentStatus: "refunded",
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.json({
        data: { message: "Заказ отменен, средства возвращены", id },
      });
    }

    await orderRef.update({
      status: "cancelled",
      updatedAt: FieldValue.serverTimestamp(),
    });

    res.json({ data: { message: "Заказ отменен", id } });
  } catch (err) {
    console.error("[orders] Ошибка PATCH /:id/cancel", err);
    res.status(500).json({
      error: { message: "Внутренняя ошибка сервера", code: "INTERNAL" },
    });
  }
});

module.exports = router;
