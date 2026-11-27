const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { db, FieldValue } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");

router.use(authMiddleware);

const getFavRef = (uid) =>
  db.collection("users").doc(uid).collection("favorites");
router.post("/merge", async (req, res) => {
  try {
    const uid = req.user.uid;
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.json({ data: [] });
    }

    const favRef = getFavRef(uid);

    for (const item of items) {
      const productId = String(item.productId);
      const productDoc = await db.collection("products").doc(productId).get();
      if (!productDoc.exists) continue;

      const product = productDoc.data();
      const itemRef = favRef.doc(productId);
      const itemDoc = await itemRef.get();

      if (itemDoc.exists) {
        const newQty = itemDoc.data().quantity + item.quantity;
        await itemRef.update({ quantity: newQty });
      } else {
        await itemRef.set({
          productId,
          name: product.name,
          price: product.price,
          icon: product.icon,
          quantity: item.quantity,
          createdAt: FieldValue.serverTimestamp(),
        });
      }
    }

    res.json({ data: { message: "Корзина успешно объединена" } });
  } catch (err) {
    console.error("[favorites] POST /merge", err);
    res
      .status(500)
      .json({ error: { message: "Внутренняя ошибка", code: "INTERNAL" } });
  }
});
router.post("/:productId", async (req, res) => {
  try {
    const uid = req.user.uid;
    const productId = String(req.params.productId);

    const productDoc = await db.collection("products").doc(productId).get();
    if (!productDoc.exists) {
      return res
        .status(404)
        .json({ error: { message: "Товар не найден", code: "NOT_FOUND" } });
    }
    const product = productDoc.data();

    const itemRef = getFavRef(uid).doc(productId);

    await itemRef.set({
      productId,
      name: product.name,
      price: product.price,
      icon: product.icon,
      addedAt: FieldValue.serverTimestamp(),
    });

    res.status(201).json({ data: { message: "Добавлено в избранное" } });
  } catch (err) {
    console.error("[favorites] POST /:productId", err);
    res
      .status(500)
      .json({ error: { message: "Внутренняя ошибка", code: "INTERNAL" } });
  }
});

router.delete("/:productId", async (req, res) => {
  try {
    const uid = req.user.uid;
    const productId = String(req.params.productId);

    await getFavRef(uid).doc(productId).delete();
    res.json({ data: { message: "Удалено из избранного" } });
  } catch (err) {
    res
      .status(500)
      .json({ error: { message: "Внутренняя ошибка", code: "INTERNAL" } });
  }
});

module.exports = router;
