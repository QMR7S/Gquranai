// قرّاء استماع السور الكاملة (ملف MP3 لكل سورة).
// البيانات مأخوذة من واجهة mp3quran API v3 وتحقّقت الروابط منها.
// surahs: null يعني السور الـ114 كاملة، وإلا قائمة أرقام السور المتاحة.
// لإضافة قارئ: { id, name, server: "https://cdn.mp3quran.net/audio/<slug>/r1/", surahs: null }
// ولا تُضف قارئًا بلا سيرفر ثابت ومتحقَّق منه.

export const SURAH_RECITERS = [
  { id: 253, name: "إسلام صبحي", server: "https://cdn.mp3quran.net/audio/islam-sobhi/r1/", surahs: "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,41,42,43,44,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114" },
  { id: 92, name: "ياسر الدوسري", server: "https://cdn.mp3quran.net/audio/yasser-dosari/r1/", surahs: null },
  { id: 102, name: "ماهر المعيقلي", server: "https://cdn.mp3quran.net/audio/maher-muaiqly/r3/", surahs: null },
  { id: 54, name: "عبدالرحمن السديس", server: "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/", surahs: null },
  { id: 30, name: "سعد الغامدي", server: "https://cdn.mp3quran.net/audio/saad-ghamdi/r1/", surahs: null },
  { id: 83, name: "فهد الكندري", server: "https://cdn.mp3quran.net/audio/fahad-kandari/r1/", surahs: "1,2,6,12,14,17,18,19,22,23,30,31,36,42,51,52,53,54,55,56,57,58,59,60,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114" },
  { id: 221, name: "رعد محمد الكردي", server: "https://cdn.mp3quran.net/audio/raad-kurdi/r1/", surahs: null },
  { id: 20, name: "خالد الجليل", server: "https://cdn.mp3quran.net/audio/khalid-jalil/r1/", surahs: null },
  { id: 245, name: "منصور السالمي", server: "https://cdn.mp3quran.net/audio/mansour-salimi/r1/", surahs: null },
  { id: 74, name: "علي بن عبدالرحمن الحذيفي", server: "https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/", surahs: null },
  { id: 62, name: "عبدالله عواد الجهني", server: "https://cdn.mp3quran.net/audio/abdullah-juhani/r1/", surahs: null },
  { id: 107, name: "محمد اللحيدان", server: "https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/", surahs: null },
  { id: 86, name: "ناصر القطامي", server: "https://cdn.mp3quran.net/audio/nasser-qatami/r1/", surahs: null },
  { id: 89, name: "هاني الرفاعي", server: "https://cdn.mp3quran.net/audio/hani-rifai/r1/", surahs: null },
  { id: 118, name: "محمود خليل الحصري", server: "https://cdn.mp3quran.net/audio/mahmoud-husary/r5/", surahs: null },
  { id: 112, name: "محمد صديق المنشاوي", server: "https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/", surahs: null },
  { id: 51, name: "عبدالباسط عبدالصمد", server: "https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/", surahs: null },
  { id: 31, name: "سعود الشريم", server: "https://cdn.mp3quran.net/audio/saud-shuraim/r1/", surahs: null },
  { id: 67, name: "عبدالمحسن القاسم", server: "https://cdn.mp3quran.net/audio/abdulmohsen-qasim/r1/", surahs: null },
  { id: 72, name: "عبدالولي الأركاني", server: "https://cdn.mp3quran.net/audio/abdulwali-arkani/r1/", surahs: null },
  { id: 225, name: "عبدالرحمن العوسي", server: "https://cdn.mp3quran.net/audio/abdulrahman-oosi/r1/", surahs: null },
  { id: 109, name: "محمد أيوب", server: "https://cdn.mp3quran.net/audio/muhammad-ayyub/r2/", surahs: null },
  { id: 1, name: "إبراهيم الأخضر", server: "https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/", surahs: null },
  { id: 121, name: "محمود علي البنا", server: "https://cdn.mp3quran.net/audio/mahmoud-banna/r2/", surahs: null },
  { id: 106, name: "محمد الطبلاوي", server: "https://cdn.mp3quran.net/audio/muhammad-tablawi/r2/", surahs: null },
];

const BY_ID = new Map(SURAH_RECITERS.map((r) => [r.id, r]));

/** يعيد تعريف قارئ سورة بالمعرّف، أو القارئ الافتراضي. */
export function findSurahReciter(id) {
  return BY_ID.get(Number(id)) || BY_ID.get(253) || SURAH_RECITERS[0];
}

export function surahReciterLabel(id) {
  return findSurahReciter(id).name;
}

/** هل يملك هذا القارئ تسجيلًا للسورة المطلوبة؟ */
export function hasSurah(reciter, surahNumber) {
  if (!reciter?.surahs) return true;
  return reciter.surahs.split(",").includes(String(surahNumber));
}

/** رابط ملف السورة الكاملة (اسم الملف ثلاث خانات مثل 002.mp3). */
export function surahAudioUrl(reciter, surahNumber) {
  return `${reciter.server}${String(surahNumber).padStart(3, "0")}.mp3`;
}
