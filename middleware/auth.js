const { db, auth } = require("../db/firestore");
module.exports = async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ error: { code: "UNAUTHORIZED", message: "Нет токена" } });
  }

  const token = authHeader.split("Bearer ")[1];

  try {
    const decodedToken = await auth.verifyIdToken(token);
    if (!decodedToken.email_verified) {
      return res.status(403).json({
        error: { message: "Email not verified", code: "EMAIL_NOT_VERIFIED" },
      });
    }

    const userDoc = await db.collection("users").doc(decodedToken.uid).get();

    if (!userDoc.exists) {
      return res
        .status(403)
        .json({ error: { code: "FORIBDDEN", message: "Аккаунта нет в базе" } });
    } else {
      const userData = userDoc.data();
      if (userData.is_blocked) {
        return res
          .status(403)
          .json({ code: "ACCOUNT_BLOCKED", message: "Аккаунт заблокирован" });
      }
      req.user = { uid: decodedToken.uid, ...userData };
    }

    next();
  } catch (error) {
    console.error("Ошибка токена:", error);
    res
      .status(401)
      .json({ error: { code: "UNAUTHORIZED", message: "Невалидный токен" } });
  }
};
