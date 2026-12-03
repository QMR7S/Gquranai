// handlers/callback_query.js — يُستدعى عند ضغط زر مضمّن.

import { routeCallback } from "../lib/router.js";

export default async function (query) {
  await routeCallback(query);
}
