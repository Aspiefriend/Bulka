const express = require("express");
const router = express.Router();
const { Timestamp } = require("firebase-admin/firestore");
const { db } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");

async function adminMiddleware(req, res, next) {
  const isAdmin = req.user.is_admin;
  if (!isAdmin) {
    return res.status(403).json({ error: { message: "Доступ запрещен" } });
  }
  next();
}

router.use(authMiddleware);
router.use(adminMiddleware);

async function getInfiniteList(
  collectionName,
  req,
  orderByField = "created_at",
  orderDir = "desc",
  enrichFn = null,
) {
  const perPage = parseInt(req.query.perPage) || 10;
  const limitCount = perPage + 1;

  let cursor = null;
  if (req.query.cursor) {
    try {
      cursor = JSON.parse(req.query.cursor);
    } catch (e) {
      console.error(e);
    }
  }

  let q = db
    .collection(collectionName)
    .orderBy(orderByField, orderDir)
    .orderBy("__name__", orderDir)
    .limit(limitCount);

  if (cursor && cursor.id) {
    const anchorSnap = await db.collection(collectionName).doc(cursor.id).get();

    if (anchorSnap.exists) {
      q = q.startAfter(anchorSnap);
    }
  }

  const snapshot = await q.get();
  let docs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  const hasNextPage = docs.length > perPage;
  if (hasNextPage) docs.pop();

  if (enrichFn) {
    docs = await Promise.all(docs.map(enrichFn));
  }

  return { data: docs, pageInfo: { hasNextPage } };
}

router.get("/orders", async (req, res) => {
  try {
    const result = await getInfiniteList(
      "orders",
      req,
      "createdAt",
      "desc",
      async (order) => {
        const userDoc = await db.collection("users").doc(order.userId).get();
        return {
          ...order,
          user_name: userDoc.data()?.name || "Неизвестный",
          email: userDoc.data()?.email || "",
          delivery_method: order.deliveryMethod,
          payment_method: order.paymentMethod,
        };
      },
    );
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/orders/:id", async (req, res) => {
  try {
    const doc = await db.collection("orders").doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: "Not found" });
    const order = doc.data();
    const userDoc = await db.collection("users").doc(order.userId).get();
    res.json({
      id: doc.id,
      ...order,
      user_name: userDoc.data()?.name || "Неизвестный",
      email: userDoc.data()?.email || "",
      delivery_method: order.deliveryMethod,
      payment_method: order.paymentMethod,
    });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.put("/orders/:id", async (req, res) => {
  try {
    await db
      .collection("orders")
      .doc(req.params.id)
      .update({ status: req.body.status });
    res.json({ id: req.params.id, ...req.body });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/reviews", async (req, res) => {
  try {
    const result = await getInfiniteList(
      "reviews",
      req,
      "createdAt",
      "desc",
      async (review) => {
        const userDoc = await db.collection("users").doc(review.userId).get();
        const prodDoc = await db
          .collection("products")
          .doc(review.productId)
          .get();
        return {
          ...review,
          userName: userDoc.data()?.name || "Аноним",
          productName: prodDoc.data()?.name || "Удален",
        };
      },
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.delete("/reviews/:id", async (req, res) => {
  try {
    await db.collection("reviews").doc(req.params.id).delete();
    res.json({ id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/products", async (req, res) => {
  try {
    const result = await getInfiniteList(
      "products",
      req,
      "sort_order",
      "asc",
      async (product) => {
        let category_name = "";
        const catId = product.category?.categoryId || null;
        if (catId) {
          const catDoc = await db
            .collection("categories")
            .doc(String(catId))
            .get();
          if (catDoc.exists) category_name = catDoc.data().name;
        }
        return {
          ...product,
          id_category: catId,
          category_name,
        };
      },
    );
    res.json(result);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/products/:id", async (req, res) => {
  try {
    const doc = await db.collection("products").doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: "Not found" });
    const product = doc.data();
    let category_name = "";
    const catId = product.category?.categoryId || null;
    if (catId) {
      const catDoc = await db.collection("categories").doc(String(catId)).get();
      if (catDoc.exists) category_name = catDoc.data().name;
    }
    res.json({
      ...product,
      id_category: catId,
      category_name,
    });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.post("/products", async (req, res) => {
  try {
    const { name, price, description, icon, is_active, id_category } = req.body;
    let categoryObj = null;
    if (id_category) {
      const catDoc = await db
        .collection("categories")
        .doc(String(id_category))
        .get();
      if (catDoc.exists) {
        const catData = catDoc.data();
        categoryObj = {
          categoryId: catData.categoryId || String(id_category),
          name: catData.name,
          icon: catData.icon,
        };
      }
    }

    const lastSnap = await db
      .collection("products")
      .orderBy("sort_order", "desc")
      .limit(1)
      .get();
    const maxSort = lastSnap.empty
      ? 0
      : lastSnap.docs[0].data().sort_order || 0;

    const docRef = db.collection("products").doc();
    const newDoc = {
      productId: docRef.id,
      name,
      price: Number(price),
      description,
      icon,
      is_active: is_active === 1 || is_active === true,
      category: categoryObj,
      sort_order: maxSort + 1,
      sales_count: 0,
    };

    await docRef.set(newDoc);
    res.status(201).json({ id: docRef.id, ...newDoc });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.put("/products/:id", async (req, res) => {
  try {
    const { name, price, description, icon, is_active, id_category } = req.body;
    let categoryObj = null;
    if (id_category) {
      const catDoc = await db
        .collection("categories")
        .doc(String(id_category))
        .get();
      if (catDoc.exists) {
        const catData = catDoc.data();
        categoryObj = {
          categoryID: catData.categoryId || String(id_category),
          name: catData.name,
          icon: catData.icon,
        };
      }
    }
    await db
      .collection("products")
      .doc(req.params.id)
      .update({
        name,
        price,
        description,
        icon,
        is_active: is_active === 1 || is_active === true,
        category: categoryObj,
      });
    res.json({ id: req.params.id, ...req.body });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/categories", async (req, res) => {
  try {
    const result = await getInfiniteList(
      "categories",
      req,
      "sort_order",
      "asc",
      async (cat) => {
        return { ...cat };
      },
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/categories/:id", async (req, res) => {
  try {
    const doc = await db.collection("categories").doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: "Not found" });
    const cat = doc.data();
    res.json({ id: doc.id, ...cat });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.post("/categories", async (req, res) => {
  try {
    const { name, icon, is_active } = req.body;

    const lastSnap = await db
      .collection("categories")
      .orderBy("sort_order", "desc")
      .limit(1)
      .get();
    const maxSort = lastSnap.empty
      ? 0
      : lastSnap.docs[0].data().sort_order || 0;

    const docRef = db.collection("categories").doc();
    const newDoc = {
      categoryId: docRef.id,
      name,
      icon,
      is_active: is_active === 1 || is_active === true,
      sort_order: maxSort + 1,
    };

    await docRef.set(newDoc);
    res.status(201).json({ id: docRef.id, ...newDoc });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.put("/categories/:id", async (req, res) => {
  try {
    const { name, icon, is_active } = req.body;
    await db
      .collection("categories")
      .doc(req.params.id)
      .update({
        name,
        icon,
        is_active: is_active === 1 || is_active === true,
      });
    res.json({ id: req.params.id, ...req.body });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/bakeries", async (req, res) => {
  try {
    const result = await getInfiniteList(
      "bakeries",
      req,
      "sort_order",
      "asc",
      async (b) => {
        return { ...b };
      },
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/bakeries/:id", async (req, res) => {
  try {
    const doc = await db.collection("bakeries").doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: "Not found" });
    const b = doc.data();
    res.json({ id: doc.id, ...b });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.post("/bakeries", async (req, res) => {
  try {
    const {
      name,
      address,
      phone,
      work_hours,
      is_active,
      latitude,
      longitude,
      photo,
    } = req.body;

    const lastSnap = await db
      .collection("bakeries")
      .orderBy("sort_order", "desc")
      .limit(1)
      .get();
    const maxSort = lastSnap.empty
      ? 0
      : lastSnap.docs[0].data().sort_order || 0;

    const docRef = db.collection("bakeries").doc();
    const newDoc = {
      id: docRef.id,
      name,
      address,
      phone,
      work_hours,
      is_active: is_active === 1 || is_active === true,
      latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null,
      photo: photo || "/images/bakery1.webp",
      sort_order: maxSort + 1,
    };

    await docRef.set(newDoc);
    res.status(201).json({ id: docRef.id, ...newDoc });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.put("/bakeries/:id", async (req, res) => {
  try {
    const {
      name,
      address,
      phone,
      work_hours,
      is_active,
      latitude,
      longitude,
      photo,
    } = req.body;
    const updateData = {
      name,
      address,
      phone,
      work_hours,
      is_active: is_active === 1 || is_active === true,
    };
    if (latitude !== undefined) updateData.latitude = Number(latitude);
    if (longitude !== undefined) updateData.longitude = Number(longitude);
    if (photo !== undefined) updateData.photo = photo;

    await db.collection("bakeries").doc(req.params.id).update(updateData);
    res.json({ id: req.params.id, ...updateData });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/users", async (req, res) => {
  try {
    const result = await getInfiniteList(
      "users",
      req,
      "created_at",
      "desc",
      async (user) => {
        return {
          ...user,
        };
      },
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.get("/users/:id", async (req, res) => {
  try {
    const doc = await db.collection("users").doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: "Not found" });
    const user = doc.data();
    res.json({
      id: doc.id,
      ...user,
    });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

router.put("/users/:id", async (req, res) => {
  try {
    const { name, is_admin, is_active, removeAvatar } = req.body;

    const update = {};
    if (name !== undefined) update.name = name;
    if (is_admin !== undefined)
      update.is_admin = is_admin === 1 || is_admin === true;
    if (is_active !== undefined)
      update.is_active = is_active === 1 || is_active === true;
    if (removeAvatar === true) {
      update.avatarUrl = null;
      update.avatarUpdatedAt = null;
    }

    if (Object.keys(update).length === 0) {
      return res
        .status(400)
        .json({ error: { message: "Нет полей для обновления" } });
    }

    await db.collection("users").doc(req.params.id).update(update);
    res.json({ id: req.params.id, ...update });
  } catch (err) {
    res.status(500).json({ error: { message: "Error" } });
  }
});

module.exports = router;
