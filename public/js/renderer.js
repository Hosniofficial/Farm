// الراسم الإيزومتري: الأرض، الكائنات، الطقس، الجسيمات، المؤثرات، والتفاعل
import { drawTile, drawCrop, drawAnimal, drawBuilding, drawBees, drawDog, setTilePositions, hash } from './sprites.js';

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
    this.floaters = [];
    this.clouds = Array.from({ length: 7 }, (_, i) => ({
      x: hash('cloud' + i) * 1600, y: 40 + hash('cy' + i) * 180,
      s: 0.5 + hash('cs' + i) * 0.8, v: 6 + hash('cv' + i) * 10
    }));
    this.butterflies = Array.from({ length: 6 }, (_, i) => ({
      seed: hash('bf' + i) * 100, color: ['#ffd54a', '#ff8fb1', '#9ad9ff', '#fff'][i % 4]
    }));
    this.resize();
    window.addEventListener('resize', () => this.resize());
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

  spawnFx(fx, label) {
    if (!fx) return;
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
        validTarget: state.validTarget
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
        if (b && def) drawBuilding(ctx, b, def, time);
      }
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
