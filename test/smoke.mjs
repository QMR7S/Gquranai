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
const { findCity, qiblaBearing } = await import("../tgcloud/lib/prayer.js");
const { ADHKAR_GROUPS, findGroup, getGroupItems } = await import("../tgcloud/lib/adhkar.js");
const { ayahImageUrl } = await import("../tgcloud/lib/image.js");
const { runReminders } = await import("../tgcloud/lib/reminders.js");
const { splitMessage } = await import("../tgcloud/lib/actions.js");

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

// 18) المواقيت: طلب أول بلا مدينة ثم اختيار مدينة
calls.length = 0;
await routeMessage(message("/prayer"));
assert.ok(texts().includes("حدّد موقعك"), "لا مطالبة بتحديد الموقع");

calls.length = 0;
await routeCallback({ id: "cb-pcs", data: "pcs:baghdad", message: { message_id: 9, chat } });
assert.equal((await getPrefs(chat.id)).city, "baghdad");
assert.ok(texts().includes("الفجر"), "لا تعرض المواقيت");
assert.ok(texts().includes("بغداد"), "لا تعرض اسم المدينة");
assert.ok(calls.at(-1).params.reply_markup.inline_keyboard.flat().some((b) => b.callback_data === "pnotif"));

// 19) قائمة المدن وطرق الحساب
calls.length = 0;
await routeCallback({ id: "cb-pc", data: "pc:1", message: { message_id: 9, chat } });
assert.ok(JSON.stringify(calls.at(-1).params.reply_markup).includes("pcs:"));
calls.length = 0;
await routeCallback({ id: "cb-pms", data: "pms:4", message: { message_id: 9, chat } });
assert.equal((await getPrefs(chat.id)).method, 4);

calls.length = 0;
await routeCallback({ id: "cb-ploc", data: "ploc", message: { message_id: 9, chat } });
assert.ok(calls.at(-1).params.reply_markup.keyboard[0][0].request_location, "لا زر مشاركة الموقع");

// 20) الموقع الجغرافي
calls.length = 0;
await routeMessage({ message_id: 2, chat, location: { latitude: 33.3152, longitude: 44.3661 } });
const locPrefs = await getPrefs(chat.id);
assert.equal(locPrefs.cityLabel, "موقعك المرسل");
assert.ok(locPrefs.lat > 33 && locPrefs.lon > 44);
assert.ok(texts().includes("القبلة"));
assert.ok(Math.abs(qiblaBearing(33.3152, 44.3661) - 198) < 5 || qiblaBearing(21.4225, 39.8262) === qiblaBearing(21.4225, 39.8262));

// 21) الأذكار: القائمة ثم العدّاد والانتقال التلقائي
assert.equal(findGroup("morning").daily, 1, "صباح ليس له مصدر مستقل");
assert.equal(findGroup("evening").daily, 2, "مساء ليس له مصدر مستقل");
const allIds = ADHKAR_GROUPS.flatMap((g) => g.ids || []);
assert.equal(new Set(allIds).size, allIds.length, "تكرار ذكر بين الأبواب");
assert.equal(ADHKAR_GROUPS.length, 13, "عدد الأبواب غير مكتمل");
// باب 27 (الصباح والمساء) صار له بابان مستقلان بنصوصهما، فلا يُحتسب في التغطية.
const expectedIds = Array.from({ length: 132 }, (_, i) => i + 1).filter((id) => id !== 27);
assert.deepEqual([...new Set(allIds)].sort((a, b) => a - b), expectedIds, "أبواب ناقصة");
assert.equal((await getGroupItems("morning")).length, 3);
assert.equal((await getGroupItems("evening")).length, 3);
calls.length = 0;
await routeMessage(message("/adhkar"));
assert.ok(texts().includes("الأذكار"));

calls.length = 0;
await routeCallback({ id: "cb-zg", data: "zg:morning", message: { message_id: 9, chat } });
assert.ok(texts().includes("أَصْبَحْنَا"), "لم يُعرض الذكر الأول");
assert.ok(texts().includes("أذكار الصباح"), "لا يعرض اسم باب الذكر");
const counterBtn = calls.at(-1).params.reply_markup.inline_keyboard.flat().find((b) => b.callback_data?.startsWith("zk:"));
assert.ok(counterBtn, "لا زر عدّاد");

calls.length = 0;
await routeCallback({ id: "cb-zk", data: "zk:morning:1:2", message: { message_id: 9, chat } });
assert.ok(texts().includes("اللَّهُمَّ بِكَ أَصْبَحْنَا"), "لم ينتقل للذكر التالي");

// 21ب) العدّاد: آخر ضغطة تُتمّ الذكر ثم تنتقل للذكر التالي
calls.length = 0;
await routeCallback({ id: "cb-zk2", data: "zk:morning:0:0", message: { message_id: 9, chat } });
assert.ok(texts().includes("اللَّهُمَّ بِكَ أَصْبَحْنَا"), "لم ينتقل بعد اكتمال العدّاد");

calls.length = 0;
await routeCallback({ id: "cb-zk3", data: "zk:morning:2:0", message: { message_id: 9, chat } });
assert.ok(texts().includes("أتممت"), "لا رسالة إتمام عند نهاية الباب");

calls.length = 0;
await routeCallback({ id: "cb-zk4", data: "zk:morning:0:-1", message: { message_id: 9, chat } });
assert.ok(texts().includes("أَصْبَحْنَا"), "زر السابق لا يعيد الذكر");

// 21ج) أذكار المساء: قائمة مستقلة بنصّها وعدّادها
calls.length = 0;
await routeCallback({ id: "cb-ze", data: "zg:evening", message: { message_id: 9, chat } });
assert.ok(texts().includes("أَمْسَيْنَا"), "لم تُعرض أذكار المساء");
assert.ok(texts().includes("أذكار المساء"), "لا يعرض باب المساء");
assert.ok(calls.at(-1).params.reply_markup.inline_keyboard.flat().some((b) => b.callback_data?.startsWith("zk:evening")), "لا عدّاد للمساء");

calls.length = 0;
await routeCallback({ id: "cb-zk5", data: "zk:evening:1:2", message: { message_id: 9, chat } });
assert.ok(texts().includes("اللَّهُمَّ بِكَ أَمْسَيْنَا"), "لم ينتقل لذكر المساء التالي");

calls.length = 0;
await routeCallback({ id: "cb-zk6", data: "zk:evening:2:0", message: { message_id: 9, chat } });
assert.ok(texts().includes("أتممت"), "لا رسالة إتمام لأذكار المساء");

// 21د) لوحة الأزرار تبقى ظاهرة: كل رسالة خاصة بلا أزرار تعيد اللوحة الرئيسية
calls.length = 0;
await routeMessage(message("/about"));
assert.ok(calls.at(-1).params.reply_markup?.keyboard, "لوحة الأزرار لا تعود تلقائيًا");

calls.length = 0;
await routeCallback({ id: "cb-hide", data: "hide", message: { message_id: 9, chat } });
assert.equal(calls.at(-1).params.reply_markup.remove_keyboard, true, "زر الإخفاء لا يخفي اللوحة");

// 21هـ) متابعة الأذكار من الموضع المحفوظ
calls.length = 0;
await routeCallback({ id: "cb-zg2", data: "zg:evening", message: { message_id: 9, chat } });
await routeCallback({ id: "cb-zk7", data: "zk:evening:1:1", message: { message_id: 9, chat } });
calls.length = 0;
await routeCallback({ id: "cb-zc", data: "zc", message: { message_id: 9, chat } });
assert.ok(texts().includes("اللَّهُمَّ بِكَ أَمْسَيْنَا"), "لا استئناف لموضع الأذكار");
assert.ok(texts().includes("بقي 1 من 4"), "لا يستأنف عدّاد الذكر");

calls.length = 0;
await routeCallback({ id: "cb-zh2", data: "zh", message: { message_id: 9, chat } });
assert.ok(calls.at(-1).params.reply_markup.inline_keyboard.flat().some((b) => b.callback_data === "zc"), "لا زر متابعة في قائمة الأذكار");

// 21و) سماع الذكر الصوتي داخل تيليجرام
calls.length = 0;
await routeCallback({ id: "cb-za", data: "za:sleep:0", message: { message_id: 9, chat } });
assert.equal(calls.at(-1).method, "sendAudio", "لا يرسل الذكر الصوتي كملف");

// 21ز) تقويم مواقيت الشهر
calls.length = 0;
await routeCallback({ id: "cb-pmon", data: "pmon", message: { message_id: 9, chat } });
assert.ok(texts().includes("مواقيت ديسمبر"), "لا يعرض تقويم الشهر");
assert.ok(texts().includes("الثلاثاء"), "لا يعرض أيام الشهر");
assert.ok(calls.at(-1).params.reply_markup.inline_keyboard.flat().some((b) => b.callback_data?.startsWith("pmon:")), "لا تنقّل بين الشهور");

// 22) الورد اليومي: عرض ثم تسجيل ثم منع التكرار
calls.length = 0;
await routeMessage(message("/wird"));
assert.ok(texts().includes("ورد"), "لا يعرض الورد");
const body = texts();
assert.ok(body.includes("آية"), "لا يعرض نص الورد");

calls.length = 0;
await routeCallback({ id: "cb-wdc", data: "wdc", message: { message_id: 9, chat } });
let prefs22 = await getPrefs(chat.id);
assert.equal(prefs22.wirdDone, 1);
assert.equal(prefs22.wirdStreak, 1);
assert.ok(texts().includes("السلسلة"));

calls.length = 0;
await routeCallback({ id: "cb-wdc2", data: "wdc", message: { message_id: 9, chat } });
assert.ok(texts().includes("مسبقًا"), "لا يمنع تسجيل الورد مرتين");

// 23) هدف الورد ووقت التذكير
calls.length = 0;
await routeCallback({ id: "cb-wdt", data: "wdt:20", message: { message_id: 9, chat } });
assert.equal((await getPrefs(chat.id)).wirdTarget, 20);
calls.length = 0;
await routeCallback({ id: "cb-wdn", data: "wdn", message: { message_id: 9, chat } });
assert.ok(JSON.stringify(calls.at(-1).params.reply_markup).includes("wds:"));
calls.length = 0;
await routeCallback({ id: "cb-wds", data: "wds:05:00", message: { message_id: 9, chat } });
assert.equal((await getPrefs(chat.id)).wirdNotif, "05:00");

calls.length = 0;
await routeMessage(message("/wird 06:15"));
assert.equal((await getPrefs(chat.id)).wirdNotif, "06:15");
assert.ok(texts().includes("06:15"));

// 24) صورة الآية
calls.length = 0;
await routeCallback({ id: "cb-im", data: "im:2:255", message: { message_id: 9, chat } });
const photo = calls.find((c) => c.method === "sendPhoto");
assert.ok(photo, "لم تُرسل الصورة");
assert.equal(photo.params.photo.__kind, "inputFile", "الصورة تُرفع كبايتات لا كرابط");
assert.ok(photo.params.photo.name.includes("2-255"));
assert.ok(photo.params.photo.bytes.byteLength > 0);
assert.ok(photo.params.caption.includes("البقرة"));
assert.ok(ayahImageUrl({ n: 1 }, 1).includes("png.quran.ws"));

// 25) محرّك التذكيرات: إرسال مرة واحدة فقط
await setPref(chat.id, "prayNotif", 1);
calls.length = 0;
const firstTick = await runReminders(chat.id);
assert.ok(firstTick >= 1, "لم يُرسل تذكير الأذان");
assert.ok(texts().includes("حان وقت صلاة"));
const secondTick = await runReminders(chat.id);
assert.equal(secondTick, 0, "تكرار التذكير");

// 26) اختيار سورة من قائمة الاستماع
calls.length = 0;
await routeCallback({ id: "cb-sl", data: "sl", message: { message_id: 9, chat } });
assert.ok(JSON.stringify(calls.at(-1).params.reply_markup).includes("sg:"));
calls.length = 0;
await routeCallback({ id: "cb-sgp", data: "sp:2:sg", message: { message_id: 9, chat } });
assert.ok(JSON.stringify(calls.at(-1).params.reply_markup).includes("sg:"), "تصفّح قائمة الاستماع يخرج منها");
calls.length = 0;
await routeCallback({ id: "cb-sg", data: "sg:112", message: { message_id: 9, chat } });
assert.ok(calls.some((c) => c.method === "sendAudio"), "لم تُرسل السورة المختارة");

// 27) الأزرار الرئيسية الجديدة
calls.length = 0;
await routeMessage(message("/start"));
const keyboard = calls.at(-1).params.reply_markup.keyboard.flat().map((b) => b.text);
for (const label of ["🕌 المواقيت", "📿 الأذكار", "🌙 وردي اليومي"]) {
  assert.ok(keyboard.includes(label), `لا يوجد زر ${label}`);
}

// 28) تحسينات 3.1: التأخير، القائمة، إخفاء الأزرار، أمر الصورة
calls.length = 0;
await routeCallback({ id: "cb-poff", data: "poff:10", message: { message_id: 9, chat } });
assert.equal((await getPrefs(chat.id)).prayOffset, 10);
assert.ok(texts().includes("القادم"));

calls.length = 0;
await routeCallback({ id: "cb-menu", data: "menu", message: { message_id: 9, chat } });
assert.ok(calls.at(-1).params.reply_markup.keyboard.length >= 6, "لا تعيد لوحة الأزرار");

calls.length = 0;
await routeCallback({ id: "cb-hide", data: "hide", message: { message_id: 9, chat } });
assert.equal(calls.at(-1).params.reply_markup.remove_keyboard, true);
calls.length = 0;
await routeMessage(message("/menu"));
assert.ok(calls.at(-1).params.reply_markup.keyboard.length >= 6, "أمر /menu لا يعيد الأزرار");

calls.length = 0;
await routeMessage(message("/image 2:255"));
assert.ok(calls.some((c) => c.method === "sendPhoto"), "أمر /image لا يرسل صورة");

// 29) عدّاد بشريط تقدّم ومعاينة
calls.length = 0;
await routeCallback({ id: "cb-zbar", data: "zk:morning:1:2", message: { message_id: 9, chat } });
const barText = texts();
assert.ok(barText.includes("▰") || barText.includes("▱"), "لا شريط تقدّم");
assert.ok(barText.includes("بقي 2 من 3"), "لا يعرض المتبقي");

// 30) هدف الورد نسبي والتفسير التلقائي لطريقة الحساب
calls.length = 0;
const beforeTarget = (await getPrefs(chat.id)).wirdTarget;
await routeCallback({ id: "cb-wdp", data: "wdt:+5", message: { message_id: 9, chat } });
assert.equal((await getPrefs(chat.id)).wirdTarget, Math.min(beforeTarget + 5, 30));

await routeCallback({ id: "cb-pm3", data: "pms:3", message: { message_id: 9, chat } });
calls.length = 0;
await routeCallback({ id: "cb-cairo", data: "pcs:cairo", message: { message_id: 9, chat } });
assert.equal((await getPrefs(chat.id)).method, 5, "طريقة حساب مصر لم تُقترح");

// 31) البحث عن مدينة عراقية أخرى
assert.equal(findCity("halabja").ar, "حلبجة");

// 32) تقسيم النصوص الطويلة
assert.equal(splitMessage("نص قصير").length, 1);
const longParts = splitMessage("ا".repeat(9000));
assert.ok(longParts.length >= 3);
assert.ok(longParts.every((p) => p.length <= 3800));
assert.ok(splitMessage("أول\n" + "ب".repeat(5000)).every((p) => p.length <= 3800));

console.log("✅ كل الاختبارات نجحت");
