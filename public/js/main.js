// نقطة الدخول: تهيئة اللعبة، ربط الشبكة، التفاعل مع الأرض، والأصوات المحيطة
import { GameApi } from './api.js';
import { SoundEngine } from './audio.js';
import { FarmRenderer } from './renderer.js';
import { GameUI } from './ui.js';
import { setVisitingMode } from './sprites.js';
import { loadSprites } from './assets.js';

const $ = sel => document.querySelector(sel);

class HappyFarm {
  constructor() {
    this.api = new GameApi();
    this.sound = new SoundEngine();
    this.state = {
      player: null, owner: null, viewingId: null,
      meta: {}, leaderboard: [], chat: [],
      catalog: null, tool: 'hand', selectedSeed: 'wheat',
      selectedBuild: 'b:beehive', buildTab: 'building',
      pendingPlace: null, unlockedTiles: new Set(),
      hoverTile: -1, validTarget: false, showLocks: true,
      selectedGiftTarget: null, selectedGiftName: null,
      pendingMove: null
    };
    this.ui = new GameUI(this);
    this.renderer = null;
    this.lastAmbient = 0;
    this.drag = null;
  }

  async boot() {
    const raw = await this.api.catalog();
    const catalog = {
      ...raw,
      levelInfo(xp) {
        let current = this.levels[0];
        for (const l of this.levels) if (xp >= l.xp) current = l;
        const next = this.levels[current.level] || null;
        return {
          level: current.level, title: current.title,
          unlockedPlots: current.plots,
          progress: next ? Math.min(1, (xp - current.xp) / (next.xp - current.xp)) : 1
        };
      },
      sellPrices: {},
      productNames: {}
    };
    for (const c of Object.values(catalog.crops)) catalog.sellPrices[c.id] = c.sellPrice;
    for (const a of Object.values(catalog.animals)) {
      catalog.sellPrices[a.product] = a.productPrice;
      catalog.productNames[a.product] = a.productName;
    }
    for (const b of Object.values(catalog.buildings)) {
      if (b.product) { catalog.sellPrices[b.product] = b.productPrice; catalog.productNames[b.product] = b.productName; }
    }
    this.state.catalog = catalog;
    this.renderer = new FarmRenderer($('#farm-canvas'), catalog);
    loadSprites(); // تحميل صور الحيوانات والمباني المولّدة مسبقاً

    $('#play-btn').addEventListener('click', () => this.start());
    $('#player-name').addEventListener('keydown', e => { if (e.key === 'Enter') this.start(); });

    // استعادة الجلسة تلقائياً
    if (this.api.token) {
      try {
        const data = await this.api.getPlayer();
        $('#player-name').value = data.player.name;
        const fresh = document.createElement('button');
        fresh.className = 'btn btn-small btn-wood';
        fresh.style.marginTop = '8px';
        fresh.textContent = '🌱 إنشاء مزرعة جديدة';
        fresh.addEventListener('click', () => {
          localStorage.removeItem('farm_token');
          location.reload();
        });
        $('.login-form').appendChild(fresh);
      } catch { localStorage.removeItem('farm_token'); }
    }
    this.bindNetwork();
    this.bindCanvas();
    this.loop(performance.now());
  }

  async start() {
    const name = ($('#player-name').value || '').trim() || 'مزرعة السعيدة';
    this.sound.init();
    this.sound.play('plant');
    $('#play-btn').disabled = true;
    try {
      const data = await this.api.join(name);
      this.enterGame(data);
    } catch (err) {
      this.ui.toast(err.message, true);
      $('#play-btn').disabled = false;
    }
  }

  enterGame(data) {
    $('#login-screen').classList.add('hidden');
    $('#game-screen').classList.remove('hidden');
    this.state.player = data.player;
    this.state.viewingId = data.player.id;
    this.state.owner = data.player;
    this.state.meta = data.meta || this.state.meta;
    this.state.leaderboard = data.leaderboard || [];
    this.state.chat = data.chat || [];
    this.refreshUnlocked();
    this.api.subscribe(data.player.id);
    this.ui.hud();
    this.ui.toast(`أهلاً بك في مزرعتك يا ${data.player.name}! 🌻 ابدأ بحرث الأرض ⛏️ ثم زراعة القمح 🌱`);
  }

  bindNetwork() {
    this.api.on('farm', msg => {
      if (msg.ownerId !== this.state.viewingId) return;
      this.state.owner = msg.player;
      if (msg.player.id === this.state.player?.id) this.state.player = msg.player;
      this.refreshUnlocked();
      this.ui.hud();
    });
    this.api.on('update', msg => {
      if (msg.ownerId === this.state.viewingId) {
        this.state.owner = msg.player;
        if (msg.player.id === this.state.player?.id) this.state.player = msg.player;
        this.refreshUnlocked();
        this.ui.hud();
      } else if (msg.ownerId === this.state.player?.id) {
        this.state.player = msg.player;
        this.ui.hud();
      }
    });
    this.api.on('meta', meta => {
      this.state.meta = meta;
      this.ui.hud(true);
      if (this.state.player) {
        this.sound.ambient('bee', this.state.owner?.buildings?.some(b => b.type === 'beehive') && !!this.state.owner);
        this.sound.ambient('rain', meta.weather === 'rainy' && !!this.state.owner);
      }
    });
    this.api.on('leaderboard', list => {
      this.state.leaderboard = list;
      if (this.ui.modalType === 'leaderboard') this.ui.renderModal();
    });
    this.api.on('chat', msgs => {
      this.state.chat = msgs;
      if (this.ui.modalType === 'chat') {
        const draft = $('#chat-input')?.value || '';
        this.ui.renderModal();
        if ($('#chat-input')) $('#chat-input').value = draft;
      }
    });
    this.api.on('toast', text => this.ui.toast(text));
  }

  refreshUnlocked() {
    const p = this.state.player;
    if (!p) return;
    const info = this.state.catalog.levelInfo(p.xp);
    const order = this.state.catalog.unlockOrder;
    this.state.unlockedTiles = new Set(order.slice(0, info.unlockedPlots));
  }

  setTool(id) {
    this.state.tool = id;
    if (id !== 'build') this.state.pendingPlace = null;
    this.sound.play('click');
    this.ui.hud();
  }

  visit(id) {
    if (id === this.state.player.id) return this.goHome();
    this.state.viewingId = id;
    this.state.owner = null;
    this.state.tool = 'hand';
    this.state.pendingPlace = null;
    setVisitingMode(true);
    this.api.subscribe(id);
    // تسجيل الزيارة في سجل الطرفين وتحديث إحصائيات الزيارات
    this.doAction({ action: 'visit', ownerId: id });
    this.ui.hud();
  }

  goHome() {
    if (!this.state.player) return;
    this.state.viewingId = this.state.player.id;
    this.state.owner = this.state.player;
    this.state.tool = 'hand';
    this.state.pendingPlace = null;
    setVisitingMode(false);
    this.api.subscribe(this.state.player.id);
    this.ui.hud();
  }

  async doAction(payload) {
    if (!this.state.player) return;
    try {
      const res = await this.api.action({ ...payload, ownerId: this.state.viewingId });
      if (!res.ok) {
        this.ui.toast(res.message || 'تعذّر تنفيذ الإجراء', true);
        this.sound.play('error');
        return;
      }
      if (res.message) this.ui.toast(res.message);
      if (res.fx) this.renderer.spawnFx(res.fx, res.fx.label);
      // رذاذ الحليب الحقيقي عند جمع منتج الأبقار والماعز
      if (res.fx?.type === 'collect' && res.fx.tile !== undefined &&
          /لبن/.test(res.message || '')) {
        this.renderer.spawnFx({ type: 'milkfx', tile: res.fx.tile });
      }
      if (res.sound === 'cluck' || res.sound === 'moo' || res.sound === 'baa' || res.sound === 'quack' || res.sound === 'oink' || res.sound === 'squeak') {
        const a = this.state.owner?.animals?.find(x => x.type === res.sound);
        this.sound.play(res.sound, a && a.hunger < 35 ? 'hungry' : 'happy');
      } else if (res.sound) this.sound.play(res.sound);
      if (res.leveledUp) {
        setTimeout(() => {
          this.sound.play('levelup');
          this.ui.toast(`🎉 ترقية! وصلت للمستوى ${this.state.player.level} — فُتحت أراضٍ ومحاصيل جديدة!`);
        }, 350);
      }
      this.ui.hud();
      if (!this.api.connected) {
        const data = await this.api.getFarm(this.state.viewingId);
        this.state.owner = data.player;
        if (data.player.id === this.state.player.id) this.state.player = data.player;
        this.refreshUnlocked();
        this.ui.hud();
      }
    } catch (err) {
      this.ui.toast(err.message, true);
    }
  }

  // ===== التفاعل مع الأرض =====
  bindCanvas() {
    const canvas = $('#farm-canvas');
    const tooltip = $('#tooltip');
    let pinchDist = 0;

    canvas.addEventListener('pointerdown', e => {
      this.sound.init();
      this.drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (this.drag) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
        if (Math.hypot(e.clientX - this.drag.sx, e.clientY - this.drag.sy) > 7) this.drag.moved = true;
        if (this.drag.moved) this.renderer.pan(dx, dy);
        this.drag.x = e.clientX; this.drag.y = e.clientY;
        tooltip.classList.add('hidden');
        return;
      }
      const idx = this.renderer.screenToTile(e.clientX, e.clientY);
      this.state.hoverTile = idx;
      if (idx >= 0 && this.state.owner) {
        this.showTooltip(idx, e.clientX, e.clientY);
      } else tooltip.classList.add('hidden');
    });
    canvas.addEventListener('pointerup', e => {
      if (this.drag && !this.drag.moved) {
        const idx = this.renderer.screenToTile(e.clientX, e.clientY);
        if (idx >= 0) this.handleTile(idx);
      }
      this.drag = null;
    });
    canvas.addEventListener('pointercancel', () => { this.drag = null; });
    canvas.addEventListener('pointerleave', () => { tooltip.classList.add('hidden'); this.state.hoverTile = -1; });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      this.renderer.zoomBy(e.deltaY < 0 ? 1.1 : 0.9);
    }, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  showTooltip(idx, x, y) {
    const tip = $('#tooltip');
    const { owner, player, catalog } = this.state;
    const tile = owner?.tiles?.[idx];
    const unlocked = this.state.unlockedTiles.has(idx);
    let html = '';
    if (!unlocked) {
      const rank = catalog.unlockOrder.indexOf(idx);
      const free = catalog.levelInfo(player.xp).unlockedPlots;
      const cost = 80 + Math.max(0, rank - free + 1) * 55;
      html = `<b>🔒 أرض مقفلة</b><br>${this.state.viewingId === player.id ? `اضغط لفتحها مقابل ${cost} 🪙` : 'تُفتح بمستوى أعلى'}`;
    } else if (!tile) {
      html = '<b>🌿 أرض عشبية</b><br>اختر المعول ⛏️ لحرثها';
    } else if (tile.kind === 'soil') {
      html = '<b>🟫 أرض محروثة</b><br>اختر البذر 🌱 لزراعتها';
    } else if (tile.kind === 'crop') {
      const c = catalog.crops[tile.crop];
      const pct = Math.min(100, Math.round((tile.progress || 0) / c.growTime * 100));
      const status = tile.withered ? '🥀 ذابل' : pct >= 100 ? '✅ جاهز للحصاد!' : `🌱 نمو ${pct}%`;
      html = `<b>${c.icon} ${c.name}</b><br>${status}`;
      if ((tile.wateredUntil || 0) > Date.now()) html += '<br>💧 مسقية';
      if ((tile.fertilizedUntil || 0) > Date.now()) html += ' ✨ مسمّدة';
      if (tile.pest) html += '<br>🐛 تحتاج مبيداً';
      if (tile.weed) html += '<br>🌿 أعشاب ضارة';
      if (tile.drought) html += '<br>🏜️ جفاف — اسقِها';
    } else if (tile.kind === 'animal') {
      const a = owner.animals.find(x => x.id === tile.animalId);
      const def = a && catalog.animals[a.type];
      if (a && def) {
        const st = a.state === 'hungry' ? '🍽️ جائع' : a.state === 'eating' ? '😋 يأكل' : a.state === 'happy' ? '😊 سعيد' : '🐾 هادئ';
        html = `<b>${def.icon} ${def.name}</b><br>${st} • الشبع ${Math.round(a.hunger)}%`;
        if (a.productReady) html += `<br>✨ جاهز: ${def.productIcon} ${def.productName}`;
      }
    } else if (tile.kind === 'building') {
      const b = owner.buildings.find(x => x.id === (tile.buildingId || tile.instanceId));
      const def = b && catalog.buildings[b.type];
      if (b && def) {
        html = `<b>${def.icon} ${def.name}</b><br>${def.desc || ''}`;
        if (b.productReady) html += `<br>✨ جاهز: ${def.productIcon} ${def.productName}`;
      }
    }
    tip.innerHTML = html;
    tip.classList.remove('hidden');
    const tw = tip.offsetWidth || 180;
    tip.style.left = Math.min(window.innerWidth - tw - 8, x + 14) + 'px';
    tip.style.top = Math.min(window.innerHeight - 100, y + 14) + 'px';
  }

  computeValidTarget(idx) {
    const { tool, player, owner, viewingId, catalog } = this.state;
    if (!owner) return false;
    const mine = viewingId === player.id;
    const unlocked = this.state.unlockedTiles.has(idx);
    if (!unlocked) return mine && (tool === 'hoe' || tool === 'hand' || tool === 'build');
    const tile = owner.tiles[idx];
    if (this.state.pendingPlace) return mine && !tile;
    switch (tool) {
      case 'hoe': return mine && !tile;
      case 'seed': return mine && tile?.kind === 'soil' && (player.seeds[this.state.selectedSeed] || 0) > 0;
      case 'water': return (tile?.kind === 'crop' || tile?.kind === 'soil');
      case 'fertilizer': return mine && tile?.kind === 'crop' && !tile.withered && (player.inventory.fertilizer || 0) > 0;
      case 'cure': return tile?.kind === 'crop' && (tile.pest || tile.weed || tile.drought);
      case 'feed': return tile?.kind === 'animal';
      case 'build': return mine && !tile;
      case 'hand': {
        if (tile?.kind === 'crop') {
          const c = catalog.crops[tile.crop];
          return (tile.progress >= c.growTime && !tile.withered) || tile.pest || tile.weed || tile.withered;
        }
        if (tile?.kind === 'animal') {
          const a = owner.animals.find(x => x.id === tile.animalId);
          return !!a && (a.productReady || a.hunger < 70);
        }
        if (tile?.kind === 'building') {
          const b = owner.buildings.find(x => x.id === (tile.buildingId || tile.instanceId));
          return !!b?.productReady;
        }
        return false;
      }
    }
    return false;
  }

  handleTile(idx) {
    if (!this.state.player || !this.state.owner) return;
    const { tool, player, owner, catalog } = this.state;
    const mine = this.state.viewingId === player.id;
    const unlocked = this.state.unlockedTiles.has(idx);
    const tile = owner.tiles[idx];

    if (!unlocked) {
      if (!mine) return this.ui.toast('هذه القطعة مقفلة في مزرعة الجار', true);
      const rank = catalog.unlockOrder.indexOf(idx);
      const free = catalog.levelInfo(player.xp).unlockedPlots;
      const cost = 80 + Math.max(0, rank - free + 1) * 55;
      return this.doAction({ action: 'unlockPlot', tile: idx });
    }

    if (this.state.pendingPlace && mine) {
      if (tile) return this.ui.toast('اختر قطعة عشبية فارغة', true);
      const [kind, id] = this.state.pendingPlace.split(':');
      this.doAction({ action: 'buy', kind: kind === 'a' ? 'animal' : 'building', id, tile: idx });
      this.state.pendingPlace = null;
      this.ui.hud();
      return;
    }

    // نقل مبنى/حيوان في وضع التخصيص
    if (this.state.pendingMove && mine) {
      const mv = this.state.pendingMove;
      const action = mv.type === 'building' ? 'moveBuilding' : 'moveAnimal';
      const idKey = mv.type === 'building' ? 'buildingId' : 'animalId';
      this.doAction({ action, [idKey]: mv.id, tile: idx });
      this.state.pendingMove = null;
      this.ui.hud();
      return;
    }

    switch (tool) {
      case 'hoe':
        if (!mine) break;
        return this.doAction({ action: 'till', tile: idx });
      case 'seed':
        if (!mine) break;
        return this.doAction({ action: 'plant', tile: idx, crop: this.state.selectedSeed });
      case 'water':
        return this.doAction({ action: 'water', tile: idx });
      case 'fertilizer':
        if (!mine) break;
        return this.doAction({ action: 'fertilize', tile: idx });
      case 'cure':
        return this.doAction({ action: 'cure', tile: idx });
      case 'feed': {
        if (tile?.kind !== 'animal') return this.ui.toast('اضغط على حيوان لإطعامه 🌾', true);
        return this.doAction({ action: 'feed', animalId: tile.animalId });
      }
      case 'build':
        if (!mine) break;
        if (tile) return this.ui.toast('هذه القطعة مستخدمة، اختر قطعة فارغة');
        this.ui.openModal('shop', 'buildings');
        return;
      case 'hand': {
        if (tile?.kind === 'crop') {
          const c = catalog.crops[tile.crop];
          if (tile.progress >= c.growTime && !tile.withered) return this.doAction({ action: 'harvest', tile: idx });
          if (tile.pest || tile.weed) return this.doAction({ action: 'cure', tile: idx });
          if (tile.withered || tile.kind === 'soil') return this.doAction({ action: 'clear', tile: idx });
          if (tile.drought) return this.doAction({ action: 'water', tile: idx });
          return this.ui.toast(`${c.icon} ${c.name}: ${Math.min(100, Math.round(tile.progress / c.growTime * 100))}% — اسقِه 💧 أو سمّده ✨`);
        }
        if (tile?.kind === 'animal') {
          const a = owner.animals.find(x => x.id === tile.animalId);
          const def = a && catalog.animals[a.type];
          if (!a || !def) return;
          if (a.productReady && mine) return this.doAction({ action: 'collect', animalId: a.id });
          if (a.hunger < 70) return this.doAction({ action: 'feed', animalId: a.id });
          this.sound.play(def.sound, 'happy');
          return this.ui.toast(`${def.icon} ${def.name} سعيدة وشبعانة! الشبع ${Math.round(a.hunger)}%`);
        }
        if (tile?.kind === 'building') {
          const b = owner.buildings.find(x => x.id === (tile.buildingId || tile.instanceId));
          const def = b && catalog.buildings[b.type];
          if (b?.productReady && mine) return this.doAction({ action: 'collect', buildingId: b.id });
          if (def) {
            if (def.sound) this.sound.play(def.sound);
            return this.ui.toast(`${def.icon} ${def.name}: ${def.desc}`);
          }
        }
        if (!tile && mine) return this.doAction({ action: 'till', tile: idx });
        return;
      }
    }
  }

  // أصوات الحيوانات والطيور المحيطة
  ambientSounds() {
    if (!this.sound.enabled || !this.state.owner) return;
    const now = Date.now();
    if (now - this.lastAmbient < 9000) return;
    this.lastAmbient = now;
    const animals = this.state.owner.animals;
    if (animals.length && Math.random() < 0.75) {
      const a = animals[Math.floor(Math.random() * animals.length)];
      const def = this.state.catalog.animals[a.type];
      if (def) this.sound.play(def.sound, a.hunger < 35 ? 'hungry' : 'happy');
    } else if (Math.random() < 0.5) {
      this.sound.play('bird');
    }
  }

  loop(time) {
    if (this.state.owner) {
      this.state.validTarget = this.state.hoverTile >= 0 ? this.computeValidTarget(this.state.hoverTile) : false;
      this.renderer.render(this.state, time);
      this.ambientSounds();
    }
    requestAnimationFrame(t => this.loop(t));
  }
}

const game = new HappyFarm();
window.farmGame = game;
game.boot();
