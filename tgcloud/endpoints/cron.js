// endpoints/cron.js — مُشغّل التذكيرات المجدولة.
// يُنفَّذ من GitHub Actions أو من Termux عبر:
//   npx --no-install tgcloud run endpoints/cron '{}'

import { runReminders } from "../lib/reminders.js";

export default async function () {
  const sent = await runReminders();
  return { ok: true, sent, at: new Date().toISOString() };
}
