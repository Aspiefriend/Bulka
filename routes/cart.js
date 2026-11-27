const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const { db, FieldValue } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");

router.use(authMiddleware);

const getCartRef = (uid) => db.collection("users").doc(uid).collection("cart");

router.post("/", async (req, res) => {
  try {
    const uid = req.user.uid;
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({
        error: { message: "Требуется productId", code: "VALIDATION" },
      });
    }

    const productDoc = await db
      .collection("products")
      .doc(String(productId))
      .get();

    if (!productDoc.exists) {
      return res
        .status(404)
        .json({ error: { message: "Товар не найден", code: "NOT_FOUND" } });
    }
    const product = productDoc.data();

    const cartRef = getCartRef(uid);
    const itemRef = cartRef.doc(String(productId));
    const itemDoc = await itemRef.get();

    if (itemDoc.exists) {
      const newQuantity = itemDoc.data().quantity + 1;
      await itemRef.update({ quantity: newQuantity });

      return res.status(200).json({
        data: { id: itemRef.id, ...itemDoc.data(), quantity: newQuantity },
      });
    }

    const newItem = {
      productId: String(productId),
      name: product.name,
      price: product.price,
      icon: product.icon,
      quantity: 1,
      createdAt: FieldValue.serverTimestamp(),
    };

    await itemRef.set(newItem);
    res.status(201).json({ data: { id: itemRef.id, ...newItem } });
  } catch (err) {
    console.error("[cart] Ошибка POST /", err);
    res.status(500).json({
      error: { message: "Внутренняя ошибка сервера", code: "INTERNAL" },
    });
  }
});

router.patch("/:productId", async (req, res) => {
  try {
    const uid = req.user.uid;
    const productId = String(req.params.productId);
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        error: {
          message: "Количество должно быть положительным",
          code: "VALIDATION",
        },
      });
    }

    const itemRef = getCartRef(uid).doc(productId);
    const itemDoc = await itemRef.get();

    if (!itemDoc.exists) {
      return res.status(404).json({
        error: { message: "Товара нет в корзине", code: "NOT_FOUND" },
      });
    }

    await itemRef.update({ quantity: Number(quantity) });

    res.json({
      data: { id: itemRef.id, ...itemDoc.data(), quantity: Number(quantity) },
    });
  } catch (err) {
    console.error("[cart] Ошибка PATCH /:productId", err);
    res.status(500).json({
      error: { message: "Внутренняя ошибка сервера", code: "INTERNAL" },
    });
  }
});

router.delete("/:productId", async (req, res) => {
  try {
    const uid = req.user.uid;
    const productId = String(req.params.productId);

    const itemRef = getCartRef(uid).doc(productId);
    const itemDoc = await itemRef.get();

    if (!itemDoc.exists) {
      return res.status(404).json({
        error: { message: "Товара нет в корзине", code: "NOT_FOUND" },
      });
    }

    await itemRef.delete();

    res.json({ data: { productId, removed: true } });
  } catch (err) {
    console.error("[cart] Ошибка DELETE /:productId", err);
    res.status(500).json({
      error: { message: "Внутренняя ошибка сервера", code: "INTERNAL" },
    });
  }
});

router.post("/merge", async (req, res) => {
  try {
    const uid = req.user.uid;
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.json({ data: [] });
    }

    const cartRef = getCartRef(uid);

    for (const item of items) {
      const productId = String(item.productId);
      const productDoc = await db.collection("products").doc(productId).get();
      if (!productDoc.exists) continue;

      const product = productDoc.data();
      const itemRef = cartRef.doc(productId);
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
    console.error("[cart] Ошибка POST /merge", err);
    res.status(500).json({
      error: { message: "Внутренняя ошибка сервера", code: "INTERNAL" },
    });
  }
});

module.exports = router;
