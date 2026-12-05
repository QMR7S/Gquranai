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

export const BOT_VERSION = "3.5";
export const BOT_NAME = "Gquranai";

// صور الآيات: رسم من مصحف المدينة (King Fahd Complex) بلا مفتاح.
export const IMAGE_BASE = "https://png.quran.ws/api/v1/image";

// الأذكار: حصن المسلم (أذكار وأدعية موثّقة مع عدد التكرار).
export const HISN_INDEX_URL = "https://www.hisnmuslim.com/api/ar/husn_ar.json";
export const HISN_CATEGORY_URL = "https://www.hisnmuslim.com/api/ar";
export const HISN_SOURCE_URL = "https://www.hisnmuslim.com";

// أذكار الصباح وأذكار المساء: قائمتان منفصلتان بنصّيهما (أصبحنا / أمسينا) وعدد التكرار.
export const DAILY_ADHKAR_URL = "https://anaalmuslim.com/api/azkar/items";
export const DAILY_ADHKAR_SOURCE_URL = "https://anaalmuslim.com";

// مواقيت الصلاة.
export const PRAYER_API = "https://api.aladhan.com/v1";
export const DEFAULT_METHOD = 3; // رابطة العالم الإسلامي
