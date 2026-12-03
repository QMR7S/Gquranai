import { api, fetch, InputFile } from "sdk";
import { IMAGE_BASE } from "./config.js";
import { escapeHtml } from "./text.js";

const MAX_PHOTO_BYTES = 9 * 1024 * 1024; // حد تيليجرام للصورة ~10 م.ب
const CACHE_LIMIT = 12;
const cache = new Map();

/**
 * صورة الآية من مصحف المدينة (رسم المتجهات الأصلي)، بلا خطوط ولا مفاتيح.
 * aspect: square | post | story | wide | banner
 */
export function ayahImageUrl(surah, ayah, options = {}) {
  const {
    width = 1200,
    aspect = "square",
    background = "#fdfaf3",
    color = "#1f2937",
    padding = 48,
  } = options;

  const params = new URLSearchParams({
    layout: "fit",
    aspect,
    width: String(width),
    padding: String(padding),
    background,
    color,
  });

  return `${IMAGE_BASE}/${surah}/${ayah}.png?${params.toString()}`;
}

/** يقرأ جسم الاستجابة بالبثّ (الواجهة لا توفر arrayBuffer في وقت التشغيل). */
async function readBytes(res) {
  if (res.body && typeof res.body[Symbol.asyncIterator] === "function") {
    const chunks = [];
    let total = 0;
    for await (const chunk of res.body) {
      const part = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
      total += part.length;
      if (total > MAX_PHOTO_BYTES) throw new Error("image too large");
      chunks.push(part);
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const part of chunks) {
      out.set(part, offset);
      offset += part.length;
    }
    return out;
  }

  if (typeof res.arrayBuffer === "function") {
    return new Uint8Array(await res.arrayBuffer());
  }

  throw new Error("no body reader");
}

/**
 * نزّل بايتات الصورة مرة واحدة ونخزّنها في الذاكرة.
 * تيليجرام لا يستطيع جلب الصورة من الرابط مباشرة في كثير من الحالات،
 * لذلك نرفع البايتات بأنفسنا وهذا هو المسار الأساسي.
 */
async function loadImageBytes(url) {
  const hit = cache.get(url);
  if (hit) return hit;

  const res = await fetch(url, {
    headers: { "user-agent": "Gquranai-bot/3.1", accept: "image/png,image/*" },
  });
  if (!res.ok) throw new Error(`image ${res.status}`);

  const bytes = await readBytes(res);
  if (bytes.length < 1024) throw new Error("image empty");
  if (bytes.length > MAX_PHOTO_BYTES) throw new Error("image too large");
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
  cache.set(url, bytes);
  return bytes;
}

export function imageCaption(meta, ayah) {
  return [
    `🖼 <b>سورة ${escapeHtml(meta.ar)} — الآية ${ayah}</b>`,
    `<i>رسم من مصحف المدينة</i>`,
  ].join("\n");
}

export async function sendAyahImage(chatId, meta, ayah, threadId, options = {}) {
  const url = ayahImageUrl(meta.n, ayah, options);
  const extra = {
    caption: imageCaption(meta, ayah),
    parse_mode: "HTML",
    ...(threadId ? { message_thread_id: threadId } : {}),
  };

  try {
    const bytes = await loadImageBytes(url);
    return await api.sendPhoto({
      chat_id: chatId,
      photo: new InputFile(bytes, `ayah-${meta.n}-${ayah}.png`, { type: "image/png" }),
      ...extra,
    });
  } catch (error) {
    console.warn("تعذر رفع الصورة، أحاول بالرابط:", error.message);
  }

  try {
    return await api.sendPhoto({ chat_id: chatId, photo: url, ...extra });
  } catch (error) {
    console.error("تعذر إرسال الصورة:", error.message);
    return null;
  }
}
