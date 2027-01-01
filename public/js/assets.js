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
    'trough_stage_0', 'trough_stage_1', 'trough_stage_2', 'trough_stage_3'
  ],
  fx: ['milk_0', 'milk_1', 'milk_2', 'milk_3', 'milk_4']
};

// تعريفات الأنيمشن لكل نوع: مشية، وقوف، شبعان، أكل
export const ANIM_DEFS = {
  cow: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 5, eat: 3 } },
  alpaca: { walk: [0, 1, 2, 3], idle: [4], happy: [5], eat: [6, 7], fps: { walk: 5, eat: 3 } }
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
