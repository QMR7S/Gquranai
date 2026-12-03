// handlers/inline_query.js — الوضع المضمّن: @bot 2:255

import { routeInline } from "../lib/router.js";

export default async function (query) {
  await routeInline(query);
}
