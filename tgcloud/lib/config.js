// إعدادات ثابتة. لا توجد أسرار هنا: المنصة توفّر Bot API وقاعدة البيانات.

export const DEFAULT_RECITER = "ar.alafasy";
export const DEFAULT_TAFSIR = "ar.muyassar";
/** إسلام صبحي: القارئ الافتراضي لاستماع السور الكاملة. */
export const DEFAULT_SURAH_RECITER = 253;

export const MAX_MESSAGE = 3900;
/** أقصى حجم يسمح تيليجرام بجلبه من رابط لإرساله كملف صوتي. */
export const MAX_AUDIO_BYTES = 19 * 1024 * 1024;

export const API_BASE = "https://api.alquran.cloud/v1";
export const SOURCE_NAME = "Al Quran Cloud";
export const SOURCE_URL = "https://alquran.cloud";
export const AUDIO_SOURCE_NAME = "MP3Quran";
export const AUDIO_SOURCE_URL = "https://mp3quran.net";

export const BOT_VERSION = "2.0";
