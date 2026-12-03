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

function fakeHisn(path) {
  if (path === "/api/ar/husn_ar.json") {
    const items = [
      { ID: 27, TITLE: "أذكار الصباح" },
      { ID: 28, TITLE: "أذكار المساء" },
    ];
    const body = { "العربية": items, ARABIC_TEXT: items };
    return { ok: true, status: 200, text: async () => "\uFEFF" + JSON.stringify(body) };
  }
  const idMatch = path.match(/^\/api\/ar\/(\d+)\.json$/);
  if (idMatch) {
    const body = {
      "باب تجريبي": [
        { ID: 1, ARABIC_TEXT: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ", REPEAT: 1, AUDIO: "https://www.hisnmuslim.com/audio/ar/99.mp3" },
        { ID: 2, ARABIC_TEXT: "اللَّهُمَّ بِكَ أَصْبَحْنَا", REPEAT: 3, AUDIO: "" },
      ],
    };
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  }
  return { ok: false, status: 404, text: async () => "not found" };
}

function fakeDailyAdhkar(url) {
  const chapter = Number(new URL(url).searchParams.get("chapter_id"));
  const morning = [
    { id: 1, zekr: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ", count: "1", category: "أذكار الصباح" },
    { id: 2, zekr: "اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا", count: "3", category: "أذكار الصباح" },
    { id: 3, zekr: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", count: "100", category: "أذكار الصباح" },
  ];
  const evening = [
    { id: 11, zekr: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ", count: "1", category: "أذكار المساء" },
    { id: 12, zekr: "اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا", count: "4", category: "أذكار المساء" },
    { id: 13, zekr: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ", count: "3", category: "أذكار المساء" },
  ];
  const body = { items: chapter === 2 ? evening : morning, pagination: { total: 3 } };
  return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
}

function baghdadClock() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Baghdad",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

function fakePrayer(url) {
  if (url.includes("/calendar")) {
    const days = Array.from({ length: 30 }, (_, i) => ({
      timings: {
        Fajr: "05:20 (+03)",
        Sunrise: "06:48 (+03)",
        Dhuhr: "11:51 (+03)",
        Asr: "14:36 (+03)",
        Maghrib: "16:55 (+03)",
        Isha: "18:17 (+03)",
      },
      date: {
        readable: `${String(i + 1).padStart(2, "0")} Dec 2026`,
        gregorian: { day: String(i + 1).padStart(2, "0"), month: { number: 12 }, year: "2026", weekday: { en: "Tuesday" } },
        hijri: { day: String(i + 1), weekday: { ar: "الثلاثاء" } },
      },
    }));
    const body = { code: 200, status: "OK", data: days };
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  }

  const timings = {
    Fajr: baghdadClock(),
    Sunrise: "05:35",
    Dhuhr: "12:05",
    Asr: "15:30",
    Maghrib: "18:34",
    Isha: "20:02",
    Imsak: "04:02",
    Midnight: "23:40",
    Firstthird: "21:50",
    Lastthird: "01:30",
  };
  const body = {
    code: 200,
    status: "OK",
    data: {
      timings,
      meta: { timezone: "Asia/Baghdad", method: { id: 3, name: "Muslim World League" } },
      date: { readable: "03 Dec 2026", hijri: { date: "23-06-1448", day: "23", month: { ar: "جمادى الآخرة" }, year: "1448" } },
    },
  };
  return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
}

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

  const surahMatch = path.match(/^\/surah\/(\d+)\/([\w.-]+)$/);
  if (surahMatch) {
    const [, surah, edition] = surahMatch;
    const ayahs = [1, 2, 3].map((n) => ({
      number: 1000 + n,
      numberInSurah: n,
      text: `آية ${n} من السورة ${surah}`,
      surah: { number: Number(surah) },
    }));
    const body = {
      code: 200,
      status: "OK",
      data: { number: Number(surah), ayahs, edition: { identifier: edition } },
    };
    return body;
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
  if (target.includes("hisnmuslim.com")) {
    return fakeHisn(target.replace("https://www.hisnmuslim.com", ""));
  }
  if (target.includes("anaalmuslim.com")) {
    return fakeDailyAdhkar(target);
  }
  if (target.includes("api.aladhan.com")) {
    return fakePrayer(target);
  }
  if (target.includes("png.quran.ws")) {
    if (init?.method === "HEAD") {
      return { ok: true, status: 200, headers: { get: () => "130000" } };
    }
    const size = 130000;
    return {
      ok: true,
      status: 200,
      body: (async function* () {
        yield new Uint8Array(size);
      })(),
    };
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

export const InputFile = class {
  constructor(bytes, name, options = {}) {
    this.bytes = bytes;
    this.name = name;
    this.type = options.type;
    this.__kind = "inputFile";
  }
};
export const EndpointError = class extends Error {};
export const FormData = globalThis.FormData;
export const console = globalThis.console;
