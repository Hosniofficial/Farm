import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve('data');
const WORLD_FILE = path.join(DATA_DIR, 'world.json');

export function loadWorld() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(WORLD_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(WORLD_FILE, 'utf8'));
  } catch (err) {
    console.error('[db]تعذر قراءة ملف الحفظ، سيتم إنشاء عالم جديد:', err.message);
    return null;
  }
}

let saveTimer = null;
export function saveWorld(world) {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const tmp = WORLD_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(world));
    fs.renameSync(tmp, WORLD_FILE);
  }, 1200);
}

export function saveWorldNow(world) {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  const tmp = WORLD_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(world));
  fs.renameSync(tmp, WORLD_FILE);
}

export function newId(prefix = 'p') {
  return prefix + '_' + crypto.randomBytes(5).toString('hex');
}
