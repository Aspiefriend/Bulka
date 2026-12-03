const express = require("express");
const router = express.Router();
const { db, FieldValue } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");

router.post("/", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { productId, rating, text } = req.body;

    if (!productId) {
      return res.status(400).json({
        error: { message: "productId обязателен", code: "VALIDATION" },
      });
    }
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        error: { message: "Рейтинг должен быть от 1 до 5", code: "VALIDATION" },
      });
    }

    const ordersSnapshot = await db
      .collection("orders")
      .where("userId", "==", uid)
      .where("status", "in", [
        "new",
        "accepted",
        "cooking",
        "delivering",
        "done",
      ])
      .get();

    let hasBought = false;
    ordersSnapshot.forEach((doc) => {
      const order = doc.data();
      if (
        order.items &&
        order.items.some((item) => String(item.productId) === String(productId))
      ) {
        hasBought = true;
      }
    });

    if (!hasBought) {
      return res.status(403).json({
        error: {
          message: "Вы можете оставить отзыв только на купленный товар",
          code: "NOT_BOUGHT",
        },
      });
    }

    const userDoc = await db.collection("users").doc(uid).get();
    const userName = userDoc.exists ? userDoc.data().name : "Пользователь";

    const existingSnapshot = await db
      .collection("reviews")
      .where("userId", "==", uid)
      .where("productId", "==", String(productId))
      .limit(1)
      .get();

    if (!existingSnapshot.empty) {
      const docRef = existingSnapshot.docs[0].ref;
      await docRef.update({
        rating: Number(rating),
        text: text || "",
        updatedAt: FieldValue.serverTimestamp(),
      });
      return res.json({ data: { message: "Review updated", id: docRef.id } });
    }

    const newReview = {
      userId: uid,
      userName,
      productId: String(productId),
      rating: Number(rating),
      text: text || "",
      createdAt: FieldValue.serverTimestamp(),
    };

    const docRef = await db.collection("reviews").add(newReview);

    res
      .status(201)
      .json({ data: { message: "Review created", id: docRef.id } });
  } catch (err) {
    console.error("[reviews] POST /", err);
    res
      .status(500)
      .json({ error: { message: "Internal server error", code: "INTERNAL" } });
  }
});

router.delete("/:reviewId", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { reviewId } = req.params;

    const reviewRef = db.collection("reviews").doc(reviewId);
    const reviewDoc = await reviewRef.get();

    if (!reviewDoc.exists) {
      return res.status(404).json({
        error: { message: "Отзыв не найден", code: "NOT_FOUND" },
      });
    }

    if (
      reviewDoc.data().userId !== uid &&
      reviewDoc.data().is_admin === false
    ) {
      return res.status(403).json({
        error: { message: "Это не ваш отзыв", code: "FORBIDDEN" },
      });
    }

    await reviewRef.delete();

    res.json({ data: { message: "Review deleted", id: reviewId } });
  } catch (err) {
    console.error("[reviews] DELETE /:reviewId", err);
    res
      .status(500)
      .json({ error: { message: "Internal server error", code: "INTERNAL" } });
  }
});
module.exports = router;
