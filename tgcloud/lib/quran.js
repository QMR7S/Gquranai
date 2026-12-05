import { fetch } from "sdk";
import { API_BASE, DEFAULT_RECITER } from "./config.js";
import { SURAHS, SURAH_ALIASES, TOTAL_AYAHS, getSurah } from "./surahs.js";
import { normalizeArabic, toLatinDigits } from "./text.js";

const CACHE_TTL = 1000 * 60 * 60 * 3;
const cache = new Map();

export class QuranError extends Error {}

async function request(path) {
  const hit = cache.get(path);
  if (hit && hit.expires > Date.now()) return hit.value;

  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "user-agent": "Gquranai-bot/3.5" },
  });
  if (!res.ok) throw new QuranError(`فشل الاتصال بمصدر البيانات (${res.status})`);

  const body = await res.json();
  if (body.code !== 200 || !body.data) {
    throw new QuranError(body.status || "استجابة غير صالحة من مصدر البيانات");
  }

  cache.set(path, { value: body.data, expires: Date.now() + CACHE_TTL });
  return body.data;
}

/** قرّاء التلاوة المتاحون. */
export const RECITERS = [
  { id: "ar.alafasy", name: "مشاري العفاسي" },
  { id: "ar.husary", name: "محمود خليل الحصري" },
  { id: "ar.minshawi", name: "محمد صديق المنشاوي" },
  { id: "ar.abdulbasitmurattal", name: "عبد الباسط عبد الصمد" },
  { id: "ar.mahermuaiqly", name: "ماهر المعيقلي" },
  { id: "ar.shaatree", name: "أبو بكر الشاطري" },
  { id: "ar.abdurrahmaansudais", name: "عبد الرحمن السديس" },
  { id: "ar.hudhaify", name: "علي بن عبد الرحمن الحذيفي" },
  { id: "ar.ahmedajamy", name: "أحمد بن علي العجمي" },
  { id: "ar.yasseraldossari", name: "ياسر الدوسري" },
];

export const TAFSIRS = [
  { id: "ar.muyassar", name: "التفسير الميسر" },
  { id: "ar.jalalayn", name: "تفسير الجلالين" },
  { id: "ar.qurtubi", name: "تفسير القرطبي" },
  { id: "ar.waseet", name: "التفسير الوسيط" },
];

export function reciterName(id) {
  return RECITERS.find((r) => r.id === id)?.name || "مشاري العفاسي";
}

export function isValidReciter(id) {
  return RECITERS.some((r) => r.id === id);
}

/** آية واحدة. edition قد يكون قارئًا (فيأتي معها الصوت) أو مصحفًا نصيًا. */
export async function getAyah(surah, ayah, edition = DEFAULT_RECITER) {
  return request(`/ayah/${surah}:${ayah}/${edition}`);
}

/** نص سورة كاملة (كل آياتها) بنسخة نصية. */
export async function getSurahText(surah, edition = "quran-uthmani") {
  return request(`/surah/${surah}/${edition}`);
}

export async function getTafsir(surah, ayah, edition = "ar.muyassar") {
  return request(`/ayah/${surah}:${ayah}/${edition}`);
}

/** بحث نصي في المصحف. يعيد أول limit نتيجة. */
export async function searchAyahs(term, limit = 5) {
  const q = encodeURIComponent(String(term).trim());
  if (!q) return { count: 0, matches: [] };
  const data = await request(`/search/${q}/all/quran-simple`);
  return { count: data.count, matches: (data.matches || []).slice(0, limit) };
}

/** يبحث عن رقم سورة من اسم عربي أو إنجليزي أو رقم. */
export function findSurah(query) {
  if (query === null || query === undefined) return null;
  const raw = toLatinDigits(String(query)).trim();
  if (!raw) return null;

  const asNumber = Number(raw);
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= 114) {
    return getSurah(asNumber);
  }

  const q = normalizeArabic(raw).replace(/^سوره\s+/, "").trim();
  const alias = SURAH_ALIASES[q];
  if (alias) return getSurah(alias);

  const bare = q.replace(/^ال/, "");
  const exact = SURAHS.find(
    (s) =>
      normalizeArabic(s.ar) === q ||
      normalizeArabic(s.ar).replace(/^ال/, "") === bare ||
      normalizeArabic(s.en) === q,
  );
  if (exact) return exact;

  if (q.length >= 3) {
    const partial = SURAHS.find((s) => normalizeArabic(s.ar).startsWith(q));
    if (partial) return partial;
  }
  return null;
}

/** أسماء بديلة لآيات مشهورة — تدعم الكتابة الشائعة. */
const AYAH_ALIASES = {
  // آية الكرسي
  "ايه الكرسي": [2, 255],
  "آية الكرسي": [2, 255],
  "اية الكرسي": [2, 255],
  "الكرسي": [2, 255],
  "اية الكرسي": [2, 255],

  // خواتيم البقرة
  "خواتيم البقره": [2, 285],
  "خواتيم البقرة": [2, 285],
  "خاتمة البقرة": [2, 285],
  "آخر البقرة": [2, 285],

  // آية النور
  "ايه النور": [24, 35],
  "آية النور": [24, 35],
  "اية النور": [24, 35],

  // آيات مشهورة أخرى
  "آية الدين": [2, 282],
  "اية الدين": [2, 282],
  "آية المداينة": [2, 282],

  "آية الطهارة": [5, 6],
  "اية الطهارة": [5, 6],

  "آية الرزق": [65, 2],
  "اية الرزق": [65, 2],

  "آية الاستخارة": [2, 186], // قريبة من المعنى
  "اية الاستخارة": [2, 186],

  "آية الشفاء": [17, 82],
  "اية الشفاء": [17, 82],

  "آية الكرسي": [2, 255],
  "اية الكرسي": [2, 255],

  "آخر الكهف": [18, 110],
  "خاتمة الكهف": [18, 110],

  "آية الحفظ": [15, 9],
  "اية الحفظ": [15, 9],

  "آية التوكل": [65, 3],
  "اية التوكل": [65, 3],
};

function validateRef(surah, ayah) {
  const meta = getSurah(surah);
  if (!meta) return null;
  if (!Number.isInteger(ayah) || ayah < 1 || ayah > meta.ayahs) return null;
  return { surah, ayah };
}

/**
 * يحلل مرجعًا مثل "2:255" أو "البقرة 255" أو "الكهف" أو "آية الكرسي".
 * يعيد {surah, ayah} أو null.
 */
export function parseReference(raw) {
  if (!raw) return null;
  let text = toLatinDigits(String(raw)).trim();
  if (!text) return null;

  const normalized = normalizeArabic(text);
  const alias = AYAH_ALIASES[normalized];
  if (alias) return { surah: alias[0], ayah: alias[1] };

  text = text
    .replace(/^(سورة|سوره)\s+/i, "")
    .replace(/الآية|الايه|آية|ايه/gi, " ")
    .replace(/[:\-–،,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const twoNumbers = text.match(/^(\d{1,3})\s+(\d{1,3})$/);
  if (twoNumbers) return validateRef(Number(twoNumbers[1]), Number(twoNumbers[2]));

  const nameAndAyah = text.match(/^(.+?)\s+(\d{1,3})$/);
  if (nameAndAyah) {
    const surah = findSurah(nameAndAyah[1]);
    if (surah) return validateRef(surah.n, Number(nameAndAyah[2]));
  }

  const onlySurah = findSurah(text);
  if (onlySurah) return { surah: onlySurah.n, ayah: 1 };

  return null;
}

export function randomAyahNumber() {
  return Math.floor(Math.random() * TOTAL_AYAHS) + 1;
}

/** يحوّل الرقم العام للآية (1..6236) إلى سورة وآية. */
export function globalToRef(globalNumber) {
  let remaining = Number(globalNumber);
  for (const s of SURAHS) {
    if (remaining <= s.ayahs) return { surah: s.n, ayah: remaining };
    remaining -= s.ayahs;
  }
  return { surah: 1, ayah: 1 };
}

/** آية اليوم: ثابتة خلال اليوم وتتغير كل يوم. */
export function dailyAyahNumber(date = new Date()) {
  const key = date.toISOString().slice(0, 10);
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) % 100000;
  return (hash % TOTAL_AYAHS) + 1;
}
