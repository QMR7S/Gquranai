import { fetch } from "sdk";
import {
  DAILY_ADHKAR_SOURCE_URL,
  DAILY_ADHKAR_URL,
  HISN_CATEGORY_URL,
  HISN_INDEX_URL,
  HISN_SOURCE_URL,
} from "./config.js";

/**
 * مجموعات الأذكار، مبنية على أبواب «حصن المسلم» الأصلية.
 * النصوص تُجلب من مصدرها كما هي، بلا تعديل، مع عدد التكرار المذكور.
 */
export const ADHKAR_GROUPS = [
  { id: "morning", name: "أذكار الصباح", icon: "🌅", daily: 1 },
  { id: "evening", name: "أذكار المساء", icon: "🌇", daily: 2 },
  { id: "sleep", name: "النوم والاستيقاظ", icon: "🌙", ids: [28, 1, 29, 30, 31] },
  { id: "salah", name: "أذكار الصلاة", icon: "🕌", ids: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 32, 33] },
  { id: "wudu", name: "الوضوء والخلاء", icon: "🚿", ids: [6, 7, 8, 9] },
  { id: "home", name: "المنزل واللباس", icon: "🏠", ids: [2, 3, 4, 5, 10, 11, 12, 13, 14] },
  { id: "food", name: "الطعام والعطاس", icon: "🍽", ids: [69, 70, 71, 72, 73, 74, 75, 76, 77, 78] },
  { id: "travel", name: "السفر والركوب", icon: "🚗", ids: [95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105] },
  { id: "health", name: "المرض والميت", icon: "🩺", ids: [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 124, 125, 126] },
  { id: "nature", name: "الطبيعة والمطر", icon: "🌧", ids: [61, 62, 63, 64, 65, 66, 67, 68, 110, 111, 127, 128] },
  { id: "hajj", name: "الحج والعمرة", icon: "🕋", ids: [115, 116, 117, 118, 119, 120, 121] },
  { id: "tasbih", name: "التسبيح والاستغفار", icon: "📿", ids: [107, 108, 109, 129, 130, 131] },
  { id: "duaa", name: "الهموم والأدعية الجامعة", icon: "🤲", ids: [34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 106, 112, 113, 114, 122, 123, 132] },
];

const CACHE_TTL = 1000 * 60 * 60 * 12;
const cache = new Map();

export function findGroup(id) {
  return ADHKAR_GROUPS.find((g) => g.id === id) || null;
}

let titlesCache = null;

/** خريطة معرّف الباب ← عنوانه، من فهرس الكتاب. */
async function categoryTitles() {
  if (titlesCache && titlesCache.expires > Date.now()) return titlesCache.value;

  try {
    const res = await fetch(HISN_INDEX_URL, {
      headers: { "user-agent": "Gquranai-bot/3.1" },
    });
    if (!res.ok) throw new Error(`فهرس ${res.status}`);

    const raw = (await res.text()).replace(/^\uFEFF/, "");
    const body = JSON.parse(raw);
    const list =
      body["العربية"] ||
      body.ARABIC_TEXT ||
      Object.values(body).find((value) => Array.isArray(value)) ||
      [];

    const map = new Map(list.map((item) => [Number(item.ID), String(item.TITLE || "")]));
    titlesCache = { value: map, expires: Date.now() + CACHE_TTL };
    return map;
  } catch {
    return new Map();
  }
}

async function getCategory(id) {
  const hit = cache.get(id);
  if (hit && hit.expires > Date.now()) return hit.value;

  const res = await fetch(`${HISN_CATEGORY_URL}/${id}.json`, {
    headers: { "user-agent": "Gquranai-bot/3.0" },
  });
  if (!res.ok) throw new Error(`فشل جلب أذكار ${id}`);

  const raw = (await res.text()).replace(/^\uFEFF/, "");
  const body = JSON.parse(raw);
  const categoryName = Object.keys(body)[0];
  const items = (body[categoryName] || []).map((item) => ({
    id: item.ID,
    text: String(item.ARABIC_TEXT || "").trim(),
    repeat: Math.max(1, Number(item.REPEAT) || 1),
    audio: String(item.AUDIO || "").replace(/^http:/, "https:"),
  }));

  cache.set(id, { value: items, expires: Date.now() + CACHE_TTL });
  return items;
}

/** أذكار الصباح أو المساء كاملة، بنصوصها الخاصة وعدد تكرارها. */
async function getDaily(chapter) {
  const key = `daily:${chapter}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;

  const res = await fetch(`${DAILY_ADHKAR_URL}?chapter_id=${chapter}&limit=1000`, {
    headers: { "user-agent": "Gquranai-bot/3.2" },
  });
  if (!res.ok) throw new Error(`فشل جلب أذكار ${chapter}`);

  const body = await res.json();
  const items = (body.items || [])
    .map((item, index) => ({
      id: item.id ?? index,
      text: String(item.zekr || "").trim(),
      repeat: Math.max(1, Number(item.count) || 1),
      audio: "",
      categoryId: `daily:${chapter}`,
      categoryTitle: "",
      reference: String(item.reference || "").trim(),
      bless: String(item.description || "").trim(),
      order: index,
    }))
    .filter((item) => item.text);

  cache.set(key, { value: items, expires: Date.now() + CACHE_TTL });
  return items;
}

/** كل أذكار مجموعة، مرتّبة كما في الكتاب، مع اسم الباب لكل ذكر. */
export async function getGroupItems(groupId) {
  const group = findGroup(groupId);
  if (!group) return null;

  if (group.daily) {
    try {
      const items = await getDaily(group.daily);
      if (items.length) return items;
    } catch {
      // احتياط للصباح فقط: باب «أذكار الصباح والمساء» من حصن المسلم.
      if (group.id !== "morning") return [];
    }
    if (group.id !== "morning") return [];
    const fallback = await getCategory(27).catch(() => []);
    const titles = await categoryTitles();
    return fallback.map((item) => ({
      ...item,
      categoryId: 27,
      categoryTitle: titles.get(27) || "",
    }));
  }

  const titles = await categoryTitles();

  // دفعات صغيرة: بعض الأبواب تضم عشرات الفئات، فلا نفتح كل الطلبات معًا.
  const lists = [];
  for (let start = 0; start < group.ids.length; start += 6) {
    const batch = group.ids.slice(start, start + 6);
    const results = await Promise.all(
      batch.map(async (id) => {
        const items = await getCategory(id).catch(() => []);
        return items.map((item) => ({
          ...item,
          categoryId: id,
          categoryTitle: titles.get(Number(id)) || "",
        }));
      }),
    );
    lists.push(...results);
  }

  return lists.flat().filter((item) => item.text);
}

export function sourceNote(groupId = "") {
  const group = findGroup(groupId);
  if (group?.daily) {
    return `المصدر: أذكار الصباح والمساء — ${DAILY_ADHKAR_SOURCE_URL}\nوالتكرار كما ورد في السنة.`;
  }
  return `المصدر: حصن المسلم — ${HISN_SOURCE_URL}`;
}
