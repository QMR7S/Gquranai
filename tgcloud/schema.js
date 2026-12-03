import { table, integer, text, sql } from "sdk/db";

// تفضيلات المستخدمين وحالة القراءة.
// تُطبَّق التغييرات على قاعدة البيانات بـ npx tgcloud migrate بعد push.
export const users = table("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tgId: integer("tg_id").unique(),
  reciter: text("reciter"), // قارئ الآية (تلاوة آية آية)
  surahReciter: integer("surah_reciter"), // قارئ السورة الكاملة
  tafsir: text("tafsir"),
  lastSurah: integer("last_surah"), // آخر آية قرأها المستخدم
  lastAyah: integer("last_ayah"),
  lastSearch: text("last_search"), // آخر كلمة بحث لتصفّح النتائج
  searchPage: integer("search_page"),
  created: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  updated: integer("updated_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

// الآيات المحفوظة لكل مستخدم.
export const bookmarks = table("bookmarks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tgId: integer("tg_id"),
  surah: integer("surah"),
  ayah: integer("ayah"),
  created: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});
