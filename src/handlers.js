import {
  dailyAyahNumber,
  findSurah,
  getAyah,
  getTafsir,
  globalToRef,
  isValidReciter,
  parseReference,
  randomAyahNumber,
  reciterName,
  searchAyahs,
  TAFSIRS,
} from "./quran.js";
import { getSurah } from "./surahs.js";
import { getPrefs, setPref } from "./store.js";
import { chunkText, escapeHtml, toLatinDigits } from "./text.js";
import {
  answerCallbackQuery,
  answerInlineQuery,
  editMessageText,
  sendAudio,
  sendChatAction,
  sendMessage,
} from "./telegram.js";
import {
  aboutText,
  ayahCaptionFooter,
  ayahKeyboard,
  ayahText,
  HELP,
  MAIN_KEYBOARD,
  recitersKeyboard,
  searchResultsKeyboard,
  searchResultsText,
  surahListKeyboard,
  tafsirText,
  tafsirsKeyboard,
  WELCOME,
} from "./views.js";

const USAGE = [
  "لم أتعرف على المرجع.",
  "",
  "أرسل مثلًا:",
  "• <code>2:255</code>",
  "• <code>البقرة 255</code>",
  "• <code>الكهف</code> — لفتح السورة",
].join("\n");

async function showAtGlobal(chatId, globalNumber) {
  const { surah, ayah } = globalToRef(globalNumber);
  return showAyah(chatId, surah, ayah);
}

/** يعرض آية مع أزرار التنقل والاستماع. */
export async function showAyah(chatId, surahNumber, ayahNumber, options = {}) {
  const meta = getSurah(surahNumber);
  if (!meta) return sendMessage(chatId, USAGE);
  if (ayahNumber < 1 || ayahNumber > meta.ayahs) {
    return sendMessage(chatId, `سورة ${meta.ar} فيها ${meta.ayahs} آية فقط.`);
  }

  const prefs = await getPrefs(chatId);

  const [textData, audioData] = await Promise.all([
    getAyah(surahNumber, ayahNumber, "quran-uthmani"),
    getAyah(surahNumber, ayahNumber, prefs.reciter).catch(() => null),
  ]);

  const body = ayahText(meta, textData) + ayahCaptionFooter(prefs.reciter);
  const extra = { reply_markup: ayahKeyboard(surahNumber, ayahNumber, meta), ...options.extra };

  if (options.messageId) {
    try {
      await editMessageText(chatId, options.messageId, body, extra);
    } catch {
      await sendMessage(chatId, body, extra);
    }
  } else {
    await sendMessage(chatId, body, extra);
  }

  if (audioData?.audio) {
    await sendAudio(chatId, audioData.audio, {
      caption: `سورة ${meta.ar} • الآية ${ayahNumber}`,
      title: `${meta.ar} — ${ayahNumber}`,
      performer: reciterName(prefs.reciter),
    }).catch(() => null);
  } else {
    await sendMessage(chatId, "⚠️ لا تتوفر تلاوة لهذه الآية بهذا القارئ. جرّب قارئًا آخر من /reciters.");
  }
}

async function showTafsir(chatId, surahNumber, ayahNumber) {
  const meta = getSurah(surahNumber);
  if (!meta) return sendMessage(chatId, USAGE);

  const prefs = await getPrefs(chatId);
  const tafsir = TAFSIRS.find((t) => t.id === prefs.tafsir) || TAFSIRS[0];
  const data = await getTafsir(surahNumber, ayahNumber, tafsir.id);

  const parts = chunkText(tafsirText(meta, ayahNumber, tafsir, data));
  for (const part of parts) {
    await sendMessage(chatId, part);
  }
}

async function doSearch(chatId, term) {
  const query = String(term || "").trim();
  if (query.length < 2) {
    return sendMessage(chatId, "أرسل كلمة للبحث عنها، حرفان على الأقل.");
  }

  const { count, matches } = await searchAyahs(query, 5);
  if (!count || !matches.length) {
    return sendMessage(chatId, `لا توجد نتائج لـ«${escapeHtml(query)}». جرّب صيغة أخرى للكلمة.`);
  }

  await sendMessage(chatId, searchResultsText(query, count, matches), {
    reply_markup: searchResultsKeyboard(matches),
  });
}

function parseCommand(text) {
  const match = text.match(/^\/([a-zA-Z_]+)(?:@\w+)?(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  return { name: match[1].toLowerCase(), args: (match[2] || "").trim() };
}

export async function handleMessage(message) {
  const chatId = message.chat.id;
  const text = (message.text || "").trim();
  if (!text) {
    return sendMessage(chatId, "أرسل نصًا أو استخدم الأوامر من /help.", {
      reply_markup: MAIN_KEYBOARD,
    });
  }

  const command = parseCommand(text);
  if (command) {
    await sendChatAction(chatId);
    switch (command.name) {
      case "start":
        return sendMessage(chatId, WELCOME, { reply_markup: MAIN_KEYBOARD });
      case "help":
        return sendMessage(chatId, HELP, { reply_markup: MAIN_KEYBOARD });
      case "about":
        return sendMessage(chatId, aboutText());
      case "ayah": {
        const ref = parseReference(command.args);
        if (!ref) return sendMessage(chatId, USAGE);
        return showAyah(chatId, ref.surah, ref.ayah);
      }
      case "surah": {
        const meta = findSurah(command.args);
        if (!meta) return sendMessage(chatId, "اكتب رقم السورة أو اسمها، مثل: /surah الكهف", {
          reply_markup: surahListKeyboard(1),
        });
        return showAyah(chatId, meta.n, 1);
      }
      case "tafsir": {
        if (!command.args) {
          const prefs = await getPrefs(chatId);
          return sendMessage(chatId, "اختر التفسير الافتراضي:", {
            reply_markup: tafsirsKeyboard(prefs.tafsir),
          });
        }
        const ref = parseReference(command.args);
        if (!ref) return sendMessage(chatId, USAGE);
        return showTafsir(chatId, ref.surah, ref.ayah);
      }
      case "search":
        return doSearch(chatId, command.args);
      case "random":
        return showAtGlobal(chatId, randomAyahNumber());
      case "daily":
        return showAtGlobal(chatId, dailyAyahNumber());
      case "reciters": {
        const prefs = await getPrefs(chatId);
        return sendMessage(chatId, "اختر القارئ:", { reply_markup: recitersKeyboard(prefs.reciter) });
      }
      default:
        return sendMessage(chatId, "أمر غير معروف. راجع /help", { reply_markup: MAIN_KEYBOARD });
    }
  }

  // أزرار لوحة المفاتيح
  switch (text) {
    case "📖 آية اليوم":
      return showAtGlobal(chatId, dailyAyahNumber());
    case "🎲 آية عشوائية":
      return showAtGlobal(chatId, randomAyahNumber());
    case "📚 السور":
      return sendMessage(chatId, "اختر سورة:", { reply_markup: surahListKeyboard(1) });
    case "🔍 بحث":
      return sendMessage(chatId, "أرسل الكلمة التي تريد البحث عنها في المصحف.");
    case "🎧 القرّاء": {
      const prefs = await getPrefs(chatId);
      return sendMessage(chatId, "اختر القارئ:", { reply_markup: recitersKeyboard(prefs.reciter) });
    }
    case "📜 التفسير": {
      const prefs = await getPrefs(chatId);
      return sendMessage(chatId, "اختر التفسير الافتراضي:", {
        reply_markup: tafsirsKeyboard(prefs.tafsir),
      });
    }
    case "ℹ️ مساعدة":
      return sendMessage(chatId, HELP, { reply_markup: MAIN_KEYBOARD });
    default:
      break;
  }

  // نص حر: مرجع آية أو اسم سورة أو بحث
  await sendChatAction(chatId);
  const ref = parseReference(text);
  if (ref) return showAyah(chatId, ref.surah, ref.ayah);

  if (text.length <= 40) {
    const meta = findSurah(text);
    if (meta) return showAyah(chatId, meta.n, 1);
  }

  return doSearch(chatId, text);
}

export async function handleCallback(query) {
  const chatId = query.message?.chat?.id;
  const messageId = query.message?.message_id;
  const data = query.data || "";
  const [action, ...rest] = data.split(":");

  if (!chatId) return answerCallbackQuery(query.id);

  try {
    switch (action) {
      case "go":
        await answerCallbackQuery(query.id);
        return showAyah(chatId, Number(rest[0]), Number(rest[1]), { messageId });

      case "au": {
        await answerCallbackQuery(query.id, { text: "جارٍ إرسال التلاوة…" });
        const prefs = await getPrefs(chatId);
        const audio = await getAyah(Number(rest[0]), Number(rest[1]), prefs.reciter);
        const meta = getSurah(Number(rest[0]));
        if (!audio?.audio) return sendMessage(chatId, "⚠️ التلاوة غير متوفرة لهذا القارئ.");
        return sendAudio(chatId, audio.audio, {
          caption: `سورة ${meta.ar} • الآية ${rest[1]}`,
          title: `${meta.ar} — ${rest[1]}`,
          performer: reciterName(prefs.reciter),
        });
      }

      case "tx":
        await answerCallbackQuery(query.id);
        return showTafsir(chatId, Number(rest[0]), Number(rest[1]));

      case "sp":
        await answerCallbackQuery(query.id);
        return editMessageText(chatId, messageId, "اختر سورة:", {
          reply_markup: surahListKeyboard(Number(rest[0]) || 1),
        });

      case "rc": {
        const id = rest.join(":");
        if (!isValidReciter(id)) return answerCallbackQuery(query.id, { text: "قارئ غير معروف" });
        await setPref(chatId, "reciter", id);
        const prefs = await getPrefs(chatId);
        await answerCallbackQuery(query.id, { text: `تم اختيار ${reciterName(id)}` });
        return editMessageText(chatId, messageId, `القارئ الحالي: <b>${reciterName(id)}</b>`, {
          reply_markup: recitersKeyboard(prefs.reciter),
        });
      }

      case "tf": {
        const id = rest.join(":");
        if (!TAFSIRS.some((t) => t.id === id)) return answerCallbackQuery(query.id);
        await setPref(chatId, "tafsir", id);
        const prefs = await getPrefs(chatId);
        const name = TAFSIRS.find((t) => t.id === id).name;
        await answerCallbackQuery(query.id, { text: `تم اختيار ${name}` });
        return editMessageText(
          chatId,
          messageId,
          `التفسير الحالي: <b>${name}</b>\nأرسل مرجع الآية مثل <code>2:255</code> لعرض تفسيرها.`,
          { reply_markup: tafsirsKeyboard(prefs.tafsir) },
        );
      }

      case "noop":
        return answerCallbackQuery(query.id);

      default:
        return answerCallbackQuery(query.id);
    }
  } catch (error) {
    console.error("callback error:", error);
    return answerCallbackQuery(query.id, { text: "حدث خطأ، حاول مرة أخرى." });
  }
}

export async function handleInline(query) {
  const term = toLatinDigits(query.query || "").trim();
  if (!term) {
    return answerInlineQuery(query.id, [], {
      switch_pm_text: "اكتب رقم آية أو اسم سورة",
      switch_pm_parameter: "inline",
    });
  }

  try {
    const ref = parseReference(term);
    if (ref) {
      const [textData, meta] = [await getAyah(ref.surah, ref.ayah, "quran-uthmani"), getSurah(ref.surah)];
      const verse = `﴿ ${textData.text} ﴾\n\nسورة ${meta.ar} — الآية ${ref.ayah}`;
      return answerInlineQuery(query.id, [
        {
          type: "article",
          id: `v${ref.surah}_${ref.ayah}`,
          title: `${meta.ar} — الآية ${ref.ayah}`,
          description: textData.text.slice(0, 120),
          input_message_content: { message_text: verse },
        },
      ]);
    }

    const { matches } = await searchAyahs(term, 5);
    const results = matches.map((m, index) => ({
      type: "article",
      id: `s${index}_${m.surah.number}_${m.numberInSurah}`,
      title: `${m.surah.name.replace(/^سُورَةُ\s*/, "")} — الآية ${m.numberInSurah}`,
      description: m.text.slice(0, 120),
      input_message_content: {
        message_text: `﴿ ${m.text} ﴾\n\nسورة ${m.surah.name.replace(/^سُورَةُ\s*/, "")} — الآية ${m.numberInSurah}`,
      },
    }));
    return answerInlineQuery(query.id, results);
  } catch (error) {
    console.error("inline error:", error);
    return answerInlineQuery(query.id, []);
  }
}

export async function handleUpdate(update) {
  if (update.message) return handleMessage(update.message);
  if (update.callback_query) return handleCallback(update.callback_query);
  if (update.inline_query) return handleInline(update.inline_query);
  return null;
}

export const ALL_COMMANDS = [
  { command: "ayah", description: "عرض آية: 2:255" },
  { command: "surah", description: "فتح سورة بالاسم أو الرقم" },
  { command: "tafsir", description: "تفسير آية" },
  { command: "search", description: "بحث في المصحف" },
  { command: "random", description: "آية عشوائية" },
  { command: "daily", description: "آية اليوم" },
  { command: "reciters", description: "اختيار القارئ" },
  { command: "help", description: "المساعدة" },
  { command: "about", description: "عن البوت ومصادره" },
];


