import { db } from "sdk";
import { eq } from "sdk/db";
import { users } from "../schema.js";
import { DEFAULT_METHOD, DEFAULT_RECITER, DEFAULT_TAFSIR, DEFAULT_SURAH_RECITER } from "./config.js";

export const DEFAULTS = {
  reciter: DEFAULT_RECITER,
  surahReciter: DEFAULT_SURAH_RECITER,
  tafsir: DEFAULT_TAFSIR,
  lastSurah: 0,
  lastAyah: 0,
  lastSearch: "",
  searchPage: 1,
  city: "",
  cityLabel: "",
  lat: 0,
  lon: 0,
  tz: "",
  method: DEFAULT_METHOD,
  prayNotif: 0,
  prayOffset: 0,
  adhkarNotif: 0,
  adhkarGroup: "",
  adhkarIndex: 0,
  adhkarLeft: 0,
  wirdTarget: 10,
  wirdSurah: 1,
  wirdAyah: 1,
  wirdDay: "",
  wirdDone: 0,
  wirdStreak: 0,
  wirdNotif: "",
};

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalize(row) {
  return {
    reciter: row?.reciter || DEFAULTS.reciter,
    surahReciter: num(row?.surahReciter, DEFAULTS.surahReciter),
    tafsir: row?.tafsir || DEFAULTS.tafsir,
    lastSurah: num(row?.lastSurah, 0),
    lastAyah: num(row?.lastAyah, 0),
    lastSearch: row?.lastSearch || "",
    searchPage: num(row?.searchPage, 1),
    city: row?.city || "",
    cityLabel: row?.cityLabel || "",
    lat: num(row?.lat, 0),
    lon: num(row?.lon, 0),
    tz: row?.tz || "",
    method: num(row?.method, DEFAULT_METHOD),
    prayNotif: num(row?.prayNotif, 0),
    prayOffset: num(row?.prayOffset, 0),
    adhkarNotif: num(row?.adhkarNotif, 0),
    adhkarGroup: row?.adhkarGroup || "",
    adhkarIndex: num(row?.adhkarIndex, 0),
    adhkarLeft: num(row?.adhkarLeft, 0),
    wirdTarget: num(row?.wirdTarget, DEFAULTS.wirdTarget),
    wirdSurah: num(row?.wirdSurah, 1),
    wirdAyah: num(row?.wirdAyah, 1),
    wirdDay: row?.wirdDay || "",
    wirdDone: num(row?.wirdDone, 0),
    wirdStreak: num(row?.wirdStreak, 0),
    wirdNotif: row?.wirdNotif || "",
  };
}

/**
 * يعيد تفضيلات المستخدم وحالة قراءته. إن لم تكن قاعدة البيانات مهيأة بعد
 * يعمل البوت بالقيم الافتراضية بدل أن يتعطل.
 */
export async function getPrefs(tgId) {
  if (!tgId) return { ...DEFAULTS };
  try {
    const row = await db.select().from(users).where(eq(users.tgId, tgId)).get();
    return normalize(row);
  } catch (error) {
    console.error("تعذر قراءة التفضيلات:", error.message);
    return { ...DEFAULTS };
  }
}

/** يحوّل صفًا من قاعدة البيانات إلى تفضيلات كاملة (يُستخدم في التذكيرات). */
export function normalizeRow(row) {
  return normalize(row);
}

export async function savePrefs(tgId, prefs) {
  if (!tgId) return prefs;
  const values = { tgId, ...prefs };
  const { tgId: _ignore, ...set } = values;

  await db
    .insert(users)
    .values(values)
    .onConflictDoUpdate({ target: users.tgId, set })
    .run();

  return prefs;
}

export async function setPref(tgId, key, value) {
  const next = { ...(await getPrefs(tgId)), [key]: value };

  try {
    await savePrefs(tgId, next);
  } catch (error) {
    console.error("تعذر حفظ التفضيلات:", error.message);
  }

  return next;
}

/** يسجّل آخر آية عرضها المستخدم لدعم زر المتابعة. */
export async function rememberAyah(tgId, surah, ayah) {
  const current = await getPrefs(tgId);
  if (current.lastSurah === surah && current.lastAyah === ayah) return current;

  try {
    return await savePrefs(tgId, { ...current, lastSurah: surah, lastAyah: ayah });
  } catch (error) {
    console.error("تعذر حفظ موضع القراءة:", error.message);
    return current;
  }
}

/** يحفظ كلمة البحث الحالية وصفحتها لتصفّح النتائج. */
export async function rememberSearch(tgId, term, page = 1) {
  const current = await getPrefs(tgId);
  try {
    return await savePrefs(tgId, { ...current, lastSearch: term, searchPage: page });
  } catch (error) {
    console.error("تعذر حفظ حالة البحث:", error.message);
    return { ...current, lastSearch: term, searchPage: page };
  }
}
