const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const { db, FieldValue } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");
const { requestRefund } = require("../services/yookassa");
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
      if (paymentMethod === "online") {
        const now = Timestamp.now();

        const pendingQuery = db
          .collection("orders")
          .where("userId", "==", uid)
          .where("paymentMethod", "==", "online")
          .where("paymentStatus", "==", "pending")
          .where("paymentDeadline", ">", now)
          .orderBy("paymentDeadline", "asc")
          .limit(3);

        const pendingSnap = await transaction.get(pendingQuery);

        if (pendingSnap.size >= 3) {
          throw new Error("TOO_MANY_PENDING");
        }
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
          ? Timestamp.fromDate(new Date(Date.now() + 2 * 60 * 1000))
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
        statsProcessed: false,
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

    if (err.message === "TOO_MANY_PENDING") {
      return res.status(429).json({
        error: {
          message:
            "У вас уже 3 заказа в ожидании оплаты. Завершите или отмените один из них",
          code: "TOO_MANY_PENDING",
        },
      });
    }

    res.status(500).json({
      error: { message: "Не удалось создать заказ", code: "INTERNAL" },
    });
  }
});

router.patch("/:id/cancel", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const uid = req.user.uid;
    const orderRef = db.collection("orders").doc(id);

    let refundPaymentId = null;
    let refundTotal = null;
    let result = null;
    await db.runTransaction(async (tx) => {
      const doc = await tx.get(orderRef);
      if (!doc.exists) {
        result = { code: 404, error: "NOT_FOUND" };
        return;
      }

      const order = doc.data();
      if (order.userId !== uid) {
        result = { code: 403, error: "FORBIDDEN" };
        return;
      }
      if (!["new", "accepted"].includes(order.status)) {
        result = { code: 400, error: "INVALID_STATUS" };
        return;
      }

      if (order.paymentStatus === "succeeded" && order.paymentId) {
        tx.update(orderRef, {
          status: "cancelled",
          paymentStatus: "refund_pending",
          refundKey: `refund-${id}`,
          updatedAt: FieldValue.serverTimestamp(),
        });
        refundPaymentId = order.paymentId;
        refundTotal = order.total;
        return;
      }

      tx.update(orderRef, {
        status: "cancelled",
        updatedAt: FieldValue.serverTimestamp(),
      });
    });

    if (refundPaymentId) {
      try {
        const refund = await requestRefund(id, refundPaymentId, refundTotal);
        if (refund.status === "succeeded") {
          await orderRef.update({
            paymentStatus: "refunded",
            updatedAt: FieldValue.serverTimestamp(),
          });
          console.log(`[orders/:id/cancel] ✅ Возврат заказа ${id} выполнен`);
        } else {
          console.log(
            `[orders/:id/cancel] Возврат заказа создан, статус: ${refund.status}`,
          );
        }
        return res.json({
          data: { message: "Заказ отменен, средства возвращены", id },
        });
      } catch (err) {
        console.error("[orders] Возврат не прошел, оставляю на крон:", err);
        return res.json({
          data: { message: "Заказ отменен, возврат обрабатывается", id },
        });
      }
    }

    res.json({ data: { message: "Заказ отменен", id } });
  } catch (err) {
    console.error("[orders] Ошибка PATCH /:id/cancel", err);
    res.status(500).json({
      error: { message: "Внутренняя ошибка сервера", code: "INTERNAL" },
    });
  }
});

module.exports = router;
