import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import {
  GRID_SIZE, CROPS, ANIMALS, BUILDINGS, TOOLS, LEVELS, QUESTS, WEATHER, RECIPES, GIFTS
} from './catalog.js';
import { loadWorld, saveWorld, saveWorldNow, newId } from './db.js';
import {
  createPlayer, seedBots, tickWorld, leaderboard, publicPlayer,
  worldMeta, performAction, UNLOCK_ORDER, normalizePlayer
} from './game.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2'
};

function freshWorld() {
  const w = {
    version: 1,
    startedAt: Date.now(),
    nextWeatherAt: Date.now() + 180000,
    weather: 'sunny',
    weatherChangedAt: Date.now(),
    gameMinutes: 540,
    hour: 9,
    players: {},
    tokens: {},
    chat: [],
    dirtyLeaderboard: false
  };
  seedBots(w);
  return w;
}

const world = loadWorld() || freshWorld();
if (!world.tokens) world.tokens = {};
if (!world.chat) world.chat = [];
for (const p of Object.values(world.players)) normalizePlayer(p);
console.log(`[المزرعة السعيدة] عالم جاهز: ${Object.keys(world.players).length} مزارع، الطقس: ${WEATHER[world.weather].name}`);

function json(res, data, status = 200) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 100000) reject(new Error('طلب كبير جداً'));
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch { reject(new Error('بيانات غير صالحة')); }
    });
    req.on('error', reject);
  });
}

function playerFromToken(token) {
  const id = world.tokens[token];
  return id ? world.players[id] : null;
}

function handleAction(actor, payload) {
  const result = performAction(world, actor, payload);
  if (result.chatMessage) broadcastAll({ type: 'chat', message: result.chatMessage });
  const owner = world.players[result.ownerId];
  const snap = {
    type: 'farm_update',
    ownerId: owner.id,
    player: publicPlayer(owner),
    meta: worldMeta(world)
  };
  broadcastFarm(owner.id, snap);
  if (actor.id !== owner.id) broadcastFarm(actor.id, {
    type: 'farm_update', ownerId: actor.id,
    player: publicPlayer(actor), meta: worldMeta(world)
  });
  if (world.dirtyLeaderboard) {
    world.dirtyLeaderboard = false;
    broadcastAll({ type: 'leaderboard', list: leaderboard(world) });
  }
  return result;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  if (req.method === 'OPTIONS') return json(res, { ok: true });

  try {
    if (pathname === '/api/catalog') {
      return json(res, {
        gridSize: GRID_SIZE, crops: CROPS, animals: ANIMALS,
        buildings: BUILDINGS, tools: TOOLS, levels: LEVELS,
        quests: QUESTS, weather: WEATHER, unlockOrder: UNLOCK_ORDER,
        recipes: RECIPES, gifts: GIFTS
      });
    }
    if (pathname === '/api/meta') {
      return json(res, { meta: worldMeta(world), leaderboard: leaderboard(world), chat: world.chat });
    }
    if (pathname === '/api/leaderboard') {
      return json(res, { leaderboard: leaderboard(world) });
    }
    if (pathname === '/api/join' && req.method === 'POST') {
      const body = await readBody(req);
      let p = body.token ? playerFromToken(body.token) : null;
      if (!p) {
        p = createPlayer(body.name);
        world.players[p.id] = p;
        const token = newId('tok');
        world.tokens[token] = p.id;
        p.token = token;
        saveWorld(world);
        broadcastAll({ type: 'leaderboard', list: leaderboard(world) });
        return json(res, { token, player: publicPlayer(p), meta: worldMeta(world) });
      }
      if (body.name && body.name.trim().length >= 2) {
        p.name = String(body.name).trim().slice(0, 22);
        broadcastAll({ type: 'leaderboard', list: leaderboard(world) });
      }
      p.lastSeen = Date.now();
      return json(res, { token: body.token, player: publicPlayer(p), meta: worldMeta(world) });
    }
    if (pathname === '/api/player') {
      const p = playerFromToken(url.searchParams.get('token'));
      if (!p) return json(res, { error: 'جلسة غير صالحة' }, 401);
      p.lastSeen = Date.now();
      return json(res, {
        player: publicPlayer(p), meta: worldMeta(world),
        leaderboard: leaderboard(world), chat: world.chat
      });
    }
    if (pathname.startsWith('/api/farm/')) {
      const id = pathname.slice('/api/farm/'.length);
      const p = world.players[id];
      if (!p) return json(res, { error: 'المزرعة غير موجودة' }, 404);
      return json(res, { player: publicPlayer(p), meta: worldMeta(world), leaderboard: leaderboard(world) });
    }
    if (pathname === '/api/action' && req.method === 'POST') {
      const body = await readBody(req);
      const actor = playerFromToken(body.token);
      if (!actor) return json(res, { error: 'جلسة غير صالحة' }, 401);
      return json(res, handleAction(actor, body));
    }
    if (pathname.startsWith('/api/')) return json(res, { error: 'مسار غير موجود' }, 404);

    // ملفات ثابتة
    let rel = pathname === '/' ? '/index.html' : pathname;
    let filePath = path.join(PUBLIC_DIR, rel);
    if (!filePath.startsWith(PUBLIC_DIR)) return json(res, { error: 'ممنوع' }, 403);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.png' || ext === '.jpg' ? 'public, max-age=86400' : 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    json(res, { error: err.message || 'خطأ في الخادم' }, err.status || 500);
  }
});

// WebSocket
const wss = new WebSocketServer({ server, path: '/ws' });
const clients = new Map(); // ws -> { token, playerId, subscribed }

function send(ws, obj) {
  if (ws.readyState === 1) ws.send(JSON.stringify(obj));
}
function broadcastAll(obj) {
  for (const ws of clients.keys()) send(ws, obj);
}
function broadcastFarm(ownerId, obj) {
  for (const [ws, info] of clients) if (info.subscribed === ownerId) send(ws, obj);
}

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const token = url.searchParams.get('token');
  const p = playerFromToken(token);
  clients.set(ws, { token, playerId: p ? p.id : null, subscribed: null });
  send(ws, { type: 'welcome', meta: worldMeta(world), leaderboard: leaderboard(world), chat: world.chat });
  if (p) p.lastSeen = Date.now();

  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    const info = clients.get(ws);
    const actor = info ? playerFromToken(info.token) : null;
    if (msg.type === 'subscribe' && actor) {
      const owner = world.players[msg.ownerId];
      if (!owner) return send(ws, { type: 'error', message: 'المزرعة غير موجودة' });
      actor.lastSeen = Date.now();
      info.subscribed = owner.id;
      send(ws, {
        type: 'farm', ownerId: owner.id,
        player: publicPlayer(owner), meta: worldMeta(world),
        leaderboard: leaderboard(world), chat: world.chat
      });
    } else if (msg.type === 'action' && actor) {
      try {
        const result = handleAction(actor, msg);
        send(ws, { type: 'action_result', requestId: msg.requestId, ...result });
      } catch (err) {
        send(ws, { type: 'action_result', requestId: msg.requestId, ok: false, message: err.message || 'تعذّر تنفيذ الإجراء' });
      }
    } else if (msg.type === 'ping' && actor) {
      actor.lastSeen = Date.now();
      send(ws, { type: 'pong' });
    }
  });

  ws.on('close', () => clients.delete(ws));
});

// حلقة العالم
let lastTick = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = Math.min(5, (now - lastTick) / 1000);
  lastTick = now;
  const before = world.weather;
  const w = tickWorld(world, dt);
  if (w && before !== world.weather) {
    broadcastAll({
      type: 'weather', meta: worldMeta(world),
      toast: `الطقس تغيّر إلى ${WEATHER[world.weather].icon} ${WEATHER[world.weather].name}`
    });
  }
}, 1000);

setInterval(() => {
  broadcastAll({ type: 'meta', meta: worldMeta(world) });
}, 5000);

setInterval(() => {
  for (const [ws, info] of clients) {
    if (!info.playerId) continue;
    const p = world.players[info.playerId];
    if (p) p.lastSeen = Date.now();
  }
  saveWorld(world);
}, 25000);

process.on('SIGINT', () => { saveWorldNow(world); process.exit(0); });
process.on('SIGTERM', () => { saveWorldNow(world); process.exit(0); });

server.listen(PORT, HOST, () => {
  console.log(`[المزرعة السعيدة] تعمل على http://${HOST}:${PORT}`);
});
