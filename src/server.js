import http from "node:http";
import { handleUpdate } from "./handlers.js";
import { WEBHOOK_SECRET } from "./config.js";

const MAX_BODY = 1024 * 1024; // 1MB

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/**
 * سيرفر HTTP بسيط يستقبل تحديثات تيليجرام عبر webhook.
 * يعيد 200 فورًا ثم يعالج التحديث في الخلفية.
 */
export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");

    if (req.method === "GET") {
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
      res.end("Gquranai bot is running");
      return;
    }

    if (req.method !== "POST" || !url.pathname.startsWith("/webhook")) {
      res.writeHead(404);
      res.end("not found");
      return;
    }

    if (WEBHOOK_SECRET) {
      const token = req.headers["x-telegram-bot-api-secret-token"];
      if (token !== WEBHOOK_SECRET) {
        res.writeHead(401);
        res.end("unauthorized");
        return;
      }
    }

    let payload;
    try {
      payload = JSON.parse(await readBody(req));
    } catch {
      res.writeHead(400);
      res.end("bad request");
      return;
    }

    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");

    handleUpdate(payload).catch((error) => console.error("webhook error:", error.message));
  });
}
