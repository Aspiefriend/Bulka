const express = require("express");
const router = express.Router();
const multer = require("multer");
const fileType = require("file-type");
const sharp = require("sharp");
const { db } = require("../db/firestore");
const authMiddleware = require("../middleware/auth");
const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { s3 } = require("../db/s3");
const { FieldValue } = require("firebase-admin/firestore");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post(
  "/avatar",
  authMiddleware,
  upload.single("avatar"),
  async (req, res) => {
    try {
      const uid = req.user.uid;
      if (!req.file)
        return res.status(400).json({
          error: { message: "Файл не загружен", code: "BAD_REQUEST" },
        });

      const type = await fileType.fileTypeFromBuffer(req.file.buffer);
      if (
        !type ||
        !["image/jpeg", "image/png", "image/webp"].includes(type.mime)
      ) {
        return res.status(400).json({
          error: {
            message: "Некорректный формат (JPEG, PNG, WEBP)",
            code: "INVALID_FORMAT",
          },
        });
      }

      const webpBuffer = await sharp(req.file.buffer)
        .resize(400, 400, { fit: "cover", position: "center" })
        .webp({ quality: 80 })
        .toBuffer();

      const fileName = `avatars/${uid}.webp`;
      await s3.send(
        new PutObjectCommand({
          Bucket: "bulka-web-corporation",
          Key: fileName,
          Body: webpBuffer,
          ContentType: "image/webp",
          ACL: "public-read",
        }),
      );

      const publicUrl = `https://storage.yandexcloud.net/bulka-web-corporation/${fileName}`;
      const now = Date.now();

      const userRef = db.collection("users").doc(uid);
      const publicUserRef = db.collection("public_users").doc(uid);

      await db.runTransaction(async (t) => {
        const userDoc = await t.get(userRef);
        const publicDoc = await t.get(publicUserRef);

        if (!userDoc.exists) throw new Error("Пользователь не найден");
        t.update(userRef, { avatarUrl: publicUrl, avatarUpdatedAt: now });

        if (publicDoc.exists) {
          t.update(publicUserRef, {
            avatarUrl: publicUrl,
            avatarUpdatedAt: now,
          });
        } else {
          const userName = userDoc.data().name || "Пользователь";
          t.set(publicUserRef, {
            userName,
            avatarUrl: publicUrl,
            avatarUpdatedAt: now,
            createdAt: FieldValue.serverTimestamp(),
          });
        }
      });

      res.json({ data: { avatarUrl: publicUrl, avatarUpdatedAt: now } });
    } catch (err) {
      console.error("Ошибка загрузки аватарки:", err);
      res
        .status(500)
        .json({ error: { message: "Внутренняя ошибка", code: "INTERNAL" } });
    }
  },
);

router.delete("/avatar", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const userRef = db.collection("users").doc(uid);
    const publicUserRef = db.collection("public_users").doc(uid);

    await db.runTransaction(async (t) => {
      const userDoc = await t.get(userRef);
      const publicDoc = await t.get(publicUserRef);

      if (!userDoc.exists) throw new Error("Пользователь не найден");

      try {
        await s3.send(
          new DeleteObjectCommand({
            Bucket: "bulka-web-corporation",
            Key: `avatars/${uid}.webp`,
          }),
        );
      } catch (s3Err) {
        console.warn("Файл не найден в S3 или ошибка удаления:", s3Err);
      }

      t.update(userRef, { avatarUrl: null, avatarUpdatedAt: null });

      if (publicDoc.exists) {
        t.update(publicUserRef, { avatarUrl: null, avatarUpdatedAt: null });
      }
    });

    res.json({ data: { message: "Аватарка удалена" } });
  } catch (err) {
    console.error("Ошибка удаления аватарки:", err);
    res
      .status(500)
      .json({ error: { message: "Внутренняя ошибка", code: "INTERNAL" } });
  }
});

router.patch("/public-profile/visibility", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { isAllowed } = req.body;

    if (typeof isAllowed !== "boolean") {
      return res.status(400).json({
        error: {
          message: "Поле isAllowed должно быть boolean",
          code: "BAD_REQUEST",
        },
      });
    }

    const userRef = db.collection("users").doc(uid);
    const publicUserRef = db.collection("public_users").doc(uid);

    await db.runTransaction(async (t) => {
      const userDoc = await t.get(userRef);
      const publicDoc = await t.get(publicUserRef);

      if (!userDoc.exists) throw new Error("Пользователь не найден");

      const userData = userDoc.data();

      t.update(userRef, { isPublic: isAllowed });

      if (publicDoc.exists) {
        t.update(publicUserRef, { isAllowed });
      } else {
        t.set(publicUserRef, {
          userName: userData.name || "Пользователь",
          avatarUrl: userData.avatarUrl || null,
          avatarUpdatedAt: userData.avatarUpdatedAt || null,
          isAllowed: isAllowed,
          createdAt: FieldValue.serverTimestamp(),
        });
      }
    });

    res.json({ data: { success: true, isAllowed } });
  } catch (err) {
    console.error("Ошибка смены видимости:", err);
    res.status(500).json({
      error: { message: "Ошибка обновления видимости", code: "INTERNAL" },
    });
  }
});

module.exports = router;
