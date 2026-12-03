import { MAX_MESSAGE } from "./config.js";

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const EXTENDED_INDIC = "۰۱۲۳۴۵۶۷۸۹";

/** يحوّل الأرقام العربية-الهندية إلى أرقام لاتينية. */
export function toLatinDigits(input = "") {
  let out = "";
  for (const ch of String(input)) {
    const i = ARABIC_INDIC.indexOf(ch);
    const j = EXTENDED_INDIC.indexOf(ch);
    if (i > -1) out += i;
    else if (j > -1) out += j;
    else out += ch;
  }
  return out;
}

/** يزيل التشكيل ويوحّد الحروف لتسهيل مطابقة أسماء السور. */
export function normalizeArabic(input = "") {
  return String(input)
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[ٱآأإٲٳ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ؤئ]/g, "ء")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** يهرّب النص لاستخدامه داخل HTML الخاص بتـيليجرام. */
export function escapeHtml(value = "") {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** يقصّ نصًا طويلًا عند حدّ الأحرف مع علامة اختصار. */
export function truncate(value = "", limit = 160) {
  const text = String(value).trim();
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
}

/** يقسّم نصًا طويلًا إلى رسائل لا تتجاوز حد تيليجرام. */
export function chunkText(text, limit = MAX_MESSAGE) {
  const clean = String(text).trim();
  if (clean.length <= limit) return [clean];

  const parts = [];
  let rest = clean;
  while (rest.length > limit) {
    let cut = rest.lastIndexOf("\n", limit);
    if (cut < limit * 0.5) cut = rest.lastIndexOf(" ", limit);
    if (cut < limit * 0.5) cut = limit;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}
