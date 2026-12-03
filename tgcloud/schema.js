import { table, integer, real, text, sql } from "sdk/db";

// تفضيلات المستخدمين وحالة القراءة والمواقيت والتذكيرات.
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
  // الموقع والمواقيت
  city: text("city"), // معرّف المدينة من قائمة CITIES
  cityLabel: text("city_label"),
  lat: real("lat"),
  lon: real("lon"),
  tz: text("tz"),
  method: integer("calc_method"),
  prayNotif: integer("pray_notif"), // 1 = تذكير الأذان مفعّل
  prayOffset: integer("pray_offset"), // دقائق قبل الأذان
  adhkarNotif: integer("adhkar_notif"), // تذكير أذكار الصباح والمساء
  // موضع التوقف في الأذكار لمتابعة القراءة من حيث انتهى
  adhkarGroup: text("adhkar_group").default(""),
  adhkarIndex: integer("adhkar_index").default(0),
  adhkarLeft: integer("adhkar_left").default(0),
  // الورد اليومي
  wirdTarget: integer("wird_target"), // عدد الآيات يوميًا
  wirdSurah: integer("wird_surah"), // موضع البداية
  wirdAyah: integer("wird_ayah"),
  wirdDay: text("wird_day"), // آخر يوم أُتمّ فيه الورد
  wirdDone: integer("wird_done"), // 1 = أُتمّ ورد اليوم
  wirdStreak: integer("wird_streak"),
  wirdNotif: text("wird_notif"), // وقت التذكير HH:MM
  created: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

// الآيات المحفوظة لكل مستخدم.
export const bookmarks = table("bookmarks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tgId: integer("tg_id"),
  surah: integer("surah"),
  ayah: integer("ayah"),
  created: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

// سجل الإشعارات المرسلة، لمنع تكرار التذكير في اليوم نفسه.
export const notifications = table("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tgId: integer("tg_id"),
  key: text("key"), // مثال: fajr:2026-12-03
  created: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});
