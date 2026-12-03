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
import { findSurahReciter } from "./reciters.js";
import { getPrefs, setPref } from "./prefs.js";
import { removeBookmark, toggleBookmark } from "./bookmarks.js";
import { toLatinDigits, escapeHtml } from "./text.js";
import {
  doSearch,
  renderSearchPage,
  send,
  sendAyahAudio,
  chooseCity,
  chooseLocation,
  chooseMethod,
  markWirdDone,
  sendAdhkarAudio,
  sendPrayerMonth,
  sendAdhkarItem,
  sendAdhkarMenu,
  resumeAdhkar,
  sendBookmarks,
  sendCities,
  sendContinue,
  sendImage,
  setPrayOffset,
  sendMethods,
  requestLocation,
  hideKeyboard,
  sendMenu,
  sendPrayer,
  sendSurahAudioFromList,
  sendSurahPick,
  sendWird,
  sendWirdTimes,
  setWirdTarget,
  setWirdTime,
  sendDaily,
  sendListen,
  sendRandom,
  sendReciters,
  sendSettings,
  sendSurahAudio,
  sendSurahList,
  sendSurahReciters,
  sendTafsirs,
  setupBot,
  showAyah,
  showTafsir,
  threadExtra,
  USAGE,
} from "./actions.js";
import { aboutText, HELP, MAIN_KEYBOARD, WELCOME } from "./views.js";

function parseCommand(text) {
  const match = text.match(/^\/([a-zA-Z_]+)(?:@\w+)?(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  return { name: match[1].toLowerCase(), args: (match[2] || "").trim() };
}

async function handleCommand(chatId, command, options, message) {
  const isGroup = ["group", "supergroup"].includes(message?.chat?.type);

  switch (command.name) {
    case "start": {
      if (command.args.includes("inline")) return send(chatId, HELP, threadExtra(options.threadId));
      const ref = parseReference(command.args);
      if (ref) return showAyah(chatId, ref.surah, ref.ayah, options);
      return send(chatId, WELCOME, { reply_markup: MAIN_KEYBOARD, ...threadExtra(options.threadId) });
    }
    case "help":
      return send(chatId, HELP, {
        ...(isGroup ? {} : { reply_markup: MAIN_KEYBOARD }),
        ...threadExtra(options.threadId),
      });
    case "about":
      return send(chatId, aboutText(), threadExtra(options.threadId));
    case "setup": {
      const done = await setupBot();
      const text = done.length
        ? `✅ تم تحديث ${done.join(" و")} في واجهة تيليجرام.`
        : "⚠️ تعذر تحديث أوامر البوت الآن.";
      return send(chatId, text, threadExtra(options.threadId));
    }
    case "ayah": {
      const ref = parseReference(command.args);
      if (!ref) return send(chatId, USAGE, threadExtra(options.threadId));
      return showAyah(chatId, ref.surah, ref.ayah, options);
    }
    case "surah": {
      const meta = findSurah(command.args);
      if (!meta) {
        return send(chatId, "اكتب رقم السورة أو اسمها، مثل: /surah الكهف", threadExtra(options.threadId));
      }
      return showAyah(chatId, meta.n, 1, options);
    }
    case "tafsir": {
      if (!command.args) return sendTafsirs(chatId, options);
      const ref = parseReference(command.args);
      if (!ref) return send(chatId, USAGE, threadExtra(options.threadId));
      return showTafsir(chatId, ref.surah, ref.ayah, options);
    }
    case "listen":
      return sendListen(chatId, options);
    case "search":
      return doSearch(chatId, command.args, options);
    case "random":
      return sendRandom(chatId, options);
    case "daily":
      return sendDaily(chatId, options);
    case "reciters":
      return sendReciters(chatId, options);
    case "prayer": {
      // /prayer month يعرض تقويم الشهر
      if (/^(month|شهر|الشهر)$/i.test(String(command.args || "").trim())) {
        return sendPrayerMonth(chatId, "", options);
      }
      return sendPrayer(chatId, options);
    }
    case "adhkar":
      return sendAdhkarMenu(chatId, options);
    case "menu":
      return sendMenu(chatId, options);
    case "keyboard":
      return sendMenu(chatId, options);
    case "image": {
      const ref = parseReference(command.args);
      if (!ref) return send(chatId, "اكتب: /image 2:255", threadExtra(options.threadId));
      return sendImage(chatId, ref.surah, ref.ayah, options);
    }
    case "wird": {
      const time = command.args.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
      if (time) return setWirdTime(chatId, `${time[1].padStart(2, "0")}:${time[2]}`, options);
      return sendWird(chatId, options);
    }
    case "settings":
      return sendSettings(chatId, options);
    case "continue":
      return sendContinue(chatId, options);
    case "bookmarks":
      return sendBookmarks(chatId, options);
    case "save": {
      const prefs = await getPrefs(chatId);
      if (!prefs.lastSurah) {
        return send(chatId, "افتح آية أولًا ثم اضغط 🔖 حفظ.", threadExtra(options.threadId));
      }
      const added = await toggleBookmark(chatId, prefs.lastSurah, prefs.lastAyah);
      const name = getSurah(prefs.lastSurah)?.ar || prefs.lastSurah;
      return send(
        chatId,
        added ? `✅ حُفظت ${name} — الآية ${prefs.lastAyah}.` : `🗑 أُزيلت ${name} — الآية ${prefs.lastAyah}.`,
        threadExtra(options.threadId),
      );
    }
    default:
      return send(chatId, "أمر غير معروف. راجع /help", {
        ...(isGroup ? {} : { reply_markup: MAIN_KEYBOARD }),
        ...threadExtra(options.threadId),
      });
  }
}

async function handleButton(chatId, text, options) {
  switch (text) {
    case "📖 آية اليوم":
      return sendDaily(chatId, options);
    case "🎲 آية عشوائية":
      return sendRandom(chatId, options);
    case "📚 السور":
      return sendSurahList(chatId, 1, options);
    case "🔍 بحث":
      return send(chatId, "أرسل الكلمة التي تريد البحث عنها في المصحف.", threadExtra(options.threadId));
    case "🎧 الاستماع":
      return sendListen(chatId, options);
    case "🕌 المواقيت":
      return sendPrayer(chatId, options);
    case "📿 الأذكار":
      return sendAdhkarMenu(chatId, options);
    case "🌙 وردي اليومي":
      return sendWird(chatId, options);
    case "⚙️ الإعدادات":
      return sendSettings(chatId, options);
    case "🔖 محفوظاتي":
      return sendBookmarks(chatId, options);
    case "⏯ متابعة القراءة":
      return sendContinue(chatId, options);
    case "ℹ️ مساعدة":
      return send(chatId, HELP, {
        reply_markup: MAIN_KEYBOARD,
        ...threadExtra(options.threadId),
      });
    default:
      return null;
  }
}

/** يوجّه رسالة نصية واردة. */
export async function routeMessage(message) {
  const chatId = message?.chat?.id;
  if (!chatId) return null;

  const options = { threadId: message.message_thread_id };

  try {
    if (Array.isArray(message.new_chat_members) && message.new_chat_members.length) {
      const isSelf = message.new_chat_members.some((member) => member.is_bot);
      if (isSelf) {
        return send(
          chatId,
          "أهلًا بك. اكتب <code>2:255</code> لعرض آية، أو <code>الكهف</code> لفتح سورة، أو /help للمساعدة.",
          threadExtra(options.threadId),
        );
      }
    }

    if (message.location?.latitude && message.location?.longitude) {
      return chooseLocation(chatId, message.location.latitude, message.location.longitude, options);
    }

    const text = (message.text || "").trim();
    if (!text) {
      return send(chatId, "أرسل نصًا أو استخدم الأوامر من /help.", {
        ...(message.chat?.type === "private" ? { reply_markup: MAIN_KEYBOARD } : {}),
        ...threadExtra(options.threadId),
      });
    }

    const command = parseCommand(text);
    if (command) return await handleCommand(chatId, command, options, message);

    const button = await handleButton(chatId, text, options);
    if (button) return button;

    const ref = parseReference(text);
    if (ref) return showAyah(chatId, ref.surah, ref.ayah, options);

    if (text.length <= 40) {
      const meta = findSurah(text);
      if (meta) return showAyah(chatId, meta.n, 1, options);
    }

    return doSearch(chatId, text, options);
  } catch (error) {
    console.error("message error:", error.message);
    return send(chatId, "⚠️ حدث خطأ مؤقت. حاول مرة أخرى.", threadExtra(options.threadId)).catch(() => null);
  }
}

/** يوجّه ضغطات الأزرار المضمّنة. */
export async function routeCallback(query) {
  const data = query?.data || "";
  const [action, ...rest] = data.split(":");
  const chatId = query.message?.chat?.id;
  const messageId = query.message?.message_id;
  const options = { messageId, threadId: query.message?.message_thread_id };

  const answer = (text) =>
    api
      .answerCallbackQuery({ callback_query_id: query.id, ...(text ? { text } : {}) })
      .catch(() => null);

  if (!chatId) return answer();

  try {
    switch (action) {
      case "go": {
        await answer();
        return showAyah(chatId, Number(rest[0]), Number(rest[1]), options);
      }

      case "au": {
        await answer("جارٍ إرسال التلاوة…");
        return sendAyahAudio(chatId, Number(rest[0]), Number(rest[1]), options);
      }

      case "sa": {
        await answer("جارٍ إرسال السورة…");
        return sendSurahAudio(chatId, Number(rest[0]), options);
      }

      case "tx": {
        await answer();
        return showTafsir(chatId, Number(rest[0]), Number(rest[1]), options);
      }

      case "bs": {
        const surah = Number(rest[0]);
        const ayah = Number(rest[1]);
        const added = await toggleBookmark(chatId, surah, ayah);
        await answer(added ? "✅ حُفظت الآية" : "🗑 أُزيلت من المحفوظات");
        return showAyah(chatId, surah, ayah, options);
      }

      case "bd": {
        await removeBookmark(chatId, Number(rest[0]), Number(rest[1]));
        await answer("🗑 حُذفت");
        return sendBookmarks(chatId, options);
      }

      case "sp": {
        await answer();
        if (rest[1] === "sg") return sendSurahPick(chatId, Number(rest[0]) || 1, options);
        return sendSurahList(chatId, Number(rest[0]) || 1, options);
      }

      case "rc": {
        const id = rest.join(":");
        if (!isValidReciter(id)) return answer("قارئ غير معروف");
        await setPref(chatId, "reciter", id);
        await answer(`تم اختيار ${reciterName(id)}`);
        return sendReciters(chatId, options);
      }

      case "ls": {
        const id = Number(rest[0]);
        const reciter = findSurahReciter(id);
        await setPref(chatId, "surahReciter", reciter.id);
        await answer(`تم اختيار ${reciter.name}`);
        return sendSurahReciters(chatId, 1, options);
      }

      case "lr": {
        await answer();
        return sendSurahReciters(chatId, Number(rest[0]) || 1, options);
      }

      case "tf": {
        const id = rest.join(":");
        const tafsir = TAFSIRS.find((t) => t.id === id);
        if (!tafsir) return answer();
        await setPref(chatId, "tafsir", id);
        await answer(`تم اختيار ${tafsir.name}`);
        return sendSettings(chatId, options);
      }

      case "sr": {
        await answer();
        const prefs = await getPrefs(chatId);
        const page = prefs.searchPage + (rest[0] === "n" ? 1 : -1);
        return renderSearchPage(chatId, page, options);
      }

      case "st": {
        await answer();
        switch (rest[0]) {
          case "r":
            return sendReciters(chatId, options);
          case "s":
            return sendSurahReciters(chatId, 1, options);
          case "t":
            return sendTafsirs(chatId, options);
          case "b":
            return sendBookmarks(chatId, options);
          case "c":
            return sendContinue(chatId, options);
          default:
            return sendSettings(chatId, options);
        }
      }


      case "im": {
        await answer("جارٍ إرسال الصورة…");
        return sendImage(chatId, Number(rest[0]), Number(rest[1]), options);
      }

      case "sg": {
        await answer("جارٍ إرسال السورة…");
        return sendSurahAudioFromList(chatId, Number(rest[0]), options);
      }

      case "sl": {
        await answer();
        return sendSurahPick(chatId, 1, options);
      }

      case "pr": {
        await answer();
        return sendPrayer(chatId, options);
      }

      case "pc": {
        await answer();
        return sendCities(chatId, Number(rest[0]) || 1, options);
      }

      case "pcs": {
        await answer("جارٍ جلب المواقيت…");
        return chooseCity(chatId, rest.join(":"), options);
      }

      case "ploc": {
        await answer();
        return requestLocation(chatId, options);
      }

      case "pm": {
        await answer();
        return sendMethods(chatId, options);
      }

      case "pms": {
        await answer("تم تحديث طريقة الحساب");
        return chooseMethod(chatId, Number(rest[0]), options);
      }

      case "poff": {
        await answer("تم");
        return setPrayOffset(chatId, Number(rest[0]), options);
      }

      case "menu": {
        await answer();
        return sendMenu(chatId, options);
      }

      case "hide": {
        await answer("أخفيت الأزرار");
        return hideKeyboard(chatId, options);
      }

      case "pnotif": {
        const prefs = await getPrefs(chatId);
        await setPref(chatId, "prayNotif", prefs.prayNotif ? 0 : 1);
        await answer(prefs.prayNotif ? "أُوقف التذكير" : "فُعّل تذكير الأذان");
        return sendPrayer(chatId, options);
      }

      case "znotif": {
        const prefs = await getPrefs(chatId);
        await setPref(chatId, "adhkarNotif", prefs.adhkarNotif ? 0 : 1);
        await answer(prefs.adhkarNotif ? "أُوقف تذكير الأذكار" : "فُعّل تذكير الأذكار");
        return sendSettings(chatId, options);
      }

      case "zg": {
        await answer();
        return sendAdhkarItem(chatId, rest.join(":"), 0, undefined, options);
      }

      case "zk": {
        const left = Number(rest[2]);
        await answer(left === 0 ? "✅ تم، ننتقل للذكر التالي" : " ");
        return sendAdhkarItem(chatId, rest[0], Number(rest[1]), left, options);
      }

      case "pmon": {
        await answer();
        return sendPrayerMonth(chatId, rest[0] || "", options);
      }

      case "za": {
        await answer();
        return sendAdhkarAudio(chatId, rest[0], Number(rest[1]), options);
      }

      case "zc": {
        await answer("نكمل من حيث توقفت");
        return resumeAdhkar(chatId, options);
      }

      case "zh": {
        await answer();
        return sendAdhkarMenu(chatId, options);
      }

      case "wd": {
        await answer();
        return sendWird(chatId, options);
      }

      case "wdc": {
        await answer("سُجّل ورد اليوم");
        return markWirdDone(chatId, options);
      }

      case "wdt": {
        await answer();
        return setWirdTarget(chatId, rest[0], options);
      }

      case "wdn": {
        await answer();
        return sendWirdTimes(chatId, options);
      }

      case "wds": {
        await answer("تم");
        return setWirdTime(chatId, rest.join(":"), options);
      }

      default:
        return answer();
    }
  } catch (error) {
    console.error("callback error:", error.message);
    await answer();
    return send(chatId, "⚠️ حدث خطأ مؤقت.", threadExtra(options.threadId)).catch(() => null);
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
              parse_mode: "HTML",
              message_text: `﴿ ${escapeHtml(textData.text)} ﴾\n\n<b>سورة ${meta.ar} — الآية ${ref.ayah}</b>`,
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
          parse_mode: "HTML",
          message_text: `﴿ ${escapeHtml(m.text)} ﴾\n\n<b>سورة ${name} — الآية ${m.numberInSurah}</b>`,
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
