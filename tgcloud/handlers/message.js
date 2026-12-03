// handlers/message.js — يُستدعى مع كل رسالة واردة.
// المعامل الأول هو كائن Message نفسه (أي update.message).

import { routeMessage } from "../lib/router.js";
import { runReminders } from "../lib/reminders.js";

export default async function (message) {
  await routeMessage(message);

  // فحص تذكيرات هذا المستخدم عند أي تفاعل، لضمان وصولها حتى لو تأخرت المهمة المجدولة.
  if (message?.chat?.type === "private" && message?.from?.id) {
    await runReminders(message.from.id).catch((error) =>
      console.warn("reminders:", error.message),
    );
  }
}
