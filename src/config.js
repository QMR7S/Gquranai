import "dotenv/config";

export const BOT_TOKEN = (process.env.BOT_TOKEN || "").trim();

/** القرّاء المتاحون في القائمة. */
export const DEFAULT_RECITER = process.env.DEFAULT_RECITER || "ar.alafasy";

export const WEBHOOK_URL = (process.env.WEBHOOK_URL || "").trim();
export const WEBHOOK_SECRET = (process.env.WEBHOOK_SECRET || "").trim();
export const PORT = Number(process.env.PORT || 8080);

export const DATA_DIR = process.env.DATA_DIR || "./data";

/** الحد الأقصى لطول رسالة تيليجرام. */
export const MAX_MESSAGE = 3900;

export const API_BASE = "https://api.alquran.cloud/v1";
export const SOURCE_NAME = "Al Quran Cloud (api.alquran.cloud)";
export const SOURCE_URL = "https://alquran.cloud";
