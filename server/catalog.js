// كتالوج اللعبة: المحاصيل، الحيوانات، المباني، الأدوات، المستويات
// تُستخدم نفس البيانات في الواجهة عبر /api/catalog

export const GRID_SIZE = 8;
export const TILE_SIZE = { w: 88, h: 44 };

export const CROPS = {
  wheat: {
    id: 'wheat', name: 'قمح', icon: '🌾', level: 1,
    seedPrice: 10, sellPrice: 22, xp: 8, growTime: 45, yield: 1,
    stages: 4, color: '#e8b93b', accent: '#f7dc6f', category: 'grain'
  },
  carrot: {
    id: 'carrot', name: 'جزر', icon: '🥕', level: 1,
    seedPrice: 18, sellPrice: 42, xp: 12, growTime: 70, yield: 1,
    stages: 4, color: '#ef7d22', accent: '#59b341', category: 'veg'
  },
  cabbage: {
    id: 'cabbage', name: 'ملفوف', icon: '🥬', level: 1,
    seedPrice: 26, sellPrice: 58, xp: 15, growTime: 95, yield: 1,
    stages: 4, color: '#7cc674', accent: '#3f9a44', category: 'veg'
  },
  tomato: {
    id: 'tomato', name: 'طماطم', icon: '🍅', level: 2,
    seedPrice: 40, sellPrice: 92, xp: 20, growTime: 130, yield: 2,
    stages: 5, color: '#e64539', accent: '#4ea63d', regrow: true, regrowTime: 55,
    category: 'veg'
  },
  corn: {
    id: 'corn', name: 'ذرة', icon: '🌽', level: 3,
    seedPrice: 55, sellPrice: 126, xp: 25, growTime: 165, yield: 2,
    stages: 5, color: '#f5c518', accent: '#62b043', category: 'grain'
  },
  strawberry: {
    id: 'strawberry', name: 'فراولة', icon: '🍓', level: 4,
    seedPrice: 80, sellPrice: 185, xp: 32, growTime: 200, yield: 2,
    stages: 5, color: '#e63956', accent: '#4ca64c', regrow: true, regrowTime: 85,
    category: 'fruit'
  },
  sunflower: {
    id: 'sunflower', name: 'عباد الشمس', icon: '🌻', level: 5,
    seedPrice: 95, sellPrice: 215, xp: 36, growTime: 230, yield: 1,
    stages: 5, color: '#f5b700', accent: '#6d4422', category: 'flower'
  },
  pumpkin: {
    id: 'pumpkin', name: 'يقطين', icon: '🎃', level: 6,
    seedPrice: 130, sellPrice: 295, xp: 45, growTime: 285, yield: 1,
    stages: 5, color: '#ef8324', accent: '#4f9c3d', category: 'veg'
  },
  eggplant: {
    id: 'eggplant', name: 'باذنجان', icon: '🍆', level: 7,
    seedPrice: 165, sellPrice: 375, xp: 52, growTime: 320, yield: 2,
    stages: 5, color: '#74368f', accent: '#4b9c40', category: 'veg'
  },
  watermelon: {
    id: 'watermelon', name: 'بطيخ', icon: '🍉', level: 8,
    seedPrice: 210, sellPrice: 480, xp: 60, growTime: 380, yield: 1,
    stages: 5, color: '#2c9c4a', accent: '#e84855', category: 'fruit'
  },
  grape: {
    id: 'grape', name: 'عنب', icon: '🍇', level: 10,
    seedPrice: 290, sellPrice: 660, xp: 78, growTime: 450, yield: 2,
    stages: 5, color: '#8c44b5', accent: '#4c9e42', regrow: true, regrowTime: 150,
    category: 'fruit'
  },
  apple: {
    id: 'apple', name: 'تفاح', icon: '🍎', level: 12,
    seedPrice: 380, sellPrice: 880, xp: 95, growTime: 540, yield: 3,
    stages: 5, color: '#df3838', accent: '#4b9c40', regrow: true, regrowTime: 180,
    category: 'fruit'
  }
};

export const ANIMALS = {
  chicken: {
    id: 'chicken', name: 'دجاجة', icon: '🐔', level: 1, price: 180,
    product: 'egg', productName: 'بيضة', productIcon: '🥚', productPrice: 34,
    productTime: 110, hungerRate: 0.9, feedCost: 12, xp: 18,
    sound: 'cluck', color: '#fff6e5', accent: '#e8533e'
  },
  duck: {
    id: 'duck', name: 'بطة', icon: '🦆', level: 2, price: 280,
    product: 'duck_egg', productName: 'بيض بطة', productIcon: '🥚', productPrice: 52,
    productTime: 140, hungerRate: 1.0, feedCost: 16, xp: 24,
    sound: 'quack', color: '#fff4c9', accent: '#f2a91d'
  },
  rabbit: {
    id: 'rabbit', name: 'أرنب', icon: '🐇', level: 3, price: 360,
    product: 'fur', productName: 'فرو الأرنب', productIcon: '🧶', productPrice: 68,
    productTime: 165, hungerRate: 0.85, feedCost: 18, xp: 30,
    sound: 'squeak', color: '#f3ece2', accent: '#e6a6b0'
  },
  sheep: {
    id: 'sheep', name: 'خروف', icon: '🐑', level: 5, price: 560,
    product: 'wool', productName: 'صوف', productIcon: '☁️', productPrice: 96,
    productTime: 210, hungerRate: 1.15, feedCost: 26, xp: 42,
    sound: 'baa', color: '#faf6ef', accent: '#d8cbb8', collectAction: 'shear'
  },
  goat: {
    id: 'goat', name: 'ماعز', icon: '🐐', level: 7, price: 750,
    product: 'goat_milk', productName: 'لبن الماعز', productIcon: '🥛', productPrice: 128,
    productTime: 230, hungerRate: 1.2, feedCost: 30, xp: 52,
    sound: 'baa', color: '#efe6d5', accent: '#9a8063', collectAction: 'milk'
  },
  cow: {
    id: 'cow', name: 'بقرة', icon: '🐄', level: 8, price: 980,
    product: 'milk', productName: 'لبن', productIcon: '🥛', productPrice: 165,
    productTime: 260, hungerRate: 1.35, feedCost: 38, xp: 64,
    sound: 'moo', color: '#fbf8f1', accent: '#3c322d', collectAction: 'milk'
  },
  pig: {
    id: 'pig', name: 'خنزير', icon: '🐖', level: 10, price: 1250,
    product: 'truffle', productName: 'كمأة', productIcon: '🍄', productPrice: 240,
    productTime: 310, hungerRate: 1.5, feedCost: 45, xp: 80,
    sound: 'oink', color: '#f4a9b3', accent: '#d97d8c'
  },
  alpaca: {
    id: 'alpaca', name: 'ألبكة صوفية', icon: '🦙', level: 12, price: 2200,
    product: 'alpaca_wool', productName: 'صوف الألبكة', productIcon: '🧶', productPrice: 420,
    productTime: 340, hungerRate: 1.2, feedCost: 55, xp: 110, collectAction: 'shear',
    sound: 'baa', color: '#f3ece2', accent: '#e6a6b0',
    desc: 'ألبكة فخمة بجلبة صوف كثيفة؛ تُجَزّ صوفها الفاخر وتنموه من جديد.'
  }
};

export const BUILDINGS = {
  beehive: {
    id: 'beehive', name: 'خلية نحل', icon: '🐝', level: 2, price: 320,
    product: 'honey', productName: 'عسل', productIcon: '🍯', productPrice: 110,
    productTime: 190, xp: 35, bonus: 'pollination', category: 'utility',
    desc: 'النحل يتطاير فوق الزرع فيلّقح المحاصيل ويسرّع نموها ويزيد إنتاجها، وينتج عسلاً.'
  },
  doghouse: {
    id: 'doghouse', name: 'بيت الكلب الحراس', icon: '🐕', level: 3, price: 420,
    xp: 40, bonus: 'guard', category: 'utility', desc: 'كلب حراسة يجوب المزرعة ويمنع اللصوص من سرقة محاصيلك.'
  },
  well: {
    id: 'well', name: 'بئر ماء', icon: '🪣', level: 1, price: 240,
    xp: 25, bonus: 'water', category: 'utility', desc: 'يسقي المحاصيل المجاورة تلقائياً كل فترة.'
  },
  scarecrow: {
    id: 'scarecrow', name: 'فزّاعة', icon: '🌾', level: 1, price: 160,
    xp: 18, bonus: 'pest_guard', category: 'utility', desc: 'تقلّل احتمال ظهور الحشرات في الأرض المجاورة.'
  },
  barn: {
    id: 'barn', name: 'الحظيرة', icon: '🏠', level: 1, price: 500,
    xp: 50, bonus: 'storage', category: 'utility', desc: 'تزيد سعة المخزن وتُظهر مزرعتك بشكل أجمل.'
  },
  windmill: {
    id: 'windmill', name: 'طاحونة هوائية', icon: '🌬️', level: 7, price: 900,
    xp: 75, bonus: 'decor', category: 'decor', desc: 'تُدير الأرياح وتضيف لمسة جمال وخبرة للمزرعة.'
  },
  fountain: {
    id: 'fountain', name: 'نافورة', icon: '⛲', level: 10, price: 1400,
    xp: 110, bonus: 'beauty', category: 'decor', desc: 'جمال يرفع قيمة مزرعتك في لوحة المتصدرين.'
  },
  flowers: {
    id: 'flowers', name: 'حوض زهور', icon: '🌷', level: 1, price: 90,
    xp: 10, bonus: 'bees', category: 'decor', desc: 'يجذب النحل ويزيد إنتاج الخلايا القريبة.'
  },
  fence: {
    id: 'fence', name: 'سياج خشبي', icon: '🪵', level: 1, price: 35,
    xp: 3, bonus: 'decor', category: 'decor', desc: 'يزيّن حدود مزرعتك ويُبرز تصميمها.'
  },
  // مباني/مساكن كل حيوان + معلف الحيوانات
  coop: {
    id: 'coop', name: 'حظيرة الدجاج', icon: '🐔', level: 1, price: 280,
    xp: 30, bonus: 'housing', category: 'housing', desc: 'منزل خشبي للدجاج بسقف أحمر ومنصة صعود؛ يجعل مزرعتك تبدو حقيقية.'
  },
  pond: {
    id: 'pond', name: 'بحيرة البط', icon: '🦆', level: 1, price: 260,
    xp: 28, bonus: 'housing', category: 'housing', desc: 'بحيرة صغيرة بحدائق خشبية وقصب أخضر تسبح فيها البطات.'
  },
  hutch: {
    id: 'hutch', name: 'بيت الأرانب', icon: '🐇', level: 3, price: 380,
    xp: 36, bonus: 'housing', category: 'housing', desc: 'قفص طابقين بشبك سلكي ومنحدر، مخصص لتجوّل الأرانب.'
  },
  sheepfold: {
    id: 'sheepfold', name: 'زريبة الخروف', icon: '🐑', level: 5, price: 520,
    xp: 45, bonus: 'housing', category: 'housing', desc: 'مأوى بسقف قش وأسوار جانبية تحتمي فيه الخرفان.'
  },
  goatshed: {
    id: 'goatshed', name: 'مسكن الماعز', icon: '🐐', level: 7, price: 640,
    xp: 55, bonus: 'housing', category: 'housing', desc: 'بيت خشبي بسقف بني وكومة قش وأسيجة صغيرة للماعز.'
  },
  cowbarn: {
    id: 'cowbarn', name: 'حظيرة البقر الكبيرة', icon: '🐄', level: 8, price: 760,
    xp: 65, bonus: 'housing', category: 'housing', desc: 'حظيرة حمراء كلاسيكية بأبواب مزدوجة وبرج قش للبقرة.'
  },
  pigsty: {
    id: 'pigsty', name: 'حدينة الخنازير', icon: '🐖', level: 10, price: 880,
    xp: 75, bonus: 'housing', category: 'housing', desc: 'حظارة خشبية بسقف وحوض طين صغير يستمتع فيه الخنزير.'
  },
  trough: {
    id: 'trough', name: 'معلف الحيوانات', icon: '🥣', level: 1, price: 120,
    xp: 15, bonus: 'feed_store', category: 'utility', desc: 'معلّف خشبي مليء بالحبوب الذهبية يتجمع حوله كل حيوانات المزرعة.'
  },
  // ===== مصانع التحويل (بونص سعر البيع للمنتجات المطبوخة) =====
  bakery: {
    id: 'bakery', name: 'مخبز القرية', icon: '🥖', level: 6, price: 2200,
    xp: 120, bonus: 'factory', category: 'factory',
    factoryBonus: { priceBonus: { bread: 0.3, applepie: 0.3 } },
    desc: 'فرن حجري كبير يرفع سعر بيع الخبز والفطائر 30% في السوق.'
  },
  jamfactory: {
    id: 'jamfactory', name: 'مصنع المربى', icon: '🍯', level: 7, price: 2400,
    xp: 130, bonus: 'factory', category: 'factory',
    factoryBonus: { priceBonus: { jam: 0.3, juice: 0.25 } },
    desc: 'تجهيزات تعليب حديثة ترفع سعر المربى 30% والعصير 25%.'
  },
  dairy: {
    id: 'dairy', name: 'مصنع الألبان', icon: '🧀', level: 8, price: 2800,
    xp: 150, bonus: 'factory', category: 'factory',
    factoryBonus: { priceBonus: { cheese: 0.35 } },
    desc: 'غرف تبريد ومعدات حلب ترفع سعر الجبن 35%.'
  },
  textilemill: {
    id: 'textilemill', name: 'مصنع النسيج', icon: '🧵', level: 9, price: 3200,
    xp: 170, bonus: 'factory', category: 'factory',
    factoryBonus: { priceBonus: { woolscarf: 0.35 } },
    desc: 'مغزل ونول يرفعان سعر الوشاح الصوفي 35%.'
  },
  greenhouse: {
    id: 'greenhouse', name: 'مشتل زجاجي', icon: '🏡', level: 6, price: 2600,
    xp: 140, bonus: 'factory', category: 'factory',
    factoryBonus: { growthBonus: 0.12 },
    desc: 'بيت زجاجي يسرّع نمو كل محاصيل المزرعة 12% طوال الوقت.'
  },
  // ===== بحيرات ومنشآت مائية =====
  lake: {
    id: 'lake', name: 'البحيرة الكبرى', icon: '🌊', level: 4, price: 1600,
    xp: 110, bonus: 'beauty', category: 'decor',
    desc: 'بحيرة واسعة بجسر خشبي ونافورة مائية تصبح جوهرة المزرعة.'
  },
  // ===== ديكورات المتجر =====
  gazebo: {
    id: 'gazebo', name: 'شرفة الحديقة', icon: '⛱️', level: 5, price: 700,
    xp: 60, bonus: 'beauty', category: 'decor',
    desc: 'شرفة مثمنة أنيقة يجلس فيها الأصدقاء عند زيارتهم.'
  },
  flowerarch: {
    id: 'flowerarch', name: 'قوس الزهور', icon: '🌸', level: 3, price: 450,
    xp: 40, bonus: 'beauty', category: 'decor',
    desc: 'قوس رائع مليء بالورود يزيين مدخل مزرعتك.'
  },
  lamppost: {
    id: 'lamppost', name: 'عمود الإنارة', icon: '🏮', level: 4, price: 300,
    xp: 30, bonus: 'light', category: 'decor',
    desc: 'منارة قديمة تضيء المزرعة ليلاً بتوهج دافئ.'
  },
  bench: {
    id: 'bench', name: 'مقعد الحديقة', icon: '🪑', level: 2, price: 180,
    xp: 20, bonus: 'decor', category: 'decor',
    desc: 'مقعد خشبي هادئ بين الحقول لراحة المزارع.'
  },
  stonepath: {
    id: 'stonepath', name: 'ممر حجري', icon: '🪨', level: 2, price: 120,
    xp: 15, bonus: 'decor', category: 'decor',
    desc: 'بلاطات حجرية مرتبة تربط أرجاء المزرعة بجمال.'
  }
};

export const TOOLS = {
  hoe: { id: 'hoe', name: 'المعول', icon: '⛏️', desc: 'حرث الأرض تمهيداً للزراعة', price: 0 },
  water: { id: 'water', name: 'مرشة الماء', icon: '💧', desc: 'سقي المحاصيل لتسريع النمو', price: 0 },
  seed: { id: 'seed', name: 'البذور', icon: '🌱', desc: 'زراعة البذور في الأرض المحروثة', price: 0 },
  fertilizer: { id: 'fertilizer', name: 'سماد سريع', icon: '✨', desc: 'يسرّع نمو المحصول مرحلة كاملة', price: 35 },
  pesticide: { id: 'pesticide', name: 'مبيد حشري', icon: '🧪', desc: 'يقضي على الحشرات ويعالج الأمراض', price: 25 },
  hand: { id: 'hand', name: 'اليد / الجمع', icon: '🧺', desc: 'حصاد المحاصيل، جمع المنتجات، إزالة الأعشاب', price: 0 },
  feed: { id: 'feed', name: 'العلف', icon: '🌾', desc: 'إطعام الحيوانات الجائعة', price: 15 },
  build: { id: 'build', name: 'البناء', icon: '🔨', desc: 'وضع المباني والديكورات', price: 0 }
};

export const LEVELS = [
  { level: 1, xp: 0, plots: 12, title: 'مزارع مبتدئ' },
  { level: 2, xp: 120, plots: 16, title: 'فلاح نشيط' },
  { level: 3, xp: 320, plots: 20, title: 'مربي دجاج' },
  { level: 4, xp: 620, plots: 25, title: 'صانع عسل' },
  { level: 5, xp: 1050, plots: 30, title: 'مزارع محترف' },
  { level: 6, xp: 1650, plots: 36, title: 'راعي الخروف' },
  { level: 7, xp: 2450, plots: 42, title: 'سيد الحقول' },
  { level: 8, xp: 3500, plots: 48, title: 'مربي الماعز' },
  { level: 9, xp: 4900, plots: 54, title: 'صاحب الألبان' },
  { level: 10, xp: 6700, plots: 60, title: 'ملك المزرعة' },
  { level: 11, xp: 9000, plots: 64, title: 'خبير التراث' },
  { level: 12, xp: 12000, plots: 64, title: 'أسطورة المزرعة' }
];

export const MAX_LEVEL = LEVELS[LEVELS.length - 1].level;

export function levelForXp(xp) {
  let current = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.xp) current = l;
  const next = LEVELS[current.level] || null;
  const span = next ? next.xp - current.xp : 1;
  return {
    level: current.level,
    title: current.title,
    unlockedPlots: current.plots,
    progress: next ? Math.min(1, (xp - current.xp) / span) : 1,
    nextXp: next ? next.xp : null,
    xpNeeded: next ? next.xp - xp : 0
  };
}

export const QUESTS = [
  { id: 'q1', name: 'أول حصاد', desc: 'احصد 3 محاصيل من أرضك', target: 3, stat: 'harvests', rewardCoins: 120, rewardXp: 60 },
  { id: 'q2', name: 'ريّ الحقول', desc: 'اسقِ 5 أقطار أرض', target: 5, stat: 'waters', rewardCoins: 100, rewardXp: 50 },
  { id: 'q3', name: 'رفيق المزرعة', desc: 'اشترِ حيواناً واحداً', target: 1, stat: 'animalsBought', rewardCoins: 180, rewardXp: 80 },
  { id: 'q4', name: 'أجنحة النحل', desc: 'ابنِ خلية نحل', target: 1, stat: 'beehivesBuilt', rewardCoins: 220, rewardXp: 100 },
  { id: 'q5', name: 'جار طيب', desc: 'ساعد جاراً أو اسرق من مزرعته 3 مرات', target: 3, stat: 'visits', rewardCoins: 260, rewardXp: 120 },
  { id: 'q6', name: 'حصاد الوفرة', desc: 'احصد 25 محصولاً', target: 25, stat: 'harvests', rewardCoins: 500, rewardXp: 220 }
];

// وصفات المطبخ: تحويل المحاصيل ومنتجات الحيوانات إلى سلع فاخرة
export const RECIPES = {
  bread: {
    id: 'bread', name: 'خبز القمح الطازج', icon: '🍞', level: 1, time: 55,
    ingredients: { wheat: 3 }, sellPrice: 75, xp: 14,
    desc: '3 حزم قمح → خبز ساخن يُباع بسعر أعلى'
  },
  fodder: {
    id: 'fodder', name: 'علف مركّز', icon: '🌾', level: 1, time: 40,
    ingredients: { wheat: 2, carrot: 1 }, output: { feed: 3 }, sellPrice: 0, xp: 10,
    desc: 'يُنتج 3 أحزمة علف لحيواناتك'
  },
  compost: {
    id: 'compost', name: 'سماد طبيعي', icon: '✨', level: 2, time: 45,
    ingredients: { carrot: 2, cabbage: 1 }, output: { fertilizer: 3 }, sellPrice: 0, xp: 12,
    desc: 'يُنتج 3 عبوات سماد سريع'
  },
  honeycake: {
    id: 'honeycake', name: 'كعكة العسل', icon: '🍰', level: 2, time: 90,
    ingredients: { honey: 1, wheat: 2, egg: 1 }, sellPrice: 340, xp: 30,
    desc: 'عسل + قمح + بيضة من مزرعتك'
  },
  jam: {
    id: 'jam', name: 'مربى الفراولة', icon: '🍓', level: 3, time: 100,
    ingredients: { strawberry: 2, honey: 1 }, sellPrice: 420, xp: 36,
    desc: 'فراولة طازجة مع العسل'
  },
  cheese: {
    id: 'cheese', name: 'جبن البقر', icon: '🧀', level: 4, time: 120,
    ingredients: { milk: 2 }, sellPrice: 460, xp: 40,
    desc: 'لبن طازج يُحوّل إلى جبن فاخر'
  },
  juice: {
    id: 'juice', name: 'عصير البطيخ', icon: '🍹', level: 5, time: 110,
    ingredients: { watermelon: 1, honey: 1 }, sellPrice: 560, xp: 45,
    desc: 'بطيخ وعسل لمشروب الصيف'
  },
  woolscarf: {
    id: 'woolscarf', name: 'وشاح الصوف', icon: '🧣', level: 6, time: 150,
    ingredients: { wool: 2 }, sellPrice: 690, xp: 55,
    desc: 'صوف الخروف يُنسج إلى وشاح دافئ'
  },
  applepie: {
    id: 'applepie', name: 'فطيرة التفاح', icon: '🥧', level: 8, time: 180,
    ingredients: { apple: 2, wheat: 2, egg: 1 }, sellPrice: 1450, xp: 90,
    desc: 'تفاح مزرعتك مع عجينة طازجة'
  }
};

// هدايا يمكن إرسالها للأصدقاء
export const GIFTS = {
  wheat_seeds: { id: 'wheat_seeds', name: 'بذور قمح', icon: '🌱', price: 30, give: { seeds: { wheat: 3 } } },
  carrot_seeds: { id: 'carrot_seeds', name: 'بذور جزر', icon: '🥕', price: 55, give: { seeds: { carrot: 3 } } },
  fertilizer: { id: 'fertilizer', name: 'سماد سريع', icon: '✨', price: 35, give: { inventory: { fertilizer: 2 } } },
  feed: { id: 'feed', name: 'علف للحيوانات', icon: '🌾', price: 30, give: { inventory: { feed: 3 } } },
  flowers: { id: 'flowers', name: 'باقة زهور', icon: '💐', price: 45, give: { inventory: { bouquet: 1 }, coins: 0 } },
  honey: { id: 'honey', name: 'برطمان عسل', icon: '🍯', price: 120, give: { inventory: { honey: 1 } } },
  egg: { id: 'egg', name: 'بيضة طازجة', icon: '🥚', price: 40, give: { inventory: { egg: 2 } } }
};

export const WEATHER = {
  sunny: { id: 'sunny', name: 'مشمس', icon: '☀️', growthMult: 1, hungerMult: 1 },
  rainy: { id: 'rainy', name: 'ممطر', icon: '🌧️', growthMult: 1.35, hungerMult: 0.9 },
  cloudy: { id: 'cloudy', name: 'غائم', icon: '⛅', growthMult: 1.1, hungerMult: 1 },
  heat: { id: 'heat', name: 'حار وجاف', icon: '🌤️', growthMult: 0.85, hungerMult: 1.25 }
};

export const BOT_NAMES = [
  'أبو خالد', 'أم يوسف', 'الفلاح حسن', 'مريم', 'سيد المزرعة', 'نور الهدى',
  'عمّار', 'زينب', 'أحمد الشامي', 'سارة', 'عبد الرحمن', 'ليلى', 'capital farm', 'البركة'
];
