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
import { getPrefs, rememberAyah, rememberSearch, savePrefs, setPref } from "./prefs.js";
import { chunkText, escapeHtml } from "./text.js";
import { deliverSurahAudio } from "./audio.js";
import {
  ayahCaptionFooter,
  ayahKeyboard,
  ayahText,
  adhkarGroupsKeyboard,
  adhkarItemKeyboard,
  adhkarItemText,
  ADHKAR_INTRO,
  bookmarksKeyboard,
  bookmarksText,
  citiesKeyboard,
  methodsKeyboard,
  prayerKeyboard,
  prayerMonthKeyboard,
  prayerMonthText,
  prayerText,
  qiblaLine,
  wirdKeyboard,
  wirdText,
  wirdTimesKeyboard,
  locationKeyboard,
  HOME_ROW,
  mainMenuKeyboard,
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
import { ADHKAR_GROUPS, findGroup, getGroupItems, sourceNote } from "./adhkar.js";
import {
  CITIES,
  findCity,
  getCalendar,
  getTimings,
  methodForCountry,
  nextPrayer,
  nowInZone,
  qiblaBearing,
} from "./prayer.js";
import { completeWird, mushafProgress, wirdPortion } from "./wird.js";
import { DEFAULT_METHOD } from "./config.js";
import { ayahImageUrl, sendAyahImage } from "./image.js";

export const USAGE = [
  "لم أتعرف على المرجع.",
  "",
  "أرسل مثلًا:",
  "• <code>2:255</code>",
  "• <code>البقرة 255</code>",
  "• <code>الكهف</code>",
].join("\n");

const noPreview = { is_disabled: true };
const PER_PAGE = 5;
const MESSAGE_LIMIT = 3800;

export function threadExtra(threadId) {
  return threadId ? { message_thread_id: threadId } : {};
}

export function splitMessage(text, limit = MESSAGE_LIMIT) {
  const body = String(text ?? "");
  if (body.length <= limit) return [body];
  const parts = [];
  let rest = body;
  while (rest.length > limit) {
    let cut = rest.lastIndexOf("\n", limit);
    if (cut < limit * 0.4) cut = limit;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^\n+/, "");
  }
  if (rest) parts.push(rest);
  return parts;
}

export async function send(chatId, text, extra = {}) {
  const parts = splitMessage(text);
  let last = null;
  for (const [i, part] of parts.entries()) {
    const isLast = i === parts.length - 1;
    const params = {
      chat_id: chatId,
      text: part,
      parse_mode: "HTML",
      link_preview_options: noPreview,
      ...extra,
    };
    if (!isLast) delete params.reply_markup;
    last = await api.sendMessage(params);
  }
  return last;
}

async function sendParts(chatId, messageId, parts, extra = {}) {
  let result = null;
  for (const [i, part] of parts.entries()) {
    const isLast = i === parts.length - 1;
    const opts = isLast ? extra : { ...extra, reply_markup: undefined };
    if (i === 0 && messageId) {
      try {
        result = await api.editMessageText({
          chat_id: chatId,
          message_id: messageId,
          text: part,
          parse_mode: "HTML",
          link_preview_options: noPreview,
          ...opts,
        });
        continue;
      } catch {}
    }
    result = await send(chatId, part, opts);
  }
  return result;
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
    } catch {}
  }
  return send(chatId, text, extra);
}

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
    return send(chatId, "⚠️ التلاوة غير متوفرة لهذا القارئ.", thread);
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
  } catch {
    return send(chatId, "⚠️ تعذر إرسال الملف الصوتي.", thread);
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

export async function renderSearchPage(chatId, page, options = {}) {
  const prefs = await getPrefs(chatId);
  const term = prefs.lastSearch || options.term || "";
  const thread = threadExtra(options.threadId);
  if (!term) return send(chatId, "أرسل كلمة للبحث عنها.", thread);
  const { count, matches } = await searchAyahs(term, 500);
  const pages = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  const current = Math.min(Math.max(Number(page) || 1, 1), pages);
  const slice = matches.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  await rememberSearch(chatId, term, current);
  return editOrSend(chatId, options.messageId, searchResultsText(term, count, slice, current, pages), {
    reply_markup: searchResultsKeyboard(slice, current, pages),
    ...thread,
  });
}

export async function doSearch(chatId, term, options = {}) {
  const query = String(term || "").trim();
  if (query.length < 2) {
    return send(chatId, "أرسل كلمة للبحث عنها، حرفان على الأقل.", threadExtra(options.threadId));
  }
  const { count, matches } = await searchAyahs(query, 500);
  if (!count || !matches.length) {
    return send(chatId, `لا توجد نتائج لـ«${escapeHtml(query)}».`, threadExtra(options.threadId));
  }
  await rememberSearch(chatId, query, 1);
  const pages = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  const slice = matches.slice(0, PER_PAGE);
  return send(chatId, searchResultsText(query, count, slice, 1, pages), {
    reply_markup: searchResultsKeyboard(slice, 1, pages),
    ...threadExtra(options.threadId),
  });
}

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
  return editOrSend(chatId, options.messageId, "اختر قارئ السورة:", {
    reply_markup: surahRecitersKeyboard(prefs.surahReciter, page),
    ...threadExtra(options.threadId),
  });
}

export async function sendTafsirs(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, "اختر التفسير:", {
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
    reply_markup: items.length ? bookmarksKeyboard(items) : { inline_keyboard: [HOME_ROW] },
    ...threadExtra(options.threadId),
  });
}

export async function sendContinue(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  const thread = threadExtra(options.threadId);
  if (!prefs.lastSurah) {
    return send(chatId, "لم تُسجّل موضع قراءة بعد.", thread);
  }
  return showAyah(chatId, prefs.lastSurah, prefs.lastAyah, options);
}

export async function setupBot() {
  const results = [];
  try {
    await api.setMyCommands({ commands: COMMANDS });
    results.push("الأوامر");
  } catch (e) {
    console.warn("setMyCommands:", e.message);
  }
  try {
    await api.setMyDescription({
      description: "مصحف متكامل للقراءة والاستماع والتفسير والأذكار والمواقيت.",
    });
    results.push("الوصف");
  } catch (e) {
    console.warn("setMyDescription:", e.message);
  }
  return results;
}

export async function sendPrayer(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  if (!prefs.city && !(prefs.lat && prefs.lon)) {
    return send(chatId, "🕌 <b>حدّد موقعك أولًا</b>", {
      reply_markup: citiesKeyboard(1),
      ...threadExtra(options.threadId),
    });
  }
  const data = await getTimings(
    { city: prefs.city, lat: prefs.lat, lon: prefs.lon, tz: prefs.tz },
    prefs.method,
  );
  if (!data) return send(chatId, "⚠️ تعذّر جلب المواقيت.", threadExtra(options.threadId));
  return editOrSend(chatId, options.messageId, prayerText(prefs, data), {
    reply_markup: prayerKeyboard(prefs),
    ...threadExtra(options.threadId),
  });
}

export async function sendPrayerMonth(chatId, ym = "", options = {}) {
  return sendPrayer(chatId, options);
}

export async function sendCities(chatId, page = 1, options = {}) {
  return editOrSend(chatId, options.messageId, "🕌 اختر مدينتك:", {
    reply_markup: citiesKeyboard(page),
    ...threadExtra(options.threadId),
  });
}

export async function chooseCity(chatId, cityId, options = {}) {
  const city = findCity(cityId);
  if (!city) return send(chatId, "مدينة غير معروفة.", threadExtra(options.threadId));
  const prefs = await getPrefs(chatId);
  const autoMethod = prefs.method === DEFAULT_METHOD ? methodForCountry(city.country) : prefs.method;
  await savePrefs(chatId, {
    ...prefs,
    city: city.id,
    cityLabel: city.ar,
    lat: 0,
    lon: 0,
    tz: "",
    method: autoMethod,
  });
  return sendPrayer(chatId, options);
}

export async function requestLocation(chatId, options = {}) {
  return send(chatId, "📍 اضغط زر إرسال الموقع:", {
    reply_markup: locationKeyboard(),
    ...threadExtra(options.threadId),
  });
}

export async function chooseLocation(chatId, lat, lon, options = {}) {
  const prefs = await getPrefs(chatId);
  const data = await getTimings({ lat, lon }, prefs.method);
  await savePrefs(chatId, {
    ...prefs,
    city: "",
    cityLabel: "موقعك المرسل",
    lat,
    lon,
    tz: data?.timezone || prefs.tz || "",
  });
  await send(chatId, "📍 تم ضبط موقعك.", {
    reply_markup: mainMenuKeyboard(),
    ...threadExtra(options.threadId),
  });
  return sendPrayer(chatId, options);
}

export async function sendMethods(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, "🧮 اختر طريقة الحساب:", {
    reply_markup: methodsKeyboard(prefs.method),
    ...threadExtra(options.threadId),
  });
}

export async function setPrayOffset(chatId, minutes, options = {}) {
  await setPref(chatId, "prayOffset", Math.max(0, Math.min(Number(minutes) || 0, 60)));
  return sendPrayer(chatId, options);
}

export async function sendMenu(chatId, options = {}) {
  return send(chatId, "🏠 <b>القائمة الرئيسية</b>\nاختر ما تريد:", {
    reply_markup: mainMenuKeyboard(),
    ...threadExtra(options.threadId),
  });
}

export async function hideKeyboard(chatId, options = {}) {
  return send(chatId, "تم.", {
    reply_markup: { remove_keyboard: true },
    ...threadExtra(options.threadId),
  });
}

export async function chooseMethod(chatId, method, options = {}) {
  await setPref(chatId, "method", Number(method));
  return sendPrayer(chatId, options);
}

export async function sendAdhkarMenu(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, ADHKAR_INTRO, {
    reply_markup: adhkarGroupsKeyboard(
      prefs.adhkarGroup ? { group: prefs.adhkarGroup, index: prefs.adhkarIndex } : null,
    ),
    ...threadExtra(options.threadId),
  });
}

export async function sendAdhkarItem(chatId, groupId, index = 0, left, options = {}) {
  const group = findGroup(groupId);
  const thread = threadExtra(options.threadId);
  if (!group) return send(chatId, "باب غير معروف.", thread);
  const items = await getGroupItems(groupId);
  if (!items?.length) return send(chatId, "لا توجد أذكار في هذا الباب.", thread);
  const i = Math.max(0, Math.min(Number(index) || 0, items.length - 1));
  const entry = items[i];
  const remaining = left == null ? entry.repeat || 1 : Number(left);
  if (remaining <= 0 && i + 1 < items.length) {
    return sendAdhkarItem(chatId, groupId, i + 1, undefined, options);
  }
  await setPref(chatId, "adhkarGroup", groupId);
  await setPref(chatId, "adhkarIndex", i);
  await setPref(chatId, "adhkarLeft", remaining);
  return editOrSend(
    chatId,
    options.messageId,
    adhkarItemText(entry, i, items.length, remaining, group.name, group.title),
    {
      reply_markup: adhkarItemKeyboard(groupId, i, remaining, entry.audio, entry.repeat),
      ...thread,
    },
  );
}

export async function resumeAdhkar(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  if (!prefs.adhkarGroup) return sendAdhkarMenu(chatId, options);
  return sendAdhkarItem(chatId, prefs.adhkarGroup, prefs.adhkarIndex, prefs.adhkarLeft, options);
}

export async function sendAdhkarAudio(chatId, groupId, index, options = {}) {
  return send(chatId, "الصوت غير متاح حاليًا.", threadExtra(options.threadId));
}

export async function sendWird(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, wirdText(prefs, null), {
    reply_markup: wirdKeyboard(prefs),
    ...threadExtra(options.threadId),
  });
}

export async function markWirdDone(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  const result = await completeWird(chatId, prefs);
  return send(chatId, "✅ تم تسجيل ورد اليوم.", {
    reply_markup: wirdKeyboard(result?.prefs || prefs),
    ...threadExtra(options.threadId),
  });
}

export async function setWirdTarget(chatId, target, options = {}) {
  const prefs = await getPrefs(chatId);
  await setPref(chatId, "wirdTarget", Number(target) || 10);
  return sendWird(chatId, options);
}

export async function sendWirdTimes(chatId, options = {}) {
  return editOrSend(chatId, options.messageId, "اختر وقت تذكير الورد:", {
    reply_markup: wirdTimesKeyboard(),
    ...threadExtra(options.threadId),
  });
}

export async function setWirdTime(chatId, time, options = {}) {
  if (time === "off") await setPref(chatId, "wirdNotif", "");
  else await setPref(chatId, "wirdNotif", time);
  return sendWird(chatId, options);
}

export async function sendSurahPick(chatId, page = 1, options = {}) {
  return editOrSend(chatId, options.messageId, "اختر سورة للاستماع:", {
    reply_markup: surahListKeyboard(page, "sg"),
    ...threadExtra(options.threadId),
  });
}

export async function sendSurahAudioFromList(chatId, surahNumber, options = {}) {
  return sendSurahAudio(chatId, surahNumber, options);
}

export async function sendImage(chatId, surah, ayah, options = {}) {
  try {
    return await sendAyahImage(chatId, surah, ayah, options.threadId);
  } catch {
    return send(chatId, "⚠️ تعذر إرسال الصورة.", threadExtra(options.threadId));
  }
}
