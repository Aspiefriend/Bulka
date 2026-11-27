const { db } = require("./firestore");

async function clearCollection(collectionName) {
  const snapshot = await db.collection(collectionName).get();

  if (snapshot.empty) {
    console.log(`Коллекция ${collectionName} уже пуста.`);
    return;
  }

  const batch = db.batch();
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });

  await batch.commit();
  console.log(
    `🗑️ Коллекция ${collectionName} очищена (удалено ${snapshot.size} документов).`,
  );
}

async function cleanAll() {
  console.log("🚀 Начинаю очистку Firestore...");

  await clearCollection("products");
  await clearCollection("categories");
  await clearCollection("bakeries");

  console.log("🎉 Всё готово!");
  process.exit(0);
}

cleanAll().catch((err) => {
  console.error("Ошибка очистки:", err);
  process.exit(1);
});
