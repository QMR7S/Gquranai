import { db } from "sdk";
import { eq } from "sdk/db";
import { users } from "../schema.js";
import { DEFAULT_RECITER, DEFAULT_TAFSIR, DEFAULT_SURAH_RECITER } from "./config.js";

const DEFAULTS = {
  reciter: DEFAULT_RECITER,
  surahReciter: DEFAULT_SURAH_RECITER,
  tafsir: DEFAULT_TAFSIR,
  lastSurah: 0,
  lastAyah: 0,
  lastSearch: "",
  searchPage: 1,
};

function normalize(row) {
  return {
    reciter: row?.reciter || DEFAULT_RECITER,
    surahReciter: Number(row?.surahReciter) || DEFAULT_SURAH_RECITER,
    tafsir: row?.tafsir || DEFAULT_TAFSIR,
    lastSurah: Number(row?.lastSurah) || 0,
    lastAyah: Number(row?.lastAyah) || 0,
    lastSearch: row?.lastSearch || "",
    searchPage: Number(row?.searchPage) || 1,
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

async function save(tgId, prefs) {
  if (!tgId) return prefs;
  const values = {
    tgId,
    reciter: prefs.reciter,
    surahReciter: prefs.surahReciter,
    tafsir: prefs.tafsir,
    lastSurah: prefs.lastSurah,
    lastAyah: prefs.lastAyah,
    lastSearch: prefs.lastSearch,
    searchPage: prefs.searchPage,
    updated: new Date(),
  };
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
    await save(tgId, next);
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
    return await save(tgId, { ...current, lastSurah: surah, lastAyah: ayah });
  } catch (error) {
    console.error("تعذر حفظ موضع القراءة:", error.message);
    return current;
  }
}

/** يحفظ كلمة البحث الحالية وصفحتها لتصفّح النتائج. */
export async function rememberSearch(tgId, term, page = 1) {
  const current = await getPrefs(tgId);
  try {
    return await save(tgId, { ...current, lastSearch: term, searchPage: page });
  } catch (error) {
    console.error("تعذر حفظ حالة البحث:", error.message);
    return { ...current, lastSearch: term, searchPage: page };
  }
}
