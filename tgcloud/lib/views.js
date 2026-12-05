import { SURAHS } from "./surahs.js";
import { RECITERS, TAFSIRS, reciterName } from "./quran.js";
import { SURAH_RECITERS, findSurahReciter } from "./reciters.js";
import { ADHKAR_GROUPS } from "./adhkar.js";
import { CITIES, METHODS, PRAYERS, compassLabel } from "./prayer.js";
import { escapeHtml, truncate } from "./text.js";
import {
  AUDIO_SOURCE_NAME,
  AUDIO_SOURCE_URL,
  BOT_VERSION,
  SOURCE_NAME,
  SOURCE_URL,
} from "./config.js";

// بدون لوحة أزرار ثابتة في الأسفل — فقط أزرار مضمّنة احترافية
export const MAIN_KEYBOARD = undefined;

export const COMMANDS = [
  { command: "start", description: "البدء والقائمة الرئيسية" },
  { command: "ayah", description: "عرض آية: /ayah 2:255" },
  { command: "surah", description: "فتح سورة: /surah الكهف" },
  { command: "listen", description: "الاستماع لتلاوة" },
  { command: "tafsir", description: "تفسير آية" },
  { command: "search", description: "بحث في المصحف" },
  { command: "random", description: "آية عشوائية" },
  { command: "daily", description: "آية اليوم" },
  { command: "continue", description: "متابعة آخر موضع" },
  { command: "prayer", description: "مواقيت الصلاة" },
  { command: "adhkar", description: "الأذكار" },
  { command: "wird", description: "الورد اليومي" },
  { command: "image", description: "صورة آية" },
  { command: "bookmarks", description: "المحفوظات" },
  { command: "settings", description: "الإعدادات" },
  { command: "help", description: "المساعدة" },
  { command: "about", description: "عن البوت" },
];

export const WELCOME = [
  "﷽",
  "",
  "<b>بوت القرآن الكريم</b>",
  "<i>قراءة • استماع • تدبّر • أذكار • مواقيت</i>",
  "",
  "أرسل رقم آية مثل <code>2:255</code>",
  "أو اسم سورة مثل <code>الكهف</code>",
  "أو أي كلمة للبحث في المصحف.",
].join("\n");

export const HELP = [
  "<b>دليل الاستخدام</b>",
  "",
  "• <code>2:255</code> أو <code>البقرة 255</code> — عرض آية",
  "• <code>الكهف</code> — فتح سورة",
  "• أي كلمة — بحث في القرآن",
  "• /daily — آية اليوم",
  "• /listen — الاستماع",
  "• /prayer — المواقيت",
  "• /adhkar — الأذكار",
  "• /wird — الورد اليومي",
  "• /settings — الإعدادات",
].join("\n");

export function aboutText() {
  return [
    "<b>عن البوت</b>",
    `<i>الإصدار ${BOT_VERSION}</i>`,
    "",
    `النص والتفاسير من ${escapeHtml(SOURCE_NAME)}.`,
    `تلاوات السور من ${escapeHtml(AUDIO_SOURCE_NAME)}.`,
    "",
    "تحقّق دائمًا من الآيات في مصحف معتمد.",
  ].join("\n");
}

export function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "📖 آية اليوم", callback_data: "menu:daily" },
        { text: "🎲 عشوائية", callback_data: "menu:random" },
      ],
      [
        { text: "📚 السور", callback_data: "sp:1" },
        { text: "🔍 بحث", callback_data: "menu:search" },
      ],
      [
        { text: "🎧 الاستماع", callback_data: "menu:listen" },
        { text: "🔖 محفوظاتي", callback_data: "st:b" },
      ],
      [
        { text: "🕌 المواقيت", callback_data: "pr" },
        { text: "📿 الأذكار", callback_data: "zh" },
      ],
      [
        { text: "🌙 وردي", callback_data: "wd" },
        { text: "⏯ متابعة", callback_data: "st:c" },
      ],
      [
        { text: "⚙️ الإعدادات", callback_data: "st" },
        { text: "ℹ️ مساعدة", callback_data: "menu:help" },
      ],
    ],
  };
}

export function ayahKeyboard(meta, ayah, textData, state = {}) {
  const rows = [
    [
      { text: "🔊 استماع", callback_data: `au:${meta.n}:${ayah}` },
      { text: "📜 تفسير", callback_data: `tx:${meta.n}:${ayah}` },
      { text: state.bookmarked ? "✅ محفوظة" : "🔖 حفظ", callback_data: `bs:${meta.n}:${ayah}` },
    ],
    [
      { text: "🖼 صورة", callback_data: `im:${meta.n}:${ayah}` },
      { text: "🔗 مشاركة", switch_inline_query: `${meta.n}:${ayah}` },
    ],
    [{ text: "🎧 السورة كاملة", callback_data: `sa:${meta.n}` }],
  ];
  const verse = String(textData?.text || "").trim();
  if (verse && verse.length <= 240) {
    rows[1].push({ text: "📋 نسخ", copy_text: { text: verse } });
  }
  const nav = [];
  if (ayah > 1) nav.push({ text: "⬅️", callback_data: `go:${meta.n}:${ayah - 1}` });
  nav.push({ text: "🏠", callback_data: "menu:home" });
  if (ayah < meta.ayahs) nav.push({ text: "➡️", callback_data: `go:${meta.n}:${ayah + 1}` });
  rows.push(nav);
  return { inline_keyboard: rows };
}

export function ayahText(meta, ayahData) {
  return [
    `<b>سورة ${meta.ar}</b>`,
    `<i>الآية ${ayahData.numberInSurah ?? ""}  •  الجزء ${ayahData.juz}  •  ص ${ayahData.page}</i>`,
    "",
    `﴿ ${escapeHtml(ayahData.text)} ﴾`,
  ].join("\n");
}

export function ayahCaptionFooter(reciter) {
  return `\n\n<i>🎧 ${escapeHtml(reciterName(reciter))}</i>`;
}

export function tafsirText(meta, ayah, tafsir, data) {
  return [
    `<b>تفسير ${escapeHtml(tafsir.name)}</b>`,
    `<i>سورة ${meta.ar} • الآية ${ayah}</i>`,
    "",
    escapeHtml(data.text),
  ].join("\n");
}

export function surahListKeyboard(page = 1, action = "go") {
  const perPage = 12;
  const pages = Math.ceil(SURAHS.length / perPage);
  const current = Math.min(Math.max(page, 1), pages);
  const start = (current - 1) * perPage;
  const slice = SURAHS.slice(start, start + perPage);
  const rows = [];
  for (let i = 0; i < slice.length; i += 2) {
    rows.push(
      slice.slice(i, i + 2).map((s) => ({
        text: `${s.n}. ${s.ar}`,
        callback_data: action === "sg" ? `sg:${s.n}` : `go:${s.n}:1`,
      })),
    );
  }
  const nav = [];
  const suffix = action === "sg" ? ":sg" : "";
  if (current > 1) nav.push({ text: "«", callback_data: `sp:${current - 1}${suffix}` });
  nav.push({ text: `${current}/${pages}`, callback_data: "noop" });
  if (current < pages) nav.push({ text: "»", callback_data: `sp:${current + 1}${suffix}` });
  rows.push(nav);
  rows.push([{ text: "🏠 الرئيسية", callback_data: "menu:home" }]);
  return { inline_keyboard: rows };
}

export function recitersKeyboard(current, back = "st") {
  const rows = RECITERS.map((r) => [
    { text: `${r.id === current ? "✅ " : ""}${r.name}`, callback_data: `rc:${r.id}` },
  ]);
  rows.push([{ text: "« رجوع", callback_data: back }]);
  return { inline_keyboard: rows };
}

export function surahRecitersKeyboard(currentId, page = 1) {
  const perPage = 10;
  const pages = Math.ceil(SURAH_RECITERS.length / perPage);
  const current = Math.min(Math.max(page, 1), pages);
  const slice = SURAH_RECITERS.slice((current - 1) * perPage, current * perPage);
  const rows = [];
  for (let i = 0; i < slice.length; i += 2) {
    rows.push(
      slice.slice(i, i + 2).map((r) => ({
        text: `${r.id === currentId ? "✅ " : ""}${r.name}`,
        callback_data: `ls:${r.id}`,
      })),
    );
  }
  const nav = [];
  if (current > 1) nav.push({ text: "«", callback_data: `lr:${current - 1}` });
  nav.push({ text: `${current}/${pages}`, callback_data: "noop" });
  if (current < pages) nav.push({ text: "»", callback_data: `lr:${current + 1}` });
  rows.push(nav);
  rows.push([{ text: "« رجوع", callback_data: "st" }]);
  return { inline_keyboard: rows };
}

export function tafsirsKeyboard(current) {
  const rows = TAFSIRS.map((t) => [
    { text: `${t.id === current ? "✅ " : ""}${t.name}`, callback_data: `tf:${t.id}` },
  ]);
  rows.push([{ text: "« رجوع", callback_data: "st" }]);
  return { inline_keyboard: rows };
}

export function methodName(id) {
  return METHODS.find((m) => m.id === Number(id))?.name || METHODS[0].name;
}

export function cityName(prefs) {
  if (prefs.cityLabel) return prefs.cityLabel;
  const city = CITIES.find((c) => c.id === prefs.city);
  if (city) return city.ar;
  return prefs.lat ? "موقعك المرسل" : "لم تُحدَّد";
}

export function settingsText(prefs, bookmarkCount = 0) {
  return [
    "<b>الإعدادات</b>",
    "",
    `🎧 قارئ الآية: <b>${escapeHtml(reciterName(prefs.reciter))}</b>`,
    `📻 قارئ السورة: <b>${escapeHtml(findSurahReciter(prefs.surahReciter).name)}</b>`,
    `📜 التفسير: <b>${escapeHtml(TAFSIRS.find((t) => t.id === prefs.tafsir)?.name || TAFSIRS[0].name)}</b>`,
    `🕌 المدينة: <b>${escapeHtml(cityName(prefs))}</b>`,
    `🔖 المحفوظات: <b>${bookmarkCount}</b>`,
  ].join("\n");
}

export const HOME_ROW = [{ text: "🏠 الرئيسية", callback_data: "menu:home" }];

export function settingsKeyboard(prefs) {
  return {
    inline_keyboard: [
      [{ text: `🎧 ${reciterName(prefs.reciter)}`, callback_data: "st:r" }],
      [{ text: `📻 ${findSurahReciter(prefs.surahReciter).name}`, callback_data: "st:s" }],
      [{ text: `📜 ${TAFSIRS.find((t) => t.id === prefs.tafsir)?.name || TAFSIRS[0].name}`, callback_data: "st:t" }],
      [{ text: "🔖 المحفوظات", callback_data: "st:b" }],
      HOME_ROW,
    ],
  };
}

export const LISTEN_TEXT = "<b>الاستماع</b>\n\nاختر نوع التلاوة:";

export function listenKeyboard(prefs) {
  return {
    inline_keyboard: [
      [{ text: `🎧 آية — ${reciterName(prefs.reciter)}`, callback_data: "st:r" }],
      [{ text: `📻 سورة — ${findSurahReciter(prefs.surahReciter).name}`, callback_data: "st:s" }],
      [{ text: "🔊 استمع سورة", callback_data: "sl" }],
      HOME_ROW,
    ],
  };
}

export function bookmarksText(items) {
  if (!items.length) return "<b>المحفوظات</b>\n\nلا توجد آيات محفوظة بعد.";
  const lines = ["<b>المحفوظات</b>", `<i>${items.length} آية</i>`, ""];
  items.forEach((item) => {
    const meta = SURAHS[item.surah - 1];
    lines.push(`• ${meta?.ar || item.surah} — ${item.ayah}`);
  });
  return lines.join("\n");
}

export function bookmarksKeyboard(items) {
  const rows = items.map((item) => {
    const meta = SURAHS[item.surah - 1];
    return [
      { text: `${meta?.ar || item.surah} ${item.ayah}`, callback_data: `go:${item.surah}:${item.ayah}` },
      { text: "🗑", callback_data: `bd:${item.surah}:${item.ayah}` },
    ];
  });
  rows.push(HOME_ROW);
  return { inline_keyboard: rows };
}

export function searchResultsText(term, count, matches, page = 1, pages = 1) {
  const lines = [`<b>نتائج «${escapeHtml(term)}»</b>`, `<i>${count} نتيجة</i>`, ""];
  matches.forEach((m, i) => {
    const num = (page - 1) * 5 + i + 1;
    lines.push(`${num}) <b>${escapeHtml(m.surah.name.replace(/^سُورَةُ\s*/, ""))} ${m.numberInSurah}</b>`);
    lines.push(`﴿ ${escapeHtml(m.text)} ﴾`, "");
  });
  if (pages > 1) lines.push(`<i>صفحة ${page}/${pages}</i>`);
  return lines.join("\n");
}

export function searchResultsKeyboard(matches, page = 1, pages = 1) {
  const rows = [];
  for (let i = 0; i < matches.length; i += 3) {
    rows.push(
      matches.slice(i, i + 3).map((m) => ({
        text: `${m.surah.number}:${m.numberInSurah}`,
        callback_data: `go:${m.surah.number}:${m.numberInSurah}`,
      })),
    );
  }
  if (pages > 1) {
    const nav = [];
    if (page > 1) nav.push({ text: "«", callback_data: "sr:p" });
    nav.push({ text: `${page}/${pages}`, callback_data: "noop" });
    if (page < pages) nav.push({ text: "»", callback_data: "sr:n" });
    rows.push(nav);
  }
  rows.push(HOME_ROW);
  return { inline_keyboard: rows };
}

export function surahAudioCaption(meta, reciter) {
  return `🎧 <b>سورة ${meta.ar}</b>\n<i>${escapeHtml(reciter.name)} • ${meta.ayahs} آية</i>`;
}

export function surahAudioLinkText(meta, reciter, sizeMb) {
  return `🎧 <b>سورة ${meta.ar}</b>\n<i>${escapeHtml(reciter.name)}</i>\n\nالملف كبير، افتح الرابط للاستماع.`;
}

export function citiesKeyboard(page = 1) {
  const perPage = 8;
  const pages = Math.ceil(CITIES.length / perPage);
  const current = Math.min(Math.max(page, 1), pages);
  const slice = CITIES.slice((current - 1) * perPage, current * perPage);
  const rows = [];
  for (let i = 0; i < slice.length; i += 2) {
    rows.push(slice.slice(i, i + 2).map((c) => ({ text: c.ar, callback_data: `pcs:${c.id}` })));
  }
  const nav = [];
  if (current > 1) nav.push({ text: "«", callback_data: `pc:${current - 1}` });
  nav.push({ text: `${current}/${pages}`, callback_data: "noop" });
  if (current < pages) nav.push({ text: "»", callback_data: `pc:${current + 1}` });
  rows.push(nav);
  rows.push([{ text: "📍 موقعي", callback_data: "ploc" }]);
  rows.push(HOME_ROW);
  return { inline_keyboard: rows };
}

export function methodsKeyboard(current) {
  const rows = METHODS.map((m) => [
    { text: `${m.id === current ? "✅ " : ""}${m.name}`, callback_data: `pms:${m.id}` },
  ]);
  rows.push(HOME_ROW);
  return { inline_keyboard: rows };
}

export function prayerText(prefs, data) {
  return [
    "<b>مواقيت الصلاة</b>",
    `<i>${escapeHtml(cityName(prefs))}</i>`,
    "",
    ...Object.entries(data.timings || {}).map(([k, v]) => `• ${k}: ${v}`),
  ].join("\n");
}

export function prayerLines(timings) {
  return Object.entries(timings || {}).map(([k, v]) => `${k}: ${v}`).join("\n");
}

export function qiblaLine(bearing) {
  return `🧭 القبلة: ${Math.round(bearing)}° (${compassLabel(bearing)})`;
}

export function locationKeyboard() {
  return {
    keyboard: [[{ text: "📍 إرسال موقعي", request_location: true }]],
    resize_keyboard: true,
    one_time_keyboard: true,
  };
}

export function prayerMonthText(label, year, month, days) {
  return `<b>تقويم ${year}-${month}</b>\n${escapeHtml(label)}\n\n${(days || []).slice(0, 10).map((d) => d.date).join("\n")}`;
}

export function prayerMonthKeyboard(year, month) {
  return { inline_keyboard: [HOME_ROW] };
}

export function prayerKeyboard(prefs) {
  return {
    inline_keyboard: [
      [{ text: "🏙 تغيير المدينة", callback_data: "pc:1" }],
      [{ text: "📍 موقعي", callback_data: "ploc" }],
      HOME_ROW,
    ],
  };
}

export function adhkarGroupsKeyboard(resume = null) {
  const rows = ADHKAR_GROUPS.map((g) => [{ text: g.name, callback_data: `zg:${g.id}` }]);
  if (resume) rows.unshift([{ text: "⏯ متابعة", callback_data: "zc" }]);
  rows.push(HOME_ROW);
  return { inline_keyboard: rows };
}

export const ADHKAR_INTRO = ["<b>الأذكار</b>", "", "اختر بابًا:"].join("\n");

export function adhkarItemText(entry, index, total, left, groupName, categoryTitle) {
  return [
    `<b>${escapeHtml(groupName || "")}</b>`,
    `<i>${index + 1}/${total}</i>`,
    "",
    escapeHtml(entry?.text || ""),
    left != null ? `\nبقي ${left}` : "",
  ].join("\n");
}

export function adhkarItemKeyboard(groupId, index, left, audioUrl, repeat = left) {
  const rows = [
    [{ text: left > 0 ? `✅ (${left})` : "✅ تم", callback_data: `zk:${groupId}:${index}:${Math.max(0, left - 1)}` }],
  ];
  if (audioUrl) rows.push([{ text: "🔊 سماع", callback_data: `za:${groupId}:${index}` }]);
  rows.push([
    { text: "⬅️", callback_data: `zg:${groupId}` },
    { text: "🏠", callback_data: "menu:home" },
  ]);
  return { inline_keyboard: rows };
}

export function wirdText(prefs, parts) {
  return [
    "<b>الورد اليومي</b>",
    `الهدف: ${prefs.wirdTarget || 10} آية`,
    prefs.wirdStreak ? `السلسلة: ${prefs.wirdStreak} يوم` : "",
  ].filter(Boolean).join("\n");
}

export function wirdKeyboard(prefs) {
  return {
    inline_keyboard: [
      [{ text: "✅ أتممت ورد اليوم", callback_data: "wdc" }],
      [{ text: "⚙️ تعديل الهدف", callback_data: "wdt:10" }],
      HOME_ROW,
    ],
  };
}

export const WIRD_TIMES = ["05:00", "06:00", "12:00", "17:00", "21:00"];

export function wirdTimesKeyboard() {
  const rows = WIRD_TIMES.map((t) => [{ text: t, callback_data: `wds:${t}` }]);
  rows.push([{ text: "🔕 إيقاف", callback_data: "wds:off" }]);
  rows.push(HOME_ROW);
  return { inline_keyboard: rows };
}
