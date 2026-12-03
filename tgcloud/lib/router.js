import { api } from "sdk";
import { getSurah } from "./surahs.js";
import {
  findSurah,
  getAyah,
  isValidReciter,
  parseReference,
  reciterName,
  searchAyahs,
  TAFSIRS,
} from "./quran.js";
import { getPrefs, setPref } from "./prefs.js";
import { toLatinDigits } from "./text.js";
import {
  doSearch,
  send,
  sendAyahAudio,
  sendDaily,
  sendRandom,
  sendReciters,
  sendSurahList,
  sendTafsirs,
  showAyah,
  showTafsir,
  USAGE,
} from "./actions.js";
import { aboutText, HELP, MAIN_KEYBOARD, tafsirsKeyboard, WELCOME } from "./views.js";

async function editOrSend(chatId, messageId, text, extra = {}) {
  if (messageId) {
    try {
      return await api.editMessageText({
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: "HTML",
        ...extra,
      });
    } catch {
      // الرسالة قديمة أو غير قابلة للتعديل، نرسل واحدة جديدة.
    }
  }
  return send(chatId, text, extra);
}

function parseCommand(text) {
  const match = text.match(/^\/([a-zA-Z_]+)(?:@\w+)?(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  return { name: match[1].toLowerCase(), args: (match[2] || "").trim() };
}

async function handleCommand(chatId, command) {
  switch (command.name) {
    case "start":
      return send(chatId, WELCOME, { reply_markup: MAIN_KEYBOARD });
    case "help":
      return send(chatId, HELP, { reply_markup: MAIN_KEYBOARD });
    case "about":
      return send(chatId, aboutText());
    case "ayah": {
      const ref = parseReference(command.args);
      if (!ref) return send(chatId, USAGE);
      return showAyah(chatId, ref.surah, ref.ayah);
    }
    case "surah": {
      const meta = findSurah(command.args);
      if (!meta) {
        return send(chatId, "اكتب رقم السورة أو اسمها، مثل: /surah الكهف", {
          reply_markup: MAIN_KEYBOARD,
        });
      }
      return showAyah(chatId, meta.n, 1);
    }
    case "tafsir": {
      if (!command.args) return sendTafsirs(chatId);
      const ref = parseReference(command.args);
      if (!ref) return send(chatId, USAGE);
      return showTafsir(chatId, ref.surah, ref.ayah);
    }
    case "search":
      return doSearch(chatId, command.args);
    case "random":
      return sendRandom(chatId);
    case "daily":
      return sendDaily(chatId);
    case "reciters":
      return sendReciters(chatId);
    default:
      return send(chatId, "أمر غير معروف. راجع /help", { reply_markup: MAIN_KEYBOARD });
  }
}

async function handleButton(chatId, text) {
  switch (text) {
    case "📖 آية اليوم":
      return sendDaily(chatId);
    case "🎲 آية عشوائية":
      return sendRandom(chatId);
    case "📚 السور":
      return sendSurahList(chatId);
    case "🔍 بحث":
      return send(chatId, "أرسل الكلمة التي تريد البحث عنها في المصحف.");
    case "🎧 القرّاء":
      return sendReciters(chatId);
    case "📜 التفسير":
      return sendTafsirs(chatId);
    case "ℹ️ مساعدة":
      return send(chatId, HELP, { reply_markup: MAIN_KEYBOARD });
    default:
      return null;
  }
}

/** يوجّه رسالة نصية واردة. */
export async function routeMessage(message) {
  const chatId = message?.chat?.id;
  if (!chatId) return null;

  const text = (message.text || "").trim();
  if (!text) {
    return send(chatId, "أرسل نصًا أو استخدم الأوامر من /help.", { reply_markup: MAIN_KEYBOARD });
  }

  const command = parseCommand(text);
  if (command) return handleCommand(chatId, command);

  const button = await handleButton(chatId, text);
  if (button) return button;

  const ref = parseReference(text);
  if (ref) return showAyah(chatId, ref.surah, ref.ayah);

  if (text.length <= 40) {
    const meta = findSurah(text);
    if (meta) return showAyah(chatId, meta.n, 1);
  }

  return doSearch(chatId, text);
}

/** يوجّه ضغطات الأزرار المضمّنة. */
export async function routeCallback(query) {
  const data = query?.data || "";
  const [action, ...rest] = data.split(":");
  const chatId = query.message?.chat?.id;
  const messageId = query.message?.message_id;

  const answer = (text) =>
    api
      .answerCallbackQuery({ callback_query_id: query.id, ...(text ? { text } : {}) })
      .catch(() => null);

  if (!chatId) return answer();

  switch (action) {
    case "go": {
      await answer();
      return showAyah(chatId, Number(rest[0]), Number(rest[1]), { messageId });
    }

    case "au": {
      await answer("جارٍ إرسال التلاوة…");
      const surahNumber = Number(rest[0]);
      const ayahNumber = Number(rest[1]);
      const meta = getSurah(surahNumber);
      const prefs = await getPrefs(chatId);
      const audio = await getAyah(surahNumber, ayahNumber, prefs.reciter);
      if (!audio?.audio) return send(chatId, "⚠️ التلاوة غير متوفرة لهذا القارئ.");
      return sendAyahAudio(chatId, meta, ayahNumber, audio.audio, prefs.reciter);
    }

    case "tx": {
      await answer();
      return showTafsir(chatId, Number(rest[0]), Number(rest[1]));
    }

    case "sp": {
      await answer();
      return sendSurahList(chatId, Number(rest[0]) || 1, messageId);
    }

    case "rc": {
      const id = rest.join(":");
      if (!isValidReciter(id)) return answer("قارئ غير معروف");
      await setPref(chatId, "reciter", id);
      await answer(`تم اختيار ${reciterName(id)}`);
      return sendReciters(chatId, messageId);
    }

    case "tf": {
      const id = rest.join(":");
      const tafsir = TAFSIRS.find((t) => t.id === id);
      if (!tafsir) return answer();
      await setPref(chatId, "tafsir", id);
      await answer(`تم اختيار ${tafsir.name}`);
      return editOrSend(
        chatId,
        messageId,
        `التفسير الحالي: <b>${tafsir.name}</b>\nأرسل مرجع الآية مثل <code>2:255</code>.`,
        { reply_markup: tafsirsKeyboard(id) },
      );
    }

    default:
      return answer();
  }
}

/** يوجّه استعلامات الوضع المضمّن. */
export async function routeInline(query) {
  const term = toLatinDigits(query?.query || "").trim();

  if (!term) {
    return api
      .answerInlineQuery({
        inline_query_id: query.id,
        results: [],
        switch_pm_text: "اكتب رقم آية أو اسم سورة",
        switch_pm_parameter: "inline",
      })
      .catch(() => null);
  }

  try {
    const ref = parseReference(term);
    if (ref) {
      const textData = await getAyah(ref.surah, ref.ayah, "quran-uthmani");
      const meta = getSurah(ref.surah);
      return api.answerInlineQuery({
        inline_query_id: query.id,
        cache_time: 300,
        results: [
          {
            type: "article",
            id: `v${ref.surah}_${ref.ayah}`,
            title: `${meta.ar} — الآية ${ref.ayah}`,
            description: textData.text.slice(0, 120),
            input_message_content: {
              message_text: `﴿ ${textData.text} ﴾\n\nسورة ${meta.ar} — الآية ${ref.ayah}`,
            },
          },
        ],
      });
    }

    const { matches } = await searchAyahs(term, 5);
    const results = matches.map((m, index) => {
      const name = m.surah.name.replace(/^سُورَةُ\s*/, "");
      return {
        type: "article",
        id: `s${index}_${m.surah.number}_${m.numberInSurah}`,
        title: `${name} — الآية ${m.numberInSurah}`,
        description: m.text.slice(0, 120),
        input_message_content: {
          message_text: `﴿ ${m.text} ﴾\n\nسورة ${name} — الآية ${m.numberInSurah}`,
        },
      };
    });

    return api.answerInlineQuery({
      inline_query_id: query.id,
      cache_time: 300,
      results,
    });
  } catch (error) {
    console.error("inline error:", error.message);
    return api.answerInlineQuery({ inline_query_id: query.id, results: [] }).catch(() => null);
  }
}

