// رسومات متجهية متحركة للمحاصيل والحيوانات والمباني والنحل (أسلوب المزرعة السعيدة 2010)
// الحيوانات والمباني ذات الصور المولّدة تُرسم من PNG مع بقاء الرسم المتجهي احتياطياً
import { getSprite, spritePath, ANIM_DEFS } from './assets.js';

// اختيار إطار الأنيمشن الحالي حسب الحالة والزمن
function animFrame(type, state, t, seed) {
  const def = ANIM_DEFS[type];
  if (!def) return null;
  const eating = state === 'eating';
  const happy = state === 'happy';
  const collected = state === 'collected';
  let frames, fps;
  if (eating) { frames = def.eat; fps = def.fps.eat; }
  else if (happy || collected) { frames = def.happy; fps = 1; }
  else { frames = def.walk; fps = def.fps.walk; }
  if (!frames || !frames.length) return null;
  const i = Math.floor(t * fps + seed) % frames.length;
  return `${type}_${frames[i]}`;
}

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967295;
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = null, lw = 1) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function circle(ctx, x, y, r, fill, stroke = null, lw = 1) { ellipse(ctx, x, y, r, r, fill, stroke, lw); }
function roundRect(ctx, x, y, w, h, r, fill, stroke = null, lw = 1) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, lw = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
}
function poly(ctx, pts, fill, stroke = null, lw = 1) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function leaf(ctx, x, y, angle, len, w, color, vein = '#3a8c2e') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -w, len, 0);
  ctx.quadraticCurveTo(len * 0.5, w, 0, 0);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = vein; ctx.lineWidth = 0.7; ctx.stroke();
  ctx.restore();
}
function star(ctx, x, y, r, color, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.38;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}

// ===== قطعة الأرض =====
export function drawTile(ctx, tile, tileIndex, geom, time, state) {
  const { tw, th } = geom;
  const hw = tw / 2, hh = th / 2;
  const t = time / 1000;
  const now = Date.now();
  const unlocked = state.unlockedTiles.has(tileIndex);
  const hovered = state.hoverTile === tileIndex;

  // ظل خفيف تحت المربع
  poly(ctx, [[0, -hh + 3], [hw, 3], [0, hh + 3], [-hw, 3]], 'rgba(24,60,15,.14)');

  if (!unlocked) {
    const g = ctx.createLinearGradient(0, -hh, 0, hh);
    g.addColorStop(0, hovered && state.tool === 'build' ? '#a2d672' : '#7cc35a');
    g.addColorStop(1, '#5ea841');
    poly(ctx, [[0, -hh], [hw, 0], [0, hh], [-hw, 0]], g, '#4a8c34', 1.2);
    // عشب وزهور صغيرة على القطع المقفلة
    const h = hash(tileIndex + 'g');
    if (h > 0.45) {
      for (let i = 0; i < 3; i++) {
        const gx = (hash(tileIndex + 'x' + i) - 0.5) * hw * 0.9;
        const gy = (hash(tileIndex + 'y' + i) - 0.5) * hh * 0.8;
        line(ctx, gx, gy, gx - 2, gy - 5, '#3f8d30', 1.3);
        line(ctx, gx, gy, gx + 2, gy - 4, '#4d9f38', 1.3);
      }
    }
    // البريّة: أشجار وشجيرات وصخور وأزهار برية على أرض لم تُفتح بعد
    const wild = state.wild;
    if (wild === 'tree') {
      ctx.fillStyle = '#7a4a24'; ctx.fillRect(-2.5, -12, 5, 13);
      const sway = Math.sin(t * 1.1 + tileIndex) * 1.5;
      for (const [dx, dy, r, c] of [[0, -18, 9, '#4e9e3c'], [-6, -13, 7, '#5fb34a'], [6, -13, 6.5, '#428f33'], [sway, -24, 6, '#63bb4e']]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
      }
    } else if (wild === 'bush') {
      for (const [dx, dy, r, c] of [[-4, -4, 5.5, '#57a844'], [4, -3, 5, '#4a9a3a'], [0, -6, 5.2, '#63bb4e']]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
      }
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc((hash(tileIndex + 'b' + i) - 0.5) * 10, -5 - hash(tileIndex + 'c' + i) * 3, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = '#e5544b'; ctx.fill();
      }
    } else if (wild === 'rock') {
      ctx.beginPath(); ctx.ellipse(0, -3, 8, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#a8a79e'; ctx.fill(); ctx.strokeStyle = '#7c7b73'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-2.5, -5, 3.6, 2, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#c6c5bc'; ctx.fill();
    } else if (wild === 'flowerpatch') {
      const cols = ['#ff6b8b', '#ffd54a', '#b97cff'];
      for (let i = 0; i < 4; i++) {
        const fx = (hash(tileIndex + 'fx' + i) - 0.5) * hw * 0.8;
        const fy = (hash(tileIndex + 'fy' + i) - 0.5) * hh * 0.8 - 4;
        line(ctx, fx, fy + 5, fx, fy, '#3f8d30', 1.2);
        ctx.beginPath(); ctx.arc(fx + Math.sin(t * 2 + i) * 1, fy, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = cols[i % 3]; ctx.fill();
      }
    } else if (wild === 'stump') {
      ctx.beginPath(); ctx.ellipse(0, -4, 6.5, 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#8b5a2b'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -5.5, 4.8, 2.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#c99658'; ctx.fill();
      ctx.strokeStyle = '#a5723a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, -5.5, 2.6, 1.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (state.expandCost) {
      // لافتة التوسعة التالية: تُظهر تكلفة فتح هذه القطعة
      ctx.save();
      const bounce = hovered ? Math.sin(t * 6) * 2 : 0;
      ctx.translate(0, -14 + bounce);
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-1.6, -2, 3.2, 16);
      ctx.fillStyle = hovered ? '#ffe9b8' : '#e8d5a5';
      ctx.strokeStyle = '#6d4520'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-20, -14); ctx.lineTo(20, -14); ctx.lineTo(14, -2); ctx.lineTo(-14, -2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3d2415'; ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(state.expandCost + ' 🪙', 0, -8);
      ctx.restore();
    } else if (state.showLocks) {
      ctx.save(); ctx.globalAlpha = hovered ? 0.95 : 0.55;
      ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🔒', 0, 1); ctx.restore();
    }
  } else {
    const isSoil = tile && (tile.kind === 'soil' || tile.kind === 'crop' || tile.kind === 'animal' || tile.kind === 'building');
    if (isSoil) {
      const g = ctx.createLinearGradient(0, -hh, 0, hh);
      g.addColorStop(0, '#a76b3c'); g.addColorStop(0.5, '#8d552c'); g.addColorStop(1, '#754420');
      poly(ctx, [[0, -hh], [hw, 0], [0, hh], [-hw, 0]], g, '#5e3617', 1.5);
      // خطوط الحرث
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, -hh); ctx.lineTo(hw, 0); ctx.lineTo(0, hh); ctx.lineTo(-hw, 0); ctx.closePath(); ctx.clip();
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(-hw + i * 18, -hh); ctx.lineTo(-hw + i * 18 + 44, hh);
        ctx.strokeStyle = 'rgba(65,34,12,.22)'; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
      // حافة عشبية أنيقة
      ctx.beginPath(); ctx.moveTo(0, -hh); ctx.lineTo(hw, 0); ctx.lineTo(0, hh); ctx.lineTo(-hw, 0); ctx.closePath();
      ctx.strokeStyle = 'rgba(255,222,155,.25)'; ctx.lineWidth = 1; ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(0, -hh, 0, hh);
      g.addColorStop(0, '#8cd45f'); g.addColorStop(1, '#65b045');
      poly(ctx, [[0, -hh], [hw, 0], [0, hh], [-hw, 0]], g, '#529b38', 1.2);
    }
  }

  if (hovered) {
    const glow = state.validTarget ? 'rgba(255,255,180,.55)' : 'rgba(255,90,70,.35)';
    poly(ctx, [[0, -hh], [hw, 0], [0, hh], [-hw, 0]], glow, '#fff59d', 2.5);
  }

  if (!tile || tile.kind !== 'crop') return;

  // تأثيرات حالة المحصول على الأرض
  if ((tile.wateredUntil || 0) > now) {
    ctx.save(); ctx.globalAlpha = 0.35 + 0.12 * Math.sin(t * 3 + tileIndex);
    poly(ctx, [[0, -hh * 0.7], [hw * 0.7, 0], [0, hh * 0.7], [-hw * 0.7, 0]], '#59c3f5');
    ctx.restore();
  }
  if ((tile.fertilizedUntil || 0) > now) {
    for (let i = 0; i < 3; i++) {
      const a = t * 2.2 + i * 2.1 + tileIndex;
      star(ctx, Math.cos(a) * 18, Math.sin(a) * 8 - 6, 3.5 + Math.sin(a * 2) * 1.2, '#ffe45e', a);
    }
  }
  if (tile.drought) {
    line(ctx, -10, -4, -2, 2, '#5b3114', 1.4);
    line(ctx, -2, 2, 8, -2, '#5b3114', 1.4);
    line(ctx, -6, 6, 4, 8, '#5b3114', 1.2);
  }
  if (tile.weed) {
    const sway = Math.sin(t * 2 + tileIndex) * 2;
    for (let i = -1; i <= 1; i++) {
      leaf(ctx, i * 11, 5 * Math.abs(i), -Math.PI / 2 + i * 0.4 + sway * 0.02, 12, 3, '#5a9b32');
    }
  }
  if (tile.pest) {
    for (let i = 0; i < 3; i++) {
      const bx = Math.sin(t * 2.5 + i * 2 + tileIndex) * 14;
      const by = Math.cos(t * 1.8 + i * 3) * 6;
      circle(ctx, bx, by - 8, 2.5, '#4a3a1e');
      circle(ctx, bx - 1, by - 10, 1.3, '#7ec24a');
    }
  }
}

// ===== المحاصيل =====
export function drawCrop(ctx, crop, stage, ratio, time, tileIndex = 0) {
  const t = time / 1000;
  const sway = Math.sin(t * 2.2 + tileIndex * 1.3) * 0.055;
  const ready = ratio >= 1;
  const withered = crop.withered;
  const growth = Math.max(0.25, Math.min(1, 0.28 + ratio * 0.72));
  ctx.save();
  ctx.translate(0, 2);
  if (withered) ctx.filter = 'sepia(.65) saturate(.6)';

  const green = withered ? '#8c7a45' : '#4ea938';
  const greenDark = withered ? '#6f6034' : '#38832a';
  const greenLight = withered ? '#a7945c' : '#74c84a';

  if (stage === 0) {
    // بادرة صغيرة
    ctx.rotate(sway);
    line(ctx, 0, 0, 0, -11 * growth, greenDark, 2.5);
    leaf(ctx, 0, -8 * growth, -2.5 + sway, 11 * growth, 3.5, greenLight);
    leaf(ctx, 0, -8 * growth, -0.6 + sway, 11 * growth, 3.5, green);
    ctx.restore();
    return;
  }

  switch (crop.crop) {
    case 'wheat': {
      for (let i = -2; i <= 2; i++) {
        const x = i * 7, h = (28 + (2 - Math.abs(i)) * 5) * growth;
        ctx.save(); ctx.translate(x, 2); ctx.rotate(sway + i * 0.05);
        line(ctx, 0, 0, 0, -h, stage >= 2 ? '#c6a333' : green, 2);
        if (stage >= 2) {
          leaf(ctx, 0, -h * 0.4, -0.6, 10 * growth, 2.2, green);
          for (let k = 0; k < 4; k++) ellipse(ctx, (k % 2 ? 2.5 : -2.5), -h + 3 + k * 4, 2.6, 4.2, '#f2c94c', '#c99720', 0.5);
        } else leaf(ctx, 0, -h * 0.6, -2.5, 9 * growth, 2, greenLight);
        ctx.restore();
      }
      break;
    }
    case 'carrot': {
      for (let i = -1; i <= 1; i++) {
        const x = i * 13;
        ctx.save(); ctx.translate(x, 0); ctx.rotate(sway + i * 0.08);
        if (stage >= 2) {
          poly(ctx, [[-5, -3], [5, -3], [0, 9 * growth]], '#f28222', '#c45e0e', 1);
          line(ctx, -2, 0, 2, 0, '#d66c17', 0.8);
        }
        for (let k = -1; k <= 1; k++) leaf(ctx, 0, -3, -Math.PI / 2 + k * 0.55 + sway, (16 - Math.abs(k) * 3) * growth, 3.5, k === 0 ? greenLight : green);
        ctx.restore();
      }
      break;
    }
    case 'cabbage': {
      ctx.rotate(sway * 0.5);
      const r = (stage >= 3 ? 17 : 11 * growth);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.3;
        ellipse(ctx, Math.cos(a) * r * 0.45, -r * 0.35 + Math.sin(a) * r * 0.3, r * 0.68, r * 0.62, i % 2 ? '#7ccf63' : '#5fb84a', '#3c8c2e', 0.8);
      }
      ellipse(ctx, 0, -r * 0.38, r * 0.55, r * 0.5, '#a5e27e', '#5fb84a', 0.8);
      break;
    }
    case 'tomato': {
      const h = 30 * growth;
      line(ctx, 0, 0, 0, -h, greenDark, 3);
      leaf(ctx, 0, -h * 0.5, -2.6 + sway, 15 * growth, 5, green);
      leaf(ctx, 0, -h * 0.65, -0.5 + sway, 15 * growth, 5, greenLight);
      if (stage >= 3) {
        [[-10, -h * 0.5], [10, -h * 0.62], [0, -h * 0.85], [-5, -h * 0.28]].forEach(([x, y], i) => {
          circle(ctx, x, y, 5.5 * growth, i === 2 ? '#ff6b5b' : '#e64539', '#a8261c', 0.8);
          poly(ctx, [[x - 3, y - 4], [x, y - 7], [x + 3, y - 4]], greenDark);
          circle(ctx, x - 1.5, y - 1.5, 1.3, 'rgba(255,255,255,.55)');
        });
      } else if (stage === 2) {
        [[-8, -h * 0.55], [7, -h * 0.7]].forEach(([x, y]) => circle(ctx, x, y, 2.5, '#f7d85b'));
      }
      break;
    }
    case 'corn': {
      const h = 46 * growth;
      ctx.rotate(sway);
      line(ctx, 0, 2, 0, -h, greenDark, 3.5);
      for (let i = 0; i < 3; i++) {
        leaf(ctx, 0, -h * (0.25 + i * 0.2), i % 2 ? -0.55 : -2.55, (18 - i * 2) * growth, 4.5, i % 2 ? greenLight : green);
      }
      if (stage >= 3) {
        ellipse(ctx, 7, -h * 0.65, 5, 11 * growth, '#f5c518', '#c99a0c', 0.8);
        for (let k = 0; k < 4; k++) line(ctx, 4 + k * 2, -h * 0.65 - 7, 4 + k * 2, -h * 0.65 + 7, '#d9a90f', 0.6);
        leaf(ctx, 6, -h * 0.5, -0.4, 13, 3.5, green);
      }
      break;
    }
    case 'strawberry': {
      for (let i = -1; i <= 1; i++) {
        ctx.save(); ctx.translate(i * 11, 2); ctx.rotate(sway);
        leaf(ctx, 0, 0, -2.4, 13 * growth, 4, green);
        leaf(ctx, 0, 0, -0.7, 13 * growth, 4, greenLight);
        if (stage >= 3) {
          poly(ctx, [[-5, -6], [5, -6], [3, 4], [0, 7], [-3, 4]], '#e63956', '#a91f38', 0.8);
          [[-3, -5], [3, -5], [0, -2]].forEach(([x, y]) => circle(ctx, x, y, 0.8, '#ffe88a'));
          poly(ctx, [[-5, -6], [0, -9], [5, -6]], greenDark);
        } else if (stage === 2) {
          for (let k = -1; k <= 1; k++) circle(ctx, k * 4, -7, 2.4, '#fff8e8', '#ffe45e', 0.5);
        }
        ctx.restore();
      }
      break;
    }
    case 'sunflower': {
      const h = 48 * growth;
      ctx.rotate(sway);
      line(ctx, 0, 2, 0, -h, greenDark, 3.5);
      leaf(ctx, 0, -h * 0.35, -0.5, 17 * growth, 5, green);
      leaf(ctx, 0, -h * 0.55, -2.6, 15 * growth, 4.5, greenLight);
      if (stage >= 3) {
        ctx.save(); ctx.translate(0, -h);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI * 2) / 12;
          ellipse(ctx, Math.cos(a) * 10, Math.sin(a) * 10, 6.5, 3.2, i % 2 ? '#ffd231' : '#f5b700', '#d18f00', 0.5);
          ctx.save(); ctx.translate(Math.cos(a) * 10, Math.sin(a) * 10); ctx.rotate(a); ctx.restore();
        }
        circle(ctx, 0, 0, 7.5, '#6d4422', '#4b2c12', 1);
        for (let i = 0; i < 8; i++) circle(ctx, Math.cos(i) * 4, Math.sin(i) * 4, 0.9, '#d49a52');
        ctx.restore();
      } else if (stage === 2) circle(ctx, 0, -h, 5, '#9bd85c', '#5e9e36', 1);
      break;
    }
    case 'pumpkin': {
      leaf(ctx, -6, -2, -2.7, 15 * growth, 5, green);
      leaf(ctx, 8, -2, -0.4, 14 * growth, 5, greenLight);
      if (stage >= 3) {
        const r = 16 * growth;
        ellipse(ctx, 0, -r * 0.55, r * 1.15, r * 0.85, '#ef8324', '#b85c0c', 1);
        ellipse(ctx, -r * 0.45, -r * 0.55, r * 0.45, r * 0.82, '#f79a3a', '#c46b11', 0.6);
        ellipse(ctx, r * 0.45, -r * 0.55, r * 0.45, r * 0.82, '#f79a3a', '#c46b11', 0.6);
        roundRect(ctx, -2, -r * 1.45, 4, 7, 2, '#5d8634');
      }
      break;
    }
    case 'eggplant': {
      const h = 30 * growth;
      line(ctx, 0, 0, 0, -h, greenDark, 3);
      leaf(ctx, -2, -h * 0.5, -2.6, 15 * growth, 5, green);
      leaf(ctx, 2, -h * 0.7, -0.5, 13 * growth, 4.5, greenLight);
      if (stage >= 3) {
        [[-8, -h * 0.35], [8, -h * 0.55]].forEach(([x, y]) => {
          ellipse(ctx, x, y, 5, 9, '#74368f', '#4e2065', 0.8);
          poly(ctx, [[x - 4, y - 8], [x + 4, y - 8], [x, y - 12]], greenDark);
          ellipse(ctx, x - 2, y - 2, 1.2, 'rgba(255,255,255,.35)');
        });
      }
      break;
    }
    case 'watermelon': {
      leaf(ctx, -10, -2, -2.7, 16 * growth, 5, green);
      leaf(ctx, 12, -2, -0.4, 15 * growth, 5, greenLight);
      if (stage >= 3) {
        ellipse(ctx, 0, -10, 18 * growth, 13 * growth, '#2c9c4a', '#1a6b30', 1);
        ctx.save(); ctx.beginPath(); ctx.ellipse(0, -10, 18 * growth, 13 * growth, 0, 0, Math.PI * 2); ctx.clip();
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(i * 8 - 4, -25); ctx.quadraticCurveTo(i * 8 + 4, -10, i * 8 - 4, 5);
          ctx.strokeStyle = '#16682c'; ctx.lineWidth = 2.4; ctx.stroke();
        }
        ctx.restore();
        line(ctx, 0, -22, 2, -27, '#4e7a2a', 2);
      }
      break;
    }
    case 'grape': {
      const h = 34 * growth;
      line(ctx, 0, 0, 0, -h, '#77502a', 3);
      leaf(ctx, 0, -h * 0.6, -2.5, 15 * growth, 5, green);
      leaf(ctx, 0, -h * 0.75, -0.6, 15 * growth, 5, greenLight);
      if (stage >= 3) {
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 3 - (row > 1 ? 1 : 0); col++) {
            circle(ctx, -7 + col * 7 + (row % 2) * 2, -h * 0.45 + row * 6, 4.2, row % 2 ? '#9b4dc4' : '#7e35a8', '#5a227d', 0.5);
          }
        }
      }
      break;
    }
    case 'apple': {
      const h = 40 * growth;
      roundRect(ctx, -3, -h * 0.65, 6, h * 0.68, 2, '#8a5a2b', '#5c3916', 1);
      if (stage >= 2) {
        const cr = (stage >= 3 ? 17 : 11) * growth;
        circle(ctx, -8, -h * 0.85, cr * 0.75, greenDark);
        circle(ctx, 8, -h * 0.85, cr * 0.75, green);
        circle(ctx, 0, -h * 1.02, cr * 0.8, greenLight);
        if (stage >= 3) {
          [[-10, -h * 0.84], [9, -h * 0.8], [0, -h * 1.05]].forEach(([x, y]) => {
            circle(ctx, x, y, 4.5, '#df3838', '#9c1f1f', 0.6);
            circle(ctx, x - 1.3, y - 1.3, 1.1, 'rgba(255,255,255,.6)');
          });
        }
      }
      break;
    }
    default: {
      line(ctx, 0, 0, 0, -18 * growth, greenDark, 2.5);
      leaf(ctx, 0, -10 * growth, -2.4, 12 * growth, 4, green);
      leaf(ctx, 0, -10 * growth, -0.7, 12 * growth, 4, greenLight);
    }
  }

  // لمعان عند النضج
  if (ready && !withered) {
    for (let i = 0; i < 3; i++) {
      const a = t * 1.8 + i * 2.1 + tileIndex;
      star(ctx, Math.cos(a) * 18, -24 - Math.sin(a * 1.4) * 10, 3 + Math.sin(a * 3) * 1, '#fff176', a);
    }
  }
  ctx.restore();
}

// ===== الحيوانات =====
export function drawAnimal(ctx, a, def, time, tileIndex = 0) {
  const t = time / 1000;
  const h = hash(a.id || tileIndex);
  const state = a.state || 'idle';
  const hungry = state === 'hungry' || a.hunger < 35;
  const eating = state === 'eating';
  const collected = state === 'collected' && Date.now() - (a.lastActionAt || 0) < 2500;
  const happy = state === 'happy';

  // حركة التجوال داخل الحظيرة
  const speed = hungry ? 0.45 : eating ? 0.08 : happy ? 1.5 : 0.85;
  const roamX = eating || collected ? 0 : Math.sin(t * speed + h * 9) * 12;
  const roamY = eating || collected ? 0 : Math.cos(t * speed * 0.7 + h * 6) * 5;
  const bob = eating ? Math.sin(t * 12) * 0.8 : collected ? -Math.abs(Math.sin(t * 9)) * 9 : Math.abs(Math.sin(t * 4 * speed + h * 5)) * (hungry ? 0.8 : 2.5);
  const facing = Math.cos(t * speed + h * 9) > 0 ? 1 : -1;

  ctx.save();
  ctx.translate(roamX, roamY);
  ellipse(ctx, 0, 6, 17, 7, 'rgba(25,55,15,.22)');
  ctx.translate(0, -bob);

  // إطار الأنيمشن الحقيقي أولاً، ثم الصورة الثابتة، ثم الرسم المتجهي
  const shorn = a.type === 'alpaca' && (a.shornUntil || 0) > Date.now();
  let frameId = animFrame(a.type, a.state, t, h * 8);
  if (shorn && frameId && frameId.startsWith('alpaca_') && !frameId.startsWith('alpaca_shorn')) {
    // ألبكة مقصوصة: بدّل جلبة المشية بجلبة المقصوص
    const idx = frameId.split('_')[1];
    frameId = `alpaca_shorn_${idx % 4}`;
  } else if (shorn && (a.state === 'idle')) {
    frameId = 'alpaca_shorn_0';
  }
  const frame = frameId ? getSprite('frames', frameId) : null;
  const spr = frame || getSprite('animals', a.type);
  if (spr) {
    ctx.save();
    ctx.scale(facing, 1);
    const s = 52 / spr.height;
    const w = spr.width * s, hh = spr.height * s;
    ctx.drawImage(spr, -w / 2, 8 - hh, w, hh);
    ctx.restore();
  } else {
    ctx.scale(facing, 1);

    const headDown = eating ? 7 : hungry ? 3 : 0;
    const legSwing = eating || collected ? 0 : Math.sin(t * 7 * speed + h * 4) * 2.5;

  // أرجل
  const legColor = def.accent || '#b58a5a';
  roundRect(ctx, -9, 0 + legSwing * 0.4, 4, 9, 1.5, legColor);
  roundRect(ctx, 5, 0 - legSwing * 0.4, 4, 9, 1.5, legColor);

  // ذيل
  if (a.type === 'cow' || a.type === 'goat' || a.type === 'sheep' || a.type === 'pig') {
    ctx.save(); ctx.translate(-15, -12);
    ctx.rotate(Math.sin(t * 5 + h * 3) * (hungry ? 0.1 : 0.35));
    line(ctx, 0, 0, -7, 5, def.accent || '#c8b8a4', 2.5);
    circle(ctx, -7, 6, 2.5, def.accent || '#c8b8a4');
    ctx.restore();
  }

  // الجسم حسب النوع
  switch (a.type) {
    case 'chicken': {
      ellipse(ctx, 0, -11, 14, 11, def.color, '#d8c4a4', 1);
      // ريش الذيل
      for (let i = 0; i < 3; i++) leaf(ctx, -11, -14, -2.2 - i * 0.3, 10, 4, i === 1 ? '#e8d6b8' : '#fff9ee');
      ellipse(ctx, -2, -10, 6, 4, '#f2e2c4'); // جناح
      break;
    }
    case 'duck': {
      ellipse(ctx, -1, -10, 15, 9, def.color, '#d9c897', 1);
      ellipse(ctx, -3, -9, 7, 4.5, '#f3e09b');
      for (let i = 0; i < 2; i++) poly(ctx, [[-8 + i * 10, 1], [-3 + i * 10, 1], [-6 + i * 10, 5]], '#f2a91d');
      break;
    }
    case 'rabbit': {
      ellipse(ctx, -1, -11, 12, 11, def.color, '#d5c9ba', 1);
      circle(ctx, -13, -8, 4, '#fff');
      break;
    }
    case 'sheep': {
      for (let i = 0; i < 7; i++) {
        const ang = (i * Math.PI * 2) / 7;
        circle(ctx, Math.cos(ang) * 9 - 2, -12 + Math.sin(ang) * 7, 8.5, '#fbf8f1', '#e3d9c8', 0.7);
      }
      break;
    }
    case 'goat': {
      roundRect(ctx, -15, -19, 27, 16, 8, def.color, '#c9bba4', 1);
      ellipse(ctx, -5, -11, 7, 4, '#e5d9c5');
      break;
    }
    case 'cow': {
      roundRect(ctx, -16, -22, 30, 18, 8, def.color, '#d8cdbd', 1);
      ellipse(ctx, -7, -16, 6, 5, def.accent);
      ellipse(ctx, 4, -11, 5, 4, def.accent);
      if (a.productReady) ellipse(ctx, 0, -3, 7, 4.5, '#f4b8c2', '#d98f9d', 0.8);
      break;
    }
    case 'pig': {
      ellipse(ctx, -1, -12, 15, 11, def.color, '#d47c8c', 1);
      ctx.beginPath(); ctx.arc(-14, -12, 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#d47c8c'; ctx.lineWidth = 2; ctx.stroke();
      break;
    }
  }

  // الرأس
  const headX = a.type === 'cow' || a.type === 'goat' ? 15 : a.type === 'pig' ? 12 : 11;
  const headY = -18 + headDown;
  ctx.save(); ctx.translate(headX, headY);

  if (a.type === 'rabbit') {
    // أذنان طويلتان
    ctx.save(); ctx.rotate(hungry ? 0.5 : 0.12 + Math.sin(t * 3) * 0.05);
    ellipse(ctx, -3, -16, 3.2, 12, def.color, '#d5c9ba', 0.8);
    ellipse(ctx, -3, -16, 1.6, 8.5, '#f0b6c0');
    ctx.restore();
    ctx.save(); ctx.rotate(hungry ? 0.8 : -0.1);
    ellipse(ctx, 3, -16, 3.2, 12, def.color, '#d5c9ba', 0.8);
    ellipse(ctx, 3, -16, 1.6, 8.5, '#f0b6c0');
    ctx.restore();
    circle(ctx, 0, 0, 7.5, def.color, '#d5c9ba', 0.8);
    circle(ctx, 5, 2, 1.6, '#e88b9b');
  } else if (a.type === 'chicken') {
    circle(ctx, 0, 0, 7.5, def.color, '#d8c4a4', 0.8);
    // العرف الأحمر
    for (let i = 0; i < 3; i++) circle(ctx, -2 + i * 3, -8 - (i === 1 ? 2 : 0), 2.6, def.accent);
    poly(ctx, [[6, -1], [13, 1], [6, 3]], '#f2a91d');
    ellipse(ctx, -1, 4, 2, 3, def.accent); // الدلاية
  } else if (a.type === 'duck') {
    circle(ctx, 0, 0, 7.5, def.color, '#d9c897', 0.8);
    roundRect(ctx, 5, -1, 9, 4, 2, '#f2a91d');
  } else if (a.type === 'sheep' || a.type === 'goat') {
    ellipse(ctx, 1, 1, 7, 6.5, a.type === 'sheep' ? '#5c5248' : def.color, '#3d352e', 0.8);
    if (a.type === 'goat') {
      ctx.beginPath(); ctx.arc(-2, -6, 5, Math.PI, Math.PI * 2.1);
      ctx.strokeStyle = '#b8a282'; ctx.lineWidth = 2.5; ctx.stroke();
      poly(ctx, [[3, 6], [8, 10], [4, 9]], '#d8c7ae'); // لحية
    } else {
      circle(ctx, 0, -5, 6, '#fbf8f1');
      ellipse(ctx, -6, 0, 3.5, 2, '#5c5248');
    }
  } else if (a.type === 'cow') {
    ellipse(ctx, 1, 1, 8.5, 7, def.color, '#d8cdbd', 0.8);
    ellipse(ctx, 5, 4, 6, 4.5, '#f2b7c1', '#d98f9d', 0.7);
    circle(ctx, 4, 4, 0.9, '#a86876'); circle(ctx, 7, 4, 0.9, '#a86876');
    line(ctx, -4, -6, -8, -11, '#e5dcc7', 2.5);
    line(ctx, 5, -6, 8, -11, '#e5dcc7', 2.5);
  } else if (a.type === 'pig') {
    circle(ctx, 0, 0, 8, def.color, '#d47c8c', 0.8);
    ellipse(ctx, 7, 2, 4.5, 3.5, '#e68e9d', '#c66d7d', 0.7);
    circle(ctx, 6, 2, 0.9, '#a84f60'); circle(ctx, 8.5, 2, 0.9, '#a84f60');
    poly(ctx, [[-6, -5], [-3, -11], [0, -5]], def.color);
  }

  // العيون
  if (hungry) {
    line(ctx, 1, -2, 5, 0, '#3b2b20', 1.3);
    circle(ctx, 3, 2.5, 1.1, '#6ec2f5'); // دمعة
  } else if (eating) {
    line(ctx, 1, -1, 4, -3, '#3b2b20', 1.3);
  } else {
    circle(ctx, 3, -2, 1.5, '#2e2118');
    circle(ctx, 3.5, -2.5, 0.5, '#fff');
    if (happy) circle(ctx, 6, 2, 1.6, 'rgba(240,120,140,.45)');
  }
  ctx.restore(); // الرأس
  } // نهاية فرع الرسم المتجهي

  // مؤشرات الحالة فوق الحيوان
  ctx.save(); ctx.scale(facing, 1); // إلغاء الانعكاس للنصوص
  const markY = spr ? -50 : -37;
  if (a.productReady) {
    const pulse = 1 + Math.sin(t * 4 + h * 5) * 0.12;
    ctx.save(); ctx.scale(pulse, pulse);
    circle(ctx, 0, markY, 10, '#fff8dc', '#e0a72c', 2);
    const pSpr = getSprite('products', def.product);
    if (pSpr) {
      const s = 15 / pSpr.height;
      ctx.drawImage(pSpr, -pSpr.width * s / 2, markY - 8, pSpr.width * s, 15);
    } else {
      ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(def.productIcon, 0, markY + 1);
    }
    ctx.restore();
  }
  if (hungry) {
    ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🍽️', 0, markY + Math.sin(t * 3) * 2);
  } else if (happy || collected) {
    for (let i = 0; i < 2; i++) {
      const yy = markY + 5 - ((t * 14 + i * 14 + h * 10) % 22);
      ctx.globalAlpha = 1 - ((markY + 5 - yy) / 22);
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('❤️', (i - 0.5) * 12, yy);
    }
    ctx.globalAlpha = 1;
  }
  if (eating) {
    for (let i = 0; i < 3; i++) {
      const a2 = t * 5 + i * 2;
      circle(ctx, 16 + Math.cos(a2) * 5, -2 - Math.abs(Math.sin(a2)) * 7, 1.4, '#e5c66a');
    }
  }
  // شريط الجوع عند انخفاضه
  if (a.hunger < 65 && !visitingMode) {
    const barY = spr ? -34 : -30;
    roundRect(ctx, -13, barY, 26, 4, 2, '#4a2d15');
    roundRect(ctx, -12, barY + 1, Math.max(1, 24 * a.hunger / 100), 2, 1, a.hunger < 35 ? '#e5483d' : '#f3c13a');
  }
  ctx.restore();
  ctx.restore();
}

let visitingMode = false;
export function setVisitingMode(v) { visitingMode = v; }

// ===== المباني =====
export function drawBuilding(ctx, b, def, time) {
  const t = time / 1000;
  ellipse(ctx, 0, 5, 20, 8, 'rgba(25,55,15,.2)');
  // المعلف الخشبي بمراحل امتلاء حسب نسبة الحيوانات الشبعانة (تُمرَّر من الراسم)
  if (b.type === 'trough' && b.fillStage !== undefined) {
    const fspr = getSprite('frames', `trough_stage_${Math.max(0, Math.min(3, b.fillStage))}`);
    if (fspr) {
      const s = 60 / fspr.height;
      const w = fspr.width * s, hh = fspr.height * s;
      ctx.drawImage(fspr, -w / 2, 5 - hh, w, hh);
      return;
    }
  }
  const spr = getSprite('buildings', b.type);
  if (spr) {
    const s = 72 / spr.height;
    const w = spr.width * s, hh = spr.height * s;
    ctx.drawImage(spr, -w / 2, 5 - hh, w, hh);
    if (b.productReady) {
      circle(ctx, 13, 5 - hh - 4, 9, '#fff8dc', '#e0a72c', 2);
      const pSpr = getSprite('products', def.product);
      if (pSpr) {
        const ps = 13 / pSpr.height;
        ctx.drawImage(pSpr, 13 - pSpr.width * ps / 2, 5 - hh - 11, pSpr.width * ps, 13);
      } else {
        ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(def.productIcon || '🎁', 13, 5 - hh - 3);
      }
    }
    return;
  }
  switch (b.type) {
    case 'beehive': {
      roundRect(ctx, -14, 3, 28, 4, 2, '#8b5a2b');
      for (let i = 0; i < 3; i++) {
        roundRect(ctx, -11, -6 - i * 9, 22, 9, 3, i % 2 ? '#f7c945' : '#ffd966', '#b88219', 1);
        line(ctx, -10, -6 - i * 9, 10, -6 - i * 9, '#d49b25', 1);
      }
      poly(ctx, [[-14, -33], [0, -41], [14, -33]], '#c98d34', '#8b5a2b', 1.2);
      circle(ctx, 0, -10, 3.2, '#3a2510');
      // نحلات حول الخلية
      for (let i = 0; i < 3; i++) {
        const a2 = t * 3 + i * 2.1;
        const bx = Math.cos(a2) * 17, by = -22 + Math.sin(a2 * 1.5) * 8;
        ellipse(ctx, bx, by, 2.6, 1.8, '#f5c518', '#33240e', 0.5);
        line(ctx, bx - 0.6, by, bx + 0.6, by, '#33240e', 1);
      }
      if (b.productReady) {
        circle(ctx, 13, -34, 9, '#fff8dc', '#e0a72c', 2);
        ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🍯', 13, -33);
      }
      break;
    }
    case 'doghouse': {
      poly(ctx, [[-17, 2], [0, -24], [17, 2]], '#b84832', '#6d291b', 1.2);
      roundRect(ctx, -14, -10, 28, 13, 2, '#d05c40', '#7a2e1e', 1);
      ellipse(ctx, 0, 0, 7, 9, '#3d2415');
      poly(ctx, [[0, -29], [10, -24], [10, -21], [-10, -21], [-10, -24]], '#8b3a28');
      break;
    }
    case 'well': {
      ellipse(ctx, 0, -2, 15, 8, '#9b9a92', '#6c6b64', 1.2);
      ellipse(ctx, 0, -4, 11, 5.5, '#2f7fb8');
      line(ctx, -12, -5, -12, -24, '#8b5a2b', 3);
      line(ctx, 12, -5, 12, -24, '#8b5a2b', 3);
      poly(ctx, [[-17, -22], [0, -34], [17, -22]], '#c45d3c', '#7a3420', 1.2);
      line(ctx, 0, -23, 0, -13, '#d9c297', 1);
      roundRect(ctx, -3, -14, 6, 6, 1, '#a5723a');
      break;
    }
    case 'scarecrow': {
      line(ctx, 0, 3, 0, -32, '#8b5a2b', 3);
      line(ctx, -14, -22, 14, -22, '#8b5a2b', 2.5);
      roundRect(ctx, -7, -24, 14, 15, 3, '#c9544a', '#8f3029', 1);
      circle(ctx, 0, -30, 6, '#f2d2a0', '#c8a570', 0.8);
      poly(ctx, [[-11, -33], [0, -41], [11, -33]], '#e0b64a', '#a57c21', 1);
      ellipse(ctx, 0, -33, 14, 2.5, '#f0c85a');
      break;
    }
    case 'barn': {
      roundRect(ctx, -19, -22, 38, 25, 2, '#c84835', '#872a1c', 1.2);
      poly(ctx, [[-22, -22], [0, -40], [22, -22]], '#7a3d24', '#4f2414', 1.2);
      roundRect(ctx, -8, -15, 16, 18, 1, '#f4e5c8', '#8b5a2b', 1);
      line(ctx, -8, -15, 8, 3, '#b8844a', 1.5); line(ctx, 8, -15, -8, 3, '#b8844a', 1.5);
      roundRect(ctx, -5, -34, 10, 8, 1, '#f4e5c8', '#8b5a2b', 1);
      break;
    }
    case 'windmill': {
      poly(ctx, [[-12, 3], [-6, -36], [6, -36], [12, 3]], '#e8dcc0', '#a89672', 1.2);
      poly(ctx, [[-9, -36], [0, -44], [9, -36]], '#b84832');
      ctx.save(); ctx.translate(0, -34); ctx.rotate(t * 1.1);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        roundRect(ctx, -2, -22, 5, 20, 1, '#f5e6c4', '#9b7c4a', 0.8);
        poly(ctx, [[3, -22], [8, -18], [3, -5]], '#d9b26b');
      }
      circle(ctx, 0, 0, 3, '#8b5a2b');
      ctx.restore();
      break;
    }
    case 'fountain': {
      ellipse(ctx, 0, -2, 19, 9, '#c8c4b8', '#8b877a', 1.2);
      ellipse(ctx, 0, -4, 15, 6.5, '#4ec0f0', '#2a8dc0', 1);
      roundRect(ctx, -3, -20, 6, 16, 2, '#d8d4c8');
      ellipse(ctx, 0, -20, 6, 3, '#e6e2d6');
      for (let i = 0; i < 5; i++) {
        const a2 = t * 2 + i;
        const dx = Math.sin(a2) * 10;
        circle(ctx, dx, -21 - Math.abs(Math.cos(a2)) * 9, 1.8, 'rgba(130,220,255,.85)');
      }
      break;
    }
    case 'flowers': {
      ellipse(ctx, 0, 0, 18, 7, '#6da844', '#4f8231', 1);
      const colors = ['#ff6b8b', '#ffd54a', '#b97cff', '#ff9152', '#ffffff'];
      for (let i = 0; i < 7; i++) {
        const a2 = (i * 1.9) % (Math.PI * 2);
        const x = Math.cos(a2) * 12, y = Math.sin(a2) * 4 - 5;
        line(ctx, x, y + 4, x, y - 6, '#3f8d30', 1.2);
        circle(ctx, x + Math.sin(t * 2 + i) * 1, y - 7, 3.6, colors[i % colors.length]);
        circle(ctx, x + Math.sin(t * 2 + i) * 1, y - 7, 1.3, '#ffe45e');
      }
      break;
    }
    case 'fence': {
      for (let i = -1; i <= 1; i++) {
        roundRect(ctx, i * 13 - 2, -18, 4, 20, 1, '#b8844a', '#6d4520', 0.8);
      }
      roundRect(ctx, -16, -14, 32, 3, 1, '#c99658', '#6d4520', 0.6);
      roundRect(ctx, -16, -7, 32, 3, 1, '#c99658', '#6d4520', 0.6);
      break;
    }
    case 'stonepath': {
      // ممر حجري: بلاطات حجرية بأشكال مختلفة مع عشب بينها
      const stones = [[-10, -4, 9, 5], [6, 2, 8, 4.5], [-2, 6, 7, 4], [10, -8, 6.5, 4], [-14, 8, 6, 3.8]];
      for (const [sx, sy, sw, sh] of stones) {
        ctx.beginPath(); ctx.ellipse(sx, sy, sw, sh, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#b5b3a8'; ctx.fill();
        ctx.strokeStyle = '#8a897f'; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(sx - sw * 0.25, sy - sh * 0.3, sw * 0.4, sh * 0.35, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#cfcdc2'; ctx.fill();
      }
      for (let i = 0; i < 3; i++) {
        const gx = (hash(b.tile + 'sp' + i) - 0.5) * 30, gy = (hash(b.tile + 'sq' + i) - 0.5) * 16 + 4;
        line(ctx, gx, gy, gx - 1.5, gy - 4, '#3f8d30', 1.1);
        line(ctx, gx, gy, gx + 1.5, gy - 3.5, '#4d9f38', 1.1);
      }
      break;
    }
    default: {
      // هيكل عام لأي مبنى بلا صورة أو رسم خاص بعد (حتى اكتمال توليد الأصول)
      roundRect(ctx, -16, -18, 32, 21, 2, '#d9a15e', '#8b5a2b', 1.2);
      poly(ctx, [[-19, -18], [0, -34], [19, -18]], '#c84835', '#872a1c', 1.2);
      roundRect(ctx, -4, -8, 8, 11, 1, '#6d4520');
      break;
    }
  }
}

// ===== أسراب النحل فوق الزرع =====
export function drawBees(ctx, owner, time, catalog) {
  const hives = owner.buildings.filter(b => b.type === 'beehive');
  if (!hives.length) return;
  const t = time / 1000;
  const flowers = owner.buildings.filter(b => b.type === 'flowers').length;
  const perHive = 7 + Math.min(5, flowers * 2);

  // رسم إحداثيات الخلايا على الشبكة (يمررها الراسم عبر setTilePositions)
  for (let hi = 0; hi < hives.length; hi++) {
    const hive = hives[hi];
    const origin = tileToLocal(hive.tile);
    for (let i = 0; i < perHive; i++) {
      const seed = hi * 31 + i * 7.3;
      const rx = 42 + (i % 3) * 20;
      const ry = 20 + (i % 4) * 8;
      const angle = t * (0.9 + (i % 4) * 0.2) + seed;
      const bx = origin.x + Math.cos(angle) * rx + Math.sin(angle * 2.3) * 8;
      const by = origin.y - 32 + Math.sin(angle * 1.4) * ry;
      // مسار حلقاني فوق المحاصيل
      const wing = Math.sin(t * 34 + seed) * 2;
      ctx.save(); ctx.translate(bx, by);
      // أثر حبوب اللقاح
      if (i % 2 === 0) {
        ctx.globalAlpha = 0.5;
        circle(ctx, -Math.cos(angle) * 5, -Math.sin(angle) * 3, 1.2, '#ffe775');
        ctx.globalAlpha = 1;
      }
      ellipse(ctx, -2, -2 - wing, 3.2, 1.6, 'rgba(235,248,255,.75)');
      ellipse(ctx, 2, -2 + wing, 3.2, 1.6, 'rgba(235,248,255,.75)');
      ellipse(ctx, 0, 0, 3.4, 2.3, '#f6c324', '#3b2a0e', 0.6);
      line(ctx, -1, -2, -1, 2, '#3b2a0e', 1);
      line(ctx, 1.2, -2, 1.2, 2, '#3b2a0e', 1);
      ctx.restore();
    }
  }
}

let tilePositions = [];
export function setTilePositions(list, geom) {
  tilePositions = list;
  tileGeom = geom;
}
let tileGeom = { tw: 88, th: 44 };
function tileToLocal(tileIdx) {
  const col = tileIdx % 8, row = Math.floor(tileIdx / 8);
  return { x: (col - row) * tileGeom.tw / 2, y: (col + row) * tileGeom.th / 2 };
}

// ===== كلب الحراسة =====
export function drawDog(ctx, owner, time) {
  if (!owner.buildings.some(b => b.type === 'doghouse')) return;
  const doghouse = owner.buildings.find(b => b.type === 'doghouse');
  const t = time / 1000;
  const origin = tileToLocal(doghouse.tile);
  const angle = t * 0.65;
  const x = origin.x + Math.cos(angle) * 55;
  const y = origin.y + Math.sin(angle) * 27;
  const dir = -Math.sin(angle) > 0 ? 1 : -1;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  ellipse(ctx, 0, 5, 13, 5, 'rgba(20,50,10,.2)');
  const wag = Math.sin(t * 12) * 0.4;
  roundRect(ctx, -11, -12, 20, 11, 5, '#d8a05c', '#9b6a30', 1);
  ellipse(ctx, -11, -15, 3, 2, '#9b6a30');
  ctx.save(); ctx.translate(-11, -15); ctx.rotate(wag);
  line(ctx, 0, 0, -6, -6, '#d8a05c', 3); ctx.restore();
  roundRect(ctx, -8, -1, 3.5, 7, 1, '#c08e4b');
  roundRect(ctx, 5, -1, 3.5, 7, 1, '#c08e4b');
  circle(ctx, 10, -15, 6.5, '#e0ab66', '#9b6a30', 1);
  ellipse(ctx, 15, -12, 4, 2.8, '#4a3118');
  poly(ctx, [[6, -20], [9, -27], [12, -20]], '#a46e32');
  circle(ctx, 12, -16, 1.2, '#2e2118');
  if (Math.sin(t * 0.7) > 0.96) {
    ctx.font = '12px sans-serif'; ctx.fillText('🐾', 6, -32);
  }
  ctx.restore();
}
