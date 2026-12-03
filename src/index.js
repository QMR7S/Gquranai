import { BOT_TOKEN, PORT, WEBHOOK_SECRET, WEBHOOK_URL } from "./config.js";
import { prepare, startPolling } from "./bot.js";
import { createServer } from "./server.js";
import { setWebhook } from "./telegram.js";

async function main() {
  if (!BOT_TOKEN) {
    console.error("❌ ضع BOT_TOKEN في ملف .env أولًا. راجع README.");
    process.exit(1);
  }

  if (WEBHOOK_URL) {
    const base = WEBHOOK_URL.replace(/\/+$/, "");
    await setWebhook(`${base}/webhook`, WEBHOOK_SECRET);
    const me = await prepare();
    const server = createServer();
    server.listen(PORT, () => {
      console.log(`✅ البوت @${me.username} يعمل عبر webhook على المنفذ ${PORT}`);
      console.log(`   العنوان: ${base}/webhook`);
    });
    return;
  }

  await startPolling();
}

main().catch((error) => {
  console.error("فشل التشغيل:", error.message);
  process.exit(1);
});
