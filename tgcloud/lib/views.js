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

export const MAIN_KEYBOARD = {
  keyboard: [
    [{ text: "📖 آية اليوم" }, { text: "🎲 آية عشوائية" }],
    [{ text: "📚 السور" }, { text: "🔍 بحث" }],
    [{ text: "🎧 الاستماع" }, { text: "🔖 محفوظاتي" }],
    [{ text: "🕌 المواقيت" }, { text: "📿 الأذكار" }],
    [{ text: "🌙 وردي اليومي" }, { text: "⏯ متابعة القراءة" }],
    [{ text: "⚙️ الإعدادات" }, { text: "ℹ️ مساعدة" }],
  ],
  resize_keyboard: true,
  is_persistent: true,
};

/** أوامر البوت المسجّلة في تيليجرام (تُطبَّق بالأمر /setup). */
export const COMMANDS = [
  { command: "ayah", description: "عرض آية: /ayah 2:255" },
  { command: "surah", description: "فتح سورة: /surah الكهف" },
  { command: "listen", description: "الاستماع لتلاوة آية أو سورة" },
  { command: "tafsir", description: "تفسير آية" },
  { command: "search", description: "بحث في المصحف" },
  { command: "random", description: "آية عشوائية" },
  { command: "daily", description: "آية اليوم" },
  { command: "continue", description: "متابعة آخر موضع قراءة" },
  { command: "prayer", description: "مواقيت الصلاة والموقع" },
  { command: "adhkar", description: "الأذكار مع عدّاد التكرار" },
  { command: "wird", description: "الورد اليومي" },
  { command: "image", description: "صورة آية: /image 2:255" },
  { command: "menu", description: "إظهار الأزرار الرئيسية" },
  { command: "save", description: "حفظ الآية الحالية" },
  { command: "bookmarks", description: "الآيات المحفوظة" },
  { command: "settings", description: "إعدادات القارئ والتفسير" },
  { command: "help", description: "المساعدة" },
  { command: "about", description: "عن البوت ومصادره" },
];

export const WELCOME = [
  "<b>بوت القرآن الكريم</b>",
  "<i>مصحف كامل للقراءة والاستماع والبحث</i>",
  "",
  "أرسل مرجع آية مثل <code>2:255</code> أو اسم سورة مثل <code>الكهف</code>، أو اكتب كلمة للبحث عنها.",
  "",
  "<b>الأوامر:</b>",
  "/ayah 2:255 — عرض آية",
  "/surah الكهف — فتح سورة",
  "/listen — الاستماع لآية أو سورة كاملة",
  "/tafsir 2:255 — تفسير الآية",
  "/search الصلاة — بحث في القرآن",
  "/continue — متابعة آخر موضع قراءة",
  "/prayer — مواقيت الصلاة حسب موقعك",
  "/adhkar — الأذكار مع عدّاد التكرار",
  "/wird — وردك اليومي",
  "/image 2:255 — صورة الآية",
  "/menu — إظهار الأزرار الرئيسية",
  "/bookmarks — الآيات المحفوظة",
  "/settings — القارئ والتفسير",
  "/random — آية عشوائية",
  "/daily — آية اليوم",
  "/help — المساعدة",
].join("\n");

export const HELP = [
  "<b>كيف تستخدم البوت</b>",
  "",
  "<b>القراءة</b>",
  "• <code>2:255</code> — رقم السورة ثم رقم الآية.",
  "• <code>البقرة 255</code> — بالاسم أيضًا.",
  "• <code>الكهف</code> — فتح السورة من أولها.",
  "• أي كلمة عادية تُعامل كبحث في نص المصحف.",
  "",
  "<b>الاستماع</b>",
  "• 🔊 استماع — تلاوة الآية بقارئك المفضّل (آية آية).",
  "• 🎧 السورة كاملة — تلاوة السورة كملف واحد، ومنها قرّاء مثل إسلام صبحي.",
  "• /listen — قائمة القرّاء واختيار قارئ الآية أو السورة.",
  "",
  "<b>المواقيت والأذكار</b>",
  "• 🕌 المواقيت — حسب مدينتك أو موقعك المرسل من تيليجرام، مع اتجاه القبلة وتذكير الأذان.",
  "• 📿 الأذكار — أذكار الصباح والمساء والصلاة والنوم، كل ذكر مع عدّاد تكراره.",
  "• 🌙 وردي اليومي — مقدار تحدّده من الآيات، ويُحفظ موضعك تلقائيًا مع سلسلة أيام.",
  "",
  "<b>محفوظاتك</b>",
  "• 🔖 حفظ — يحفظ الآية في قائمتك، واضغطه مرة أخرى لإزالتها.",
  "• /bookmarks — كل ما حفظته.",
  "• ⏯ متابعة القراءة — يعيدك إلى آخر آية عرضتها.",
  "",
  "<b>الأزرار:</b>",
  "📚 السور — قائمة السور الـ114.",
  "🔍 بحث — البحث عن كلمة مع تصفّح النتائج.",
  "⚙️ الإعدادات — قارئ الآية، قارئ السورة، والتفسير.",
  "/menu — إرجاع الأزرار إن اختفت، و⌨️ إخفاء الأزرار عند الحاجة.",
  "",
  "<b>في المجموعات:</b> البوت يعمل داخل مواضيع المجموعات (Forum Topics).",
  "",
  "<b>الوضع المضمّن:</b> اكتب في أي محادثة:",
  "<code>@اسم_بوتك 2:255</code>",
].join("\n");

export function aboutText() {
  return [
    "<b>عن البوت</b>",
    `<i>الإصدار ${BOT_VERSION}</i>`,
    "",
    `النص القرآني والتفاسير وتلاوات الآيات من ${escapeHtml(SOURCE_NAME)}.`,
    `تلاوات السور الكاملة من ${escapeHtml(AUDIO_SOURCE_NAME)}.`,
    "المصحف برواية حفص عن عاصم، والنص العثماني.",
    "",
    `المصادر: ${SOURCE_URL} — ${AUDIO_SOURCE_URL}`,
    "",
    "تنبيه: تحقّق دائمًا من الآيات في مصحف مطبوع معتمد قبل الاعتماد عليها في الحفظ أو النشر.",
  ].join("\n");
}

/** أزرار الآية: استماع، تفسير، حفظ، السورة كاملة، نسخ، مشاركة، تنقل. */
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
  if (ayah > 1) nav.push({ text: "⬅️ السابق", callback_data: `go:${meta.n}:${ayah - 1}` });
  nav.push({ text: "📚 السور", callback_data: "sp:1" });
  if (ayah < meta.ayahs) nav.push({ text: "التالي ➡️", callback_data: `go:${meta.n}:${ayah + 1}` });
  rows.push(nav);

  return { inline_keyboard: rows };
}

export function ayahText(meta, ayahData) {
  return [
    `<b>سورة ${meta.ar}</b> · الآية ${ayahData.numberInSurah ?? ""}`,
    `<i>الجزء ${ayahData.juz} · الصفحة ${ayahData.page} · ${meta.place}</i>`,
    "──────────",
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
  if (current > 1) nav.push({ text: "« السابقة", callback_data: `sp:${current - 1}${suffix}` });
  nav.push({ text: `${current}/${pages}`, callback_data: "noop" });
  if (current < pages) nav.push({ text: "التالية »", callback_data: `sp:${current + 1}${suffix}` });
  rows.push(nav);

  return { inline_keyboard: rows };
}

export function recitersKeyboard(current, back = "st") {
  const rows = RECITERS.map((r) => [
    {
      text: `${r.id === current ? "✅ " : ""}${r.name}`,
      callback_data: `rc:${r.id}`,
    },
  ]);
  rows.push([{ text: "« رجوع", callback_data: back }]);
  return { inline_keyboard: rows };
}

/** قائمة قرّاء السور الكاملة، 10 في كل صفحة. */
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
  if (current > 1) nav.push({ text: "« السابقة", callback_data: `lr:${current - 1}` });
  nav.push({ text: `${current}/${pages}`, callback_data: "noop" });
  if (current < pages) nav.push({ text: "التالية »", callback_data: `lr:${current + 1}` });
  rows.push(nav);
  rows.push([{ text: "« رجوع", callback_data: "st" }]);

  return { inline_keyboard: rows };
}

export function tafsirsKeyboard(current) {
  const rows = TAFSIRS.map((t) => [
    {
      text: `${t.id === current ? "✅ " : ""}${t.name}`,
      callback_data: `tf:${t.id}`,
    },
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
    `🧮 الحساب: <b>${escapeHtml(methodName(prefs.method))}</b>`,
    `🔔 تذكير الأذان: <b>${prefs.prayNotif ? (prefs.prayOffset ? `قبلها بـ${prefs.prayOffset} دقيقة` : "مفعّل") : "متوقف"}</b>`,
    `📿 تذكير الأذكار: <b>${prefs.adhkarNotif ? "مفعّل" : "متوقف"}</b>`,
    `🌙 الورد: <b>${prefs.wirdTarget} آية يوميًا</b>${prefs.wirdNotif ? ` — تذكير ${prefs.wirdNotif}` : ""}`,
    `🔖 المحفوظات: <b>${bookmarkCount}</b>`,
    prefs.lastSurah
      ? `⏯ آخر موضع: <b>${escapeHtml(SURAHS[prefs.lastSurah - 1]?.ar || "")} ${prefs.lastAyah}</b>`
      : "⏯ آخر موضع: لم تبدأ بعد",
  ].join("\n");
}

export function settingsKeyboard(prefs) {
  const rows = [
    [{ text: `🎧 قارئ الآية: ${reciterName(prefs.reciter)}`, callback_data: "st:r" }],
    [{ text: `📻 قارئ السورة: ${findSurahReciter(prefs.surahReciter).name}`, callback_data: "st:s" }],
    [
      {
        text: `📜 التفسير: ${TAFSIRS.find((t) => t.id === prefs.tafsir)?.name || TAFSIRS[0].name}`,
        callback_data: "st:t",
      },
    ],
    [
      { text: `🕌 المدينة: ${cityName(prefs)}`, callback_data: "pc:1" },
      { text: `🧮 ${methodName(prefs.method)}`, callback_data: "pm" },
    ],
    [
      {
        text: prefs.prayNotif ? "🔔 تذكير الأذان: مفعّل" : "🔕 تذكير الأذان: متوقف",
        callback_data: "pnotif",
      },
      { text: prefs.adhkarNotif ? "📿 الأذكار: مفعّل" : "📿 الأذكار: متوقف", callback_data: "znotif" },
    ],
    [{ text: `🌙 وردي: ${prefs.wirdTarget} آية يوميًا`, callback_data: "wd" }],
    [
      { text: "🔖 المحفوظات", callback_data: "st:b" },
      ...(prefs.lastSurah ? [{ text: "⏯ متابعة", callback_data: "st:c" }] : []),
    ],
    HOME_ROW,
  ];

  return { inline_keyboard: rows };
}

export const LISTEN_TEXT = [
  "<b>الاستماع</b>",
  "",
  "🎧 <b>تلاوة الآية</b> — آية آية بقارئك المختار.",
  "📻 <b>السورة كاملة</b> — ملف واحد لكل سورة، وفيه قرّاء مثل إسلام صبحي وياسر الدوسري وفهد الكندري.",
].join("\n");

export function listenKeyboard(prefs) {
  return {
    inline_keyboard: [
      [{ text: `🎧 استماع آية — ${reciterName(prefs.reciter)}`, callback_data: "st:r" }],
      [
        {
          text: `📻 السورة كاملة — ${findSurahReciter(prefs.surahReciter).name}`,
          callback_data: "st:s",
        },
      ],
      [{ text: "🔊 استمع سورة كاملة", callback_data: "sl" }],
      [{ text: "🔖 المحفوظات", callback_data: "st:b" }],
    ],
  };
}

export function bookmarksText(items) {
  if (!items.length) {
    return [
      "<b>المحفوظات</b>",
      "",
      "لا توجد آيات محفوظة بعد.",
      "افتح أي آية واضغط <b>🔖 حفظ</b> لتظهر هنا.",
    ].join("\n");
  }

  const lines = ["<b>المحفوظات</b>", `<i>${items.length} آية</i>`, ""];
  items.forEach((item) => {
    const meta = SURAHS[item.surah - 1];
    lines.push(`• ${meta?.ar || item.surah} — الآية ${item.ayah}`);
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
  return { inline_keyboard: rows };
}

export function searchResultsText(term, count, matches, page = 1, pages = 1) {
  const lines = [`<b>نتائج البحث عن «${escapeHtml(term)}»</b>`, `<i>${count} نتيجة</i>`, ""];
  matches.forEach((m, i) => {
    const num = (page - 1) * 5 + i + 1;
    lines.push(
      `${num}) <b>${escapeHtml(m.surah.name.replace(/^سُورَةُ\s*/, ""))} ${m.numberInSurah}</b>`,
      `﴿ ${escapeHtml(m.text)} ﴾`,
      "",
    );
  });
  if (pages > 1) lines.push(`<i>صفحة ${page} من ${pages}</i>`);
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
    if (page > 1) nav.push({ text: "« السابقة", callback_data: "sr:p" });
    nav.push({ text: `${page}/${pages}`, callback_data: "noop" });
    if (page < pages) nav.push({ text: "التالية »", callback_data: "sr:n" });
    rows.push(nav);
  }

  return { inline_keyboard: rows };
}

export function surahAudioCaption(meta, reciter) {
  return [
    `🎧 <b>سورة ${meta.ar}</b>`,
    `<i>${escapeHtml(reciter.name)} • ${meta.ayahs} آية • ${meta.place}</i>`,
  ].join("\n");
}

export function surahAudioLinkText(meta, reciter, sizeMb) {
  const reason = sizeMb
    ? `حجم التلاوة ${sizeMb} م.ب، وهو أكبر من حد تيليجرام لإرسال الملفات (20 م.ب).`
    : "تيليجرام لا يستطيع جلب هذا الملف مباشرة.";
  return [
    `🎧 <b>سورة ${meta.ar}</b>`,
    `<i>${escapeHtml(reciter.name)}</i>`,
    "",
    reason,
    "افتح الرابط للاستماع في المشغّل أو لتحميله:",
  ].join("\n");
}

/* ————— المواقيت ————— */

export function citiesKeyboard(page = 1) {
  const perPage = 8;
  const pages = Math.ceil(CITIES.length / perPage);
  const current = Math.min(Math.max(page, 1), pages);
  const slice = CITIES.slice((current - 1) * perPage, current * perPage);

  const rows = [];
  for (let i = 0; i < slice.length; i += 2) {
    rows.push(
      slice.slice(i, i + 2).map((c) => ({ text: c.ar, callback_data: `pcs:${c.id}` })),
    );
  }

  const nav = [];
  if (current > 1) nav.push({ text: "« السابقة", callback_data: `pc:${current - 1}` });
  nav.push({ text: `${current}/${pages}`, callback_data: "noop" });
  if (current < pages) nav.push({ text: "التالية »", callback_data: `pc:${current + 1}` });
  rows.push(nav);
  rows.push([{ text: "📍 إرسال موقعي", callback_data: "ploc" }]);

  return { inline_keyboard: rows };
}

export function methodsKeyboard(current) {
  return {
    inline_keyboard: [
      ...METHODS.map((m) => [
        { text: `${m.id === Number(current) ? "✅ " : ""}${m.name}`, callback_data: `pms:${m.id}` },
      ]),
      [{ text: "« رجوع", callback_data: "st" }],
    ],
  };
}

export function prayerText(prefs, data) {
  const sub = [
    data?.hijri ? `${data.hijri.day} ${data.hijri.month?.ar || ""} ${data.hijri.year} هـ` : "",
    data?.timezone || "",
  ]
    .filter(Boolean)
    .join(" · ");

  const lines = [
    `🕌 <b>مواقيت الصلاة</b> — ${escapeHtml(cityName(prefs))}`,
    sub ? `<i>${sub}</i>` : "",
    "",
    data?.timings ? prayerLines(data.timings) : "تعذّر جلب المواقيت الآن.",
  ];

  if (data?.timings) {
    lines.push("", `<i>${escapeHtml(methodName(prefs.method))}</i>`);
  }

  return lines.filter((line) => line !== "").join("\n");
}

export function prayerLines(timings) {
  return PRAYERS.map((p) => `${p.ar}: <b>${timings[p.key]}</b>`).join("\n");
}

export function qiblaLine(bearing) {
  return `🧭 القبلة: <b>${bearing}°</b> (${compassLabel(bearing)})`;
}

export function locationKeyboard() {
  // لوحة الموقع تبقى ثابتة مع الأزرار الرئيسية، فلا تختفي بعد مشاركة الموقع.
  return {
    keyboard: [[{ text: "📍 إرسال موقعي", request_location: true }], ...MAIN_KEYBOARD.keyboard],
    resize_keyboard: true,
    is_persistent: true,
  };
}

const MONTH_NAMES = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

export function prayerMonthText(label, year, month, days) {
  const lines = [
    `<b>📅 مواقيت ${MONTH_NAMES[month - 1]} ${year}</b>`,
    `<i>${escapeHtml(label)} · التوقيت المحلي</i>`,
    "",
  ];

  for (const day of days) {
    const t = day.timings;
    lines.push(
      `${String(day.day).padStart(2, "0")} ${day.weekday ? `· ${escapeHtml(day.weekday)}` : ""} · ` +
        `ف ${shortTime(t.Fajr)} · ظ ${shortTime(t.Dhuhr)} · ع ${shortTime(t.Asr)} · ` +
        `م ${shortTime(t.Maghrib)} · ش ${shortTime(t.Isha)}`,
    );
  }

  lines.push("", "<i>ف: الفجر · ظ: الظهر · ع: العصر · م: المغرب · ش: العشاء</i>");
  return lines.join("\n");
}

export function prayerMonthKeyboard(year, month) {
  const prev = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
  const next = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };

  return {
    inline_keyboard: [
      [
        { text: "⬅️ الشهر السابق", callback_data: `pmon:${prev.y}-${String(prev.m).padStart(2, "0")}` },
        { text: "الشهر التالي ➡️", callback_data: `pmon:${next.y}-${String(next.m).padStart(2, "0")}` },
      ],
      [{ text: "🕌 المواقيت", callback_data: "pr" }, ...HOME_ROW],
    ],
  };
}

/** يحوّل 05:20 (+03) إلى 05:20. */
function shortTime(value = "") {
  return String(value).split(" ")[0];
}

export function prayerKeyboard(prefs) {
  return {
    inline_keyboard: [
      [
        { text: "🔄 تحديث", callback_data: "pr" },
        { text: `🔔 ${prefs.prayNotif ? "إيقاف التذكير" : "تفعيل التذكير"}`, callback_data: "pnotif" },
      ],
      [
        { text: "🕌 تغيير المدينة", callback_data: "pc:1" },
        { text: "📍 تحديد موقعي", callback_data: "ploc" },
      ],
      [
        { text: "🧮 طريقة الحساب", callback_data: "pm" },
        { text: "📅 مواقيت الشهر", callback_data: "pmon" },
      ],
      [
        { text: "📿 أذكار الصلاة", callback_data: "zg:salah" },
        { text: "🌙 وردي اليومي", callback_data: "wd" },
      ],
      [0, 5, 10, 15].map((m) => ({
        text: prefs.prayOffset === m ? `✅ قبل الأذان ${m} د` : `قبل الأذان ${m} د`,
        callback_data: `poff:${m}`,
      })),
      HOME_ROW,
    ],
  };
}

export const HOME_ROW = [
  { text: "🏠 القائمة", callback_data: "menu" },
  { text: "⌨️ إخفاء الأزرار", callback_data: "hide" },
];

/* ————— الأذكار ————— */

export function adhkarGroupsKeyboard(resume = null) {
  if (resume?.group) {
    const group = ADHKAR_GROUPS.find((g) => g.id === resume.group);
    if (group) {
      return {
        inline_keyboard: [
          [
            {
              text: `⏯ متابعة ${group.icon} ${group.name} (${Number(resume.index) + 1})`,
              callback_data: "zc",
            },
          ],
          ...adhkarGroupRows(),
          HOME_ROW,
        ],
      };
    }
  }
  return { inline_keyboard: [...adhkarGroupRows(), HOME_ROW] };
}

function adhkarGroupRows() {
  const rows = [];
  for (let i = 0; i < ADHKAR_GROUPS.length; i += 2) {
    rows.push(
      ADHKAR_GROUPS.slice(i, i + 2).map((g) => ({
        text: `${g.icon} ${g.name}`,
        callback_data: `zg:${g.id}`,
      })),
    );
  }
  return rows;
}

export const ADHKAR_INTRO = [
  "<b>الأذكار والأدعية</b>",
  "<i>نصوص موثّقة، وعدد التكرار كما ورد</i>",
  "",
  "اختر الباب، ثم اضغط زر العدّاد بعد كل ذكر؛ وعند انتهاء العدد ينتقل تلقائيًا إلى الذكر التالي.",
].join("\n");

export function adhkarItemText(entry, index, total, left, groupName, categoryTitle) {
  const repeat = entry.repeat;
  const remaining = Math.max(0, Math.min(Number(left), repeat));
  const done = repeat - remaining;
  const bar = "▰".repeat(done) + "▱".repeat(Math.max(0, repeat - done));

  const extra = [];
  if (entry.reference) extra.push(`📖 ${escapeHtml(entry.reference)}`);
  if (entry.bless) extra.push(`<i>${escapeHtml(truncate(entry.bless, 180))}</i>`);

  return [
    `<b>${escapeHtml(groupName)}</b>${categoryTitle ? ` · <i>${escapeHtml(categoryTitle)}</i>` : ""}`,
    `<i>الذكر ${index + 1} من ${total}</i>`,
    "",
    escapeHtml(entry.text),
    "",
    `${bar} <i>${remaining ? `بقي ${remaining} من ${repeat}` : "اكتمل العدّ"}</i>`,
    ...(extra.length ? ["", ...extra] : []),
  ]
    .filter((line) => line !== "")
    .join("\n");
}

export function adhkarItemKeyboard(groupId, index, left, audioUrl, repeat = left) {
  const rows = [
    [
      {
        text: `📿 عدّاد — ${left} / ${repeat}`,
        callback_data: `zk:${groupId}:${index}:${left - 1}`,
      },
    ],
  ];

  const nav = [];
  if (index > 0) nav.push({ text: "⬅️ السابق", callback_data: `zk:${groupId}:${index - 1}:-1` });
  nav.push({ text: "↺ إعادة", callback_data: `zk:${groupId}:${index}:-1` });
  nav.push({ text: "⏭ التالي", callback_data: `zk:${groupId}:${index + 1}:-1` });
  rows.push(nav);

  if (audioUrl) rows.push([{ text: "🔊 سماع الذكر", callback_data: `za:${groupId}:${index}` }]);
  rows.push([{ text: "« الأبواب", callback_data: "zh" }, ...HOME_ROW]);
  return { inline_keyboard: rows };
}

/* ————— الورد اليومي ————— */

export function wirdText(prefs, parts) {
  const lines = [
    "<b>🌙 وردك اليومي</b>",
    "",
    `🎯 الهدف: <b>${prefs.wirdTarget}</b> آية يوميًا`,
    `🔥 السلسلة: <b>${prefs.wirdStreak || 0}</b> يوم`,
    prefs.wirdNotif
      ? `⏰ التذكير: <b>${prefs.wirdNotif}</b> (لتغييره أرسل /wird 06:30)`
      : "⏰ لتذكير يومي بوقت تختاره أرسل: /wird 06:30",
    "",
  ];

  parts.forEach((part) => {
    lines.push(`<b>سورة ${part.meta.ar}</b>`);
    part.ayahs.forEach((a) => {
      lines.push(`﴿ ${escapeHtml(a.text)} ﴾ (${a.numberInSurah})`);
    });
    lines.push("");
  });

  return lines.filter((line) => line !== "").join("\n");
}

export function wirdKeyboard(prefs) {
  return {
    inline_keyboard: [
      [{ text: "✅ أتممت ورد اليوم", callback_data: "wdc" }],
      [
        { text: "➖ 5 آيات", callback_data: "wdt:-5" },
        { text: "➕ 5 آيات", callback_data: "wdt:+5" },
      ],
      [
        { text: "⏰ وقت التذكير", callback_data: "wdn" },
        { text: "🎯 20 آية", callback_data: "wdt:20" },
      ],
      HOME_ROW,
    ],
  };
}

export const WIRD_TIMES = ["04:30", "05:00", "06:00", "12:00", "15:00", "17:00", "21:00", "22:00"];

export function wirdTimesKeyboard() {
  const rows = [];
  for (let i = 0; i < WIRD_TIMES.length; i += 4) {
    rows.push(
      WIRD_TIMES.slice(i, i + 4).map((t) => ({ text: t, callback_data: `wds:${t}` })),
    );
  }
  rows.push([{ text: "🔕 إيقاف التذكير", callback_data: "wds:off" }]);
  return { inline_keyboard: rows };
}
