import { fetch } from "sdk";
import { HISN_CATEGORY_URL, HISN_SOURCE_URL } from "./config.js";

/**
 * مجموعات الأذكار، مبنية على أبواب «حصن المسلم» الأصلية.
 * النصوص تُجلب من مصدرها كما هي، بلا تعديل، مع عدد التكرار المذكور.
 */
export const ADHKAR_GROUPS = [
  { id: "morning", name: "أذكار الصباح والمساء", icon: "🌅", ids: [27] },
  { id: "sleep", name: "أذكار النوم والاستيقاظ", icon: "🌙", ids: [28, 1] },
  { id: "salah", name: "أذكار الصلاة", icon: "🕌", ids: [15, 16, 17, 18, 19, 20, 22, 23, 24, 25] },
  { id: "day", name: "أذكار اليوم والليلة", icon: "🚪", ids: [10, 11, 13, 14, 69, 70, 95, 96] },
  { id: "tasbih", name: "الاستغفار والتسبيح", icon: "📿", ids: [129, 130, 131] },
  { id: "duaa", name: "أدعية جامعة", icon: "🤲", ids: [34, 35, 41, 45, 53, 132] },
];

const CACHE_TTL = 1000 * 60 * 60 * 12;
const cache = new Map();

export function findGroup(id) {
  return ADHKAR_GROUPS.find((g) => g.id === id) || null;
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
    audio: item.AUDIO || "",
  }));

  cache.set(id, { value: items, expires: Date.now() + CACHE_TTL });
  return items;
}

/** كل أذكار مجموعة، مرتّبة كما في الكتاب، مع اسم الباب لكل ذكر. */
export async function getGroupItems(groupId) {
  const group = findGroup(groupId);
  if (!group) return null;

  const lists = await Promise.all(
    group.ids.map(async (id) => {
      const items = await getCategory(id).catch(() => []);
      return items.map((item) => ({ ...item, categoryId: id }));
    }),
  );

  return lists.flat().filter((item) => item.text);
}

export function sourceNote() {
  return `المصدر: حصن المسلم — ${HISN_SOURCE_URL}`;
}
