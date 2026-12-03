import { fetch } from "sdk";
import { DEFAULT_METHOD, PRAYER_API } from "./config.js";

/** مدن جاهزة للاختيار، وفيها محافظات العراق كاملة. */
export const CITIES = [
  { id: "baghdad", ar: "بغداد", city: "Baghdad", country: "Iraq" },
  { id: "basra", ar: "البصرة", city: "Basra", country: "Iraq" },
  { id: "mosul", ar: "الموصل", city: "Mosul", country: "Iraq" },
  { id: "erbil", ar: "أربيل", city: "Erbil", country: "Iraq" },
  { id: "najaf", ar: "النجف", city: "Najaf", country: "Iraq" },
  { id: "karbala", ar: "كربلاء", city: "Karbala", country: "Iraq" },
  { id: "kirkuk", ar: "كركوك", city: "Kirkuk", country: "Iraq" },
  { id: "ramadi", ar: "الرمادي", city: "Ramadi", country: "Iraq" },
  { id: "hilla", ar: "الحلة", city: "Hillah", country: "Iraq" },
  { id: "baquba", ar: "بعقوبة", city: "Baqubah", country: "Iraq" },
  { id: "nasiriyah", ar: "الناصرية", city: "Nasiriyah", country: "Iraq" },
  { id: "sulaymaniyah", ar: "السليمانية", city: "Sulaymaniyah", country: "Iraq" },
  { id: "tikrit", ar: "تكريت", city: "Tikrit", country: "Iraq" },
  { id: "amara", ar: "العمارة", city: "Amarah", country: "Iraq" },
  { id: "kut", ar: "الكوت", city: "Kut", country: "Iraq" },
  { id: "diwaniyah", ar: "الديوانية", city: "Diwaniyah", country: "Iraq" },
  { id: "samawah", ar: "السماوة", city: "Samawah", country: "Iraq" },
  { id: "dohuk", ar: "دهوك", city: "Dohuk", country: "Iraq" },
  { id: "halabja", ar: "حلبجة", city: "Halabja", country: "Iraq" },
  { id: "makkah", ar: "مكة المكرمة", city: "Makkah", country: "Saudi Arabia" },
  { id: "madinah", ar: "المدينة المنورة", city: "Madinah", country: "Saudi Arabia" },
  { id: "riyadh", ar: "الرياض", city: "Riyadh", country: "Saudi Arabia" },
  { id: "jeddah", ar: "جدة", city: "Jeddah", country: "Saudi Arabia" },
  { id: "cairo", ar: "القاهرة", city: "Cairo", country: "Egypt" },
  { id: "alexandria", ar: "الإسكندرية", city: "Alexandria", country: "Egypt" },
  { id: "amman", ar: "عمّان", city: "Amman", country: "Jordan" },
  { id: "damascus", ar: "دمشق", city: "Damascus", country: "Syria" },
  { id: "beirut", ar: "بيروت", city: "Beirut", country: "Lebanon" },
  { id: "dubai", ar: "دبي", city: "Dubai", country: "United Arab Emirates" },
  { id: "abudhabi", ar: "أبوظبي", city: "Abu Dhabi", country: "United Arab Emirates" },
  { id: "doha", ar: "الدوحة", city: "Doha", country: "Qatar" },
  { id: "kuwait", ar: "مدينة الكويت", city: "Kuwait City", country: "Kuwait" },
  { id: "manama", ar: "المنامة", city: "Manama", country: "Bahrain" },
  { id: "sanaa", ar: "صنعاء", city: "Sanaa", country: "Yemen" },
  { id: "khartoum", ar: "الخرطوم", city: "Khartoum", country: "Sudan" },
  { id: "tripoli", ar: "طرابلس", city: "Tripoli", country: "Libya" },
  { id: "tunis", ar: "تونس", city: "Tunis", country: "Tunisia" },
  { id: "algiers", ar: "الجزائر", city: "Algiers", country: "Algeria" },
  { id: "rabat", ar: "الرباط", city: "Rabat", country: "Morocco" },
  { id: "istanbul", ar: "إستانبول", city: "Istanbul", country: "Turkey" },
  { id: "london", ar: "لندن", city: "London", country: "United Kingdom" },
  { id: "berlin", ar: "برلين", city: "Berlin", country: "Germany" },
  { id: "paris", ar: "باريس", city: "Paris", country: "France" },
  { id: "toronto", ar: "تورونتو", city: "Toronto", country: "Canada" },
  { id: "newyork", ar: "نيويورك", city: "New York", country: "United States" },
  { id: "kualalumpur", ar: "كوالالمبور", city: "Kuala Lumpur", country: "Malaysia" },
  { id: "jakarta", ar: "جاكرتا", city: "Jakarta", country: "Indonesia" },
];

/** طريقة الحساب الأنسب لكل بلد، تُقترح عند اختيار المدينة. */
export function methodForCountry(country = "") {
  const c = String(country).toLowerCase();
  if (c.includes("saudi")) return 4;
  if (c.includes("egypt")) return 5;
  if (c.includes("turkey")) return 13;
  if (/emirates|qatar|kuwait|bahrain|yemen|oman/.test(c)) return 8;
  if (/united states|canada/.test(c)) return 2;
  return DEFAULT_METHOD;
}

export const METHODS = [
  { id: 3, name: "رابطة العالم الإسلامي" },
  { id: 4, name: "أم القرى (مكة)" },
  { id: 5, name: "الهيئة المصرية العامة للمساحة" },
  { id: 2, name: "ISNA (أمريكا الشمالية)" },
  { id: 8, name: "دول الخليج" },
  { id: 13, name: "ديانة (تركيا)" },
];

export const PRAYERS = [
  { key: "Fajr", ar: "الفجر" },
  { key: "Dhuhr", ar: "الظهر" },
  { key: "Asr", ar: "العصر" },
  { key: "Maghrib", ar: "المغرب" },
  { key: "Isha", ar: "العشاء" },
];

const CACHE_TTL = 1000 * 60 * 60 * 2;
const cache = new Map();

export function findCity(id) {
  return CITIES.find((c) => c.id === id) || null;
}

/** الوقت الحالي في منطقة زمنية معينة: التاريخ الميلادي والهجري والدقائق. */
export function nowInZone(tz = "UTC") {
  const now = new Date();
  const safeTz = tz || "UTC";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type) => parts.find((p) => p.type === type)?.value || "0";
  const hour = Number(get("hour")) % 24;

  return {
    day: `${get("day")}-${get("month")}-${get("year")}`,
    iso: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: hour * 60 + Number(get("minute")),
    clock: `${String(hour).padStart(2, "0")}:${get("minute")}`,
  };
}

function targetQuery(target) {
  if (target?.lat && target?.lon) {
    return { q: `latitude=${target.lat}&longitude=${target.lon}`, key: `${target.lat},${target.lon}` };
  }
  const city = findCity(target?.city);
  if (!city) return null;
  return {
    q: `city=${encodeURIComponent(city.city)}&country=${encodeURIComponent(city.country)}`,
    key: city.id,
  };
}

/**
 * يجلب مواقيت يوم كامل. target إما {city} أو {lat, lon}. day بصيغة DD-MM-YYYY.
 */
export async function getTimings(target, method = DEFAULT_METHOD, day) {
  const query = targetQuery(target);
  if (!query) return null;

  const date = day || nowInZone(target?.tz || "UTC").day;
  const cacheKey = `${query.key}|${date}|${method}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.value;

  const path = target?.lat
    ? `${PRAYER_API}/timings/${date}?${query.q}&method=${method}`
    : `${PRAYER_API}/timingsByCity/${date}?${query.q}&method=${method}`;

  const res = await fetch(path, { headers: { "user-agent": "Gquranai-bot/3.0" } });
  if (!res.ok) return null;

  const body = await res.json();
  const timings = body?.data?.timings;
  if (!timings) return null;

  const value = {
    timings,
    timezone: body.data.meta?.timezone || target?.tz || "UTC",
    hijri: body.data.date?.hijri || null,
    readable: body.data.date?.readable || "",
    method: body.data.meta?.method?.name || "",
  };

  cache.set(cacheKey, { value, expires: Date.now() + CACHE_TTL });
  return value;
}

/**
 * مواقيت شهر كامل (أو أي شهر تختاره) لعرض التقويم.
 * يعيد مصفوفة أيام: التاريخ الميلادي والهجري والمواقيت.
 */
export async function getCalendar(target, method = DEFAULT_METHOD, year, month) {
  const query = targetQuery(target);
  if (!query) return null;

  const y = Number(year) || Number(nowInZone(target?.tz || "UTC").iso.slice(0, 4));
  const m = Math.min(12, Math.max(1, Number(month) || 1));
  const cacheKey = `cal|${query.key}|${y}-${m}|${method}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.value;

  const path = target?.lat
    ? `${PRAYER_API}/calendar/${y}/${m}?${query.q}&method=${method}`
    : `${PRAYER_API}/calendarByCity/${y}/${m}?${query.q}&method=${method}`;

  const res = await fetch(path, { headers: { "user-agent": "Gquranai-bot/3.3" } });
  if (!res.ok) return null;

  const body = await res.json();
  const list = Array.isArray(body?.data) ? body.data : [];
  if (!list.length) return null;

  const value = list.map((day) => ({
    readable: day?.date?.readable || "",
    day: day?.date?.gregorian?.day || "",
    month: day?.date?.gregorian?.month?.number || m,
    year: day?.date?.gregorian?.year || y,
    weekday: day?.date?.hijri?.weekday?.ar || "",
    hijri: day?.date?.hijri?.day || "",
    timings: day?.timings || {},
  }));

  cache.set(cacheKey, { value, expires: Date.now() + CACHE_TTL });
  return value;
}

export function minutesOf(hhmm) {
  const [h, m] = String(hhmm || "0:0").split(":").map(Number);
  return h * 60 + m;
}

/** الصلاة القادمة اليوم أو فجر الغد. */
export function nextPrayer(timings, nowMinutes) {
  for (const prayer of PRAYERS) {
    const at = minutesOf(timings[prayer.key]);
    if (at > nowMinutes) return { ...prayer, at, tomorrow: false };
  }
  const fajr = minutesOf(timings.Fajr);
  return { ...PRAYERS[0], at: fajr + 24 * 60, tomorrow: true };
}

export function prayerLines(timings) {
  return PRAYERS.map((p) => `${p.ar}: <b>${timings[p.key]}</b>`).join("\n");
}

/** اتجاه القبلة بالدرجات من الشمال الحقيقي. */
export function qiblaBearing(lat, lon) {
  const kaaba = { lat: 21.4225, lon: 39.8262 };
  const toRad = (d) => (d * Math.PI) / 180;
  const dLon = toRad(kaaba.lon - lon);
  const y = Math.sin(dLon);
  const x = Math.cos(toRad(lat)) * Math.tan(toRad(kaaba.lat)) - Math.sin(toRad(lat)) * Math.cos(dLon);
  const bearing = (Math.atan2(y, x) * 180) / Math.PI;
  return Math.round((bearing + 360) % 360);
}

export function compassLabel(degrees) {
  const dirs = ["الشمال", "الشمال الشرقي", "الشرق", "الجنوب الشرقي", "الجنوب", "الجنوب الغربي", "الغرب", "الشمال الغربي"];
  return dirs[Math.round(degrees / 45) % 8];
}
