// اختبار تشغيل سريع: يبدّل fetch بوهمي ويمرّر تحديثات تيليجرام عبر المعالجات.
import assert from "node:assert/strict";

process.env.BOT_TOKEN = "123456:TEST-TOKEN";
process.env.DATA_DIR = "/tmp/gquranai-test-data";

const calls = [];

function fakeTelegram(method, body) {
  calls.push({ method, body });
  return { ok: true, result: { message_id: 100 + calls.length, username: "test_bot" } };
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
    if (isTafsir) return { code: 200, status: "OK", data: { ...base, text: "تفسير تجريبي للآية." } };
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
        ],
      },
    };
  }

  return { code: 404, status: "NOT FOUND" };
}

globalThis.fetch = async (url, init) => {
  const target = String(url);
  const body = init?.body ? JSON.parse(init.body) : {};
  if (target.includes("api.telegram.org")) {
    const method = target.split("/").pop();
    return { ok: true, json: async () => fakeTelegram(method, body) };
  }
  const path = target.replace("https://api.alquran.cloud/v1", "");
  return { ok: true, json: async () => fakeQuran(path) };
};

const { handleUpdate } = await import("../src/handlers.js");
const { findSurah, parseReference, globalToRef } = await import("../src/quran.js");
const { chunkText, normalizeArabic, toLatinDigits } = await import("../src/text.js");

const chat = { id: 555, type: "private" };
const messageUpdate = (text) => ({ update_id: 1, message: { message_id: 1, chat, text } });

// 1) أدوات مساعدة
assert.equal(toLatinDigits("٢:٢٥٥"), "2:255");
assert.equal(normalizeArabic("سُورَةُ البَقَرَةِ"), "سوره البقره");
assert.equal(findSurah("الكهف").n, 18);
assert.equal(findSurah("112").n, 112);
assert.equal(findSurah("Al-Faatiha").n, 1);
assert.equal(parseReference("2:255").ayah, 255);
assert.equal(parseReference("البقرة 255").surah, 2);
assert.equal(parseReference("آية الكرسي").ayah, 255);
assert.equal(parseReference("2:999"), null);
assert.deepEqual(globalToRef(262), { surah: 2, ayah: 255 });
assert.equal(chunkText("ا".repeat(9000)).length >= 3, true);

// 2) /start
calls.length = 0;
await handleUpdate(messageUpdate("/start"));
assert.equal(calls.at(-1).method, "sendMessage");
assert.ok(calls.at(-1).body.reply_markup.keyboard.length >= 3);

// 3) آية برقم
calls.length = 0;
await handleUpdate(messageUpdate("2:255"));
const verse = calls.find((c) => c.method === "sendMessage" && c.body.text.includes("البقرة"));
assert.ok(verse, "لم تُرسل الآية");
assert.ok(verse.body.text.includes("255"));
assert.ok(verse.body.reply_markup.inline_keyboard.length >= 2);
assert.ok(calls.some((c) => c.method === "sendAudio"), "لم تُرسل التلاوة");

// 4) فتح سورة
calls.length = 0;
await handleUpdate(messageUpdate("/surah الكهف"));
assert.ok(calls.some((c) => c.body?.text?.includes("سورة الكهف")));

// 5) تفسير
calls.length = 0;
await handleUpdate(messageUpdate("/tafsir 1:1"));
assert.ok(calls.some((c) => c.body?.text?.includes("التفسير الميسر")));

// 6) بحث
calls.length = 0;
await handleUpdate(messageUpdate("الصلاة"));
assert.ok(calls.some((c) => c.body?.text?.includes("نتائج البحث")));

// 7) أزرار التنقل
calls.length = 0;
await handleUpdate({
  update_id: 2,
  callback_query: {
    id: "cb1",
    data: "go:2:255",
    message: { message_id: 9, chat },
  },
});
assert.ok(calls.some((c) => c.method === "editMessageText"));

// 8) الوضع المضمّن
calls.length = 0;
await handleUpdate({ update_id: 3, inline_query: { id: "iq1", query: "2:255", from: { id: 1 } } });
const inline = calls.find((c) => c.method === "answerInlineQuery");
assert.equal(inline.body.results.length, 1);

console.log("✅ كل الاختبارات نجحت — " + calls.length + " نداء أخير");
