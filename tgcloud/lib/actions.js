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
import { findSurahReciter } from "./reciters.js";
import { getPrefs, rememberAyah, rememberSearch } from "./prefs.js";
import { chunkText, escapeHtml } from "./text.js";
import { deliverSurahAudio } from "./audio.js";
import {
  ayahCaptionFooter,
  ayahKeyboard,
  ayahText,
  bookmarksKeyboard,
  bookmarksText,
  COMMANDS,
  listenKeyboard,
  LISTEN_TEXT,
  recitersKeyboard,
  searchResultsKeyboard,
  searchResultsText,
  settingsKeyboard,
  surahRecitersKeyboard,
  settingsText,
  surahListKeyboard,
  tafsirText,
  tafsirsKeyboard,
} from "./views.js";
import { countBookmarks, isBookmarked, listBookmarks } from "./bookmarks.js";

export const USAGE = [
  "لم أتعرف على المرجع.",
  "",
  "أرسل مثلًا:",
  "• <code>2:255</code>",
  "• <code>البقرة 255</code>",
  "• <code>الكهف</code> — لفتح السورة",
].join("\n");

const noPreview = { is_disabled: true };
const PER_PAGE = 5;

export function threadExtra(threadId) {
  return threadId ? { message_thread_id: threadId } : {};
}

export async function send(chatId, text, extra = {}) {
  return api.sendMessage({
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    link_preview_options: noPreview,
    ...extra,
  });
}

async function editOrSend(chatId, messageId, text, extra = {}) {
  if (messageId) {
    try {
      return await api.editMessageText({
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: "HTML",
        link_preview_options: noPreview,
        ...extra,
      });
    } catch {
      // الرسالة قديمة أو غير قابلة للتعديل، نرسل واحدة جديدة.
    }
  }
  return send(chatId, text, extra);
}

/** يعرض آية مع أزرار التنقل والاستماع والحفظ. */
export async function showAyah(chatId, surahNumber, ayahNumber, options = {}) {
  const meta = getSurah(surahNumber);
  const thread = threadExtra(options.threadId);

  if (!meta) return send(chatId, USAGE, thread);

  if (ayahNumber < 1 || ayahNumber > meta.ayahs) {
    return send(chatId, `سورة ${meta.ar} فيها ${meta.ayahs} آية فقط.`, thread);
  }

  const prefsPromise = getPrefs(chatId);
  const markedPromise = isBookmarked(chatId, surahNumber, ayahNumber);
  const textData = await getAyah(surahNumber, ayahNumber, "quran-uthmani");
  const [prefs, marked] = await Promise.all([prefsPromise, markedPromise]);

  const body = ayahText(meta, textData) + ayahCaptionFooter(prefs.reciter);
  const extra = {
    reply_markup: ayahKeyboard(meta, ayahNumber, textData, { bookmarked: marked }),
    ...thread,
  };

  await editOrSend(chatId, options.messageId, body, extra);
  await rememberAyah(chatId, surahNumber, ayahNumber);
}

export async function sendAyahAudio(chatId, surahNumber, ayahNumber, options = {}) {
  const meta = getSurah(surahNumber);
  const thread = threadExtra(options.threadId);
  if (!meta) return send(chatId, USAGE, thread);

  const prefs = await getPrefs(chatId);
  const data = await getAyah(surahNumber, ayahNumber, prefs.reciter).catch(() => null);

  if (!data?.audio) {
    return send(chatId, "⚠️ التلاوة غير متوفرة لهذا القارئ. جرّب قارئًا آخر من /settings.", thread);
  }

  try {
    return await api.sendAudio({
      chat_id: chatId,
      audio: data.audio,
      caption: `سورة ${meta.ar} • الآية ${ayahNumber}\n<i>${escapeHtml(reciterName(prefs.reciter))}</i>`,
      parse_mode: "HTML",
      title: `${meta.ar} — ${ayahNumber}`,
      performer: reciterName(prefs.reciter),
      ...thread,
    });
  } catch (error) {
    console.warn("تعذر إرسال التلاوة:", error.message);
    return send(chatId, "⚠️ تعذر إرسال الملف الصوتي الآن. حاول مرة أخرى بعد قليل.", thread);
  }
}

export async function sendSurahAudio(chatId, surahNumber, options = {}) {
  const meta = getSurah(surahNumber);
  if (!meta) return send(chatId, USAGE, threadExtra(options.threadId));

  const prefs = await getPrefs(chatId);
  const reciter = findSurahReciter(prefs.surahReciter);
  return deliverSurahAudio(chatId, meta, reciter, options.threadId);
}

export async function showTafsir(chatId, surahNumber, ayahNumber, options = {}) {
  const meta = getSurah(surahNumber);
  const thread = threadExtra(options.threadId);
  if (!meta) return send(chatId, USAGE, thread);

  const prefs = await getPrefs(chatId);
  const tafsir = TAFSIRS.find((t) => t.id === prefs.tafsir) || TAFSIRS[0];
  const data = await getTafsir(surahNumber, ayahNumber, tafsir.id);

  for (const part of chunkText(tafsirText(meta, ayahNumber, tafsir, data))) {
    await send(chatId, part, thread);
  }
}

/** صفحة من نتائج البحث عن كلمة محفوظة في حالة المستخدم. */
export async function renderSearchPage(chatId, page, options = {}) {
  const prefs = await getPrefs(chatId);
  const term = prefs.lastSearch || options.term || "";
  const thread = threadExtra(options.threadId);

  if (!term) return send(chatId, "أرسل كلمة للبحث عنها، حرفان على الأقل.", thread);

  const { count, matches } = await searchAyahs(term, 500);
  const pages = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  const current = Math.min(Math.max(Number(page) || 1, 1), pages);
  const slice = matches.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  await rememberSearch(chatId, term, current);

  return editOrSend(
    chatId,
    options.messageId,
    searchResultsText(term, count, slice, current, pages),
    { reply_markup: searchResultsKeyboard(slice, current, pages), ...thread },
  );
}

export async function doSearch(chatId, term, options = {}) {
  const query = String(term || "").trim();
  if (query.length < 2) {
    return send(chatId, "أرسل كلمة للبحث عنها، حرفان على الأقل.", threadExtra(options.threadId));
  }

  const { count, matches } = await searchAyahs(query, 500);
  if (!count || !matches.length) {
    return send(chatId, `لا توجد نتائج لـ«${escapeHtml(query)}». جرّب صيغة أخرى للكلمة.`, {
      ...threadExtra(options.threadId),
    });
  }

  await rememberSearch(chatId, query, 1);

  const pages = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  const slice = matches.slice(0, PER_PAGE);

  return send(chatId, searchResultsText(query, count, slice, 1, pages), {
    reply_markup: searchResultsKeyboard(slice, 1, pages),
    ...threadExtra(options.threadId),
  });
}

/** يعرض الآية من رقمها العام 1..6236. */
export async function showGlobalAyah(chatId, globalNumber, options = {}) {
  const { surah, ayah } = globalToRef(globalNumber);
  return showAyah(chatId, surah, ayah, options);
}

export function sendDaily(chatId, options = {}) {
  return showGlobalAyah(chatId, dailyAyahNumber(), options);
}

export function sendRandom(chatId, options = {}) {
  return showGlobalAyah(chatId, randomAyahNumber(), options);
}

export async function sendSurahList(chatId, page = 1, options = {}) {
  return editOrSend(chatId, options.messageId, "اختر سورة:", {
    reply_markup: surahListKeyboard(page),
    ...threadExtra(options.threadId),
  });
}

export async function sendReciters(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, "اختر قارئ الآية:", {
    reply_markup: recitersKeyboard(prefs.reciter),
    ...threadExtra(options.threadId),
  });
}

export async function sendSurahReciters(chatId, page = 1, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, "اختر قارئ السورة الكاملة:", {
    reply_markup: surahRecitersKeyboard(prefs.surahReciter, page),
    ...threadExtra(options.threadId),
  });
}

export async function sendTafsirs(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, "اختر التفسير الافتراضي:", {
    reply_markup: tafsirsKeyboard(prefs.tafsir),
    ...threadExtra(options.threadId),
  });
}

export async function sendListen(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, LISTEN_TEXT, {
    reply_markup: listenKeyboard(prefs),
    ...threadExtra(options.threadId),
  });
}

export async function sendSettings(chatId, options = {}) {
  const [prefs, total] = await Promise.all([getPrefs(chatId), countBookmarks(chatId)]);
  return editOrSend(chatId, options.messageId, settingsText(prefs, total), {
    reply_markup: settingsKeyboard(prefs),
    ...threadExtra(options.threadId),
  });
}

export async function sendBookmarks(chatId, options = {}) {
  const items = await listBookmarks(chatId);
  return editOrSend(chatId, options.messageId, bookmarksText(items), {
    reply_markup: items.length ? bookmarksKeyboard(items) : undefined,
    ...threadExtra(options.threadId),
  });
}

export async function sendContinue(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  const thread = threadExtra(options.threadId);
  if (!prefs.lastSurah) {
    return send(chatId, "لم تُسجّل موضع قراءة بعد. افتح أي آية ثم عد إلى هنا.", thread);
  }
  return showAyah(chatId, prefs.lastSurah, prefs.lastAyah, options);
}

/** يسجّل أوامر البوت في واجهة تيليجرام. */
export async function setupBot() {
  const results = [];
  try {
    await api.setMyCommands({ commands: COMMANDS });
    results.push("الأوامر");
  } catch (error) {
    console.warn("setMyCommands:", error.message);
  }
  try {
    await api.setMyDescription({
      description: "مصحف كامل للقراءة والاستماع والبحث والتفسير، مع قرّاء مختارين وتلاوات السور الكاملة.",
    });
    results.push("الوصف");
  } catch (error) {
    console.warn("setMyDescription:", error.message);
  }
  return results;
}
