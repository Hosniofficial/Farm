import {
  GRID_SIZE, CROPS, ANIMALS, BUILDINGS, TOOLS, LEVELS, MAX_LEVEL,
  QUESTS, WEATHER, BOT_NAMES, RECIPES, GIFTS, levelForXp
} from './catalog.js';
import { newId } from './db.js';

export const TILE_COUNT = GRID_SIZE * GRID_SIZE;

// ترتيب فتح القطع: من المنتصف للخارج بشكل متماثل
export const UNLOCK_ORDER = Array.from({ length: TILE_COUNT }, (_, i) => i).sort((a, b) => {
  const ac = a % GRID_SIZE, ar = Math.floor(a / GRID_SIZE);
  const bc = b % GRID_SIZE, br = Math.floor(b / GRID_SIZE);
  const da = Math.hypot(ac - 3.5, ar - 3.5), db = Math.hypot(bc - 3.5, br - 3.5);
  return da - db || a - b;
});
export const UNLOCK_RANK = new Map(UNLOCK_ORDER.map((tile, idx) => [tile, idx]));

export const SELL_PRICES = {};
for (const c of Object.values(CROPS)) SELL_PRICES[c.id] = c.sellPrice;
for (const a of Object.values(ANIMALS)) SELL_PRICES[a.product] = a.productPrice;
for (const b of Object.values(BUILDINGS)) if (b.product) SELL_PRICES[b.product] = b.productPrice;
for (const r of Object.values(RECIPES)) if (r.sellPrice) SELL_PRICES[r.id] = r.sellPrice;
SELL_PRICES.bouquet = 60;

// أسماء عربية للعناصر تظهر في رسائل الوصفات والإشعارات
const ITEM_LABELS = { feed: '🌾 علف', fertilizer: '✨ سماد', bouquet: '💐 باقة زهور' };
for (const c of Object.values(CROPS)) ITEM_LABELS[c.id] = `${c.icon} ${c.name}`;
for (const a of Object.values(ANIMALS)) if (a.product) ITEM_LABELS[a.product] = `${a.productIcon} ${a.productName}`;
for (const b of Object.values(BUILDINGS)) if (b.product) ITEM_LABELS[b.product] = `${b.productIcon} ${b.productName}`;
for (const r of Object.values(RECIPES)) ITEM_LABELS[r.id] = `${r.icon} ${r.name}`;

export function createPlayer(name, { bot = false } = {}) {
  const now = Date.now();
  const p = {
    id: newId(bot ? 'bot' : 'p'),
    name: String(name || 'مزارع').trim().slice(0, 22),
    bot,
    createdAt: now,
    lastSeen: now,
    coins: 500,
    xp: 0,
    level: 1,
    energy: 30,
    maxEnergy: 30,
    inventory: {},
    seeds: { wheat: 5, carrot: 3 },
    tiles: new Array(TILE_COUNT).fill(null),
    animals: [],
    buildings: [],
    quests: {},
    stats: {
      harvests: 0, waters: 0, plants: 0, till: 0, animalsBought: 0,
      beehivesBuilt: 0, visits: 0, steals: 0, helped: 0, coinsEarned: 0,
      stolenFrom: 0, collected: 0, feeds: 0, unlocks: 0
    },
    friends: [],
    notifications: [],
    mail: [],
    crafts: [],
    visitLog: [],
    stolen: {},
    tutorial: { step: 0 }
  };
  // بداية فارغة تماماً كما يريد اللاعب: توجيهات اللعبة تبني المزرعة خطوة بخطوة
  p.inventory.feed = 0;
  p.notifications.push({ id: newId('n'), text: '🌻 أهلاً بك في أرضك الجديدة! اتبع لوحة التوجيهات: احرث، ازرع، اسقِ، احصد، ثم اشترِ أول حيوان', at: now });
  return p;
}

// ترحيل اللاعبين المحفوظين من إصدارات أقدم: ضمان وجود كل الحقول الجديدة
export function normalizePlayer(p) {
  if (!p) return p;
  p.inventory = p.inventory || {};
  p.seeds = p.seeds || {};
  p.tiles = Array.isArray(p.tiles) ? p.tiles : new Array(TILE_COUNT).fill(null);
  p.animals = p.animals || [];
  p.buildings = p.buildings || [];
  p.quests = p.quests || {};
  p.friends = p.friends || [];
  p.notifications = p.notifications || [];
  p.mail = p.mail || [];
  p.crafts = p.crafts || [];
  p.visitLog = p.visitLog || [];
  p.stolen = p.stolen || {};
  p.tutorial = p.tutorial || { step: 0 };
  p.stats = Object.assign({
    harvests: 0, waters: 0, plants: 0, till: 0, animalsBought: 0,
    beehivesBuilt: 0, visits: 0, steals: 0, helped: 0, coinsEarned: 0,
    stolenFrom: 0, collected: 0, giftsSent: 0, craftsDone: 0, feeds: 0, unlocks: 0
  }, p.stats || {});
  return p;
}

function rand(min, max) { return min + Math.random() * (max - min); }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function pick(arr) { return arr[randInt(0, arr.length - 1)]; }

// ===== خطوات التوجيه (Tutorial) — تُقيَّم بعد كل إجراء =====
export const TUTORIAL_MAX_STEP = 10;
export function tutorialStepFor(p) {
  const s = p.stats || {};
  let step = 0;
  if (s.till >= 1) step = 1;
  if (step >= 1 && s.plants >= 1) step = 2;
  if (step >= 2 && s.waters >= 1) step = 3;
  if (step >= 3 && s.harvests >= 1) step = 4;
  if (step >= 4 && s.animalsBought >= 1) step = 5;
  if (step >= 5 && s.feeds >= 1) step = 6;
  if (step >= 6 && s.collected >= 1) step = 7;
  if (step >= 7 && p.buildings.length >= 1) step = 8;
  if (step >= 8 && s.unlocks >= 1) step = 9;
  if (step >= 9 && s.craftsDone >= 1) step = TUTORIAL_MAX_STEP;
  return step;
}
function updateTutorial(p, result) {
  if (!p.tutorial) p.tutorial = { step: 0 };
  const before = p.tutorial.step;
  const now2 = tutorialStepFor(p);
  if (now2 > before) {
    p.tutorial.step = now2;
    result.tutorial = { step: now2, max: TUTORIAL_MAX_STEP, advanced: true };
    if (now2 === TUTORIAL_MAX_STEP && before < TUTORIAL_MAX_STEP) {
      notify(p, '🎓 أكملت كل التوجيهات! مزرعتك بين يديك الآن — وسّع، ابنِ، صمّم كما تشاء');
    }
  } else {
    result.tutorial = { step: before, max: TUTORIAL_MAX_STEP, advanced: false };
  }
}

// إنشاء مزارع وهمية حتى تكون لوحة المتصدرين والمزارع المجاورة ممتلئة من البداية
export function seedBots(world) {
  const xpTargets = [0, 90, 260, 480, 780, 1200, 1850, 2700, 3800, 5200, 7200, 9800, 13200, 410];
  BOT_NAMES.forEach((name, i) => {
    const p = createPlayer(name, { bot: true });
    const xp = xpTargets[i % xpTargets.length];
    p.xp = xp;
    p.level = levelForXp(xp).level;
    p.coins = 400 + xp * 2 + randInt(0, 900);
    p.energy = p.maxEnergy = 30 + p.level * 5;
    const unlocked = levelForXp(xp).unlockedPlots;
    const availableCrops = Object.values(CROPS).filter(c => c.level <= p.level);
    const numCrops = Math.min(unlocked - 4, Math.floor(unlocked * 0.7));
    for (let k = 0; k < numCrops; k++) {
      const tile = UNLOCK_ORDER[k];
      const crop = pick(availableCrops);
      const progress = rand(0.1, 1.05) * crop.growTime;
      p.tiles[tile] = {
        kind: 'crop', crop: crop.id,
        progress: Math.min(progress, crop.growTime * 1.05),
        wateredUntil: Date.now() + randInt(-100, 60000),
        weed: Math.random() < 0.08,
        pest: Math.random() < 0.06,
        plantedAt: Date.now() - Math.floor(progress * 1000)
      };
    }
    const availableAnimals = Object.values(ANIMALS).filter(a => a.level <= p.level);
    if (availableAnimals.length && p.level >= 2) {
      const count = Math.min(3, 1 + Math.floor(p.level / 3));
      for (let k = 0; k < count; k++) {
        const tile = UNLOCK_ORDER[numCrops + k];
        const a = pick(availableAnimals);
        p.tiles[tile] = { kind: 'animal', animalId: null };
        p.animals.push({
          id: newId('a'), type: a.id, tile,
          hunger: rand(40, 100), productProgress: rand(0, a.productTime),
          productReady: Math.random() < 0.35,
          state: 'idle', lastActionAt: Date.now(), bornAt: Date.now()
        });
        p.tiles[tile].animalId = p.animals[p.animals.length - 1].id;
      }
    }
    const availableBuildings = Object.values(BUILDINGS).filter(b => b.level <= p.level);
    if (availableBuildings.length) {
      const count = Math.min(4, 1 + Math.floor(p.level / 3));
      for (let k = 0; k < count; k++) {
        const tile = UNLOCK_ORDER[numCrops + 4 + k];
        if (tile === undefined || p.tiles[tile]) continue;
        const b = pick(availableBuildings);
        p.tiles[tile] = { kind: 'building', buildingId: b.id, instanceId: newId('b') };
        p.buildings.push({
          id: p.tiles[tile].instanceId, type: b.id, tile,
          productProgress: rand(0, b.productTime || 100),
          productReady: false, builtAt: Date.now()
        });
      }
    }
    p.stats.harvests = Math.floor(xp / 12);
    world.players[p.id] = p;
  });
}

export function isTileUnlocked(p, tile) {
  return UNLOCK_RANK.get(tile) < levelForXp(p.xp).unlockedPlots;
}

export function plotUnlockCost(p, tile) {
  const rank = UNLOCK_RANK.get(tile);
  const free = levelForXp(p.xp).unlockedPlots;
  const step = rank - free + 1;
  // تكلفة توسعة متدرجة تصعد مع كل مرحلة: 55 ثم 85 بعد 20 قطعة ثم 120 بعد 32
  const unit = step > 32 ? 120 : step > 20 ? 85 : 55;
  return Math.floor(80 + Math.max(0, step) * unit + Math.max(0, step - 12) * 25);
}

function nearbyType(p, tile, type, radius = 3) {
  const c = tile % GRID_SIZE, r = Math.floor(tile / GRID_SIZE);
  return p.buildings.some(b => {
    if (b.type !== type) return false;
    const bc = b.tile % GRID_SIZE, br = Math.floor(b.tile / GRID_SIZE);
    return Math.hypot(bc - c, br - r) <= radius;
  });
}

function addXp(p, amount, world) {
  const oldLevel = p.level;
  p.xp += amount;
  const info = levelForXp(p.xp);
  p.level = info.level;
  p.maxEnergy = 30 + p.level * 5;
  if (p.level > oldLevel) {
    p.energy = p.maxEnergy;
    p.coins += 150 * (p.level - oldLevel);
    p.notifications.unshift({
      id: newId('n'), text: `🎉 مستوى جديد! وصلت للمستوى ${p.level} (${info.title}) وحصلت على ${150 * (p.level - oldLevel)} عملة`,
      at: Date.now()
    });
    pushQuestProgress(p, 'level', p.level - oldLevel);
    world.dirtyLeaderboard = true;
    return true; // leveled up
  }
  return false;
}

function pushQuestProgress(p, stat, amount = 1) {
  for (const q of QUESTS) {
    if (q.stat !== stat) continue;
    const state = p.quests[q.id] || { progress: 0, claimed: false };
    if (state.claimed) continue;
    state.progress = Math.min(q.target, state.progress + amount);
    p.quests[q.id] = state;
  }
}

function notify(p, text) {
  p.notifications.unshift({ id: newId('n'), text, at: Date.now() });
  p.notifications = p.notifications.slice(0, 20);
}

// تحديث دوري لكل المزارع (النمو، الجوع، الإنتاج، الطقس، الطاقة)
export function tickWorld(world, dtSeconds) {
  const now = Date.now();
  // ساعة اللعبة: ساعة حقيقية = ساعة لعبة، تبدأ من 9 صباحاً
  world.gameMinutes = ((now - world.startedAt) / 1000) * 1.0 + 9 * 60;
  world.hour = (world.gameMinutes / 60) % 24;

  if (now > world.nextWeatherAt) {
    const keys = Object.keys(WEATHER);
    world.weather = pick(keys);
    world.nextWeatherAt = now + randInt(150, 330) * 1000;
    world.weatherChangedAt = now;
  }

  const w = WEATHER[world.weather] || WEATHER.sunny;

  for (const p of Object.values(world.players)) {
    normalizePlayer(p);
    if (!p.bot && now - p.lastSeen > 1000 * 60 * 60 * 12) continue; // تجميد اللاعبين غير النشطين لفترة طويلة
    p.energy = Math.min(p.maxEnergy, p.energy + dtSeconds / 25);

    // نمو المحاصيل
    for (const t of p.tiles) {
      if (!t || t.kind !== 'crop') continue;
      const crop = CROPS[t.crop];
      if (!crop) continue;
      if (t.withered) continue;
      if (t.pest || t.drought) continue;
      const watered = (t.wateredUntil || 0) > now;
      const fertilized = (t.fertilizedUntil || 0) > now;
      let mult = w.growthMult;
      if (watered) mult *= 1.55;
      if (fertilized) mult *= 3.0;
      const bees = nearbyType(p, p.tiles.indexOf(t), 'beehive', 3);
      if (bees) mult *= 1 + Math.min(0.6, 0.15 * p.buildings.filter(b => b.type === 'beehive').length);
      // المشتل الزجاجي يسرّع نمو كل المحاصيل
      const gh = p.buildings.find(b => b.type === 'greenhouse');
      if (gh) mult *= 1 + (BUILDINGS.greenhouse.factoryBonus?.growthBonus || 0);
      // النمو أبطأ قليلاً للاعبين الوهميين حتى لا يتجاوزوا الجميع بسرعة
      if (p.bot) mult *= 0.75;
      t.progress = Math.min(crop.growTime * 1.02, (t.progress || 0) + dtSeconds * mult);
      if (t.progress >= crop.growTime) {
        if (!t.readySince) t.readySince = now;
        // الذبول بعد مدة طويلة من النضج دون حصاد (30 دقيقة على الأقل)
        if (now - t.readySince > Math.max(1800000, crop.growTime * 4000)) t.withered = true;
      }
      if (t.wateredUntil && t.wateredUntil < now && !t.drought && Math.random() < 0.0006 * dtSeconds * w.hungerMult) {
        // جفاف خفيف في الأرض غير المسقية
        t.drought = true;
      }
      if (!t.pest && !t.weed && Math.random() < 0.00035 * dtSeconds * (nearbyType(p, p.tiles.indexOf(t), 'scarecrow', 2) ? 0.3 : 1)) {
        t.pest = true;
      }
    }

    // البئر يسقي تلقائياً، والخلايا تنتج العسل
    for (const b of p.buildings) {
      if (b.type === 'well' && Math.floor((now + b.builtAt) / 30000) !== Math.floor((now - dtSeconds * 1000 + b.builtAt) / 30000)) {
        p.tiles.forEach((t, idx) => {
          if (t && t.kind === 'crop' && Math.hypot((idx % GRID_SIZE) - (b.tile % GRID_SIZE), Math.floor(idx / GRID_SIZE) - Math.floor(b.tile / GRID_SIZE)) <= 2) {
            t.wateredUntil = now + 60000;
            t.drought = false;
          }
        });
      }
      const def = BUILDINGS[b.type];
      if (def && def.product) {
        const flowerBoost = nearbyType(p, b.tile, 'flowers', 3) ? 1.25 : 1;
        b.productProgress = (b.productProgress || 0) + dtSeconds * flowerBoost * w.growthMult;
        if (b.productProgress >= def.productTime) b.productReady = true;
      }
    }

    // الحيوانات: الجوع، الأكل، الشبع، الإنتاج
    for (const a of p.animals) {
      const def = ANIMALS[a.type];
      if (!def) continue;
      a.hunger = Math.max(0, (a.hunger ?? 100) - def.hungerRate * 0.08 * w.hungerMult * dtSeconds * (p.bot ? 0.7 : 1));
      if (a.hunger < 35) {
        a.state = 'hungry';
      } else if (a.state === 'hungry') {
        a.state = 'idle';
      }
      if (a.state === 'eating' && now - (a.lastActionAt || 0) > 12000) {
        a.state = 'happy';
        a.lastActionAt = now;
      } else if (a.state === 'happy' && now - (a.lastActionAt || 0) > 25000) {
        a.state = 'idle';
      }
      if (a.hunger >= 40 && !a.productReady) {
        a.productProgress = (a.productProgress || 0) + dtSeconds * (a.hunger > 70 ? 1.15 : 0.75);
        if (a.productProgress >= def.productTime) {
          a.productReady = true;
          a.state = 'producing';
          notify(p, `${def.icon} ${def.name} جاهز للجمع: ${def.productName} ${def.productIcon}`);
        }
      }
    }

    // تحضير وصفات المطبخ
    for (const c of p.crafts) {
      if (c.status === 'cooking') {
        c.progress = (c.progress || 0) + dtSeconds;
        if (c.progress >= c.time) {
          c.status = 'ready';
          const def = RECIPES[c.recipe];
          if (def) notify(p, `🍳 ${def.icon} ${def.name} جاهز للاستلام من المطبخ!`);
        }
      }
    }
  }
  return w;
}

export function leaderboard(world) {
  return Object.values(world.players)
    .map(p => ({
      id: p.id, name: p.name, level: p.level, xp: p.xp, coins: Math.floor(p.coins),
      bot: p.bot, buildings: p.buildings.length, animals: p.animals.length,
      title: levelForXp(p.xp).title,
      farmValue: Math.floor(p.coins + p.xp * 2 + p.animals.length * 250 + p.buildings.length * 180 +
        Object.values(p.inventory).reduce((s, n) => s + n, 0) * 35)
    }))
    // الترتيب الدائم: أعلى مستوى أولاً، ثم الخبرة، ثم قيمة المزرعة
    .sort((a, b) => b.level - a.level || b.xp - a.xp || b.farmValue - a.farmValue || a.name.localeCompare(b.name, 'ar'));
}

export function publicPlayer(p) {
  return {
    id: p.id, name: p.name, level: p.level, xp: p.xp, coins: Math.floor(p.coins),
    energy: Math.floor(p.energy), maxEnergy: p.maxEnergy,
    inventory: p.inventory, seeds: p.seeds, tiles: p.tiles,
    animals: p.animals, buildings: p.buildings, quests: p.quests,
    stats: p.stats, friends: p.friends, notifications: p.notifications.slice(0, 8),
    mail: p.mail, crafts: p.crafts, visitLog: p.visitLog.slice(0, 20),
    stolen: p.stolen, tutorial: p.tutorial, bot: p.bot
  };
}

export function worldMeta(world) {
  return {
    weather: world.weather,
    hour: world.hour,
    online: Object.values(world.players).filter(p => !p.bot && Date.now() - p.lastSeen < 120000).length,
    totalPlayers: Object.keys(world.players).length
  };
}

class GameError extends Error {
  constructor(message) { super(message); this.status = 400; }
}

export function performAction(world, actor, payload) {
  const { action } = payload;
  const targetId = payload.ownerId && payload.ownerId !== actor.id ? payload.ownerId : actor.id;
  const owner = world.players[targetId];
  if (!owner) throw new GameError('المزرعة غير موجودة');
  const visiting = owner.id !== actor.id;
  let result = { ok: true, message: '', leveledUp: false, fx: null, sound: null };
  const now = Date.now();
  actor.lastSeen = now;

  const costEnergy = (amount) => {
    if (actor.energy < amount) throw new GameError('طاقتك غير كافية! انتظر قليلاً لاستعادتها');
    actor.energy -= amount;
  };
  const addCoins = (amount) => { owner.coins += amount; if (!visiting) actor.stats.coinsEarned += amount; };

  switch (action) {
    case 'till': {
      if (visiting) throw new GameError('لا يمكنك الحرث في مزرعة جارك');
      const tile = payload.tile;
      if (!isTileUnlocked(owner, tile)) throw new GameError('هذه القطعة مقفلة، اشترِها أولاً');
      if (owner.tiles[tile]) throw new GameError('هذه القطعة مستخدمة بالفعل');
      costEnergy(1);
      owner.tiles[tile] = { kind: 'soil' };
      addXp(actor, 2, world);
      actor.stats.till++;
      pushQuestProgress(actor, 'till');
      result.message = 'تم حرث الأرض 🌱';
      result.sound = 'till';
      result.fx = { type: 'dirt', tile };
      break;
    }
    case 'unlockPlot': {
      if (visiting) throw new GameError('لا يمكنك فتح أرض في مزرعة غيرك');
      const tile = payload.tile;
      if (isTileUnlocked(owner, tile)) throw new GameError('هذه القطعة مفتوحة بالفعل');
      const cost = plotUnlockCost(owner, tile);
      if (owner.coins < cost) throw new GameError(`تحتاج ${cost} عملة لفتح هذه القطعة`);
      owner.coins -= cost;
      owner.tiles[tile] = { kind: 'soil' };
      addXp(actor, 10, world);
      actor.stats.unlocks = (actor.stats.unlocks || 0) + 1;
      result.message = `تم فتح قطعة أرض جديدة مقابل ${cost} عملة 🎉`;
      result.sound = 'build';
      result.fx = { type: 'sparkle', tile };
      break;
    }
    case 'plant': {
      if (visiting) throw new GameError('لا يمكنك الزراعة في مزرعة جارك');
      const { tile, crop: cropId } = payload;
      const crop = CROPS[cropId];
      if (!crop) throw new GameError('محصول غير معروف');
      if (actor.level < crop.level) throw new GameError(`تحتاج المستوى ${crop.level} لزراعة ${crop.name}`);
      if (!isTileUnlocked(owner, tile)) throw new GameError('هذه القطعة مقفلة');
      const t = owner.tiles[tile];
      if (!t || t.kind !== 'soil') throw new GameError('حرث الأرض أولاً قبل الزراعة');
      if ((actor.seeds[cropId] || 0) < 1) throw new GameError(`لا تملك بذور ${crop.name}، اشترِها من المتجر`);
      actor.seeds[cropId] -= 1;
      owner.tiles[tile] = {
        kind: 'crop', crop: cropId, progress: 0,
        wateredUntil: now + 15000, fertilizedUntil: 0,
        weed: false, pest: false, drought: false, withered: false,
        plantedAt: now, stolenCount: 0
      };
      addXp(actor, 3, world);
      actor.stats.plants++;
      pushQuestProgress(actor, 'plants');
      result.message = `زرعت ${crop.icon} ${crop.name}`;
      result.sound = 'plant';
      result.fx = { type: 'plant', tile };
      break;
    }
    case 'water': {
      const { tile } = payload;
      const t = owner.tiles[tile];
      if (!t || (t.kind !== 'crop' && t.kind !== 'soil')) throw new GameError('لا يوجد زرع هنا للسقي');
      if (visiting) {
        if (actor.id === owner.id) throw new GameError('خطأ');
        if (actor.stolen[`help_${owner.id}_${tile}`] > now) throw new GameError('سقيت هذه القطعة مؤخراً');
        actor.stolen[`help_${owner.id}_${tile}`] = now + 60000;
        t.wateredUntil = now + 90000;
        t.drought = false;
        costEnergy(1);
        addXp(actor, 5, world);
        addCoins(8);
        pushQuestProgress(actor, 'helped');
        pushQuestProgress(actor, 'visits');
        actor.stats.helped++;
        notify(owner, `💧 ${actor.name} سقى محصولك في المزرعة!`);
        result.message = `ساعدت ${owner.name} وسقيت أرضه (+5 خبرة، +8 عملة)`;
      } else {
        costEnergy(1);
        t.wateredUntil = now + 90000;
        t.drought = false;
        addXp(actor, 2, world);
        actor.stats.waters++;
        pushQuestProgress(actor, 'waters');
        result.message = 'تم سقي المحصول 💧 (+2 خبرة)';
      }
      result.sound = 'water';
      result.fx = { type: 'water', tile };
      break;
    }
    case 'fertilize': {
      if (visiting) throw new GameError('لا يمكنك التسميد في مزرعة جارك');
      const { tile } = payload;
      const t = owner.tiles[tile];
      if (!t || t.kind !== 'crop' || t.withered) throw new GameError('لا يوجد محصول صالح للتسميد هنا');
      if ((actor.inventory.fertilizer || 0) < 1) throw new GameError('لا تملك سماداً سريعاً، اشترِه من المتجر');
      actor.inventory.fertilizer--;
      t.fertilizedUntil = now + 60000;
      t.wateredUntil = now + 90000;
      addXp(actor, 5, world);
      result.message = 'تم التسميد! النمو تسارع ✨ (+5 خبرة)';
      result.sound = 'fertilize';
      result.fx = { type: 'fertilize', tile };
      break;
    }
    case 'cure': {
      const { tile } = payload;
      const t = owner.tiles[tile];
      if (!t || t.kind !== 'crop') throw new GameError('لا يوجد محصول هنا');
      if (!t.pest && !t.weed) throw new GameError('المحصول سليم، لا يحتاج علاجاً');
      if (visiting) {
        if (actor.stolen[`help_${owner.id}_${tile}`] > now) throw new GameError('عالجت هذه القطعة مؤخراً');
        actor.stolen[`help_${owner.id}_${tile}`] = now + 60000;
        t.pest = false; t.weed = false;
        costEnergy(1);
        addXp(actor, 6, world);
        addCoins(10);
        pushQuestProgress(actor, 'helped');
        notify(owner, `🧪 ${actor.name} عالج المحصول في مزرعتك!`);
        result.message = `ساعدت ${owner.name} في علاج المحصول (+6 خبرة، +10 عملة)`;
      } else {
        if ((actor.inventory.pesticide || 0) < 1) throw new GameError('تحتاج مبيداً حشرياً من المتجر');
        actor.inventory.pesticide--;
        t.pest = false; t.weed = false;
        addXp(actor, 5, world);
        result.message = 'تم التخلص من الآفات 🧪 (+5 خبرة)';
      }
      result.sound = 'cure';
      result.fx = { type: 'sparkle', tile };
      break;
    }
    case 'harvest': {
      const { tile } = payload;
      const t = owner.tiles[tile];
      if (!t || t.kind !== 'crop') throw new GameError('لا يوجد محصول هنا');
      const crop = CROPS[t.crop];
      const ready = t.progress >= crop.growTime && !t.withered;
      if (!ready) throw new GameError('المحصول لم ينضج بعد ⏳');

      if (visiting) {
        const dogs = owner.buildings.filter(b => b.type === 'doghouse').length;
        if (dogs && Math.random() < Math.min(0.8, 0.45 + dogs * 0.15)) {
          actor.stolen[`caught_${owner.id}`] = now + 15000;
          owner.stats.stolenFrom++;
          notify(owner, `🐕 كلب الحراسة طرد ${actor.name} حين حاول سرقة محصولك!`);
          throw new GameError('🐕 كلب الحراسة أمسك بك! اهرب قبل أن يعضّك!');
        }
        const key = `steal_${owner.id}_${tile}`;
        if (actor.stolen[key] && actor.stolen[key] > now) throw new GameError('سرقت هذا المحصول مؤخراً، انتظر قليلاً');
        const totalYield = crop.yield + (nearbyType(owner, tile, 'beehive', 3) ? 1 : 0);
        const amount = Math.max(1, Math.floor(totalYield / 2));
        actor.inventory[crop.id] = (actor.inventory[crop.id] || 0) + amount;
        owner.inventory[crop.id] = Math.max(0, (owner.inventory[crop.id] || 0) - amount);
        actor.stolen[key] = now + 120000;
        t.progress = crop.regrow ? crop.growTime * 0.55 : crop.growTime * 0.25;
        t.stolenCount = (t.stolenCount || 0) + 1;
        owner.stats.stolenFrom++;
        actor.stats.steals++;
        pushQuestProgress(actor, 'visits');
        const xp = Math.max(3, Math.floor(crop.xp / 3));
        result.leveledUp = addXp(actor, xp, world);
        notify(owner, `🧺 ${actor.name} سرق ${amount} من ${crop.name} في مزرعتك!`);
        result.message = `سرقت ${amount} ${crop.icon} ${crop.name} من ${owner.name}! (+${xp} خبرة)`;
        result.sound = 'steal';
        result.fx = { type: 'harvest', tile, label: `+${amount} ${crop.icon}`, steal: true };
      } else {
        const bees = nearbyType(owner, tile, 'beehive', 3);
        const amount = crop.yield + (bees ? 1 : 0);
        owner.inventory[crop.id] = (owner.inventory[crop.id] || 0) + amount;
        owner.stats.harvests++;
        result.leveledUp = addXp(actor, crop.xp, world);
        pushQuestProgress(actor, 'harvests');
        if (crop.regrow) {
          t.progress = 0;
          t.regrowing = true;
        } else {
          owner.tiles[tile] = { kind: 'soil' };
        }
        result.message = `حصدت ${amount} ${crop.icon} ${crop.name} (+${crop.xp} خبرة)`;
        result.sound = 'harvest';
        result.fx = { type: 'harvest', tile, label: `+${amount} ${crop.icon}  +${crop.xp} XP` };
      }
      break;
    }
    case 'clear': {
      if (visiting) throw new GameError('لا يمكنك التنظيف في مزرعة جارك');
      const { tile } = payload;
      const t = owner.tiles[tile];
      if (!t) throw new GameError('لا شيء لإزالته هنا');
      if (t.withered || t.kind === 'soil') {
        owner.tiles[tile] = null;
        addXp(actor, 1, world);
        result.message = 'تم تنظيف الأرض';
        result.sound = 'till';
        result.fx = { type: 'dirt', tile };
      } else if (t.weed) {
        t.weed = false;
        addXp(actor, 2, world);
        result.message = 'تم إزالة الأعشاب الضارة 🌿';
        result.sound = 'till';
        result.fx = { type: 'dirt', tile };
      } else throw new GameError('لا يوجد ما يحتاج تنظيفاً');
      break;
    }
    case 'feed': {
      const a = owner.animals.find(x => x.id === payload.animalId);
      if (!a) throw new GameError('الحيوان غير موجود');
      const def = ANIMALS[a.type];
      if (a.hunger > 92) throw new GameError(`${def.name} شبعانة بالفعل 😊`);
      if (visiting) {
        if ((actor.inventory.feed || 0) < 1) throw new GameError('تحتاج علفاً لإطعام حيوان جارك');
        actor.inventory.feed--;
        actor.stolen[`help_${owner.id}_a_${a.id}`] = now + 60000;
        a.hunger = 100; a.state = 'eating'; a.lastActionAt = now;
        addXp(actor, 6, world);
        addCoins(10);
        pushQuestProgress(actor, 'helped');
        notify(owner, `🌾 ${actor.name} أطعم ${def.name} في مزرعتك!`);
        result.message = `أطعمت ${def.name} عند ${owner.name} (+6 خبرة)`;
      } else {
        const useFeed = (actor.inventory.feed || 0) >= 1;
        if (!useFeed) {
          // يمكن إطعام الحيوان من محصول قمح أو جزر في المخزن
          const alt = ['wheat', 'carrot', 'cabbage'].find(k => (actor.inventory[k] || 0) >= 1);
          if (!alt) throw new GameError('لا تملك علفاً ولا محاصيل صالحة للإطعام');
          actor.inventory[alt]--;
        } else actor.inventory.feed--;
        a.hunger = 100;
        a.state = 'eating';
        a.lastActionAt = now;
        addXp(actor, 5, world);
        actor.stats.feeds = (actor.stats.feeds || 0) + 1;
        result.message = `${def.icon} ${def.name} بدأت تأكل بشهية! 🍽️ (+5 خبرة)`;
      }
      result.sound = 'eat';
      result.fx = { type: 'heart', tile: a.tile, animalType: a.type };
      break;
    }
    case 'collect': {
      if (visiting) throw new GameError('لا يمكنك جمع منتجات مزرعة جارك');
      let def, tile, label, xp;
      if (payload.animalId) {
        const a = owner.animals.find(x => x.id === payload.animalId);
        if (!a) throw new GameError('الحيوان غير موجود');
        def = ANIMALS[a.type];
        if (!a.productReady) throw new GameError(`${def.name} لم تنتج ${def.productName} بعد ⏳`);
        tile = a.tile;
        a.productReady = false;
        a.productProgress = 0;
        a.state = 'collected';
        a.lastActionAt = now;
        // الألبكة تُجزّ: تبقى مقصوصة حتى يعود الصوف
        if (a.type === 'alpaca') a.shornUntil = now + 90000;
        xp = def.xp;
        label = `+1 ${def.productIcon}`;
      } else if (payload.buildingId) {
        const b = owner.buildings.find(x => x.id === payload.buildingId);
        if (!b) throw new GameError('المبنى غير موجود');
        def = BUILDINGS[b.type];
        if (!def || !def.product) throw new GameError('هذا المبنى لا ينتج منتجات');
        if (!b.productReady) throw new GameError('العسل لم يكن جاهزاً بعد 🐝');
        tile = b.tile;
        b.productReady = false;
        b.productProgress = 0;
        xp = def.xp;
        label = `+1 ${def.productIcon}`;
      } else throw new GameError('اختر حيواناً أو خلية نحل');
      owner.inventory[def.product] = (owner.inventory[def.product] || 0) + 1;
      owner.stats.collected++;
      result.leveledUp = addXp(actor, xp, world);
      pushQuestProgress(actor, 'collect');
      result.message = `جمعت ${def.productIcon} ${def.productName} (+${xp} خبرة)`;
      result.sound = def.collectAction === 'milk' ? 'milk' : def.collectAction === 'shear' ? 'shear' : 'collect';
      result.fx = { type: 'collect', tile, label, animalType: def.sound };
      break;
    }
    case 'buy': {
      if (visiting) throw new GameError('لا يمكنك الشراء من مزرعة جارك');
      const { kind, id, qty = 1, tile } = payload;
      const n = Math.max(1, Math.min(50, Number(qty) || 1));
      if (kind === 'seed') {
        const def = CROPS[id];
        if (!def) throw new GameError('بذرة غير معروفة');
        if (actor.level < def.level) throw new GameError(`المستوى ${def.level} مطلوب لشراء بذور ${def.name}`);
        const cost = def.seedPrice * n;
        if (actor.coins < cost) throw new GameError(`تحتاج ${cost} عملة`);
        actor.coins -= cost;
        actor.seeds[id] = (actor.seeds[id] || 0) + n;
        result.message = `اشتريت ${n} بذور ${def.icon} ${def.name}`;
      } else if (kind === 'tool') {
        const def = TOOLS[id];
        if (!def || !def.price) throw new GameError('أداة غير قابلة للشراء');
        const cost = def.price * n;
        if (actor.coins < cost) throw new GameError(`تحتاج ${cost} عملة`);
        actor.coins -= cost;
        actor.inventory[id] = (actor.inventory[id] || 0) + n;
        result.message = `اشتريت ${n} × ${def.icon} ${def.name}`;
      } else if (kind === 'animal') {
        const def = ANIMALS[id];
        if (!def) throw new GameError('حيوان غير معروف');
        if (actor.level < def.level) throw new GameError(`المستوى ${def.level} مطلوب لشراء ${def.name}`);
        if (tile === undefined || !isTileUnlocked(owner, tile) || owner.tiles[tile]) throw new GameError('اختر قطعة أرض فارغة ومفتوحة لوضع الحيوان');
        if (actor.coins < def.price) throw new GameError(`تحتاج ${def.price} عملة`);
        actor.coins -= def.price;
        const a = {
          id: newId('a'), type: id, tile,
          hunger: 80, productProgress: 0, productReady: false,
          state: 'happy', lastActionAt: now, bornAt: now
        };
        owner.animals.push(a);
        owner.tiles[tile] = { kind: 'animal', animalId: a.id };
        addXp(actor, def.xp, world);
        actor.stats.animalsBought = (actor.stats.animalsBought || 0) + 1;
        pushQuestProgress(actor, 'animalsBought');
        result.message = `اشتريت ${def.icon} ${def.name}! طعّمها لتنتج ${def.productName} 🐾`;
        result.sound = def.sound;
        result.fx = { type: 'heart', tile };
      } else if (kind === 'building') {
        const def = BUILDINGS[id];
        if (!def) throw new GameError('مبنى غير معروف');
        if (actor.level < def.level) throw new GameError(`المستوى ${def.level} مطلوب لبناء ${def.name}`);
        if (tile === undefined || !isTileUnlocked(owner, tile) || owner.tiles[tile]) throw new GameError('اختر قطعة أرض فارغة ومفتوحة للبناء');
        if (actor.coins < def.price) throw new GameError(`تحتاج ${def.price} عملة`);
        actor.coins -= def.price;
        const b = { id: newId('b'), type: id, tile, productProgress: 0, productReady: false, builtAt: now };
        owner.buildings.push(b);
        owner.tiles[tile] = { kind: 'building', buildingId: b.id, instanceId: b.id };
        addXp(actor, def.xp, world);
        if (id === 'beehive') pushQuestProgress(actor, 'beehivesBuilt');
        result.message = `بنيت ${def.icon} ${def.name}! ${def.desc || ''}`;
        result.sound = id === 'beehive' ? 'bee' : 'build';
        result.fx = { type: 'sparkle', tile };
      } else throw new GameError('نوع شراء غير معروف');
      break;
    }
    case 'sell': {
      if (visiting) throw new GameError('لا يمكنك البيع من مزرعة جارك');
      const { item, all = false } = payload;
      // بونص مصانع التحويل على أسعار البيع
      const priceBonusFor = (k) => {
        let bonus = 0;
        for (const b of owner.buildings) {
          const pb = BUILDINGS[b.type]?.factoryBonus?.priceBonus;
          if (pb && pb[k]) bonus += pb[k];
        }
        return Math.min(0.8, bonus);
      };
      let qty = 0, price = 0, bonusPct = 0;
      if (all) {
        for (const [k, count] of Object.entries(actor.inventory)) {
          if (SELL_PRICES[k]) {
            qty += count;
            price += SELL_PRICES[k] * count * (1 + priceBonusFor(k));
            bonusPct = Math.max(bonusPct, priceBonusFor(k));
            actor.inventory[k] = 0;
          }
        }
        if (!qty) throw new GameError('المخزن فارغ ولا يوجد ما تبيعه');
      } else {
        price = SELL_PRICES[item] || 0;
        qty = Math.min(actor.inventory[item] || 0, Number(payload.qty) || 1);
        if (!price || qty < 1) throw new GameError('لا تملك هذا المنتج للبيع');
        bonusPct = priceBonusFor(item);
        actor.inventory[item] -= qty;
        price = price * qty * (1 + bonusPct);
      }
      price = Math.floor(price);
      actor.coins += price;
      actor.stats.coinsEarned += price;
      result.message = `بعت ${qty} منتج مقابل ${price} عملة 🪙${bonusPct ? ` (بونص المصانع +${Math.round(bonusPct * 100)}%)` : ''}`;
      result.sound = 'coin';
      break;
    }
    case 'claimQuest': {
      if (visiting) throw new GameError('لا يمكنك استلام مهام جارك');
      const q = QUESTS.find(x => x.id === payload.questId);
      if (!q) throw new GameError('مهمة غير موجودة');
      const st = actor.quests[q.id] || { progress: 0, claimed: false };
      if (st.claimed || st.progress < q.target) throw new GameError('لم تكتمل المهمة بعد');
      st.claimed = true;
      actor.quests[q.id] = st;
      actor.coins += q.rewardCoins;
      result.leveledUp = addXp(actor, q.rewardXp, world);
      result.message = `أكملت مهمة «${q.name}»! +${q.rewardCoins} عملة و +${q.rewardXp} خبرة 🏆`;
      result.sound = 'levelup';
      break;
    }
    case 'rename': {
      const name = String(payload.name || '').trim().slice(0, 22);
      if (name.length < 2) throw new GameError('الاسم قصير جداً');
      actor.name = name;
      result.message = 'تم تحديث اسم المزرعة';
      break;
    }
    case 'chat': {
      const text = String(payload.text || '').trim().slice(0, 180);
      if (!text) throw new GameError('اكتب رسالة أولاً');
      const msg = { id: newId('m'), name: actor.name, playerId: actor.id, text, at: now };
      world.chat.unshift(msg);
      world.chat = world.chat.slice(0, 40);
      result.chatMessage = msg;
      result.message = '';
      break;
    }
    case 'visit': {
      if (!visiting) break;
      actor.visitLog.unshift({ id: newId('v'), name: owner.name, playerId: owner.id, at: now, kind: 'visit' });
      actor.visitLog = actor.visitLog.slice(0, 20);
      result.message = '';
      break;
    }
    case 'craft': {
      if (visiting) throw new GameError('لا يمكنك الطبخ في مزرعة جارك');
      const def = RECIPES[payload.recipeId];
      if (!def) throw new GameError('وصفة غير معروفة');
      if (actor.level < def.level) throw new GameError(`المستوى ${def.level} مطلوب لهذه الوصفة`);
      if (actor.crafts.length >= 3) throw new GameError('أفران المطبخ مشغولة بالكامل (3 وصفات كحد أقصى)');
      for (const [item, need] of Object.entries(def.ingredients)) {
        if ((actor.inventory[item] || 0) < need) throw new GameError(`لا تملك ما يكفي من ${ITEM_LABELS[item] || item} (${need}) لهذه الوصفة`);
      }
      for (const [item, need] of Object.entries(def.ingredients)) actor.inventory[item] -= need;
      actor.crafts.push({ id: newId('c'), recipe: def.id, progress: 0, time: def.time, status: 'cooking', startedAt: now });
      addXp(actor, 5, world);
      result.message = `🍳 بدأ تحضير ${def.icon} ${def.name} (${def.time} ثانية)`;
      result.sound = 'cook';
      result.fx = { type: 'sparkle', tile: UNLOCK_ORDER[0] };
      break;
    }
    case 'collectCraft': {
      if (visiting) throw new GameError('لا يمكنك استلام طبخ جارك');
      const c = actor.crafts.find(x => x.id === payload.craftId);
      if (!c) throw new GameError('الطلب غير موجود');
      if (c.status !== 'ready') throw new GameError('المطبخ لم ينتهِ بعد ⏳');
      const def = RECIPES[c.recipe];
      const products = def.output || { [def.id]: 1 };
      for (const [item, amount] of Object.entries(products)) {
        actor.inventory[item] = (actor.inventory[item] || 0) + amount;
      }
      actor.crafts = actor.crafts.filter(x => x.id !== c.id);
      result.leveledUp = addXp(actor, def.xp, world);
      actor.stats.craftsDone = (actor.stats.craftsDone || 0) + 1;
      result.message = `استلمت ${def.icon} ${def.name} من المطبخ (+${def.xp} خبرة)!`;
      result.sound = 'collect';
      result.fx = { type: 'collect', tile: UNLOCK_ORDER[0], label: `+1 ${def.icon}` };
      break;
    }
    case 'cancelCraft': {
      if (visiting) throw new GameError('لا يمكنك إلغاء طبخ جارك');
      const c = actor.crafts.find(x => x.id === payload.craftId);
      if (!c || c.status !== 'cooking') throw new GameError('لا يمكن إلغاء هذا الطلب');
      const def = RECIPES[c.recipe];
      for (const [item, need] of Object.entries(def.ingredients)) actor.inventory[item] = (actor.inventory[item] || 0) + need;
      actor.crafts = actor.crafts.filter(x => x.id !== c.id);
      result.message = 'ألغيت الطلب وأُعيدت المكونات إلى مخزنك';
      result.sound = 'click';
      break;
    }
    case 'addFriend': {
      const target = world.players[payload.targetId];
      if (!target || target.id === actor.id) throw new GameError('لا يمكن إضافة هذا اللاعب');
      if (actor.friends.includes(target.id)) throw new GameError('هذا اللاعب صديقك بالفعل');
      actor.friends.push(target.id);
      if (!target.friends.includes(actor.id)) target.friends.push(actor.id);
      notify(target, `💚 ${actor.name} أضافك إلى أصدقائه!`);
      result.message = `أصبح ${target.name} صديقك الآن 💚`;
      result.sound = 'gift';
      break;
    }
    case 'removeFriend': {
      actor.friends = actor.friends.filter(id => id !== payload.targetId);
      result.message = 'تمت إزالة الصديق';
      break;
    }
    case 'sendGift': {
      const target = world.players[payload.toId];
      const gift = GIFTS[payload.giftId];
      if (!target) throw new GameError('اللاعب غير موجود');
      if (target.id === actor.id) throw new GameError('لا يمكنك إرسال هدية لنفسك');
      if (!gift) throw new GameError('هدية غير معروفة');
      if (actor.coins < gift.price) throw new GameError(`تحتاج ${gift.price} عملة لإرسال هذه الهدية`);
      actor.coins -= gift.price;
      target.mail.unshift({
        id: newId('mail'), fromId: actor.id, fromName: actor.name,
        type: 'gift', giftId: gift.id, icon: gift.icon, name: gift.name,
        text: `أرسل لك ${actor.name} هدية ${gift.icon} ${gift.name}`,
        at: now, claimed: false
      });
      target.mail = target.mail.slice(0, 30);
      notify(target, `🎁 هدية جديدة من ${actor.name}: ${gift.icon} ${gift.name}! افتح بريد المزرعة لاستلامها`);
      actor.stats.giftsSent = (actor.stats.giftsSent || 0) + 1;
      result.message = `أرسلت ${gift.icon} ${gift.name} إلى ${target.name} 🎁`;
      result.sound = 'gift';
      break;
    }
    case 'claimMail': {
      if (visiting) throw new GameError('لا يمكنك فتح بريد جارك');
      const m = actor.mail.find(x => x.id === payload.mailId);
      if (!m) throw new GameError('الرسالة غير موجودة');
      if (m.claimed) throw new GameError('استلمت هذه الهدية مسبقاً');
      const gift = GIFTS[m.giftId];
      m.claimed = true;
      if (gift) {
        if (gift.give.seeds) for (const [k, v] of Object.entries(gift.give.seeds)) actor.seeds[k] = (actor.seeds[k] || 0) + v;
        if (gift.give.inventory) for (const [k, v] of Object.entries(gift.give.inventory)) actor.inventory[k] = (actor.inventory[k] || 0) + v;
        if (gift.give.coins) actor.coins += gift.give.coins;
      }
      result.message = `استلمت هدية ${m.icon} ${m.name} من ${m.fromName} 🎁`;
      result.sound = 'gift';
      result.fx = { type: 'sparkle', tile: UNLOCK_ORDER[0] };
      break;
    }
    case 'sellAnimal': {
      if (visiting) throw new GameError('لا يمكنك بيع حيوان جارك');
      const a = actor.animals.find(x => x.id === payload.animalId);
      if (!a) throw new GameError('الحيوان غير موجود');
      const def = ANIMALS[a.type];
      const refund = Math.floor(def.price * 0.4);
      actor.animals = actor.animals.filter(x => x.id !== a.id);
      actor.tiles[a.tile] = { kind: 'soil' };
      actor.coins += refund;
      result.message = `بعت ${def.icon} ${def.name} مقابل ${refund} 🪙`;
      result.sound = 'coin';
      break;
    }
    case 'moveBuilding': {
      if (visiting) throw new GameError('لا يمكنك تعديل مزرعة جارك');
      const b = actor.buildings.find(x => x.id === payload.buildingId);
      if (!b) throw new GameError('المبنى غير موجود');
      const tile = payload.tile;
      if (tile === undefined || !isTileUnlocked(owner, tile)) throw new GameError('اختر قطعة مفتوحة');
      if (owner.tiles[tile] && tile !== b.tile) throw new GameError('القطعة مشغولة بالفعل');
      owner.tiles[b.tile] = null;
      b.tile = tile;
      owner.tiles[tile] = { kind: 'building', buildingId: b.id };
      result.message = 'تم نقل المبنى إلى موضعه الجديد 🏗️';
      result.sound = 'build';
      result.fx = { type: 'sparkle', tile };
      break;
    }
    case 'removeBuilding': {
      if (visiting) throw new GameError('لا يمكنك تعديل مزرعة جارك');
      const b = actor.buildings.find(x => x.id === payload.buildingId);
      if (!b) throw new GameError('المبنى غير موجود');
      const def = BUILDINGS[b.type];
      const refund = Math.floor((def?.price || 0) * 0.4);
      actor.buildings = actor.buildings.filter(x => x.id !== b.id);
      owner.tiles[b.tile] = null;
      actor.coins += refund;
      result.message = `أُزيل ${def?.icon || ''} ${def?.name || 'المبنى'} واسترددت ${refund} 🪙`;
      result.sound = 'coin';
      break;
    }
    case 'moveAnimal': {
      if (visiting) throw new GameError('لا يمكنك تعديل مزرعة جارك');
      const a = actor.animals.find(x => x.id === payload.animalId);
      if (!a) throw new GameError('الحيوان غير موجود');
      const tile = payload.tile;
      if (tile === undefined || !isTileUnlocked(owner, tile)) throw new GameError('اختر قطعة مفتوحة');
      if (owner.tiles[tile] && tile !== a.tile) throw new GameError('القطعة مشغولة بالفعل');
      owner.tiles[a.tile] = null;
      a.tile = tile;
      owner.tiles[tile] = { kind: 'animal', animalId: a.id };
      result.message = 'تم نقل الحيوان إلى موضعه الجديد 🐾';
      result.sound = 'click';
      result.fx = { type: 'heart', tile };
      break;
    }
    default:
      throw new GameError('إجراء غير معروف');
  }

  // تقدّم التوجيهات يُقيَّم بعد كل إجراء ناجح
  updateTutorial(actor, result);

  result.leveledUp = result.leveledUp || false;
  result.ownerId = owner.id;
  return result;
}
