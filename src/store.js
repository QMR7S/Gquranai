import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_RECITER, DATA_DIR } from "./config.js";

const FILE = path.join(DATA_DIR, "users.json");
const prefs = new Map();
let loaded = false;
let saveTimer = null;

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await fs.readFile(FILE, "utf8");
    for (const [chatId, value] of Object.entries(JSON.parse(raw))) prefs.set(chatId, value);
  } catch {
    // أول تشغيل: لا يوجد ملف بعد.
  }
}

async function flush() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(Object.fromEntries(prefs), null, 2));
  } catch (error) {
    console.error("تعذر حفظ التفضيلات:", error.message);
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 400);
}

/** يعيد تفضيلات المحادثة (القرّاء المختارون). */
export async function getPrefs(chatId) {
  await load();
  const saved = prefs.get(String(chatId)) || {};
  return {
    reciter: saved.reciter || DEFAULT_RECITER,
    tafsir: saved.tafsir || "ar.muyassar",
  };
}

export async function setPref(chatId, key, value) {
  await load();
  const current = prefs.get(String(chatId)) || {};
  prefs.set(String(chatId), { ...current, [key]: value });
  scheduleSave();
}
