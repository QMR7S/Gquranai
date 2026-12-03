import { api, fetch } from "sdk";
import { MAX_AUDIO_BYTES } from "./config.js";
import { hasSurah, surahAudioUrl } from "./reciters.js";
import { escapeHtml } from "./text.js";
import { surahAudioCaption, surahAudioLinkText } from "./views.js";

const noPreview = { is_disabled: true };

function threadExtra(threadId) {
  return threadId ? { message_thread_id: threadId } : {};
}

/** يعيد حجم الملف بالبايت إن أمكن، دون تحميله. */
async function contentLength(url) {
  try {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;

    const res = await fetch(url, {
      method: "HEAD",
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (timer) clearTimeout(timer);
    if (!res?.ok) return null;

    const header = res.headers?.get ? res.headers.get("content-length") : res.headers?.["content-length"];
    const size = Number(header);
    return Number.isFinite(size) && size > 0 ? size : null;
  } catch {
    return null;
  }
}

async function sendLink(chatId, meta, reciter, url, size, threadId) {
  const sizeMb = size ? Math.round(size / (1024 * 1024)) : null;

  return api.sendMessage({
    chat_id: chatId,
    text: surahAudioLinkText(meta, reciter, sizeMb),
    parse_mode: "HTML",
    link_preview_options: noPreview,
    reply_markup: { inline_keyboard: [[{ text: "▶️ فتح التلاوة", url }]] },
    ...threadExtra(threadId),
  });
}

/**
 * يرسل تلاوة السورة الكاملة. إن كان الملف أكبر من حد تيليجرام
 * يرسل رابطًا مباشرًا بدلًا من الملف.
 */
export async function deliverSurahAudio(chatId, meta, reciter, threadId) {
  if (!hasSurah(reciter, meta.n)) {
    return api.sendMessage({
      chat_id: chatId,
      text: `⚠️ ${escapeHtml(reciter.name)} لم يسجّل سورة <b>${meta.ar}</b> بعد.`,
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [[{ text: "📻 اختيار قارئ آخر", callback_data: "st:s" }]],
      },
      ...threadExtra(threadId),
    });
  }

  const url = surahAudioUrl(reciter, meta.n);
  const size = await contentLength(url);

  if (!url || (size && size > MAX_AUDIO_BYTES)) {
    return sendLink(chatId, meta, reciter, url, size, threadId);
  }

  try {
    return await api.sendAudio({
      chat_id: chatId,
      audio: url,
      caption: surahAudioCaption(meta, reciter),
      parse_mode: "HTML",
      title: `سورة ${meta.ar}`,
      performer: reciter.name,
      ...threadExtra(threadId),
    });
  } catch (error) {
    console.warn("تعذر إرسال السورة كملف، سيُرسل الرابط:", error.message);
    return sendLink(chatId, meta, reciter, url, size, threadId);
  }
}
