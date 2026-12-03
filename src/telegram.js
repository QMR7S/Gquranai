import { BOT_TOKEN } from "./config.js";

const BASE = `https://api.telegram.org/bot${BOT_TOKEN}`;

export class TelegramError extends Error {
  constructor(method, description, code) {
    super(`${method}: ${description}`);
    this.method = method;
    this.description = description;
    this.code = code;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * ينادي أي دالة في Telegram Bot API.
 * يعيد المحاولة عند 429 أو عند خطأ شبكة عابر.
 */
export async function api(method, params = {}, attempt = 0) {
  let response;
  let body;

  try {
    response = await fetch(`${BASE}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params),
    });
    body = await response.json();
  } catch (error) {
    if (attempt < 2) {
      await sleep(700 * (attempt + 1));
      return api(method, params, attempt + 1);
    }
    throw error;
  }

  if (!body?.ok) {
    const retryAfter = body?.parameters?.retry_after;
    if (retryAfter && attempt < 2) {
      await sleep((retryAfter + 1) * 1000);
      return api(method, params, attempt + 1);
    }
    throw new TelegramError(method, body?.description || "خطأ غير معروف", body?.error_code);
  }

  return body.result;
}

export const sendMessage = (chatId, text, extra = {}) =>
  api("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...extra,
  });

export const editMessageText = (chatId, messageId, text, extra = {}) =>
  api("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...extra,
  });

export const sendAudio = (chatId, audioUrl, extra = {}) =>
  api("sendAudio", { chat_id: chatId, audio: audioUrl, ...extra });

export const sendChatAction = (chatId, action = "typing") =>
  api("sendChatAction", { chat_id: chatId, action }).catch(() => null);

export const answerCallbackQuery = (id, extra = {}) =>
  api("answerCallbackQuery", { callback_query_id: id, ...extra }).catch(() => null);

export const answerInlineQuery = (id, results, extra = {}) =>
  api("answerInlineQuery", { inline_query_id: id, results, cache_time: 300, ...extra }).catch(
    () => null,
  );

export const setMyCommands = (commands) => api("setMyCommands", { commands });

export const getUpdates = (offset, timeout = 30) =>
  api("getUpdates", { offset, timeout, allowed_updates: ["message", "callback_query", "inline_query"] });

export const deleteWebhook = (dropPending = false) =>
  api("deleteWebhook", { drop_pending_updates: dropPending });

export const setWebhook = (url, secretToken) =>
  api("setWebhook", {
    url,
    secret_token: secretToken || undefined,
    allowed_updates: ["message", "callback_query", "inline_query"],
    drop_pending_updates: true,
  });

export const getMe = () => api("getMe");
