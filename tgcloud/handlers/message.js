// handlers/message.js — يُستدعى مع كل رسالة واردة.
// المعامل الأول هو كائن Message نفسه (أي update.message).

import { routeMessage } from "../lib/router.js";

export default async function (message) {
  await routeMessage(message);
}
