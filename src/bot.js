import { ALL_COMMANDS, handleUpdate } from "./handlers.js";
import { deleteWebhook, getMe, getUpdates, setMyCommands } from "./telegram.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function prepare() {
  const me = await getMe();
  await setMyCommands(ALL_COMMANDS).catch((error) =>
    console.warn("تعذر ضبط قائمة الأوامر:", error.message),
  );
  return me;
}

/** تشغيل البوت بسحب التحديثات (مناسب للتشغيل المحلي أو VPS). */
export async function startPolling() {
  await deleteWebhook(false);
  const me = await prepare();
  console.log(`✅ البوت @${me.username} يعمل بسحب التحديثات.`);

  let offset = 0;
  for (;;) {
    try {
      const updates = await getUpdates(offset, 30);
      for (const update of updates) {
        offset = update.update_id + 1;
        handleUpdate(update).catch((error) =>
          console.error("خطأ في معالجة تحديث:", error.message),
        );
      }
    } catch (error) {
      console.error("انقطاع مؤقت في الاتصال:", error.message);
      await sleep(3000);
    }
  }
}
