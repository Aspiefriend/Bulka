const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { db, FieldValue } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");

router.post("/", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { productId, rating, text } = req.body;

    if (!productId) {
      return res.status(400).json({
        error: { message: "productId is required", code: "VALIDATION" },
      });
    }
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        error: {
          message: "Rating must be between 1 and 5",
          code: "VALIDATION",
        },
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

    const reviewRef = db
      .collection("products")
      .doc(String(productId))
      .collection("reviews")
      .doc(uid);
    const existingReview = await reviewRef.get();

    if (existingReview.exists) {
      await reviewRef.update({
        rating: Number(rating),
        text: text || "",
        updatedAt: FieldValue.serverTimestamp(),
      });
      return res.json({ data: { message: "Review updated" } });
    }

    await reviewRef.set({
      userId: uid,
      userName,
      rating: Number(rating),
      text: text || "",
      createdAt: FieldValue.serverTimestamp(),
    });

    res.status(201).json({ data: { message: "Review created" } });
  } catch (err) {
    console.error("[reviews] POST /", err);
    res
      .status(500)
      .json({ error: { message: "Internal server error", code: "INTERNAL" } });
  }
});

module.exports = router;
