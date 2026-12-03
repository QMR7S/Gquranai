// اختبار تشغيل محلي: يستبدل 'sdk' ببديل ويمرّر تحديثات تيليجرام عبر الراوتر.
import assert from "node:assert/strict";
import { register } from "node:module";

register(new URL("./loader.mjs", import.meta.url));

const { calls } = await import("sdk");
const { routeMessage, routeCallback, routeInline } = await import("../tgcloud/lib/router.js");
const { findSurah, parseReference, globalToRef } = await import("../tgcloud/lib/quran.js");
const { chunkText, normalizeArabic, toLatinDigits } = await import("../tgcloud/lib/text.js");
const { getPrefs, setPref } = await import("../tgcloud/lib/prefs.js");
const { listBookmarks } = await import("../tgcloud/lib/bookmarks.js");
const { findSurahReciter, hasSurah, surahAudioUrl } = await import("../tgcloud/lib/reciters.js");

const chat = { id: 555, type: "private" };
const message = (text, extra = {}) => ({ message_id: 1, chat, text, ...extra });
const texts = () => calls.map((c) => c.params?.text || "").join("\n");
const lastSent = () => [...calls].reverse().find((c) => c.params?.chat_id);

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

// 2) قرّاء السور الكاملة
const sobhi = findSurahReciter(253);
assert.equal(sobhi.name, "إسلام صبحي");
assert.equal(surahAudioUrl(sobhi, 36), "https://cdn.mp3quran.net/audio/islam-sobhi/r1/036.mp3");
assert.equal(surahAudioUrl(sobhi, 2), "https://cdn.mp3quran.net/audio/islam-sobhi/r1/002.mp3");
assert.equal(surahAudioUrl(sobhi, 100), "https://cdn.mp3quran.net/audio/islam-sobhi/r1/100.mp3");
assert.equal(hasSurah(sobhi, 36), true);
assert.equal(hasSurah(sobhi, 37), false);
assert.equal(hasSurah(findSurahReciter(92), 37), true);

// 3) /start
calls.length = 0;
await routeMessage(message("/start"));
assert.equal(calls.at(-1).method, "sendMessage");
assert.ok(calls.at(-1).params.reply_markup.keyboard.length >= 5);

// 4) عرض آية مع أزرار الاستماع والحفظ (بلا إرسال صوت تلقائي)
calls.length = 0;
await routeMessage(message("2:255"));
const verse = calls.find((c) => c.method === "sendMessage" && c.params.text.includes("البقرة"));
assert.ok(verse, "لم تُرسل الآية");
const buttons = verse.params.reply_markup.inline_keyboard.flat();
assert.ok(buttons.some((b) => b.callback_data === "au:2:255"));
assert.ok(buttons.some((b) => b.callback_data === "bs:2:255"));
assert.ok(buttons.some((b) => b.callback_data === "sa:2"));
assert.ok(buttons.some((b) => b.copy_text || b.switch_inline_query), "لا زر نسخ/مشاركة");
assert.equal(calls.filter((c) => c.method === "sendAudio").length, 0);

// 5) زر الاستماع لآية
calls.length = 0;
await routeCallback({ id: "cb-au", data: "au:2:255", message: { message_id: 9, chat } });
assert.ok(calls.some((c) => c.method === "sendAudio"), "لم يُرسل صوت الآية");

// 6) السورة كاملة — ملف صغير يُرسل صوتيًا
calls.length = 0;
await routeCallback({ id: "cb-sa1", data: "sa:112", message: { message_id: 9, chat } });
const smallAudio = calls.find((c) => c.method === "sendAudio");
assert.ok(smallAudio, "لم تُرسل سورة صغيرة");
assert.ok(smallAudio.params.audio.includes("islam-sobhi/r1/112.mp3"));
assert.equal(smallAudio.params.performer, "إسلام صبحي");

// 7) السورة كاملة — ملف كبير يُرسل رابطًا
calls.length = 0;
await routeCallback({ id: "cb-sa2", data: "sa:2", message: { message_id: 9, chat } });
assert.equal(calls.filter((c) => c.method === "sendAudio").length, 0);
const big = calls.find((c) => c.method === "sendMessage");
assert.ok(big.params.reply_markup.inline_keyboard[0][0].url.includes("islam-sobhi/r1/002.mp3"));
assert.ok(big.params.text.includes("20"));

// 8) سورة غير مسجّلة للقارئ
calls.length = 0;
await routeCallback({ id: "cb-sa3", data: "sa:37", message: { message_id: 9, chat } });
assert.ok(texts().includes("لم يسجّل"), "لا تنبيه للسورة غير المتاحة");

// 9) /listen و /settings
calls.length = 0;
await routeMessage(message("/listen"));
assert.ok(texts().includes("الاستماع"));
calls.length = 0;
await routeMessage(message("/settings"));
assert.ok(texts().includes("الإعدادات"));

// 10) تغيير قارئ السورة
calls.length = 0;
await routeCallback({ id: "cb-ls", data: "ls:92", message: { message_id: 9, chat } });
assert.equal((await getPrefs(chat.id)).surahReciter, 92);

// 11) المحفوظات: إضافة ثم حذف
calls.length = 0;
await routeCallback({ id: "cb-bs", data: "bs:2:255", message: { message_id: 9, chat } });
assert.equal((await listBookmarks(chat.id)).length, 1);
calls.length = 0;
await routeMessage(message("/bookmarks"));
assert.ok(texts().includes("البقرة"));
await routeCallback({ id: "cb-bs2", data: "bs:2:255", message: { message_id: 9, chat } });
assert.equal((await listBookmarks(chat.id)).length, 0);

// 12) متابعة القراءة
calls.length = 0;
await routeMessage(message("/continue"));
assert.ok(texts().includes("سورة البقرة"), "لم تُعرض آخر آية");

// 13) تصفّح نتائج البحث
calls.length = 0;
await routeMessage(message("/search الصلاة"));
assert.ok(texts().includes("نتائج البحث"));
assert.ok(calls.some((c) => JSON.stringify(c.params?.reply_markup || {}).includes('"sr:n"')));
calls.length = 0;
await routeCallback({ id: "cb-sr", data: "sr:n", message: { message_id: 9, chat } });
assert.ok(texts().includes("صفحة 2"));
assert.equal((await getPrefs(chat.id)).searchPage, 2);
calls.length = 0;
await routeCallback({ id: "cb-sr2", data: "sr:p", message: { message_id: 9, chat } });
assert.ok(texts().includes("صفحة 1"));

// 14) دعم مواضيع المجموعات
calls.length = 0;
await routeMessage(message("1:1", { message_thread_id: 77 }));
assert.ok(calls.some((c) => c.params?.message_thread_id === 77), "لم يُمرَّر معرّف الموضوع");

// 15) الأوامر الأخرى
calls.length = 0;
await routeMessage(message("/tafsir 1:1"));
assert.ok(texts().includes("التفسير الميسر"));
calls.length = 0;
await routeMessage(message("/surah الكهف"));
assert.ok(texts().includes("سورة الكهف"));
calls.length = 0;
await routeMessage(message("/random"));
assert.ok(lastSent());
calls.length = 0;
await routeMessage(message("/setup"));
assert.ok(calls.some((c) => c.method === "setMyCommands"));

// 16) الوضع المضمّن
calls.length = 0;
await routeInline({ id: "iq1", query: "2:255", from: { id: 1 } });
const inline = calls.find((c) => c.method === "answerInlineQuery");
assert.equal(inline.params.results.length, 1);
assert.ok(inline.params.results[0].input_message_content.message_text.includes("البقرة"));

// 17) رابط بدء عميق
calls.length = 0;
await routeMessage(message("/start 18:10"));
assert.ok(texts().includes("الكهف"));

console.log("✅ كل الاختبارات نجحت");
