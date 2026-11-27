const { db } = require("./firestore");

async function seed() {
  console.log("🚀 Начинаю заливку данных в Firestore...");

  const categories = [
    {
      categoryId: "1",
      name: "Хлеб",
      icon: "wheat",
      is_active: true,
      sort_order: 1,
    },
    {
      categoryId: "2",
      name: "Выпечка",
      icon: "croissant",
      is_active: true,
      sort_order: 2,
    },
    {
      categoryId: "3",
      name: "Пироги",
      icon: "pie-chart",
      is_active: true,
      sort_order: 3,
    },
    {
      categoryId: "4",
      name: "Сладкое",
      icon: "cake",
      is_active: true,
      sort_order: 4,
    },
    {
      categoryId: "5",
      name: "Напитки",
      icon: "coffee",
      is_active: true,
      sort_order: 5,
    },
  ];

  for (const cat of categories) {
    await db.collection("categories").doc(cat.categoryId).set(cat);
  }
  console.log("✅ Категории залиты");

  const products = [
    {
      productId: "1",
      name: "Хлеб бородинский",
      description: "Ржаной, с кориандром",
      full_description:
        "Бородинский хлеб — классика русской пекарни. Готовим на закваске по традиционному рецепту. Плотный тёмный мякиш, ароматная корочка с кориандром, лёгкая кислинка. Богат клетчаткой и витаминами группы B. Идеален к супу, борщу или как основа для бутербродов. Печём каждое утро небольшими партиями.",
      price: 89,
      icon: "/images/bread-borodinsky.png",
      sales_count: 145,
      category: { categoryId: "1", name: "Хлеб", icon: "wheat" },
      is_active: true,
      sort_order: 1,
    },
    {
      productId: "2",
      name: "Батон нарезной",
      description: "Пшеничный, мягкий",
      full_description:
        "Классический нарезной батон из пшеничной муки высшего сорта. Мягкий воздушный мякиш, тонкая золотистая корочка. Уже нарезан — удобно для бутербродов и тостов. Без консервантов и улучшителей. Свежий каждое утро. Хранится 2–3 дня в бумажном пакете.",
      price: 65,
      icon: "/images/sliced-loaf.png",
      sales_count: 230,
      category: { categoryId: "1", name: "Хлеб", icon: "wheat" },
      is_active: true,
      sort_order: 2,
    },
    {
      productId: "3",
      name: "Круассан классик",
      description: "Слоёный, на масле",
      full_description:
        "Классический французский круассан на сливочном масле. Тесто слоёное, 27 слоёв — получается хрустящая корочка и воздушная середина. Печём каждое утро по традиционному рецепту. Идеален к кофе, чаю или с джемом. Особенно хорош ещё тёплым, прямо из печи.",
      price: 120,
      icon: "/images/croissant-classic.png",
      sales_count: 312,
      category: { categoryId: "2", name: "Выпечка", icon: "croissant" },
      is_active: true,
      sort_order: 3,
    },
    {
      productId: "4",
      name: "Синнабон",
      description: "С корицей и глазурью",
      full_description:
        "Мягкая булочка с корицей и сливочной глазурью. Дрожжевое тесто, ароматная начинка из корицы и коричневого сахара, сверху — нежная глазурь. Подаём тёплым, чтобы глазурь таяла. Отлично к утреннему кофе или как десерт. Один из самых популярных товаров.",
      price: 180,
      icon: "/images/cinnabon.png",
      sales_count: 87,
      category: { categoryId: "2", name: "Выпечка", icon: "croissant" },
      is_active: true,
      sort_order: 4,
    },
    {
      productId: "5",
      name: "Маффин шоколадный",
      description: "С кусочками шоколада",
      full_description:
        "Шоколадный маффин с кусочками тёмного шоколада. Влажный мякиш, насыщенный какао-вкус, шоколадные вкрапления. Выпекаем в порционных формочках. Отлично к чаю, кофе или как перекус. Дети особенно любят. Подаём комнатной температуры.",
      price: 140,
      icon: "/images/chocolate-muffin.png",
      sales_count: 156,
      category: { categoryId: "2", name: "Выпечка", icon: "croissant" },
      is_active: true,
      sort_order: 5,
    },
    {
      productId: "6",
      name: "Пирог с яблоками",
      description: "Домашний, с корицей",
      full_description:
        "Домашний пирог с яблоками и корицей. Песочное тесто, сочная яблочная начинка, аромат корицы. Готовим из свежих яблок, без консервантов. Подаём тёплым — особенно вкусно со шариком мороженого или чашкой чая. Размер 22 см, хватит на 6–8 порций.",
      price: 450,
      icon: "/images/apple-pie.png",
      sales_count: 42,
      category: { categoryId: "3", name: "Пироги", icon: "pie-chart" },
      is_active: true,
      sort_order: 6,
    },
    {
      productId: "7",
      name: "Пирог с мясом",
      description: "Сытный, с бульоном",
      full_description:
        "Сытный пирог с мясом и бульоном. Дрожжевое тесто, начинка из говядины с луком, внутри — ароматный бульон. Готовим по домашнему рецепту, томим мясо 3 часа. Подаём горячим. Отличный вариант для обеда или ужина. Размер 24 см, хватит на 6–8 порций.",
      price: 520,
      icon: "/images/meat-pie.png",
      sales_count: 68,
      category: { categoryId: "3", name: "Пироги", icon: "pie-chart" },
      is_active: true,
      sort_order: 7,
    },
    {
      productId: "8",
      name: "Торт «Медовик»",
      description: "Домашний, 6 коржей",
      full_description:
        "Классический медовик с шестью коржами и сметанным кремом. Натуральный мёд, мягкие медовые коржи, нежный крем. Готовим вручную, без растительных сливок. Торт пропитывается 12 часов — получается особенно нежным. Идеален для праздничного стола. Вес 1,2 кг, диаметр 20 см.",
      price: 1200,
      icon: "/images/cake-medovik.png",
      sales_count: 95,
      category: { categoryId: "4", name: "Сладкое", icon: "cake" },
      is_active: true,
      sort_order: 8,
    },
    {
      productId: "9",
      name: "Чизкейк Нью-Йорк",
      description: "Классический, с ягодами",
      full_description:
        "Классический чизкейк Нью-Йорк на песочной основе. Плотная сливочная начинка из творожного сыра, тонкая основа из печенья. Сверху — свежие ягоды. Подаём охлаждённым. Нежный, сливочный, в меру сладкий. Вес 900 г, хватит на 8 порций.",
      price: 950,
      icon: "/images/cheesecake-NY.png",
      sales_count: 121,
      category: { categoryId: "4", name: "Сладкое", icon: "cake" },
      is_active: true,
      sort_order: 9,
    },
    {
      productId: "10",
      name: "Эклеры",
      description: "С заварным кремом",
      full_description:
        "Классические французские эклеры с заварным кремом. Мягкое тесто шу, нежный крем патисьер, шоколадная глазурь сверху. Готовим каждое утро небольшими партиями. Особенно вкусен охлаждённым. Отлично к кофе или как десерт. Размер 12 см.",
      price: 120,
      icon: "/images/eclairs.png",
      sales_count: 178,
      category: { categoryId: "4", name: "Сладкое", icon: "cake" },
      is_active: true,
      sort_order: 10,
    },
    {
      productId: "11",
      name: "Капучино",
      description: "С пышной пенкой",
      full_description:
        "Классический капучино на основе эспрессо и взбитого молока. Плотная молочная пенка, насыщенный кофейный вкус. Готовим из свежеобжаренных зёрен арабики. Подаём в стакане 300 мл. Идеален к круассану или как самостоятельный напиток.",
      price: 190,
      icon: "/images/cappuccino.png",
      sales_count: 245,
      category: { categoryId: "5", name: "Напитки", icon: "coffee" },
      is_active: true,
      sort_order: 11,
    },
    {
      productId: "12",
      name: "Чёрный чай Lipton",
      description: "Холодный, чёрный чай",
      full_description:
        "Холодный чёрный чай с лимоном можно взять с собой или пить дома. Он освежает и обладает лёгкой кислинкой. 500 мг",
      price: 120,
      icon: "/images/black-tea-lipton.png",
      sales_count: 140,
      category: { categoryId: "5", name: "Напитки", icon: "coffee" },
      is_active: true,
      sort_order: 12,
    },
  ];

  for (const prod of products) {
    await db.collection("products").doc(prod.productId).set(prod);
  }
  console.log("✅ Товары залиты (с полными описаниями)");

  const bakeries = [
    {
      bakeryId: "1",
      name: "Булка на Аэропорте",
      address: "Новосибирск, ул. Аэропорт, 1/1",
      phone: "+7 (383) 123-45-67",
      work_hours: "8:00 – 21:00",
      latitude: 55.081472,
      longitude: 82.90126,
      photo: "/images/bakery1.webp",
      is_active: true,
      sort_order: 1,
    },
    {
      bakeryId: "2",
      name: "Булка на Красном",
      address: "Новосибирск, Красный проспект, 72",
      phone: "+7 (383) 765-43-21",
      work_hours: "8:00 – 22:00",
      latitude: 55.044026,
      longitude: 82.917393,
      photo: "/images/bakery2.webp",
      is_active: true,
      sort_order: 2,
    },
  ];

  for (const bakery of bakeries) {
    await db.collection("bakery").doc(bakery.bakeryId).set(bakery);
  }
  console.log("✅ Пекарни залиты");

  console.log("🎉 Всё готово!");
  process.exit(0);
}

seed().catch(console.error);
