// الراسم الإيزومتري: الأرض، الكائنات، الطقس، الجسيمات، المؤثرات، والتفاعل
import { drawTile, drawCrop, drawAnimal, drawBuilding, drawBees, drawDog, setTilePositions, hash } from './sprites.js';
import { getSprite } from './assets.js';

const GRID_SIZE = 8; // يطابق gridSize في /api/catalog
const TW = 88, TH = 44;
const GEOM = { tw: TW, th: TH };

export class FarmRenderer {
  constructor(canvas, catalog) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.catalog = catalog;
    this.backdrop = new Image();
    this.backdrop.src = '/assets/farm-backdrop.png';
    this.cam = { x: 0, y: 0, zoom: 1 };
    this.particles = [];
    this.sequences = []; // تسلسلات إطارات المؤثرات (رذاذ الحليب)
    this.floaters = [];
    this.clouds = Array.from({ length: 7 }, (_, i) => ({
      x: hash('cloud' + i) * 1600, y: 40 + hash('cy' + i) * 180,
      s: 0.5 + hash('cs' + i) * 0.8, v: 6 + hash('cv' + i) * 10
    }));
    this.butterflies = Array.from({ length: 6 }, (_, i) => ({
      seed: hash('bf' + i) * 100, color: ['#ffd54a', '#ff8fb1', '#9ad9ff', '#fff'][i % 4]
    }));
    // ترتيب فتح القطع (مطابق للخادم) + تخطيط الجزيرة المتدرج
    this.unlockOrder = catalog.unlockOrder || Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i);
    this.unlockRank = new Map(this.unlockOrder.map((tile, idx) => [tile, idx]));
    this._layout = { key: -1, nextUnlocks: new Map(), wilds: new Map(), tier: 0 };
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  // تخطيط الجزيرة: مراحل الشكل حسب عدد القطع المفتوحة + لافتات التوسعة + البريّة
  islandLayout(unlockedTiles) {
    const n = unlockedTiles.size;
    if (this._layout.key === n) return this._layout;
    const tier = n >= 44 ? 4 : n >= 32 ? 3 : n >= 20 ? 2 : n >= 12 ? 1 : 0;
    const nextUnlocks = new Map();
    for (let k = n; k < Math.min(n + 4, this.unlockOrder.length); k++) {
      const tile = this.unlockOrder[k];
      const step = k + 1 - n;
      const unit = step > 32 ? 120 : step > 20 ? 85 : 55;
      nextUnlocks.set(tile, Math.floor(80 + Math.max(0, step) * unit + Math.max(0, step - 12) * 25));
    }
    // البريّة: أشجار وصخور وأزهار على القطع غير المفتوحة (حتمية حسب الرمز)
    const wilds = new Map();
    for (const [tile, rank] of this.unlockRank) {
      if (unlockedTiles.has(tile)) continue;
      const r = hash('w' + tile);
      wilds.set(tile, r > 0.82 ? 'tree' : r > 0.68 ? 'bush' : r > 0.58 ? 'rock' : r > 0.5 ? 'flowerpatch' : r > 0.45 ? 'stump' : null);
    }
    this._layout = { key: n, tier, nextUnlocks, wilds };
    return this._layout;
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.baseScale = Math.max(0.48, Math.min(
      (this.w - (this.w < 700 ? 90 : 200)) / (GRID_SIZE * TW),
      (this.h - (this.w < 700 ? 240 : 220)) / (GRID_SIZE * TH + 80),
      1.35
    ));
    this.originX = this.w / 2 - (this.w < 700 ? 12 : 0);
    this.originY = Math.max(150, this.h * 0.31);
  }

  tileToScreen(tile) {
    const col = tile % GRID_SIZE, row = Math.floor(tile / GRID_SIZE);
    const lx = (col - row) * TW / 2;
    const ly = (col + row) * TH / 2;
    return {
      x: this.originX + (lx * this.baseScale + this.cam.x) * this.cam.zoom,
      y: this.originY + (ly * this.baseScale + this.cam.y) * this.cam.zoom
    };
  }

  screenToTile(sx, sy) {
    const lx = ((sx - this.originX) / this.cam.zoom - this.cam.x) / this.baseScale;
    const ly = ((sy - this.originY) / this.cam.zoom - this.cam.y) / this.baseScale;
    const col = Math.floor((lx / (TW / 2) + ly / (TH / 2)) / 2 + 0.5);
    const row = Math.floor((ly / (TH / 2) - lx / (TW / 2)) / 2 + 0.5);
    if (col < 0 || row < 0 || col >= GRID_SIZE || row >= GRID_SIZE) return -1;
    // التحقق من أن النقطة داخل المعين
    const cx = (col - row) * TW / 2, cy = (col + row) * TH / 2;
    if (Math.abs(lx - cx) / (TW / 2) + Math.abs(ly - cy) / (TH / 2) > 1.02) return -1;
    return row * GRID_SIZE + col;
  }

  pan(dx, dy) { this.cam.x += dx / this.cam.zoom; this.cam.y += dy / this.cam.zoom; }
  zoomBy(factor) { this.cam.zoom = Math.max(0.7, Math.min(1.7, this.cam.zoom * factor)); }

  // ===== زينة حواف الجزيرة (تتغير مع مراحل التوسعة) =====
  drawRimTree(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.ellipse(0, 2, 16, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,60,12,.18)'; ctx.fill();
    ctx.fillStyle = '#7a4a24'; ctx.fillRect(-3, -14, 6, 16);
    const sway = Math.sin(t * 1.2 + x * 0.05) * 2;
    for (const [dx, dy, r, c] of [[0, -22, 13, '#4e9e3c'], [-8, -16, 10, '#5fb34a'], [8, -17, 10, '#428f33'], [0 + sway * 0.4, -30, 9, '#63bb4e']]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill();
    }
    ctx.restore();
  }
  drawRimBush(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.ellipse(0, 1, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,60,12,.15)'; ctx.fill();
    for (const [dx, dy, r, c] of [[-4, -5, 7, '#57a844'], [4, -4, 6, '#4a9a3a'], [0, -8, 6.5, '#63bb4e']]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill();
    }
    ctx.restore();
  }
  drawRimFlowers(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    for (let i = 0; i < 3; i++) {
      const fx = (i - 1) * 7 + Math.sin(t * 1.5 + i) * 1.2;
      ctx.fillStyle = '#3f8d30'; ctx.fillRect(fx - 0.7, -6, 1.4, 7);
      ctx.beginPath(); ctx.arc(fx, -7, 3, 0, Math.PI * 2);
      ctx.fillStyle = ['#ff6b8b', '#ffd54a', '#ff8fb1'][i]; ctx.fill();
      ctx.beginPath(); ctx.arc(fx, -7, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
    }
    ctx.restore();
  }
  drawRimStone(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#a8a79e'; ctx.fill();
    ctx.strokeStyle = '#7c7b73'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-2, -2, 4.5, 2.4, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#c2c1b8'; ctx.fill();
    ctx.restore();
  }
  drawWatchtower(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.1, 1.1);
    ctx.beginPath(); ctx.ellipse(0, 2, 14, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,60,12,.2)'; ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-4, -26); ctx.lineTo(4, -26); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6d4520'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#a5723a';
    for (const ly of [-8, -16]) ctx.fillRect(-6 + Math.abs(ly) * 0.08, ly, 12 - Math.abs(ly) * 0.16, 2.2);
    ctx.fillStyle = '#c84835';
    ctx.beginPath(); ctx.moveTo(-10, -26); ctx.lineTo(0, -36); ctx.lineTo(10, -26); ctx.closePath(); ctx.fill();
    // علم متمايل
    const fw = Math.sin(t * 3) * 2;
    ctx.fillStyle = '#e8c547';
    ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(11 + fw, -33); ctx.lineTo(0, -30); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  spawnFx(fx, label) {
    if (!fx) return;
    // تسلسل إطارات حقيقية (رذاذ الحليب عند الجمع)
    if (fx.type === 'milkfx') {
      const p0 = this.tileToScreen(fx.tile ?? 0);
      this.sequences.push({ kind: 'milk', x: p0.x, y: p0.y, t0: time || 0 });
      return;
    }
    const p = this.tileToScreen(fx.tile ?? 0);
    const scale = this.baseScale * this.cam.zoom;
    const colors = {
      dirt: ['#8d552c', '#b97b45', '#6d3f1d'],
      water: ['#5ec8f8', '#9be4ff', '#2fa5e0'],
      fertilize: ['#ffe45e', '#fff9a8', '#9be85b'],
      sparkle: ['#ffe45e', '#fff', '#ffd066'],
      plant: ['#7cd44d', '#b8f269', '#8d552c'],
      harvest: ['#ffe45e', '#ff9f43', '#7cd44d', '#fff'],
      heart: ['#ff6b8b', '#ff9bb3', '#ffe45e'],
      collect: ['#fff8dc', '#ffd966', '#ffffff']
    }[fx.type] || ['#fff'];
    const count = fx.type === 'harvest' ? 22 : fx.type === 'water' ? 16 : 12;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 85;
      this.particles.push({
        x: p.x + (Math.random() - 0.5) * 20 * scale,
        y: p.y - 10 * scale,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 55,
        g: fx.type === 'heart' || fx.type === 'sparkle' ? -10 : 170,
        life: 0, max: 0.65 + Math.random() * 0.65,
        size: (2.5 + Math.random() * 3.5) * scale,
        color: colors[i % colors.length],
        kind: fx.type === 'heart' ? 'heart' : fx.type === 'sparkle' || fx.type === 'fertilize' ? 'star' : 'dot'
      });
    }
    if (label) this.floaters.push({ x: p.x, y: p.y - 36 * scale, text: label, life: 0, max: 1.6 });
  }

  render(state, time) {
    const ctx = this.ctx;
    const { w, h } = this;
    const t = time / 1000;
    ctx.clearRect(0, 0, w, h);

    // خلفية المنظر الطبيعي مع إزاحة طفيفة
    if (this.backdrop.complete) {
      const bw = Math.max(w, h * 1.6), bh = Math.max(h, w * 0.62);
      ctx.drawImage(this.backdrop, (w - bw) / 2 - this.cam.x * 0.05, (h - bh) / 2 - this.cam.y * 0.05, bw, bh);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#58b7f0'); g.addColorStop(0.6, '#9fdcf7'); g.addColorStop(1, '#7bc95a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }

    // غيوم متحركة
    ctx.save(); ctx.globalAlpha = 0.78;
    for (const c of this.clouds) {
      c.x += c.v * 0.016;
      if (c.x > w + 220) c.x = -220;
      const cx = c.x - this.cam.x * 0.08, cy = c.y - this.cam.y * 0.04;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 22 * c.s, 0, Math.PI * 2);
      ctx.arc(cx + 24 * c.s, cy + 4 * c.s, 17 * c.s, 0, Math.PI * 2);
      ctx.arc(cx - 22 * c.s, cy + 5 * c.s, 15 * c.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const owner = state.owner;
    const scale = this.baseScale * this.cam.zoom;
    ctx.save();
    ctx.translate(this.originX + this.cam.x * this.cam.zoom, this.originY + this.cam.y * this.cam.zoom);
    ctx.scale(scale, scale);

    // قاعدة جزيرة المزرعة (أرض خضراء مرتفعة بمحاذاة المعين الإيزومتري)
    const hw = GRID_SIZE * TW / 2;
    const midY = (GRID_SIZE - 1) * TH / 2;
    const topY = -TH / 2 - 12, botY = (GRID_SIZE - 1) * TH + TH / 2 + 12;
    const gradient = ctx.createLinearGradient(0, topY, 0, botY);
    gradient.addColorStop(0, '#8dd45e'); gradient.addColorStop(1, '#5ea63e');
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(hw * 0.78, midY * 0.42, hw + 18, midY);
    ctx.quadraticCurveTo(hw * 0.78, midY + (botY - midY) * 0.58, 0, botY);
    ctx.quadraticCurveTo(-hw * 0.78, midY + (botY - midY) * 0.58, -hw - 18, midY);
    ctx.quadraticCurveTo(-hw * 0.78, midY * 0.42, 0, topY);
    ctx.fillStyle = gradient; ctx.fill();
    ctx.strokeStyle = '#a9e47c'; ctx.lineWidth = 3; ctx.stroke();
    // جانب ترابي أسفل الجزيرة
    ctx.beginPath();
    ctx.moveTo(-hw - 16, midY + 2);
    ctx.quadraticCurveTo(-hw * 0.78, midY + (botY - midY) * 0.58 + 2, 0, botY + 2);
    ctx.quadraticCurveTo(hw * 0.78, midY + (botY - midY) * 0.58 + 2, hw + 16, midY + 2);
    ctx.lineTo(hw + 12, midY + 20);
    ctx.quadraticCurveTo(hw * 0.78, midY + (botY - midY) * 0.58 + 20, 0, botY + 20);
    ctx.quadraticCurveTo(-hw * 0.78, midY + (botY - midY) * 0.58 + 20, -hw - 12, midY + 20);
    ctx.closePath();
    ctx.fillStyle = '#8a582e'; ctx.fill();
    ctx.strokeStyle = '#633c1b'; ctx.lineWidth = 2; ctx.stroke();

    // تخطيط الجزيرة المتدرج: زينة الحواف تتغير مع التوسعة
    const layout = this.islandLayout(state.unlockedTiles);
    const rim = (a, rIn) => {
      const x = Math.cos(a) * (hw + 18) * (rIn || 0.94);
      const y = midY + Math.sin(a) * ((botY - midY) * 1.35) * (rIn || 0.94);
      return [x, Math.max(topY + 10, Math.min(botY - 6, y))];
    };
    // أشجار زوايا الجزيرة (تبقى مع كل المراحل وتزداد لجمال الشكل)
    for (const [a, s] of [[Math.PI * 0.62, 1], [Math.PI * 0.38, 0.85], [Math.PI * 1.38, 1], [-Math.PI * 0.38, 0.8]]) {
      const [x, y] = rim(a, 0.99);
      this.drawRimTree(ctx, x, y, s, t);
    }
    if (layout.tier >= 1) {
      // حزام شجيرات على الجانبين
      for (const a of [Math.PI * 0.85, Math.PI * 1.15, -Math.PI * 0.15, Math.PI * 0.15]) {
        const [x, y] = rim(a, 0.98);
        this.drawRimBush(ctx, x, y, 0.9 + hash('rb' + a) * 0.4);
      }
    }
    if (layout.tier >= 2) {
      // أزهار حمراء حول الحافة الأمامية + أعلام التوسعة
      for (const a of [Math.PI * 0.72, Math.PI, Math.PI * 1.28]) {
        const [x, y] = rim(a, 0.97);
        this.drawRimFlowers(ctx, x, y, t);
      }
    }
    if (layout.tier >= 3) {
      // سور حجري أمامي يحيط بالجزيرة الكبيرة
      for (let i = -3; i <= 3; i++) {
        const a = Math.PI / 2 + i * 0.16;
        const [x, y] = rim(a, 1.0);
        this.drawRimStone(ctx, x, y);
      }
    }
    if (layout.tier >= 4) {
      // برج المراقبة الخشبي أعلى الجزيرة الناضجة
      const [x, y] = rim(-Math.PI / 2, 0.99);
      this.drawWatchtower(ctx, x, y, t);
    }

    setTilePositions(Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i), GEOM);

    // رسم القطع والكائنات بترتيب العمق
    const order = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i)
      .sort((a, b) => (Math.floor(a / GRID_SIZE) + a % GRID_SIZE) - (Math.floor(b / GRID_SIZE) + b % GRID_SIZE) || a - b);
    const animalById = new Map((owner?.animals || []).map(a => [a.id, a]));
    const buildingById = new Map((owner?.buildings || []).map(b => [b.id, b]));

    for (const idx of order) {
      const col = idx % GRID_SIZE, row = Math.floor(idx / GRID_SIZE);
      const lx = (col - row) * TW / 2, ly = (col + row) * TH / 2;
      const tile = owner?.tiles?.[idx] || null;
      ctx.save(); ctx.translate(lx, ly);
      drawTile(ctx, tile, idx, GEOM, time, {
        unlockedTiles: state.unlockedTiles,
        hoverTile: state.hoverTile,
        tool: state.tool,
        showLocks: state.showLocks,
        validTarget: state.validTarget,
        wild: layout.wilds.get(idx) || null,
        expandCost: layout.nextUnlocks.get(idx) || null
      });
      if (tile?.kind === 'crop') {
        const def = this.catalog.crops[tile.crop];
        if (def) {
          const ratio = Math.min(1, (tile.progress || 0) / def.growTime);
          const stage = tile.withered ? 4 : Math.min(def.stages - 1, Math.floor(ratio * def.stages));
          drawCrop(ctx, tile, stage, ratio, time, idx);
        }
      } else if (tile?.kind === 'animal') {
        const a = animalById.get(tile.animalId);
        const def = a && this.catalog.animals[a.type];
        if (a && def) drawAnimal(ctx, a, def, time, idx);
      } else if (tile?.kind === 'building') {
        const b = buildingById.get(tile.buildingId || tile.instanceId);
        const def = b && this.catalog.buildings[b.type];
        if (b && def) {
          // مرحلة امتلاء المعلف: نسبة الحيوانات الشبعانة
          if (b.type === 'trough') {
            const animals = owner?.animals || [];
            const fed = animals.filter(a => a.hunger >= 45).length;
            b.fillStage = animals.length ? Math.round(fed / animals.length * 3) : 0;
          }
          drawBuilding(ctx, b, def, time);
        }
      }
      ctx.restore();
    }

    // سهم التوجيه فوق البلاطة الهدف (بقاعدة وثم متحرك)
    if (state.tutorialArrowTile != null && state.tutorialArrowTile >= 0) {
      const tp = this.tileToScreen(state.tutorialArrowTile);
      const bob = Math.sin(t * 4) * 5;
      const as = this.baseScale * this.cam.zoom;
      ctx.save();
      ctx.translate(tp.x, tp.y - 52 * as + bob);
      ctx.scale(as, as);
      ctx.beginPath();
      ctx.moveTo(-10, -14); ctx.lineTo(10, -14); ctx.lineTo(0, 0); ctx.closePath();
      ctx.fillStyle = '#ffce3d'; ctx.fill();
      ctx.strokeStyle = '#a57c21'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -22, 14, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,206,61,.4)'; ctx.fill();
      ctx.restore();
    }

    // النحل والكلب يطيران/يجوبان فوق المزرعة
    if (owner) {
      drawBees(ctx, owner, time, this.catalog);
      drawDog(ctx, owner, time);
    }

    // فراشات
    for (const bf of this.butterflies) {
      const bx = Math.sin(t * 0.45 + bf.seed) * (hw * 0.75);
      const by = midY + Math.cos(t * 0.38 + bf.seed * 1.4) * (midY * 0.85) - 20;
      const flap = Math.abs(Math.sin(t * 14 + bf.seed)) * 4 + 1;
      ctx.save(); ctx.translate(bx, by);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = bf.color;
      ctx.beginPath(); ctx.ellipse(-flap / 2, 0, flap, 3, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(flap / 2, 0, flap, 3, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // الطقس والمؤثرات العامة
    this.drawWeather(ctx, state.meta, time, w, h);
    this.drawParticles(ctx, time / 1000);
    this.drawSequences(ctx, time);

    // لمسات حية: دخان المصانع + لمعان الماء (كالألعاب الحديثة)
    this.spawnBuildingAmbient(state, time);
    // الإضاءة الليلية
    const hour = state.meta?.hour ?? 12;
    let night = 0;
    if (hour < 6) night = 0.36;
    else if (hour < 8) night = 0.36 * (8 - hour) / 2;
    else if (hour > 18) night = 0.36 * Math.min(1, (hour - 18) / 3);
    if (night > 0.01) {
      ctx.fillStyle = `rgba(18, 28, 82, ${night})`;
      ctx.fillRect(0, 0, w, h);
      // توهج دافئ حول المباني
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const b of owner?.buildings || []) {
        const p = this.tileToScreen(b.tile);
        const g = ctx.createRadialGradient(p.x, p.y - 20, 2, p.x, p.y - 20, 60);
        g.addColorStop(0, 'rgba(255,210,110,.35)'); g.addColorStop(1, 'rgba(255,210,110,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y - 20, 60, 0, Math.PI * 2); ctx.fill();
      }
      // يراعات ليلية
      for (let i = 0; i < 14; i++) {
        const fx = (hash('ff' + i) * w + Math.sin(t + i) * 20);
        const fy = h * 0.4 + hash('fy' + i) * h * 0.45 + Math.cos(t * 1.2 + i) * 14;
        ctx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * 2 + i * 2));
        ctx.fillStyle = '#e8ff6b';
        ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  drawWeather(ctx, meta, time, w, h) {
    const weather = meta?.weather || 'sunny';
    const t = time / 1000;
    if (weather === 'rainy') {
      ctx.save();
      ctx.fillStyle = 'rgba(60, 95, 130, .16)'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(215, 240, 255, .55)'; ctx.lineWidth = 1.3;
      for (let i = 0; i < 130; i++) {
        const x = (hash('rx' + i) * (w + 200) + t * 90) % (w + 200) - 100;
        const y = (hash('ry' + i) * (h + 200) + t * 520) % (h + 200) - 100;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); ctx.stroke();
      }
      ctx.restore();
    } else if (weather === 'sunny') {
      ctx.save();
      const g = ctx.createRadialGradient(w * 0.12, h * 0.1, 10, w * 0.12, h * 0.1, 260);
      g.addColorStop(0, 'rgba(255,248,180,.30)'); g.addColorStop(1, 'rgba(255,248,180,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (weather === 'heat') {
      ctx.fillStyle = 'rgba(255, 165, 60, .09)'; ctx.fillRect(0, 0, w, h);
    }
  }

  // دخان خفيف من مداخن المصانع وبريق ماء النافورة/البحيرة/البئر
  spawnBuildingAmbient(state, time) {
    const owner = state.owner;
    if (!owner || !this._ambLast) this._ambLast = {};
    const factories = { bakery: 1, jamfactory: 1, dairy: 1, textilemill: 1 };
    const water = { fountain: 1, lake: 1, well: 1 };
    for (const b of owner.buildings || []) {
      const isFactory = factories[b.type], isWater = water[b.type];
      if (!isFactory && !isWater) continue;
      const last = this._ambLast[b.id] || 0;
      const gap = isFactory ? 0.5 : 0.9;
      if (time - last < gap) continue;
      this._ambLast[b.id] = time;
      const p = this.tileToScreen(b.tile);
      const scale = this.baseScale * this.cam.zoom;
      if (isFactory) {
        this.particles.push({
          x: p.x + (Math.random() - 0.3) * 8 * scale, y: p.y - 62 * scale,
          vx: (Math.random() - 0.5) * 9 * scale, vy: -22 * scale,
          g: -6, life: 0, max: 1.5 + Math.random() * 0.7,
          size: (4 + Math.random() * 4) * scale,
          color: Math.random() < 0.5 ? 'rgba(235,235,240,.75)' : 'rgba(215,218,228,.65)',
          kind: 'dot'
        });
      } else {
        for (let i = 0; i < 3; i++) {
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 34 * scale, y: p.y - 6 * scale,
            vx: (Math.random() - 0.5) * 10 * scale, vy: -14 * scale,
            g: 22, life: 0, max: 0.5 + Math.random() * 0.3,
            size: (1.6 + Math.random() * 2) * scale,
            color: 'rgba(150,225,255,.9)',
            kind: 'dot'
          });
        }
      }
    }
  }

  // تسلسلات الإطارات: رذاذ الحليب عند جمع منتج البقرة (5 إطارات × 90ms)
  drawSequences(ctx, time) {
    if (!this.sequences.length) return;
    const keep = [];
    for (const seq of this.sequences) {
      const elapsed = time - seq.t0;
      const idx = Math.floor(elapsed / 0.09);
      if (seq.kind === 'milk') {
        if (idx > 4) continue;
        const img = getSprite('fx', `milk_${idx}`);
        if (img) {
          const scale = this.baseScale * this.cam.zoom;
          const s = (idx === 2 ? 42 : 58) * scale;
          const w = img.width * (s / img.height);
          ctx.drawImage(img, seq.x - w / 2, seq.y - s * 0.8, w, s);
        }
        keep.push(seq);
      } else keep.push(seq);
    }
    this.sequences = keep;
  }

  drawParticles(ctx, dtOrTime) {
    // يُستدعى مع time/1000؛ نحسب الفرق.internal
    const now = performance.now();
    if (this._lastP == null) this._lastP = now;
    const dt = Math.min(0.05, (now - this._lastP) / 1000);
    this._lastP = now;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.max) { this.particles.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.save();
      ctx.globalAlpha = 1 - p.life / p.max;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.kind === 'heart') {
        ctx.font = `${p.size * 3}px sans-serif`; ctx.textAlign = 'center';
        ctx.fillText('❤️', 0, 0);
      } else if (p.kind === 'star') {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, r = k % 2 ? p.size * 0.4 : p.size;
          k ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life += dt;
      if (f.life >= f.max) { this.floaters.splice(i, 1); continue; }
      f.y -= 28 * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (f.max - f.life) * 2);
      ctx.font = 'bold 17px Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = '#3b230c';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = '#fff08a'; ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }
}
