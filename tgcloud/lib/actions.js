import { api } from "sdk";
import { getSurah } from "./surahs.js";
import {
  dailyAyahNumber,
  getAyah,
  getTafsir,
  globalToRef,
  randomAyahNumber,
  reciterName,
  searchAyahs,
  TAFSIRS,
} from "./quran.js";
import { getPrefs } from "./prefs.js";
import { chunkText, escapeHtml } from "./text.js";
import {
  ayahCaptionFooter,
  ayahKeyboard,
  ayahText,
  recitersKeyboard,
  searchResultsKeyboard,
  searchResultsText,
  surahListKeyboard,
  tafsirText,
  tafsirsKeyboard,
} from "./views.js";

export const USAGE = [
  "لم أتعرف على المرجع.",
  "",
  "أرسل مثلًا:",
  "• <code>2:255</code>",
  "• <code>البقرة 255</code>",
  "• <code>الكهف</code> — لفتح السورة",
].join("\n");

const noPreview = { is_disabled: true };

export async function send(chatId, text, extra = {}) {
  return api.sendMessage({
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    link_preview_options: noPreview,
    ...extra,
  });
}

/** يعرض آية مع أزرار التنقل والاستماع. */
export async function showAyah(chatId, surahNumber, ayahNumber, options = {}) {
  const meta = getSurah(surahNumber);
  if (!meta) return send(chatId, USAGE);

  if (ayahNumber < 1 || ayahNumber > meta.ayahs) {
    return send(chatId, `سورة ${meta.ar} فيها ${meta.ayahs} آية فقط.`);
  }

  const prefs = await getPrefs(chatId);
  const [textData, audioData] = await Promise.all([
    getAyah(surahNumber, ayahNumber, "quran-uthmani"),
    getAyah(surahNumber, ayahNumber, prefs.reciter).catch(() => null),
  ]);

  const body = ayahText(meta, textData) + ayahCaptionFooter(prefs.reciter);
  const extra = { reply_markup: ayahKeyboard(surahNumber, ayahNumber, meta) };

  if (options.messageId) {
    try {
      await api.editMessageText({
        chat_id: chatId,
        message_id: options.messageId,
        text: body,
        parse_mode: "HTML",
        link_preview_options: noPreview,
        ...extra,
      });
    } catch {
      await send(chatId, body, extra);
    }
  } else {
    await send(chatId, body, extra);
  }

  if (audioData?.audio) {
    await sendAyahAudio(chatId, meta, ayahNumber, audioData.audio, prefs.reciter);
  }
}

export async function sendAyahAudio(chatId, meta, ayahNumber, audioUrl, reciter) {
  try {
    await api.sendAudio({
      chat_id: chatId,
      audio: audioUrl,
      caption: `سورة ${meta.ar} • الآية ${ayahNumber}`,
      title: `${meta.ar} — ${ayahNumber}`,
      performer: reciterName(reciter),
    });
  } catch (error) {
    console.warn("تعذر إرسال التلاوة:", error.message);
  }
}

export async function showTafsir(chatId, surahNumber, ayahNumber) {
  const meta = getSurah(surahNumber);
  if (!meta) return send(chatId, USAGE);

  const prefs = await getPrefs(chatId);
  const tafsir = TAFSIRS.find((t) => t.id === prefs.tafsir) || TAFSIRS[0];
  const data = await getTafsir(surahNumber, ayahNumber, tafsir.id);

  for (const part of chunkText(tafsirText(meta, ayahNumber, tafsir, data))) {
    await send(chatId, part);
  }
}

export async function doSearch(chatId, term) {
  const query = String(term || "").trim();
  if (query.length < 2) {
    return send(chatId, "أرسل كلمة للبحث عنها، حرفان على الأقل.");
  }

  const { count, matches } = await searchAyahs(query, 5);
  if (!count || !matches.length) {
    return send(chatId, `لا توجد نتائج لـ«${escapeHtml(query)}». جرّب صيغة أخرى للكلمة.`);
  }

  return send(chatId, searchResultsText(query, count, matches), {
    reply_markup: searchResultsKeyboard(matches),
  });
}

/** يعرض الآية من رقمها العام 1..6236. */
export async function showGlobalAyah(chatId, globalNumber) {
  const { surah, ayah } = globalToRef(globalNumber);
  return showAyah(chatId, surah, ayah);
}

export function sendDaily(chatId) {
  return showGlobalAyah(chatId, dailyAyahNumber());
}

export function sendRandom(chatId) {
  return showGlobalAyah(chatId, randomAyahNumber());
}

export async function sendSurahList(chatId, page = 1, messageId = null) {
  if (messageId) {
    try {
      return await api.editMessageText({
        chat_id: chatId,
        message_id: messageId,
        text: "اختر سورة:",
        reply_markup: surahListKeyboard(page),
      });
    } catch {
      // الرسالة نفسها قد تكون غير قابلة للتعديل.
    }
  }
  return send(chatId, "اختر سورة:", { reply_markup: surahListKeyboard(page) });
}

export async function sendReciters(chatId, messageId = null) {
  const prefs = await getPrefs(chatId);
  const markup = recitersKeyboard(prefs.reciter);

  if (messageId) {
    try {
      return await api.editMessageText({
        chat_id: chatId,
        message_id: messageId,
        text: "اختر القارئ:",
        reply_markup: markup,
      });
    } catch {
      // تجاهل الفشل وأرسل رسالة جديدة.
    }
  }
  return send(chatId, "اختر القارئ:", { reply_markup: markup });
}

export async function sendTafsirs(chatId, messageId = null) {
  const prefs = await getPrefs(chatId);
  const markup = tafsirsKeyboard(prefs.tafsir);

  if (messageId) {
    try {
      return await api.editMessageText({
        chat_id: chatId,
        message_id: messageId,
        text: "اختر التفسير الافتراضي:",
        reply_markup: markup,
      });
    } catch {
      // تجاهل الفشل وأرسل رسالة جديدة.
    }
  }
  return send(chatId, "اختر التفسير الافتراضي:", { reply_markup: markup });
}
