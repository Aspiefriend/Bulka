const { db } = require("./db/firestore");

async function dumpSchema() {
  const collections = ["users", "products", "categories", "bakeries", "orders"];
  const schemaMap = {};

  console.log("🔍 Анализирую структуру Firestore...\n");

  for (const colName of collections) {
    try {
      // Берем 1 документ из каждой коллекции
      const snapshot = await db.collection(colName).limit(1).get();

      if (snapshot.empty) {
        schemaMap[colName] = "Коллекция пуста (нет документов)";
        continue;
      }

      const docData = snapshot.docs[0].data();
      const fields = {};

      for (const [key, value] of Object.entries(docData)) {
        let type = typeof value;

        // Определяем точный тип
        if (value === null) type = "null";
        else if (Array.isArray(value)) type = "array";
        else if (value && value._seconds !== undefined)
          type = "timestamp (Firestore)";
        else if (value && typeof value === "object") type = "object (nested)";

        fields[key] = type;
      }

      schemaMap[colName] = fields;
    } catch (err) {
      schemaMap[colName] = `Ошибка: ${err.message}`;
    }
  }

  console.log(JSON.stringify(schemaMap, null, 2));
  process.exit(0);
}

dumpSchema();
