import { db } from "sdk";
import { eq } from "sdk/db";
import { users } from "../schema.js";
import { DEFAULT_RECITER, DEFAULT_TAFSIR } from "./config.js";

const DEFAULTS = { reciter: DEFAULT_RECITER, tafsir: DEFAULT_TAFSIR };

/**
 * يعيد تفضيلات المستخدم. إن لم تكن قاعدة البيانات مهيأة بعد
 * يعمل البوت بالقيم الافتراضية بدل أن يتعطل.
 */
export async function getPrefs(tgId) {
  if (!tgId) return { ...DEFAULTS };
  try {
    const row = await db.select().from(users).where(eq(users.tgId, tgId)).get();
    return {
      reciter: row?.reciter || DEFAULT_RECITER,
      tafsir: row?.tafsir || DEFAULT_TAFSIR,
    };
  } catch (error) {
    console.error("تعذر قراءة التفضيلات:", error.message);
    return { ...DEFAULTS };
  }
}

export async function setPref(tgId, key, value) {
  const current = await getPrefs(tgId);
  const next = { ...current, [key]: value };

  await db
    .insert(users)
    .values({ tgId, reciter: next.reciter, tafsir: next.tafsir })
    .onConflictDoUpdate({
      target: users.tgId,
      set: { reciter: next.reciter, tafsir: next.tafsir },
    })
    .run();

  return next;
}
