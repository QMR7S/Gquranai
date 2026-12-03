import { getSurahText } from "./quran.js";
import { nowInZone } from "./prayer.js";
import { getPrefs, savePrefs } from "./prefs.js";
import { TOTAL_AYAHS, getSurah } from "./surahs.js";

function isoDaysAgo(tz, days) {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value || "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** يعيد أجزاء ورد اليوم: [{surah, ayahs:[...]}] */
export async function wirdPortion(prefs) {
  const target = Math.max(1, Math.min(Number(prefs.wirdTarget) || 10, 30));
  const parts = [];
  let surah = Number(prefs.wirdSurah) || 1;
  let ayah = Number(prefs.wirdAyah) || 1;
  let left = target;

  while (left > 0 && surah <= 114) {
    const meta = getSurah(surah);
    if (!meta) break;

    const start = Math.min(Math.max(ayah, 1), meta.ayahs);
    const data = await getSurahText(surah);
    const slice = (data.ayahs || []).slice(start - 1, start - 1 + left);
    if (slice.length) parts.push({ surah, meta, ayahs: slice });
    left -= slice.length;

    surah += 1;
    ayah = 1;
  }

  return parts;
}

/** يُتمّ ورد اليوم ويقدّم موضع البداية، ويحدّث السلسلة. */
export async function completeWird(tgId) {
  const prefs = await getPrefs(tgId);
  const tz = prefs.tz || "UTC";
  const today = nowInZone(tz).iso;
  const yesterday = isoDaysAgo(tz, 1);

  if (prefs.wirdDay === today) {
    return { prefs, already: true };
  }

  let left = Math.max(1, Number(prefs.wirdTarget) || 10);
  let surah = Number(prefs.wirdSurah) || 1;
  let ayah = Number(prefs.wirdAyah) || 1;

  while (left > 0 && surah <= 114) {
    const meta = getSurah(surah);
    if (!meta) break;
    const remaining = meta.ayahs - (ayah - 1);
    if (left < remaining) {
      ayah += left;
      left = 0;
    } else {
      left -= remaining;
      surah += 1;
      ayah = 1;
    }
  }
  if (surah > 114) {
    surah = 1;
    ayah = 1;
  }

  const streak = prefs.wirdDay === yesterday ? (prefs.wirdStreak || 0) + 1 : 1;

  const next = {
    ...prefs,
    wirdSurah: surah,
    wirdAyah: ayah,
    wirdDay: today,
    wirdDone: 1,
    wirdStreak: streak,
  };

  try {
    await savePrefs(tgId, next);
  } catch (error) {
    console.error("تعذر حفظ الورد:", error.message);
  }

  return { prefs: next, already: false, streak };
}

/** نسبة ما أُنجز من المصحف حسب موضع الورد. */
export function mushafProgress(prefs) {
  const surah = Number(prefs.wirdSurah) || 1;
  let before = 0;
  for (let i = 1; i < surah; i += 1) before += getSurah(i).ayahs;
  const done = before + (Number(prefs.wirdAyah) || 1) - 1;
  return Math.min(100, Math.round((done / TOTAL_AYAHS) * 1000) / 10);
}
