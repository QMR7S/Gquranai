import { SURAHS } from "./surahs.js";
import { RECITERS, TAFSIRS, reciterName } from "./quran.js";
import { escapeHtml } from "./text.js";
import { SOURCE_NAME, SOURCE_URL } from "./config.js";

export const MAIN_KEYBOARD = {
  keyboard: [
    [{ text: "📖 آية اليوم" }, { text: "🎲 آية عشوائية" }],
    [{ text: "📚 السور" }, { text: "🔍 بحث" }],
    [{ text: "🎧 القرّاء" }, { text: "📜 التفسير" }],
    [{ text: "ℹ️ مساعدة" }],
  ],
  resize_keyboard: true,
  is_persistent: true,
};

export const WELCOME = [
  "<b>بوت القرآن الكريم</b>",
  "",
  "أرسل مرجع آية مثل <code>2:255</code> أو اسم سورة مثل <code>الكهف</code>، أو اكتب كلمة للبحث عنها في المصحف.",
  "",
  "الأوامر:",
  "/ayah 2:255 — عرض آية",
  "/surah الكهف — فتح سورة",
  "/tafsir 2:255 — تفسير الآية",
  "/search الصلاة — بحث في القرآن",
  "/random — آية عشوائية",
  "/reciters — اختيار القارئ",
  "/daily — آية اليوم",
  "/help — المساعدة",
].join("\n");

export const HELP = [
  "<b>كيف تستخدم البوت</b>",
  "",
  "• <code>2:255</code> — رقم السورة ثم رقم الآية.",
  "• <code>البقرة 255</code> — بالاسم أيضًا.",
  "• <code>الكهف</code> — فتح السورة من أولها.",
  "• أي كلمة عادية تُعامل كبحث في نص المصحف.",
  "",
  "<b>الأزرار:</b>",
  "📖 آية اليوم — آية واحدة تتغير كل يوم.",
  "🎲 آية عشوائية — آية من أي موضع.",
  "📚 السور — قائمة السور الـ114.",
  "🔍 بحث — البحث عن كلمة.",
  "🎧 القرّاء — اختيار قارئ التلاوة.",
  "📜 التفسير — اختيار التفسير ثم إرسال مرجع الآية.",
  "",
  "<b>الوضع المضمّن:</b> اكتب في أي محادثة:",
  "<code>@اسم_بوتك 2:255</code>",
].join("\n");

export function aboutText() {
  return [
    "<b>عن البوت</b>",
    "",
    `النص القرآني والتلاوات والتفاسير من ${escapeHtml(SOURCE_NAME)}.`,
    "المصحف برواية حفص عن عاصم، والنص العثماني.",
    "",
    `المصدر: ${SOURCE_URL}`,
    "",
    "تنبيه: تحقّق دائمًا من الآيات في مصحف مطبوع معتمد قبل الاعتماد عليها في الحفظ أو النشر.",
  ].join("\n");
}

export function ayahKeyboard(surah, ayah, meta) {
  const rows = [
    [
      { text: "🔊 استماع", callback_data: `au:${surah}:${ayah}` },
      { text: "📜 تفسير", callback_data: `tx:${surah}:${ayah}` },
    ],
  ];

  const nav = [];
  if (ayah > 1) nav.push({ text: "⬅️ السابق", callback_data: `go:${surah}:${ayah - 1}` });
  nav.push({ text: "📚 السور", callback_data: "sp:1" });
  if (ayah < meta.ayahs) nav.push({ text: "التالي ➡️", callback_data: `go:${surah}:${ayah + 1}` });
  rows.push(nav);

  return { inline_keyboard: rows };
}

export function ayahText(meta, ayahData) {
  const lines = [
    `<b>سورة ${meta.ar} • الآية ${ayahData.numberInSurah ?? ""}</b>`.trim(),
    `<i>الجزء ${ayahData.juz} • الصفحة ${ayahData.page} • ${meta.place}</i>`,
    "",
    `﴿ ${escapeHtml(ayahData.text)} ﴾`,
  ];
  return lines.join("\n");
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

export function recitersKeyboard(current) {
  const rows = RECITERS.map((r) => [
    {
      text: `${r.id === current ? "✅ " : ""}${r.name}`,
      callback_data: `rc:${r.id}`,
    },
  ]);
  return { inline_keyboard: rows };
}

export function tafsirsKeyboard(current) {
  const rows = TAFSIRS.map((t) => [
    {
      text: `${t.id === current ? "✅ " : ""}${t.name}`,
      callback_data: `tf:${t.id}`,
    },
  ]);
  return { inline_keyboard: rows };
}

export function searchResultsText(term, count, matches) {
  const lines = [`<b>نتائج البحث عن «${escapeHtml(term)}»</b>`, `<i>${count} نتيجة</i>`, ""];
  matches.forEach((m, i) => {
    lines.push(
      `${i + 1}) <b>${escapeHtml(m.surah.name.replace(/^سُورَةُ\s*/, ""))} ${m.numberInSurah}</b>`,
      `﴿ ${escapeHtml(m.text)} ﴾`,
      "",
    );
  });
  if (count > matches.length) {
    lines.push(`<i>تُعرض ${matches.length} نتائج من ${count}. جرّب كلمة أدق لتضييق البحث.</i>`);
  }
  return lines.join("\n");
}

export function searchResultsKeyboard(matches) {
  const rows = [];
  for (let i = 0; i < matches.length; i += 3) {
    rows.push(
      matches.slice(i, i + 3).map((m) => ({
        text: `${m.surah.number}:${m.numberInSurah}`,
        callback_data: `go:${m.surah.number}:${m.numberInSurah}`,
      })),
    );
  }
  return { inline_keyboard: rows };
}
