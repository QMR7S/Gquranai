import { api } from "sdk";
import { IMAGE_BASE } from "./config.js";
import { escapeHtml } from "./text.js";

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

export async function sendAyahImage(chatId, meta, ayah, threadId, options = {}) {
  return api.sendPhoto({
    chat_id: chatId,
    photo: ayahImageUrl(meta.n, ayah, options),
    caption: `🖼 <b>سورة ${meta.ar} — الآية ${ayah}</b>\n<i>رسم من مصحف المدينة</i>`,
    parse_mode: "HTML",
    ...(threadId ? { message_thread_id: threadId } : {}),
  });
}

export function imageCaption(meta, ayah) {
  return `سورة ${escapeHtml(meta.ar)} — الآية ${ayah}`;
}
