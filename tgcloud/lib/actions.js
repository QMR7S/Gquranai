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
  MAIN_KEYBOARD,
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
import {
  ADHKAR_GROUPS,
  findGroup,
  getGroupItems,
  sourceNote,
} from "./adhkar.js";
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
  "• <code>الكهف</code> — لفتح السورة",
].join("\n");

const noPreview = { is_disabled: true };
const PER_PAGE = 5;

export function threadExtra(threadId) {
  return threadId ? { message_thread_id: threadId } : {};
}

const MESSAGE_LIMIT = 3800; // أقل من حد تيليجرام 4096 هامشًا للوسوم

/** يقسّم نصًا طويلًا عند أسطر كاملة، فلا ينكسر وسم HTML ولا كلمة. */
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

    // في المحادثة الخاصة: أعِد لوحة الأزرار الرئيسية تلقائيًا مع أي رسالة بلا أزرار،
    // فلا تختفي عند التنقل بين الرسائل أو بعد إخفائها.
    const declared = Object.prototype.hasOwnProperty.call(extra, "reply_markup");
    if (isLast && !declared && Number(chatId) > 0) params.reply_markup = MAIN_KEYBOARD;

    last = await api.sendMessage(params);
  }

  return last;
}

/** يسلّم نصًا مقسّمًا: يعدّل الرسالة الأولى إن أمكن، ويضع الأزرار على الأخيرة. */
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
      } catch {
        // الرسالة غير قابلة للتعديل، نكمل بالإرسال الجديد.
      }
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

/* ————— المواقيت ————— */

function countdown(prefs, data) {
  const now = nowInZone(data?.timezone || prefs.tz || "UTC");
  const prayer = nextPrayer(data.timings, now.minutes);
  const diff = Math.max(0, prayer.at - now.minutes);
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  const when = h ? `${h} ساعة و${m} دقيقة` : `${m} دقيقة`;
  return `⏭ القادم: <b>${prayer.ar}</b> ${prayer.tomorrow ? "غدًا" : ""} بعد ${when} (${data.timings[prayer.key]})`;
}

export async function sendPrayer(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  if (!prefs.city && !(prefs.lat && prefs.lon)) {
    return send(
      chatId,
      "🕌 <b>حدّد موقعك أولًا</b>\n\nاختر مدينتك من القائمة، أو أرسل موقعك من تيليجرام (📎 ← الموقع) لمواقيت أدق.",
      { reply_markup: citiesKeyboard(1), ...threadExtra(options.threadId) },
    );
  }

  const data = await getTimings(
    { city: prefs.city, lat: prefs.lat, lon: prefs.lon, tz: prefs.tz },
    prefs.method,
  );

  if (!data) {
    return send(chatId, "⚠️ تعذّر جلب المواقيت الآن. حاول بعد قليل.", threadExtra(options.threadId));
  }

  const lines = [prayerText(prefs, data), "", countdown(prefs, data)];
  if (prefs.lat && prefs.lon) lines.push(qiblaLine(qiblaBearing(prefs.lat, prefs.lon)));

  return editOrSend(chatId, options.messageId, lines.join("\n"), {
    reply_markup: prayerKeyboard(prefs),
    ...threadExtra(options.threadId),
  });
}

/** يعرض تقويم مواقيت شهر كامل، مع تنقّل بين الشهور. */
export async function sendPrayerMonth(chatId, ym = "", options = {}) {
  const prefs = await getPrefs(chatId);
  if (!prefs.city && !prefs.lat) {
    return sendPrayer(chatId, options);
  }

  const target = prefs.lat ? { lat: prefs.lat, lon: prefs.lon, tz: prefs.tz } : { city: prefs.city, tz: prefs.tz };
  const [year, month] = String(ym).split("-").map(Number);
  const current = nowInZone(prefs.tz || "UTC").iso.split("-").map(Number);

  const y = year || current[0];
  const m = month || current[1];
  const days = await getCalendar(target, prefs.method, y, m);

  if (!days) {
    return send(chatId, "⚠️ تعذّر جلب تقويم الشهر الآن. حاول بعد قليل.", threadExtra(options.threadId));
  }

  const label = prefs.cityLabel || (prefs.lat ? "موقعك المرسل" : "مدينتك");
  return sendParts(
    chatId,
    options.messageId,
    splitMessage(prayerMonthText(label, y, m, days)),
    { reply_markup: prayerMonthKeyboard(y, m), ...threadExtra(options.threadId) },
  );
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
  return send(
    chatId,
    "📍 اضغط زر «إرسال موقعي» بالأسفل، وستُضبط المواقيت والقبلة على موقعك بدقة.",
    { reply_markup: locationKeyboard(), ...threadExtra(options.threadId) },
  );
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

  await send(chatId, "📍 تم ضبط موقعك. أعدت لك الأزرار الرئيسية.", {
    reply_markup: MAIN_KEYBOARD,
    ...threadExtra(options.threadId),
  });
  return sendPrayer(chatId, options);
}

export async function sendMethods(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, "🧮 اختر طريقة حساب المواقيت:", {
    reply_markup: methodsKeyboard(prefs.method),
    ...threadExtra(options.threadId),
  });
}

export async function setPrayOffset(chatId, minutes, options = {}) {
  const value = Math.max(0, Math.min(Number(minutes) || 0, 60));
  await setPref(chatId, "prayOffset", value);
  return sendPrayer(chatId, options);
}

export async function sendMenu(chatId, options = {}) {
  return send(chatId, "🏠 <b>القائمة الرئيسية</b>\nاختر ما تريد من الأزرار بالأسفل.", {
    reply_markup: MAIN_KEYBOARD,
    ...threadExtra(options.threadId),
  });
}

export async function hideKeyboard(chatId, options = {}) {
  return send(chatId, "⌨️ أخفيت الأزرار. أرسل /menu لإرجاعها في أي وقت.", {
    reply_markup: { remove_keyboard: true },
    ...threadExtra(options.threadId),
  });
}

export async function chooseMethod(chatId, method, options = {}) {
  await setPref(chatId, "method", Number(method));
  return sendPrayer(chatId, options);
}

/* ————— الأذكار ————— */

export async function sendAdhkarMenu(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  return editOrSend(chatId, options.messageId, ADHKAR_INTRO, {
    reply_markup: adhkarGroupsKeyboard({ group: prefs.adhkarGroup, index: prefs.adhkarIndex }),
    ...threadExtra(options.threadId),
  });
}

export async function sendAdhkarItem(chatId, groupId, index, left, options = {}) {
  const group = findGroup(groupId);
  if (!group) return sendAdhkarMenu(chatId, options);

  const items = await getGroupItems(groupId);
  if (!items?.length) {
    return send(chatId, "⚠️ تعذّر جلب الأذكار الآن. حاول بعد قليل.", threadExtra(options.threadId));
  }

  const total = items.length;
  let i = Math.max(0, Math.min(Number(index) || 0, total - 1));

  // left === 0 يعني أن العدّاد اكتمل: انتقل إلى الذكر التالي مباشرة.
  if (left !== undefined && left !== null && Number(left) === 0) {
    if (i + 1 >= total) {
      await savePrefs(chatId, {
        ...(await getPrefs(chatId)),
        adhkarGroup: "",
        adhkarIndex: 0,
        adhkarLeft: 0,
      }).catch(() => {});
      return editOrSend(chatId, options.messageId, [
        "✅ <b>أتممت أذكار هذا الباب</b>",
        "تقبّل الله منك، واجعلها عادة يومية.",
        "",
        "يمكنك إعادة القراءة أو اختيار باب آخر.",
      ].join("\n"), {
        reply_markup: {
          inline_keyboard: [
            [{ text: "🔁 إعادة الباب", callback_data: `zg:${groupId}` }],
            [{ text: "« الأبواب", callback_data: "zh" }, ...HOME_ROW],
          ],
        },
        ...threadExtra(options.threadId),
      });
    }
    i += 1;
  }

  const entry = items[i];
  const remaining = left === undefined || left === null || Number(left) < 0
    ? entry.repeat
    : Math.min(Number(left), entry.repeat);

  const text = adhkarItemText(entry, i, total, remaining, group.name, entry.categoryTitle);
  const extra = {
    reply_markup: adhkarItemKeyboard(groupId, i, remaining, entry.audio, entry.repeat),
    ...threadExtra(options.threadId),
  };

  // نحفظ الموضع ليستأنف المستخدم من حيث توقف.
  await savePrefs(chatId, {
    ...(await getPrefs(chatId)),
    adhkarGroup: groupId,
    adhkarIndex: i,
    adhkarLeft: remaining,
  }).catch(() => {});

  return sendParts(chatId, options.messageId, splitMessage(text), extra);
}

/** يستأنف آخر ذكر توقف عنده المستخدم. */
export async function resumeAdhkar(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  if (!prefs.adhkarGroup || !findGroup(prefs.adhkarGroup)) {
    return sendAdhkarMenu(chatId, options);
  }
  return sendAdhkarItem(chatId, prefs.adhkarGroup, prefs.adhkarIndex, prefs.adhkarLeft || undefined, options);
}

/** يرسل تسجيل الذكر الصوتي داخل تيليجرام بدل فتح رابط خارجي. */
export async function sendAdhkarAudio(chatId, groupId, index, options = {}) {
  const items = await getGroupItems(groupId);
  const entry = items?.[Number(index) || 0];
  if (!entry?.audio) {
    return send(chatId, "⚠️ لا يوجد تسجيل صوتي لهذا الذكر.", threadExtra(options.threadId));
  }

  try {
    return await api.sendAudio({
      chat_id: chatId,
      audio: entry.audio,
      caption: `🔊 ${escapeHtml(findGroup(groupId)?.name || "ذكر")} · ${Number(index) + 1} من ${items.length}`,
      parse_mode: "HTML",
      title: findGroup(groupId)?.name || "ذكر",
      performer: "حصن المسلم",
      ...threadExtra(options.threadId),
    });
  } catch (error) {
    console.warn("تعذر إرسال الذكر الصوتي:", error.message);
    return send(chatId, "⚠️ تعذّر إرسال التسجيل الصوتي الآن.", threadExtra(options.threadId));
  }
}

/* ————— الورد اليومي ————— */

export async function sendWird(chatId, options = {}) {
  const prefs = await getPrefs(chatId);
  let parts = [];
  try {
    parts = await wirdPortion(prefs);
  } catch (error) {
    console.warn("تعذر جلب ورد اليوم:", error.message);
  }

  const header = wirdText(prefs, parts);
  const progress = `📊 تقدّمك في المصحف: <b>${mushafProgress(prefs)}%</b>`;
  const body = `${header}\n${progress}`;

  const chunks = chunkText(body);
  for (const [i, part] of chunks.entries()) {
    const last = i === chunks.length - 1;
    await send(chatId, part, last ? { reply_markup: wirdKeyboard(prefs), ...threadExtra(options.threadId) } : threadExtra(options.threadId));
  }
}

export async function markWirdDone(chatId, options = {}) {
  const result = await completeWird(chatId);
  if (result.already) {
    return send(chatId, "✅ سجّلت ورد اليوم مسبقًا. تقبّل الله.", threadExtra(options.threadId));
  }

  return send(
    chatId,
    [
      "✅ <b>تم تسجيل ورد اليوم</b>",
      `🔥 السلسلة: <b>${result.streak}</b> يوم متتابع`,
      `🎯 ورد الغد يبدأ من: <b>${getSurah(result.prefs.wirdSurah)?.ar || ""} — الآية ${result.prefs.wirdAyah}</b>`,
      `📊 تقدّمك في المصحف: <b>${mushafProgress(result.prefs)}%</b>`,
    ].join("\n"),
    { reply_markup: wirdKeyboard(result.prefs), ...threadExtra(options.threadId) },
  );
}

export async function sendWirdTimes(chatId, options = {}) {
  return editOrSend(chatId, options.messageId, "⏰ اختر وقت تذكير الورد اليومي:", {
    reply_markup: wirdTimesKeyboard(),
    ...threadExtra(options.threadId),
  });
}

export async function setWirdTime(chatId, time, options = {}) {
  const value = time === "off" ? "" : String(time);
  const prefs = await setPref(chatId, "wirdNotif", value);
  const text = value
    ? `⏰ سيصلك تذكير الورد يوميًا في <b>${value}</b>.`
    : "🔕 أُوقف تذكير الورد.";
  return send(chatId, text, { reply_markup: wirdKeyboard(prefs), ...threadExtra(options.threadId) });
}

export async function setWirdTarget(chatId, target, options = {}) {
  const raw = String(target ?? "").trim();
  const current = (await getPrefs(chatId)).wirdTarget;
  const delta = /^[+-]/.test(raw) ? Number(raw) : null;
  const value = delta !== null
    ? Math.max(1, Math.min(current + delta, 30))
    : Math.max(1, Math.min(Number(raw) || 10, 30));
  const prefs = await setPref(chatId, "wirdTarget", value);
  return editOrSend(chatId, options.messageId, `🌙 هدف الورد: <b>${value}</b> آية يوميًا.`, {
    reply_markup: wirdKeyboard(prefs),
    ...threadExtra(options.threadId),
  });
}

/* ————— صورة الآية ————— */

export async function sendImage(chatId, surahNumber, ayahNumber, options = {}) {
  const meta = getSurah(surahNumber);
  if (!meta) return send(chatId, USAGE, threadExtra(options.threadId));

  const sent = await sendAyahImage(chatId, meta, ayahNumber, options.threadId);
  if (sent) return sent;

  return send(
    chatId,
    [
      "⚠️ <b>تعذّر إرسال الصورة الآن</b>",
      "يمكنك فتحها من الرابط التالي، وسيعمل الإرسال المباشر عند عودة خدمة الصور.",
    ].join("\n"),
    {
      reply_markup: {
        inline_keyboard: [
          [{ text: "🖼 فتح الصورة", url: ayahImageUrl(meta.n, ayahNumber) }],
          [{ text: "« رجوع للآية", callback_data: `go:${meta.n}:${ayahNumber}` }],
        ],
      },
      ...threadExtra(options.threadId),
    },
  );
}

export async function sendSurahPick(chatId, page = 1, options = {}) {
  return editOrSend(chatId, options.messageId, "اختر سورة للاستماع إليها كاملة:", {
    reply_markup: surahListKeyboard(page, "sg"),
    ...threadExtra(options.threadId),
  });
}

export async function sendSurahAudioFromList(chatId, surahNumber, options = {}) {
  return sendSurahAudio(chatId, surahNumber, options);
}
