import { SURAHS } from "./surahs.js";
import { RECITERS, TAFSIRS, reciterName } from "./quran.js";
import { SURAH_RECITERS, findSurahReciter } from "./reciters.js";
import { escapeHtml } from "./text.js";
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
    [{ text: "⏯ متابعة القراءة" }, { text: "⚙️ الإعدادات" }],
    [{ text: "ℹ️ مساعدة" }],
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
  "<b>محفوظاتك</b>",
  "• 🔖 حفظ — يحفظ الآية في قائمتك، واضغطه مرة أخرى لإزالتها.",
  "• /bookmarks — كل ما حفظته.",
  "• ⏯ متابعة القراءة — يعيدك إلى آخر آية عرضتها.",
  "",
  "<b>الأزرار:</b>",
  "📚 السور — قائمة السور الـ114.",
  "🔍 بحث — البحث عن كلمة مع تصفّح النتائج.",
  "⚙️ الإعدادات — قارئ الآية، قارئ السورة، والتفسير.",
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
    [{ text: "🎧 السورة كاملة", callback_data: `sa:${meta.n}` }],
  ];

  const tools = [];
  const verse = String(textData?.text || "").trim();
  if (verse && verse.length <= 240) {
    tools.push({ text: "📋 نسخ", copy_text: { text: verse } });
  }
  tools.push({ text: "🔗 مشاركة", switch_inline_query: `${meta.n}:${ayah}` });
  rows.push(tools);

  const nav = [];
  if (ayah > 1) nav.push({ text: "⬅️ السابق", callback_data: `go:${meta.n}:${ayah - 1}` });
  nav.push({ text: "📚 السور", callback_data: "sp:1" });
  if (ayah < meta.ayahs) nav.push({ text: "التالي ➡️", callback_data: `go:${meta.n}:${ayah + 1}` });
  rows.push(nav);

  return { inline_keyboard: rows };
}

export function ayahText(meta, ayahData) {
  return [
    `<b>سورة ${meta.ar} • الآية ${ayahData.numberInSurah ?? ""}</b>`,
    `<i>الجزء ${ayahData.juz} • الصفحة ${ayahData.page} • ${meta.place}</i>`,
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

export function surahListKeyboard(page = 1) {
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
        callback_data: `go:${s.n}:1`,
      })),
    );
  }

  const nav = [];
  if (current > 1) nav.push({ text: "« السابقة", callback_data: `sp:${current - 1}` });
  nav.push({ text: `${current}/${pages}`, callback_data: "noop" });
  if (current < pages) nav.push({ text: "التالية »", callback_data: `sp:${current + 1}` });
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

export function settingsText(prefs, bookmarkCount = 0) {
  return [
    "<b>الإعدادات</b>",
    "",
    `🎧 قارئ الآية: <b>${escapeHtml(reciterName(prefs.reciter))}</b>`,
    `📻 قارئ السورة: <b>${escapeHtml(findSurahReciter(prefs.surahReciter).name)}</b>`,
    `📜 التفسير: <b>${escapeHtml(TAFSIRS.find((t) => t.id === prefs.tafsir)?.name || TAFSIRS[0].name)}</b>`,
    `🔖 المحفوظات: <b>${bookmarkCount}</b>`,
    prefs.lastSurah
      ? `⏯ آخر موضع: <b>${escapeHtml(SURAHS[prefs.lastSurah - 1]?.ar || "")} ${prefs.lastAyah}</b>`
      : "⏯ آخر موضع: لم تبدأ بعد",
  ].join("\n");
}

export function settingsKeyboard(prefs) {
  return {
    inline_keyboard: [
      [{ text: `🎧 قارئ الآية: ${reciterName(prefs.reciter)}`, callback_data: "st:r" }],
      [{ text: `📻 قارئ السورة: ${findSurahReciter(prefs.surahReciter).name}`, callback_data: "st:s" }],
      [
        {
          text: `📜 التفسير: ${TAFSIRS.find((t) => t.id === prefs.tafsir)?.name || TAFSIRS[0].name}`,
          callback_data: "st:t",
        },
      ],
      [
        { text: "🔖 المحفوظات", callback_data: "st:b" },
        ...(prefs.lastSurah ? [{ text: "⏯ متابعة", callback_data: "st:c" }] : []),
      ],
    ],
  };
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
