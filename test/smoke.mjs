// اختبار تشغيل محلي: يستبدل 'sdk' ببديل ويمرّر تحديثات تيليجرام عبر الراوتر.
import assert from "node:assert/strict";
import { register } from "node:module";

register(new URL("./loader.mjs", import.meta.url));

const { calls } = await import("sdk");
const { routeMessage, routeCallback, routeInline } = await import("../tgcloud/lib/router.js");
const { findSurah, parseReference, globalToRef } = await import("../tgcloud/lib/quran.js");
const { chunkText, normalizeArabic, toLatinDigits } = await import("../tgcloud/lib/text.js");
const { getPrefs, setPref } = await import("../tgcloud/lib/prefs.js");

const chat = { id: 555, type: "private" };
const message = (text) => ({ message_id: 1, chat, text });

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
assert.ok(chunkText("ا".repeat(9000)).length >= 3);

// 2) /start
calls.length = 0;
await routeMessage(message("/start"));
assert.equal(calls.at(-1).method, "sendMessage");
assert.ok(calls.at(-1).params.reply_markup.keyboard.length >= 3);

// 3) آية برقم مع التلاوة
calls.length = 0;
await routeMessage(message("2:255"));
const verse = calls.find((c) => c.method === "sendMessage" && c.params.text.includes("البقرة"));
assert.ok(verse, "لم تُرسل الآية");
assert.ok(verse.params.text.includes("255"));
assert.ok(verse.params.reply_markup.inline_keyboard.length >= 2);
assert.ok(calls.some((c) => c.method === "sendAudio"), "لم تُرسل التلاوة");

// 4) فتح سورة بالاسم
calls.length = 0;
await routeMessage(message("/surah الكهف"));
assert.ok(calls.some((c) => c.params?.text?.includes("سورة الكهف")));

// 5) تفسير
calls.length = 0;
await routeMessage(message("/tafsir 1:1"));
assert.ok(calls.some((c) => c.params?.text?.includes("التفسير الميسر")));

// 6) بحث بنص حر
calls.length = 0;
await routeMessage(message("الصلاة"));
assert.ok(calls.some((c) => c.params?.text?.includes("نتائج البحث")));

// 7) أزرار التنقل
calls.length = 0;
await routeCallback({ id: "cb1", data: "go:2:255", message: { message_id: 9, chat } });
assert.ok(calls.some((c) => c.method === "editMessageText"));

// 8) حفظ القارئ في قاعدة البيانات
await setPref(chat.id, "reciter", "ar.husary");
assert.equal((await getPrefs(chat.id)).reciter, "ar.husary");
await setPref(chat.id, "tafsir", "ar.jalalayn");
const saved = await getPrefs(chat.id);
assert.equal(saved.reciter, "ar.husary");
assert.equal(saved.tafsir, "ar.jalalayn");

// 9) الوضع المضمّن
calls.length = 0;
await routeInline({ id: "iq1", query: "2:255", from: { id: 1 } });
const inline = calls.find((c) => c.method === "answerInlineQuery");
assert.equal(inline.params.results.length, 1);
assert.ok(inline.params.results[0].input_message_content.message_text.includes("البقرة"));

console.log("✅ كل الاختبارات نجحت");
