// مكتبة الأصول المرسومة (صور PNG مولّدة): تسجيل، تحميل مسبق، واستعلام
// يستخدمها الراسم لعرض الحيوانات والمباني كصور حقيقية مع بقاء الرسم المتجهي احتياطياً

export const SPRITE_PATHS = {
  animals: ['chicken', 'duck', 'rabbit', 'sheep', 'goat', 'cow', 'pig', 'alpaca'],
  buildings: ['coop', 'pond', 'hutch', 'sheepfold', 'goatshed', 'cowbarn', 'pigsty', 'trough',
    'lake', 'bakery', 'jamfactory', 'dairy', 'textilemill', 'greenhouse', 'gazebo', 'flowerarch', 'lamppost', 'bench',
    'beehive', 'doghouse', 'well', 'scarecrow', 'barn', 'windmill', 'fountain', 'flowers', 'fence', 'stonepath'],
  products: ['egg', 'milk', 'wool', 'honey', 'truffle'],
  // إطارات الأنيمشن الحقيقية (مشية/وقوف/شبعان/أكل) — قصّها من لوحات الحركة
  frames: [
    'cow_0', 'cow_1', 'cow_2', 'cow_3', 'cow_4', 'cow_5', 'cow_6', 'cow_7',
    'alpaca_0', 'alpaca_1', 'alpaca_2', 'alpaca_3', 'alpaca_4', 'alpaca_5', 'alpaca_6', 'alpaca_7',
    'alpaca_shorn_0', 'alpaca_shorn_1', 'alpaca_shorn_2', 'alpaca_shorn_3',
    'chicken_0', 'chicken_1', 'chicken_2', 'chicken_3', 'chicken_4', 'chicken_5', 'chicken_6', 'chicken_7',
    'duck_0', 'duck_1', 'duck_2', 'duck_3', 'duck_4', 'duck_5', 'duck_6', 'duck_7',
    'rabbit_0', 'rabbit_1', 'rabbit_2', 'rabbit_3', 'rabbit_4', 'rabbit_5', 'rabbit_6', 'rabbit_7',
    'sheep_0', 'sheep_1', 'sheep_2', 'sheep_3', 'sheep_4', 'sheep_5', 'sheep_6', 'sheep_7',
    'goat_0', 'goat_1', 'goat_2', 'goat_3', 'goat_4', 'goat_5', 'goat_6', 'goat_7',
    'pig_0', 'pig_1', 'pig_2', 'pig_3', 'pig_4', 'pig_5', 'pig_6', 'pig_7',
    'trough_stage_0', 'trough_stage_1', 'trough_stage_2', 'trough_stage_3'
  ],
  fx: ['milk_0', 'milk_1', 'milk_2', 'milk_3', 'milk_4']
};

// تعريفات الأنيمشن لكل نوع: مشية، وقوف، شبعان، أكل
export const ANIM_DEFS = {
  cow: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 5, eat: 3 } },
  alpaca: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 5, eat: 3 } },
  chicken: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 7, eat: 4 } },
  duck: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 6, eat: 3 } },
  rabbit: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 6, eat: 3 } },
  sheep: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 5, eat: 3 } },
  goat: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 6, eat: 3 } },
  pig: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 5, eat: 2.5 } }
};

// منتجات تشارك صورة منتج آخر (بيض البطة = البيضة، لبن الماعز = اللبن، الفرو = الصوف)
const PRODUCT_ALIASES = { duck_egg: 'egg', goat_milk: 'milk', fur: 'wool' };

const cache = { animals: {}, buildings: {}, products: {}, frames: {}, fx: {} };

// يُستدعى مرة عند الإقلاع؛ آمن داخل Node (بدون Image يُتجاهل)
export function loadSprites() {
  if (typeof Image === 'undefined') return cache;
  for (const [kind, list] of Object.entries(SPRITE_PATHS)) {
    for (const id of list) {
      if (cache[kind][id]) continue;
      const img = new Image();
      img.src = spritePath(kind, id);
      cache[kind][id] = img;
    }
  }
  return cache;
}

// يعيد الصورة إن كانت محمّلة فعلاً، وإلا null فيرسم الراسم المتجهي البديل
export function getSprite(kind, id) {
  const realId = kind === 'products' ? (PRODUCT_ALIASES[id] || id) : id;
  const img = cache[kind][realId];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export function spritePath(kind, id) {
  return `/assets/${kind}/${id}.png`;
}

// هل توجد صورة مولّدة لهذا النوع (تُستخدم في بطاقات المتجر قبل التحميل)
export function hasSpriteFile(kind, id) {
  const realId = kind === 'products' ? (PRODUCT_ALIASES[id] || id) : id;
  return (SPRITE_PATHS[kind] || []).includes(realId);
}

// وسم <img> للبطاقات مع سقوط تلقائي إلى الإيموجي عند غياب الصورة
export function spriteImgHTML(kind, id, icon, cls = 'card-icon') {
  if (!hasSpriteFile(kind, id)) return `<div class="${cls}">${icon}</div>`;
  const p = spritePath(kind, id);
  return `<div class="${cls} sprite"><img src="${p}" alt="${icon}" loading="lazy"
    onerror="this.style.display='none';this.nextElementSibling.style.display=''"><span style="display:none">${icon}</span></div>`;
}
