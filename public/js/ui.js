// واجهة اللعب: الشريط العلوي، الأدوات، المتجر، المخزن، الترتيب، المهام، الدردشة
import { spriteImgHTML } from './assets.js';

const $ = sel => document.querySelector(sel);

// معرّفات المنتجات ذات الصور المولّدة (تعرض في المخزن والشريط السريع كصور)
const PRODUCT_IDS = new Set(['egg', 'duck_egg', 'milk', 'goat_milk', 'wool', 'fur', 'honey', 'truffle']);
function itemIconHTML(id, icon, cls = 'card-icon') {
  return PRODUCT_IDS.has(id) ? spriteImgHTML('products', id, icon, cls) : `<div class="${cls}">${icon}</div>`;
}

// نصوص خطوات التوجيه (تطابق tutorialStepFor في الخادم)
const TUTORIAL_STEPS = [
  { icon: '⛏️', text: 'أهلاً بك في أرضك الجديدة! ابدأ باختيار أداة الحرث ⛏️ ثم اضغط أي بلاطة عشبية لتفتح تربة جاهزة للزراعة', focus: 'tile-empty' },
  { icon: '🌱', text: 'أرضك محروثة! اختر أداة البذر 🌱 والقمح مُعطى لك مجاناً — اضغط على التربة لزرعه', focus: 'tile-soil' },
  { icon: '💧', text: 'بذرة في التربة! اختر أداة السقي 💧 واضغط على البلاطة — السقي يضاعف سرعة النمو', focus: 'tile-crop' },
  { icon: '🧺', text: 'انتظر نضج القمح (~45 ثانية مع سقي) وسيُظهر نجوماً لامعة، ثم اضغط عليه بأداة الجمع 🧺 للحصاد', focus: 'tile-crop' },
  { icon: '🐔', text: 'حصدت أول محصول! افتح المتجر 🛒 ← حيوانات، واشترِ دجاجة وضعها في بلاطة فارغة', focus: 'shop' },
  { icon: '🌾', text: 'دجاجتك جائعة! اشترِ علفاً من المتجر ثم استخدم أداة الإطعام 🌾 واضغط على الدجاجة', focus: 'animal' },
  { icon: '🥚', text: 'دجاجتك شبعانة وتُنتج! عندما تظهر فقاعة البيض 🥚 فوقها اضغط بها بأداة الجمع 🧺', focus: 'animal' },
  { icon: '🏗️', text: 'ابنِ أول مبنى! من المتجر 🛒 ← مباني: البئر يسقي تلقائياً أو خلية النحل تلقّح المحاصيل — اختر «بناء» واضغط بلاطة فارغة', focus: 'shop' },
  { icon: '🔓', text: 'وسّع أراضيك: اضغط أي بلاطة مقفلة 🚧 حول مزرعتك لفتحها مقابل عملات — التكلفة ترتفع كلما ابتعدت', focus: 'locked' },
  { icon: '🍞', text: 'الخطوة الأخيرة: اجمع 3 قمح واطبخ خبزاً في المطبخ 🍳 ثم بِعه في السوق بربح أكبر!', focus: 'kitchen' },
  { icon: '🎓', text: 'أكملت التوجيهات! مزرعتك بين يديك: زرع، مباني، مصانع، ديكور، توسعات، تخصيص كامل — استمتع!', focus: null }
];

const TOOL_LIST = [
  { id: 'hand', icon: '🧺', label: 'جمع / سرقة', key: '1', visitOk: true },
  { id: 'hoe', icon: '⛏️', label: 'حرث', key: '2' },
  { id: 'seed', icon: '🌱', label: 'بذر', key: '3' },
  { id: 'water', icon: '💧', label: 'سقي', key: '4', visitOk: true },
  { id: 'fertilizer', icon: '✨', label: 'تسميد', key: '5' },
  { id: 'feed', icon: '🌾', label: 'إطعام', key: '6', visitOk: true },
  { id: 'cure', icon: '🧪', label: 'علاج', key: '7', visitOk: true },
  { id: 'build', icon: '🔨', label: 'بناء', key: '8' }
];

export class GameUI {
  constructor(game) {
    this.game = game;
    this.modalType = null;
    this.modalTab = null;
    this.bindStatic();
  }

  bindStatic() {
    document.querySelectorAll('[data-modal]').forEach(btn =>
      btn.addEventListener('click', () => this.openModal(btn.dataset.modal)));
    $('#modal-backdrop').addEventListener('click', e => {
      if (e.target.id === 'modal-backdrop') this.closeModal();
    });
    $('#sound-btn').addEventListener('click', () => {
      const on = this.game.sound.toggle();
      $('#sound-btn').innerHTML = `${on ? '🔊' : '🔇'}<small>الصوت</small>`;
      this.toast(on ? 'تم تشغيل المؤثرات الصوتية 🔊' : 'تم كتم الصوت 🔇');
    });
    $('#brand-btn').addEventListener('click', () => this.game.goHome());
    $('#return-home').addEventListener('click', () => this.game.goHome());
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const tool = TOOL_LIST.find(t => t.key === e.key);
      if (tool) this.game.setTool(tool.id);
      if (e.key === 'Escape') this.closeModal();
    });
  }

  toast(text, error = false) {
    const el = document.createElement('div');
    el.className = 'toast' + (error ? ' error' : '');
    el.textContent = text;
    $('#toast-container').appendChild(el);
    setTimeout(() => el.remove(), 3700);
    while ($('#toast-container').children.length > 5) $('#toast-container').firstChild.remove();
  }

  hud(lite = false) {
    const g = this.game;
    const p = g.state.player;
    if (!p) return;
    const cat = g.catalog;
    const info = cat.levelInfo(p.xp);
    $('#level-circle').textContent = p.level;
    $('#player-name-label').textContent = p.name;
    $('#player-title').textContent = info.title;
    $('#xp-fill').style.width = Math.round(info.progress * 100) + '%';
    $('#coins-label').textContent = Math.floor(p.coins).toLocaleString('ar-EG');
    $('#energy-label').textContent = `${Math.floor(p.energy)}/${p.maxEnergy}`;
    const w = cat.weather[g.state.meta?.weather] || cat.weather.sunny;
    const hr = Math.floor(g.state.meta?.hour ?? 9) % 24;
    const mn = Math.floor(((g.state.meta?.hour ?? 9) % 1) * 60);
    $('#weather-label').textContent = `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
    $('#weather-pill').querySelector('span').textContent = w.icon;
    $('#weather-pill').title = `الطقس: ${w.name} • سرعة النمو ×${w.growthMult} • ${g.state.meta?.online || 1} لاعب متصل`;
    const unread = (p.mail || []).filter(m => !m.claimed).length;
    const badge = $('#mail-badge');
    if (badge) { badge.textContent = unread; badge.classList.toggle('hidden', !unread); }
    this.updateTutorialCard();

    const visiting = g.state.viewingId !== p.id;
    $('#visit-banner').classList.toggle('hidden', !visiting);
    if (visiting) {
      const owner = g.state.owner;
      $('#visit-text').textContent = `أنت تزور مزرعة «${owner?.name || ''}» • المستوى ${owner?.level || 1} — يمكنك السرقة والمساعدة بالسقي والإطعام`;
    }
    if (lite) return;
    this.renderToolbar();
    this.renderQuickBar();
    if (this.modalType) this.renderModal();
  }

  renderToolbar() {
    const g = this.game;
    const p = g.state.player;
    const visiting = g.state.viewingId !== p.id;
    const el = $('#toolbar');
    el.innerHTML = TOOL_LIST.map(t => {
      const disabled = visiting && !t.visitOk;
      const count = t.id === 'fertilizer' ? p.inventory.fertilizer || 0
        : t.id === 'cure' ? p.inventory.pesticide || 0
        : t.id === 'feed' ? p.inventory.feed || 0
        : t.id === 'seed' ? Object.values(p.seeds).reduce((a, b) => a + b, 0) : 0;
      return `<button class="tool-btn ${g.state.tool === t.id ? 'selected' : ''}" data-tool="${t.id}"
        style="${disabled ? 'opacity:.42' : ''}" title="${t.label}">
        ${t.icon}<small>${t.label}</small>
        ${count ? `<span class="tool-badge">${count}</span>` : ''}
        <span class="tool-key">${t.key}</span>
      </button>`;
    }).join('');
    el.querySelectorAll('[data-tool]').forEach(btn => btn.addEventListener('click', () => {
      const id = btn.dataset.tool;
      if (visiting && !TOOL_LIST.find(t => t.id === id).visitOk) return this.toast('هذه الأداة للاستخدام في مزرعتك فقط', true);
      this.game.setTool(id);
    }));
    this.renderSubPicker();
  }

  renderSubPicker() {
    const g = this.game;
    const box = $('#sub-picker');
    const tool = g.state.tool;
    if (tool !== 'seed' && tool !== 'build') { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    const p = g.state.player;
    const cat = g.catalog;

    if (tool === 'seed') {
      const items = Object.values(cat.crops).map(c => {
        const locked = p.level < c.level;
        const count = p.seeds[c.id] || 0;
        return `<div class="pick-item ${g.state.selectedSeed === c.id ? 'selected' : ''} ${locked ? 'locked' : ''}" data-seed="${c.id}">
          <span class="pick-icon">${c.icon}</span>
          <span class="pick-info"><b>${c.name}</b><small>${locked ? `يُفتح بالمستوى ${c.level}` : `بذرة ${c.seedPrice} 🪙 • بيع ${c.sellPrice} 🪙 • ${c.growTime}ث`}</small></span>
          <span class="pick-count">${count}</span>
        </div>`;
      }).join('');
      box.innerHTML = `<h3>🌱 اختر البذور</h3>${items}`;
      box.querySelectorAll('[data-seed]').forEach(el => el.addEventListener('click', () => {
        const id = el.dataset.seed;
        if (p.level < cat.crops[id].level) return this.toast(`تحتاج المستوى ${cat.crops[id].level}`, true);
        g.state.selectedSeed = id;
        this.renderSubPicker();
        g.sound.play('click');
      }));
    } else {
      const tab = g.state.buildTab || 'building';
      const animals = Object.values(cat.animals).map(a => {
        const locked = p.level < a.level;
        return `<div class="pick-item ${g.state.selectedBuild === 'a:' + a.id ? 'selected' : ''} ${locked ? 'locked' : ''}" data-build="a:${a.id}">
          <span class="pick-icon">${a.icon}</span>
          <span class="pick-info"><b>${a.name}</b><small>${locked ? `المستوى ${a.level}` : `ينتج ${a.productIcon} ${a.productName} • ${a.price} 🪙`}</small></span>
        </div>`;
      }).join('');
      const buildings = Object.values(cat.buildings).map(b => {
        const locked = p.level < b.level;
        return `<div class="pick-item ${g.state.selectedBuild === 'b:' + b.id ? 'selected' : ''} ${locked ? 'locked' : ''}" data-build="b:${b.id}">
          <span class="pick-icon">${b.icon}</span>
          <span class="pick-info"><b>${b.name}</b><small>${locked ? `المستوى ${b.level}` : `${b.price} 🪙${b.product ? ` • ينتج ${b.productIcon}` : ''}`}</small></span>
        </div>`;
      }).join('');
      box.innerHTML = `<h3>🔨 اختر ما تبنيه</h3>
        <div style="display:flex;gap:4px;margin-bottom:8px">
          <button class="btn btn-small ${tab === 'building' ? '' : 'btn-wood'}" data-btab="building">🏠 مباني</button>
          <button class="btn btn-small ${tab === 'animal' ? '' : 'btn-wood'}" data-btab="animal">🐄 حيوانات</button>
        </div>
        ${tab === 'animal' ? animals : buildings}`;
      box.querySelectorAll('[data-btab]').forEach(el => el.addEventListener('click', () => {
        g.state.buildTab = el.dataset.btab;
        this.renderSubPicker();
      }));
      box.querySelectorAll('[data-build]').forEach(el => el.addEventListener('click', () => {
        const val = el.dataset.build;
        const [kind, id] = val.split(':');
        const def = kind === 'a' ? cat.animals[id] : cat.buildings[id];
        if (p.level < def.level) return this.toast(`تحتاج المستوى ${def.level}`, true);
        g.state.selectedBuild = val;
        this.renderSubPicker();
        g.sound.play('click');
      }));
    }
  }

  renderQuickBar() {
    const g = this.game;
    const p = g.state.player;
    const cat = g.catalog;
    const items = [];
    for (const [id, count] of Object.entries(p.inventory)) {
      if (!count) continue;
      const def = cat.crops[id] || cat.buildings[id] || cat.animals[id];
      const price = cat.sellPrices[id];
      const icon = def?.icon || (id === 'egg' ? '🥚' : id === 'milk' || id === 'goat_milk' ? '🥛' : id === 'wool' || id === 'fur' ? '🧶' : id === 'honey' ? '🍯' : id === 'duck_egg' ? '🥚' : id === 'truffle' ? '🍄' : '📦');
      const name = def?.name || cat.productNames[id] || id;
      items.push({ id, icon, name, count, price });
    }
    for (const [id, price] of Object.entries({ fertilizer: 35, pesticide: 25, feed: 15 })) {
      const count = p.inventory[id] || 0;
      if (count) items.push({ id, icon: cat.tools[id].icon, name: cat.tools[id].name, count, price: 0 });
    }
    const el = $('#quick-bar');
    if (!items.length) {
      el.innerHTML = `<div style="font-size:12px;color:#7a5229;padding:4px 8px">🧺 مخزنك فارغ — احصد محاصيلك أو اجمع منتجات الحيوانات لتظهر هنا</div>`;
      return;
    }
    el.innerHTML = items.map(it =>
      `<div class="quick-slot" data-item="${it.id}" title="${it.name}${it.price ? ` • بيع ${it.price} 🪙` : ''}">
        ${PRODUCT_IDS.has(it.id) ? spriteImgHTML('products', it.id, it.icon, 'quick-icon') : it.icon}<small>×${it.count}</small></div>`).join('');
    el.querySelectorAll('[data-item]').forEach(slot => slot.addEventListener('click', () => {
      this.toast(`لديك ${slot.querySelector('small').textContent} من ${slot.title.split(' •')[0]} — افتح المخزن للبيع`);
      this.openModal('warehouse');
    }));
  }

  // ===== النوافذ =====
  openModal(type, tab = null) {
    this.modalType = type;
    this.modalTab = tab;
    $('#modal-backdrop').classList.remove('hidden');
    this.renderModal();
    this.game.sound.play('click');
  }
  closeModal() {
    this.modalType = null;
    $('#modal-backdrop').classList.add('hidden');
  }

  renderModal() {
    const type = this.modalType;
    const titles = {
      shop: '🛒 متجر المزرعة', warehouse: '📦 المخزن والسوق',
      kitchen: '🍳 مطبخ المزرعة', friends: '👥 الأصدقاء والهدايا',
      mail: '✉️ بريد المزرعة', stats: '📊 إحصائيات المزرعة',
      leaderboard: '🏆 لوحة المتصدرين (بالترتيب)', quests: '📜 المهام والمكافآت',
      chat: '💬 ساحة المزرعة', help: '❔ كيف تلعب المزرعة السعيدة؟'
    };
    let body = '';
    switch (type) {
      case 'shop': body = this.shopBody(); break;
      case 'warehouse': body = this.warehouseBody(); break;
      case 'kitchen': body = this.kitchenBody(); break;
      case 'friends': body = this.friendsBody(); break;
      case 'mail': body = this.mailBody(); break;
      case 'stats': body = this.statsBody(); break;
      case 'design': body = this.designBody(); break;
      case 'leaderboard': body = this.leaderboardBody(); break;
      case 'quests': body = this.questsBody(); break;
      case 'chat': body = this.chatBody(); break;
      case 'help': body = this.helpBody(); break;
    }
    $('#modal').innerHTML = `
      <div class="modal-header"><h2>${titles[type] || ''}</h2>
      <button class="modal-close" id="modal-close">✕</button></div>
      <div class="modal-body">${body}</div>`;
    $('#modal-close').addEventListener('click', () => this.closeModal());
    this.bindModalBody();
  }

  shopBody() {
    const g = this.game, cat = g.catalog, p = g.state.player;
    const tab = this.modalTab || 'seeds';
    let cards = '';
    if (tab === 'seeds') {
      cards = Object.values(cat.crops).map(c => {
        const locked = p.level < c.level;
        return `<div class="card ${locked ? 'locked' : ''}">
          <div class="card-icon">${c.icon}</div><div class="card-title">بذور ${c.name}</div>
          <div class="card-sub">تنمو خلال ${c.growTime}ث • بيع الحصاد ${c.sellPrice} 🪙${c.regrow ? '<br>🌱 محصول متجدد' : ''}</div>
          <div class="card-price">${c.seedPrice} 🪙 / بذرة • المستوى ${c.level}</div>
          <div class="card-actions">
            <button class="btn btn-small" data-buy="seed:${c.id}:1" ${locked ? 'disabled' : ''}>اشترِ 1</button>
            <button class="btn btn-small btn-primary" data-buy="seed:${c.id}:5" ${locked ? 'disabled' : ''}>اشترِ 5</button>
          </div></div>`;
      }).join('');
    } else if (tab === 'animals') {
      cards = Object.values(cat.animals).map(a => {
        const locked = p.level < a.level;
        return `<div class="card ${locked ? 'locked' : ''}">
          ${spriteImgHTML('animals', a.id, a.icon)}<div class="card-title">${a.name}</div>
          <div class="card-sub">تُنتج ${a.productIcon} ${a.productName} (${a.productPrice} 🪙)<br>تحتاج إطعاماً دورياً • صوتها: ${a.sound}</div>
          <div class="card-price">${a.price} 🪙 • المستوى ${a.level}</div>
          <div class="card-actions"><button class="btn btn-small" data-place="a:${a.id}" ${locked ? 'disabled' : ''}>شراء ووضع في الأرض</button></div></div>`;
      }).join('');
    } else if (tab === 'buildings' || tab.startsWith('b:')) {
      const filter = tab.startsWith('b:') ? tab.slice(2) : null;
      cards = Object.values(cat.buildings)
        .filter(b => !filter || b.category === filter)
        .map(b => {
        const locked = p.level < b.level;
        const bonus = b.factoryBonus?.priceBonus
          ? ` • 📈 بونص بيع +${Math.round(Math.max(...Object.values(b.factoryBonus.priceBonus)) * 100)}%`
          : b.factoryBonus?.growthBonus ? ' • 🌱 نمو أسرع' : '';
        return `<div class="card ${locked ? 'locked' : ''}">
          ${spriteImgHTML('buildings', b.id, b.icon)}<div class="card-title">${b.name}</div>
          <div class="card-sub">${b.desc}${bonus}</div>
          <div class="card-price">${b.price} 🪙 • المستوى ${b.level}</div>
          <div class="card-actions"><button class="btn btn-small" data-place="b:${b.id}" ${locked ? 'disabled' : ''}>بناء في الأرض</button></div></div>`;
      }).join('');
    } else {
      cards = ['fertilizer', 'pesticide', 'feed'].map(id => {
        const t = cat.tools[id];
        return `<div class="card">
          <div class="card-icon">${t.icon}</div><div class="card-title">${t.name}</div>
          <div class="card-sub">${t.desc}</div><div class="card-price">${t.price} 🪙 / قطعة</div>
          <div class="card-actions">
            <button class="btn btn-small" data-buy="tool:${id}:1">اشترِ 1</button>
            <button class="btn btn-small btn-primary" data-buy="tool:${id}:5">اشترِ 5</button>
          </div></div>`;
      }).join('');
    }
    const tabs = [['seeds', '🌱 بذور'], ['animals', '🐄 حيوانات'], ['buildings', '🏠 مباني'], ['tools', '🧰 مستلزمات']];
    const isBuildings = tab === 'buildings' || tab.startsWith('b:');
    const cats = [
      ['buildings', '🏠 الكل'], ['b:housing', '🏡 مساكن'], ['b:factory', '🏭 مصانع'],
      ['b:decor', '🎀 ديكور'], ['b:utility', '🔧 مرافق']
    ];
    const chips = isBuildings ? `<div class="modal-tabs" style="margin-top:8px">${cats.map(([id, label]) =>
      `<button class="modal-tab ${tab === id ? 'active' : ''}" data-tab="${id}" style="font-size:12px;padding:6px 10px">${label}</button>`).join('')}</div>` : '';
    return `<div class="modal-tabs">${tabs.map(([id, label]) =>
      `<button class="modal-tab ${isBuildings && id === 'buildings' ? 'active' : tab === id ? 'active' : ''}" data-tab="${id}">${label}</button>`).join('')}</div>
      ${chips}
      <div class="cards-grid" style="margin-top:12px">${cards}</div>`;
  }

  warehouseBody() {
    const cat = this.game.catalog, p = this.game.state.player;
    const items = Object.entries(p.inventory).filter(([, n]) => n > 0);
    const total = items.reduce((sum, [id, n]) => sum + (cat.sellPrices[id] || 0) * n, 0);
    const seeds = Object.entries(p.seeds).filter(([, n]) => n > 0);
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px">
        <div><b>قيمة المحصول والم منتجات: ${total} 🪙</b></div>
        <button class="btn btn-primary btn-small" data-sell="all" ${total ? '' : 'disabled'}>💰 بيع كل المنتجات (${total} 🪙)</button>
      </div>
      <h3 style="margin:6px 0;font-size:15px;color:#6b3f1d">📦 المنتجات في المخزن</h3>
      ${items.length ? `<div class="cards-grid">${items.map(([id, n]) => {
        const def = cat.crops[id] || cat.buildings[id] || cat.animals[id];
        const price = cat.sellPrices[id] || 0;
        const icon = def?.icon || (id === 'egg' || id === 'duck_egg' ? '🥚' : id.includes('milk') ? '🥛' : id === 'wool' || id === 'fur' ? '🧶' : id === 'honey' ? '🍯' : id === 'truffle' ? '🍄' : cat.tools[id]?.icon || '📦');
        const name = def?.name || cat.productNames[id] || cat.tools[id]?.name || id;
        return `<div class="card">${itemIconHTML(id, icon)}
          <div class="card-title">${name} ×${n}</div>
          <div class="card-price">${price ? `${price} 🪙 للوحدة` : 'أداة / مستلزم'}</div>
          ${price ? `<div class="card-actions"><button class="btn btn-small" data-sell="${id}:1">بيع 1</button><button class="btn btn-small btn-primary" data-sell="${id}:${n}">بيع الكل</button></div>` : ''}</div>`;
      }).join('')}</div>` : '<p style="color:#7a542f">المخزن فارغ. احصد محاصيلك أو اجمع البيض واللبن والصوف والعسل!</p>'}
      <h3 style="margin:18px 0 6px;font-size:15px;color:#6b3f1d">🌱 البذور المتوفرة</h3>
      <div class="cards-grid">${seeds.length ? seeds.map(([id, n]) => {
        const c = cat.crops[id];
        return `<div class="card"><div class="card-icon">${c.icon}</div><div class="card-title">بذور ${c.name} ×${n}</div>
          <div class="card-sub">اختر أداة البذر ثم ازرع في أرض محروثة</div></div>`;
      }).join('') : '<p>لا تملك بذوراً، اشترِ من المتجر.</p>'}</div>`;
  }

  leaderboardBody() {
    const list = this.game.state.leaderboard || [];
    const myId = this.game.state.player.id;
    return `<p style="margin:0 0 10px;font-size:13px;color:#6b4a28">الترتيب يتحدث لحظياً ومرتب دائماً حسب <b>أعلى مستوى</b> ثم الخبرة. اضغط «زيارة» لتشاهد مزرعة أي لاعب وتتفاعل معها مباشرة!</p>
      ${list.map((p, i) => `<div class="leader-row ${p.id === myId ? 'me' : ''}">
        <div class="leader-rank ${i < 3 ? 'top' + (i + 1) : ''}">${i + 1}</div>
        <div class="leader-info"><b>${i === 0 ? '👑 ' : ''}${p.name} ${p.id === myId ? '(مزرعتك)' : ''}</b>
        <small>المستوى ${p.level} • ${p.title} • ${p.xp.toLocaleString('ar-EG')} XP</small></div>
        <div class="leader-stats">${p.animals} 🐾 · ${p.buildings} 🏠<br>قيمة المزرعة ${p.farmValue.toLocaleString('ar-EG')} 🪙</div>
        ${p.id === myId ? '' : `<button class="btn btn-small" data-visit="${p.id}">👁️ زيارة</button>`}
      </div>`).join('')}`;
  }

  questsBody() {
    const cat = this.game.catalog, p = this.game.state.player;
    return `<p style="margin:0 0 10px;font-size:13px;color:#6b4a28">أنجز المهام لجمع عملات وخبرة إضافية ورفع مستوى مزرعتك بسرعة.</p>
      ${cat.quests.map(q => {
        const st = p.quests[q.id] || { progress: 0, claimed: false };
        const done = st.progress >= q.target;
        return `<div class="quest-row"><div style="font-size:22px">${st.claimed ? '✅' : done ? '🎁' : '📜'}</div>
          <div style="flex:1"><b>${q.name}</b><div style="font-size:11px;color:#7a542f">${q.desc} • المكافأة: ${q.rewardCoins} 🪙 + ${q.rewardXp} XP</div>
          <div class="progress-track" style="margin-top:5px"><div class="progress-fill" style="width:${Math.min(100, st.progress / q.target * 100)}%"></div></div></div>
          <div style="font-size:12px;white-space:nowrap">${st.progress}/${q.target}</div>
          ${done && !st.claimed ? `<button class="btn btn-small btn-primary" data-claim="${q.id}">استلام</button>` : ''}
        </div>`;
      }).join('')}`;
  }

  chatBody() {
    const msgs = this.game.state.chat || [];
    return `<div class="chat-messages">${msgs.length ? msgs.map(m =>
      `<div class="chat-row"><b>${m.name}:</b> <span>${this.escape(m.text)}</span><small>${new Date(m.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</small></div>`
    ).join('') : '<p style="color:#7a542f">لا توجد رسائل بعد، كن أول من يرحّب بالمزارعين!</p>'}</div>
      <div class="chat-input-row"><input id="chat-input" maxlength="180" placeholder="اكتب رسالة لكل المزارعين..." />
      <button class="btn" id="chat-send">إرسال</button></div>`;
  }

  helpBody() {
    return `<div class="help-text">
      <h3>🌱 دورة الزراعة (مثل المزرعة السعيدة 2010)</h3>
      <ul>
        <li>اختر <b>المعول ⛏️</b> واضغط على قطعة عشبية لتحرثها.</li>
        <li>اختر <b>البذر 🌱</b>، حدّد نوع البذور من القائمة الجانبية، ثم اضغط على الأرض المحروثة.</li>
        <li><b>السقي 💧</b> يسرّع النمو، و<b>السماد ✨</b> يدفع المحصول مرحلة كاملة للأمام.</li>
        <li>يمر المحصول بـ 4–5 مراحل نمو مرئية حتى يصبح جاهزاً للـ<b>الحصاد 🧺</b>. بعض المحاصيل (الطماطم، الفراولة، العنب، التفاح) تنمو مجدداً بعد الحصاد!</li>
        <li>قد تظهر <b>أعشاب ضارة 🌿</b> أو <b>حشرات 🐛</b> أو <b>جفاف</b>، عالجها بأداة العلاج أو السقي.</li>
      </ul>
      <h3>🐄 الحيوانات والحصول على المنتجات</h3>
      <ul>
        <li>اشترِ حيواناً من المتجر وضعه على قطعة فارغة. كل حيوان له صوته وحركاته الخاصة.</li>
        <li>عندما <b>يجوع 🍽️</b> تظهر عليه علامة الجوع ويتحرك ببطء ويتدلى رأسه، فأطعمه بالعلف 🌾 فيبدأ <b>بالأكل</b> ثم يصبح <b>شبعاناً وسعيداً</b>.</li>
        <li>الحيوان الشبعان ينتج: 🥚 بيض، 🥛 لبن، 🧶 صوف وفرو، 🍄 كمأة. اضغط أداة الجمع لاقتناء المنتج مع حركة خاصة (حلب/جزّ/جمع بيض) وصوت مخصص.</li>
      </ul>
      <h3>🐝 النحل والكلب والمباني</h3>
      <ul>
        <li><b>خلية النحل 🐝</b> يخرج منها سرب نحل يتطاير فوق الزرع والزهور، يلقّح المحاصيل فيسرّع نموها ويزيد حصادها، وينتج 🍯 عسلاً يُجمع!</li>
        <li><b>بيت الكلب 🐕</b> يجوب كلبه المزرعة ويحمي محاصيلك من اللصوص.</li>
        <li><b>البئر 🪣</b> يسقي الأرض المجاورة تلقائياً، و<b>الفزّاعة</b> تقلّل الحشرات، و<b>الطاحونة والنافورة</b> تجمّل المزرعة.</li>
      </ul>
      <h3>🏆 زيارة المزارع والترتيب</h3>
      <ul>
        <li>لوحة المتصدرين مرتبة دائماً <b>حسب أعلى مستوى</b>. اضغط «زيارة» أمام أي لاعب لتشاهد مزرعته الحية لحظياً مع كل من يزرع فيها.</li>
        <li>في مزرعة الجار يمكنك <b>السرقة 🧺</b> من المحاصيل الناضجة، أو <b>المساعدة 💧</b> بالسقي وعلاج المحاصيل وإطعام الحيوانات مقابل خبرة وعملات.</li>
        <li>الطقس يتغير (مشمس 🌧️ ممطر ⛅ غائم 🌤️ حار) ويؤثر على سرعة النمو والجوع، ويتعاقب الليل والنهار مع يراعات وتوهج المباني.</li>
      </ul>
      <h3>⌨️ اختصارات</h3>
      <p>الأرقام 1–8 لاختيار الأدوات، سحب الأرض لتحريك الكاميرا، عجلة الفأرة للتكبير، Esc لإغلاق النافذة.</p>
    </div>`;
  }

  kitchenBody() {
    const cat = this.game.catalog, p = this.game.state.player;
    const active = p.crafts || [];
    const tab = this.modalTab || 'recipes';
    const recipes = Object.values(cat.recipes).map(r => {
      const locked = p.level < r.level;
      const ing = Object.entries(r.ingredients).map(([id, n]) => {
        const def = cat.crops[id] || cat.buildings[id] || cat.animals[id];
        const have = p.inventory[id] || 0;
        const icon = def?.icon || (id === 'egg' ? '🥚' : id.includes('milk') ? '🥛' : id === 'honey' ? '🍯' : id);
        const ok = have >= n;
        return `<span style="${ok ? 'color:#2f7a20' : 'color:#c0392b'}">${icon} ${have}/${n}</span>`;
      }).join(' · ');
      const reward = r.output
        ? Object.entries(r.output).map(([k, v]) => `${v} × ${cat.tools[k]?.icon || k}`).join('، ')
        : `${r.sellPrice} 🪙 عند البيع`;
      return `<div class="card ${locked ? 'locked' : ''}">
        <div class="card-icon">${r.icon}</div>
        <div class="card-title">${r.name}</div>
        <div class="card-sub">${ing}<br>${r.desc}<br>⏱️ ${r.time}ث • +${r.xp} XP • ${reward}</div>
        <div class="card-actions"><button class="btn btn-small" data-craft="${r.id}" ${locked ? 'disabled' : ''}>
          ${locked ? `المستوى ${r.level}` : '🍳 ابدأ التحضير'}</button></div>
      </div>`;
    }).join('');
    const orders = active.length ? active.map(c => {
      const def = cat.recipes[c.recipe];
      const pct = Math.min(100, Math.round(c.progress / c.time * 100));
      return `<div class="quest-row">
        <div style="font-size:24px">${c.status === 'ready' ? def.icon : '🔥'}</div>
        <div style="flex:1"><b>${def.icon} ${def.name}</b>
          <div style="font-size:11px;color:#7a542f">${c.status === 'ready' ? 'جاهز للاستلام!' : `يُحضّر… ${pct}%`}</div>
          <div class="progress-track" style="margin-top:5px"><div class="progress-fill" style="width:${pct}%"></div></div></div>
        ${c.status === 'ready'
          ? `<button class="btn btn-small" data-collect-craft="${c.id}">🧺 استلام</button>`
          : `<button class="btn btn-small btn-wood" data-cancel-craft="${c.id}">إلغاء</button>`}
      </div>`;
    }).join('') : '<p style="color:#7a542f">لا توجد طلبات في الأفران الآن. اختر وصفة وابدأ الطبخ!</p>';

    return `<div class="modal-tabs">
        <button class="modal-tab ${tab === 'recipes' ? 'active' : ''}" data-tab="recipes">🍰 الوصفات</button>
        <button class="modal-tab ${tab === 'orders' ? 'active' : ''}" data-tab="orders">🔥 الأفران (${active.length}/3)</button>
      </div>
      ${tab === 'orders'
        ? `<div style="margin-top:12px">${orders}</div>`
        : `<p style="margin:8px 0;font-size:12px;color:#6b4a28">حوّل محاصيلك ومنتجات الحيوانات والعسل إلى أطباق ومصنوعات أعلى قيمة، أو اصنع علفاً وسماداً لمزرعتك!</p>
           <div class="cards-grid">${recipes}</div>`}`;
  }

  friendsBody() {
    const g = this.game, p = g.state.player, cat = g.catalog;
    const tab = this.modalTab || 'friends';
    const friendRows = (p.friends || []).map(id => {
      const f = (g.state.leaderboard || []).find(x => x.id === id);
      if (!f) return '';
      return `<div class="leader-row">
        <div class="leader-rank">${f.level}</div>
        <div class="leader-info"><b>${f.name}</b><small>${f.title} • ${f.xp.toLocaleString('ar-EG')} XP</small></div>
        <button class="btn btn-small" data-visit="${f.id}">👁️ زيارة</button>
        <button class="btn btn-small btn-primary" data-gift-target="${f.id}" data-gift-name="${this.escape(f.name)}">🎁 هدية</button>
      </div>`;
    }).join('') || '<p style="color:#7a542f">ليس لديك أصدقاء بعد. افتح لوحة المتصدرين أو زُر مزرعة لاعب ثم أضفه كصديق!</p>';

    const gifts = Object.values(cat.gifts).map(gf =>
      `<div class="card">
        <div class="card-icon">${gf.icon}</div><div class="card-title">${gf.name}</div>
        <div class="card-price">${gf.price} 🪙</div>
        <div class="card-actions"><button class="btn btn-small" data-send-gift="${gf.id}">إرسال 🎁</button></div>
      </div>`).join('');

    const suggested = (g.state.leaderboard || []).filter(x => x.id !== p.id && !(p.friends || []).includes(x.id))
      .slice(0, 6).map(f => `<div class="leader-row">
        <div class="leader-rank">${f.level}</div>
        <div class="leader-info"><b>${f.name}</b><small>${f.title}</small></div>
        <button class="btn btn-small" data-add-friend="${f.id}">💚 إضافة</button>
        <button class="btn btn-small btn-wood" data-visit="${f.id}">👁️ زيارة</button>
      </div>`).join('');

    return `<div class="modal-tabs">
        <button class="modal-tab ${tab === 'friends' ? 'active' : ''}" data-tab="friends">💚 أصدقائي (${(p.friends || []).length})</button>
        <button class="modal-tab ${tab === 'gifts' ? 'active' : ''}" data-tab="gifts">🎁 إرسال هدية</button>
      </div>
      ${tab === 'friends'
        ? `<div style="margin-top:12px"><h3 style="font-size:14px;color:#6b3f1d">أصدقاؤك</h3>${friendRows}
           <h3 style="font-size:14px;color:#6b3f1d;margin-top:16px">مزارعون قد تعجبك</h3>${suggested}</div>`
        : `<div style="margin:10px 0;font-size:12px;color:#6b4a28" id="gift-target-label">
             ${g.state.selectedGiftTarget ? `الهدية إلى: <b>${this.escape(g.state.selectedGiftName || 'لاعب')}</b>` : 'اختر صديقاً أولاً من تبويب «أصدقائي» أو من لوحة المتصدرين، ثم اختر الهدية:'}
           </div><div class="cards-grid">${gifts}</div>`}`;
  }

  mailBody() {
    const p = this.game.state.player;
    const mail = p.mail || [];
    return `<p style="margin:0 0 10px;font-size:13px;color:#6b4a28">هنا تصلك الهدايا من أصدقائك وأخبار المزرعة.</p>
      ${mail.length ? mail.map(m => `<div class="quest-row">
        <div style="font-size:24px">${m.icon || '✉️'}</div>
        <div style="flex:1"><b>${this.escape(m.text)}</b>
          <div style="font-size:11px;color:#7a542f">${new Date(m.at).toLocaleString('ar-EG')}</div></div>
        ${m.type === 'gift'
          ? (m.claimed ? '<span style="color:#2f7a20;font-weight:bold">✅ تم الاستلام</span>'
            : `<button class="btn btn-small" data-claim-mail="${m.id}">🎁 استلام</button>`)
          : ''}
      </div>`).join('') : '<p style="color:#7a542f">بريدك فارغ حالياً.</p>'}`;
  }

  // بطاقة التوجيهات: تعرض الخطوة الحالية وتحدّث سهم الإرشاد على الخريطة
  updateTutorialCard() {
    const g = this.game, p = g.state.player;
    const el = $('#tutorial-card');
    if (!el) return;
    const step = p?.tutorial?.step ?? 0;
    if (!p || step >= TUTORIAL_STEPS.length - 1 || g.state.viewingId !== p.id) {
      el.classList.add('hidden');
      g.state.tutorialArrowTile = null;
      return;
    }
    const s = TUTORIAL_STEPS[step];
    el.classList.remove('hidden');
    el.innerHTML = `
      <h4>${s.icon} توجيه ${step + 1}/${TUTORIAL_STEPS.length - 1}</h4>
      <div class="tut-progress"><b style="width:${Math.round(step / (TUTORIAL_STEPS.length - 1) * 100)}%"></b></div>
      <div>${s.text}</div>
      <div class="tut-actions">
        <button class="primary" id="tut-next-help">خذني إليه</button>
        <button id="tut-hide">إخفاء</button>
      </div>`;
    el.querySelector('#tut-hide').onclick = () => { el.classList.add('hidden'); g.state.tutorialArrowTile = null; };
    el.querySelector('#tut-next-help').onclick = () => this.tutorialGoFocus(s.focus);
    g.state.tutorialArrowTile = this.tutorialArrowTile(g, step);
  }

  // البلاطة الهدف للسهم حسب الخطوة
  tutorialArrowTile(g, step) {
    const focus = TUTORIAL_STEPS[step]?.focus;
    if (!focus || !focus.startsWith('tile')) return null;
    const p = g.state.player;
    if (!p) return null;
    const unlocked = [...(g.state.unlockedTiles instanceof Set ? g.state.unlockedTiles : [])];
    if (focus === 'tile-empty') {
      return unlocked.find(i => !p.tiles[i]) ?? unlocked[0];
    }
    if (focus === 'tile-soil') {
      return unlocked.find(i => p.tiles[i]?.kind === 'soil') ?? null;
    }
    if (focus === 'tile-crop') {
      return unlocked.find(i => p.tiles[i]?.kind === 'crop') ?? null;
    }
    return null;
  }

  // زر «خذني إليه»: يفتح الأداة/النافذة المناسبة للخطوة
  tutorialGoFocus(focus) {
    const g = this.game;
    switch (focus) {
      case 'tile-empty': g.setTool('hoe'); break;
      case 'tile-soil': g.setTool('seed'); break;
      case 'tile-crop': g.setTool('hand'); break;
      case 'shop': this.openModal('shop', 'animals'); break;
      case 'kitchen': this.openModal('kitchen'); break;
      case 'animal': g.setTool('feed'); break;
      case 'locked': g.setTool('hand'); break;
      default: break;
    }
  }

  // لوحة تصميم المزرعة: نقل وإزالة المباني والحيوانات (تخصيص كامل)
  designBody() {
    const g = this.game, p = g.state.player, cat = g.catalog;
    const mv = g.state.pendingMove;
    const buildings = (p.buildings || []).map(b => {
      const def = cat.buildings[b.type] || {};
      return `<div class="chat-row"><span>${def.icon || '🏠'} <b>${this.escape(def.name || b.type)}</b> — بلاطة ${b.tile}</span>
        <span style="margin-right:auto;display:flex;gap:6px">
          <button class="btn btn-small" data-move-b="${b.id}">↔️ نقل</button>
          <button class="btn btn-small btn-wood" data-remove-b="${b.id}" data-price="${def.price || 0}">🗑️ إزالة</button>
        </span></div>`;
    }).join('') || '<p style="color:#7a542f">لا مبانٍ بعد — ابنِ من المتجر.</p>';
    const animals = (p.animals || []).map(a => {
      const def = cat.animals[a.type] || {};
      return `<div class="chat-row"><span>${def.icon || '🐾'} <b>${this.escape(def.name || a.type)}</b> — بلاطة ${a.tile}</span>
        <span style="margin-right:auto"><button class="btn btn-small" data-move-a="${a.id}">↔️ نقل</button></span></div>`;
    }).join('') || '<p style="color:#7a542f">لا حيوانات بعد — اشترِ من المتجر.</p>';
    return `
      <p style="font-size:12px;color:#6b3f1d;margin:4px 0 10px">🎨 صمّم مدينتك: اضغط «نقل» ثم اضغط أي بلاطة مفتوحة فارغة لوضع العنصر فيها. الإزالة تسترد 40% من السعر.</p>
      ${mv ? `<div class="chat-row" style="background:#fff3d0"><b>وضع النقل نشط — اضغط البلاطة الهدف الآن</b> <button class="btn btn-small btn-wood" id="cancel-move" style="margin-right:auto">إلغاء</button></div>` : ''}
      <h3 style="font-size:14px;color:#6b3f1d;margin:10px 0 6px">🏠 المباني (${(p.buildings || []).length})</h3>
      ${buildings}
      <h3 style="font-size:14px;color:#6b3f1d;margin:14px 0 6px">🐾 الحيوانات (${(p.animals || []).length})</h3>
      ${animals}`;
  }

  statsBody() {
    const g = this.game, p = g.state.player, cat = g.catalog;
    const info = cat.levelInfo(p.xp);
    const s = p.stats || {};
    const rank = (g.state.leaderboard || []).findIndex(x => x.id === p.id) + 1;
    const invCount = Object.values(p.inventory).reduce((a, b) => a + b, 0);
    const rows = [
      ['🏆 الترتيب العالمي', `#${rank || '—'}`],
      ['⭐ المستوى واللقب', `${p.level} — ${info.title}`],
      ['✨ الخبرة الكلية', p.xp.toLocaleString('ar-EG')],
      ['🪙 العملات', Math.floor(p.coins).toLocaleString('ar-EG')],
      ['🌾 إجمالي الحصاد', s.harvests || 0],
      ['💧 مرات السقي', s.waters || 0],
      ['🌱 البذور المزروعة', s.plants || 0],
      ['🐾 الحيوانات المشتراة', s.animalsBought || 0],
      ['🧺 المنتجات المجمعة', s.collected || 0],
      ['🥷 عمليات السرقة', s.steals || 0],
      ['🤝 مرات المساعدة', s.helped || 0],
      ['🐕 محاولات السرقة منك', s.stolenFrom || 0],
      ['🎁 الهدايا المرسلة', s.giftsSent || 0],
      ['🍳 وصفات أُنجزت', s.craftsDone || 0],
      ['📦 أصناف في المخزن', invCount],
      ['🐄 حيوانات في المزرعة', (p.animals || []).length],
      ['🏠 مباني في المزرعة', (p.buildings || []).length]
    ];
    return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px">
      ${rows.map(([k, v]) => `<div class="leader-row" style="margin:0"><b style="font-size:13px">${k}</b><span style="margin-right:auto;font-weight:bold;color:#2f7a20">${v}</span></div>`).join('')}
    </div>
    <h3 style="font-size:14px;color:#6b3f1d;margin:16px 0 6px">🕒 سجل الزيارات الأخيرة</h3>
    ${(p.visitLog || []).length ? p.visitLog.map(v => `<div class="chat-row">👁️ زرت مزرعة <b>${this.escape(v.name)}</b><small>${new Date(v.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</small></div>`).join('') : '<p style="color:#7a542f">لم تزر مزارع أخرى بعد.</p>'}`;
  }

  bindModalBody() {
    const g = this.game;
    document.querySelectorAll('[data-tab]').forEach(el => el.addEventListener('click', () => {
      this.modalTab = el.dataset.tab; this.renderModal(); g.sound.play('click');
    }));
    document.querySelectorAll('[data-buy]').forEach(el => el.addEventListener('click', () => {
      const [kind, id, qty] = el.dataset.buy.split(':');
      g.doAction({ action: 'buy', kind, id, qty: Number(qty) });
    }));
    document.querySelectorAll('[data-place]').forEach(el => el.addEventListener('click', () => {
      const [kind, id] = el.dataset.place.split(':');
      g.state.pendingPlace = kind + ':' + id;
      g.state.tool = 'build';
      if (kind === 'a') { g.state.buildTab = 'animal'; g.state.selectedBuild = 'a:' + id; }
      else { g.state.buildTab = 'building'; g.state.selectedBuild = 'b:' + id; }
      this.closeModal();
      this.toast('اختر قطعة أرض فارغة ومفتوحة لوضعها 🗺️');
      this.hud();
    }));
    document.querySelectorAll('[data-sell]').forEach(el => el.addEventListener('click', () => {
      const [item, qty] = el.dataset.sell.split(':');
      if (item === 'all') g.doAction({ action: 'sell', all: true });
      else g.doAction({ action: 'sell', item, qty: Number(qty) });
    }));
    document.querySelectorAll('[data-visit]').forEach(el => el.addEventListener('click', () => {
      g.visit(el.dataset.visit);
      this.closeModal();
    }));
    document.querySelectorAll('[data-claim]').forEach(el => el.addEventListener('click', () => {
      g.doAction({ action: 'claimQuest', questId: el.dataset.claim });
    }));
    document.querySelectorAll('[data-craft]').forEach(el => el.addEventListener('click', () => {
      g.doAction({ action: 'craft', recipeId: el.dataset.craft });
      this.modalTab = 'orders';
    }));
    document.querySelectorAll('[data-collect-craft]').forEach(el => el.addEventListener('click', () => {
      g.doAction({ action: 'collectCraft', craftId: el.dataset.collectCraft });
    }));
    document.querySelectorAll('[data-cancel-craft]').forEach(el => el.addEventListener('click', () => {
      g.doAction({ action: 'cancelCraft', craftId: el.dataset.cancelCraft });
    }));
    document.querySelectorAll('[data-add-friend]').forEach(el => el.addEventListener('click', () => {
      g.doAction({ action: 'addFriend', targetId: el.dataset.addFriend });
    }));
    document.querySelectorAll('[data-remove-friend]').forEach(el => el.addEventListener('click', () => {
      g.doAction({ action: 'removeFriend', targetId: el.dataset.removeFriend });
    }));
    document.querySelectorAll('[data-gift-target]').forEach(el => el.addEventListener('click', () => {
      g.state.selectedGiftTarget = el.dataset.giftTarget;
      g.state.selectedGiftName = el.dataset.giftName;
      this.modalTab = 'gifts';
      this.renderModal();
    }));
    document.querySelectorAll('[data-send-gift]').forEach(el => el.addEventListener('click', () => {
      if (!g.state.selectedGiftTarget) return this.toast('اختر صديقاً أولاً من تبويب «أصدقائي» 🎁', true);
      g.doAction({ action: 'sendGift', toId: g.state.selectedGiftTarget, giftId: el.dataset.sendGift });
    }));
    document.querySelectorAll('[data-claim-mail]').forEach(el => el.addEventListener('click', () => {
      g.doAction({ action: 'claimMail', mailId: el.dataset.claimMail });
    }));
    // لوحة التخصيص: نقل وإزالة
    document.querySelectorAll('[data-move-b]').forEach(el => el.addEventListener('click', () => {
      g.state.pendingMove = { type: 'building', id: el.dataset.moveB };
      this.closeModal();
      this.toast('اختر بلاطة فارغة مفتوحة لوضع المبنى 🏗️');
    }));
    document.querySelectorAll('[data-move-a]').forEach(el => el.addEventListener('click', () => {
      g.state.pendingMove = { type: 'animal', id: el.dataset.moveA };
      this.closeModal();
      this.toast('اختر بلاطة فارغة مفتوحة لوضع الحيوان 🐾');
    }));
    document.querySelectorAll('[data-remove-b]').forEach(el => el.addEventListener('click', () => {
      const refund = Math.floor((Number(el.dataset.price) || 0) * 0.4);
      if (!confirm(`هل تريد إزالة هذا المبنى؟ ستسترد ${refund} 🪙`)) return;
      g.doAction({ action: 'removeBuilding', buildingId: el.dataset.removeB });
    }));
    const cancelMove = $('#cancel-move');
    if (cancelMove) cancelMove.addEventListener('click', () => {
      g.state.pendingMove = null;
      this.renderModal();
    });
    const send = () => {
      const input = $('#chat-input');
      if (!input || !input.value.trim()) return;
      g.doAction({ action: 'chat', text: input.value.trim() });
      input.value = '';
    };
    $('#chat-send')?.addEventListener('click', send);
    $('#chat-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
  }

  escape(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
}
