// بديل محلي لوحدة 'sdk' أثناء الاختبار. يحاكي api و fetch وقاعدة البيانات.

export { db } from "./sdk-db.js";

/** كل نداءات Bot API المسجلة أثناء الاختبار. */
export const calls = [];

function fakeBotApi(method, params) {
  calls.push({ method, params });

  if (method === "sendMessage" || method === "editMessageText") {
    return { message_id: 100 + calls.length, chat: { id: params.chat_id }, text: params.text };
  }
  if (method === "sendAudio") {
    return { message_id: 100 + calls.length, audio: { file_id: "test" } };
  }
  if (method === "getMe") return { username: "test_bot" };
  return true;
}

export class BotApiError extends Error {
  constructor(message, method, code) {
    super(message);
    this.method = method;
    this.code = code;
  }
}

export const api = new Proxy(
  {},
  {
    get: (_target, method) =>
      async (params = {}) => {
        if (method === "editMessageText" && !params.text) {
          throw new BotApiError("bad request", method, 400);
        }
        return fakeBotApi(String(method), params);
      },
  },
);

function fakeQuran(path) {
  const ayahMatch = path.match(/^\/ayah\/(\d+):(\d+)\/([\w.-]+)$/);
  if (ayahMatch) {
    const [, surah, ayah, edition] = ayahMatch;
    const isTafsir = ["ar.muyassar", "ar.jalalayn", "ar.qurtubi", "ar.waseet"].includes(edition);
    const base = {
      number: 262,
      numberInSurah: Number(ayah),
      juz: 3,
      page: 42,
      surah: { number: Number(surah) },
    };
    if (isTafsir) {
      return { code: 200, status: "OK", data: { ...base, text: "تفسير تجريبي للآية." } };
    }
    return {
      code: 200,
      status: "OK",
      data: {
        ...base,
        text: "اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ",
        audio: `https://cdn.islamic.network/quran/audio/128/${edition}/262.mp3`,
      },
    };
  }

  if (path.startsWith("/search/")) {
    return {
      code: 200,
      status: "OK",
      data: {
        count: 62,
        matches: [
          {
            number: 10,
            text: "الَّذِينَ يُؤْمِنُونَ بِالْغَيْبِ وَيُقِيمُونَ الصَّلَاةَ",
            surah: { number: 2, name: "سُورَةُ البَقَرَةِ" },
            numberInSurah: 3,
          },
          { number: 11, text: "وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ", surah: { number: 2, name: "سُورَةُ البَقَرَةِ" }, numberInSurah: 43 },
          { number: 12, text: "حَافِظُوا عَلَى الصَّلَوَاتِ", surah: { number: 2, name: "سُورَةُ البَقَرَةِ" }, numberInSurah: 238 },
          { number: 13, text: "إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا", surah: { number: 4, name: "سُورَةُ النِّسَاءِ" }, numberInSurah: 103 },
          { number: 14, text: "وَأَقِمِ الصَّلَاةَ طَرَفَيِ النَّهَارِ", surah: { number: 11, name: "سُورَةُ هُودٍ" }, numberInSurah: 114 },
          { number: 15, text: "إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ", surah: { number: 29, name: "سُورَةُ العَنكَبُوتِ" }, numberInSurah: 45 },
          { number: 16, text: "وَأَقِمِ الصَّلَاةَ لِذِكْرِي", surah: { number: 20, name: "سُورَةُ طه" }, numberInSurah: 14 },
        ],
      },
    };
  }

  return { code: 404, status: "NOT FOUND" };
}

const AUDIO_SIZES = { "002": 115 * 1024 * 1024, "036": 15 * 1024 * 1024 };

export async function fetch(url, init = {}) {
  const target = String(url);

  if (target.includes("cdn.mp3quran.net")) {
    const file = target.split("/").pop().replace(".mp3", "");
    const size = AUDIO_SIZES[file] || 800 * 1024;
    const headers = { get: (name) => (String(name).toLowerCase() === "content-length" ? String(size) : null) };
    if (init?.method === "HEAD") return { ok: true, status: 200, headers };
    return { ok: true, status: 200, headers, arrayBuffer: async () => new Uint8Array(size).buffer };
  }
  if (target.includes("api.telegram.org")) {
    return { ok: true, status: 200, json: async () => ({ ok: true, result: true }) };
  }

  const path = target.replace("https://api.alquran.cloud/v1", "");
  const body = fakeQuran(path);
  return {
    ok: body.code === 200,
    status: body.code,
    statusText: body.status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

export const InputFile = class {};
export const EndpointError = class extends Error {};
export const FormData = globalThis.FormData;
export const console = globalThis.console;
