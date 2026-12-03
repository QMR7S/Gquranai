import { table, integer, text, sql } from "sdk/db";

// تفضيلات المستخدمين: القارئ والتفسير الافتراضيان.
// تُطبَّق التغييرات على قاعدة البيانات بـ npx tgcloud migrate بعد push.
export const users = table("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tgId: integer("tg_id").unique(),
  reciter: text("reciter"),
  tafsir: text("tafsir"),
  created: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});
