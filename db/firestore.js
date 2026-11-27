const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const serviceAccount = JSON.parse(
  Buffer.from(process.env.FIREBASE_SECRET, "base64").toString("utf-8"),
);
const app = initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore(app);
const auth = getAuth(app);

module.exports = { db, auth, FieldValue };
