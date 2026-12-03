import { db } from "sdk";
import { and, eq } from "sdk/db";
import { bookmarks } from "../schema.js";

const LIMIT = 10;

/** كل محفوظات المستخدم، الأحدث أولًا. */
export async function listBookmarks(tgId, limit = LIMIT) {
  if (!tgId) return [];
  try {
    const rows = await db.select().from(bookmarks).where(eq(bookmarks.tgId, tgId)).all();
    return rows
      .sort((a, b) => Number(b.id) - Number(a.id))
      .slice(0, limit)
      .map((row) => ({ surah: Number(row.surah), ayah: Number(row.ayah) }));
  } catch (error) {
    console.error("تعذر قراءة المحفوظات:", error.message);
    return [];
  }
}

export async function countBookmarks(tgId) {
  if (!tgId) return 0;
  try {
    const rows = await db.select().from(bookmarks).where(eq(bookmarks.tgId, tgId)).all();
    return rows.length;
  } catch {
    return 0;
  }
}

export async function isBookmarked(tgId, surah, ayah) {
  if (!tgId) return false;
  try {
    const row = await db
      .select()
      .from(bookmarks)
      .where(and(eq(bookmarks.tgId, tgId), eq(bookmarks.surah, surah), eq(bookmarks.ayah, ayah)))
      .get();
    return Boolean(row);
  } catch {
    return false;
  }
}

/** يضيف الآية أو يحذفها. يعيد true إذا أُضيفت. */
export async function toggleBookmark(tgId, surah, ayah) {
  const exists = await isBookmarked(tgId, surah, ayah);
  try {
    if (exists) {
      await db
        .delete(bookmarks)
        .where(and(eq(bookmarks.tgId, tgId), eq(bookmarks.surah, surah), eq(bookmarks.ayah, ayah)))
        .run();
      return false;
    }
    await db.insert(bookmarks).values({ tgId, surah, ayah, created: new Date() }).run();
    return true;
  } catch (error) {
    console.error("تعذر تحديث المحفوظات:", error.message);
    return exists;
  }
}

export async function removeBookmark(tgId, surah, ayah) {
  try {
    await db
      .delete(bookmarks)
      .where(and(eq(bookmarks.tgId, tgId), eq(bookmarks.surah, surah), eq(bookmarks.ayah, ayah)))
      .run();
  } catch (error) {
    console.error("تعذر حذف المحفوظة:", error.message);
  }
}
