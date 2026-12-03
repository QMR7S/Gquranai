import { api, db } from "sdk";
import { and, eq } from "sdk/db";
import { notifications, users } from "../schema.js";
import { normalizeRow } from "./prefs.js";
import { getTimings, minutesOf, nowInZone, PRAYERS } from "./prayer.js";

const WINDOW = 150; // دقائق المهلة بعد وقت التذكير
const noPreview = { is_disabled: true };

async function alreadySent(tgId, key) {
  try {
    const row = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.tgId, tgId), eq(notifications.key, key)))
      .get();
    return Boolean(row);
  } catch {
    return false;
  }
}

async function markSent(tgId, key) {
  try {
    await db.insert(notifications).values({ tgId, key, created: new Date() }).run();
  } catch (error) {
    console.error("تعذر تسجيل الإشعار:", error.message);
  }
}

async function deliver(tgId, text, markup) {
  try {
    await api.sendMessage({
      chat_id: tgId,
      text,
      parse_mode: "HTML",
      link_preview_options: noPreview,
      ...(markup ? { reply_markup: markup } : {}),
    });
  } catch (error) {
    console.warn("تعذر إرسال التذكير:", error.message);
  }
}

function inWindow(nowMinutes, at) {
  return nowMinutes >= at && nowMinutes <= at + WINDOW;
}

/**
 * يفحص تذكيرات مستخدم واحد (أو كل المستخدمين عند تشغيل المهمة المجدولة)
 * ويرسل ما حان وقته مرة واحدة في اليوم. يعيد عدد الرسائل المرسلة.
 */
export async function runReminders(targetTgId = null) {
  let rows = [];
  try {
    rows = targetTgId
      ? [await db.select().from(users).where(eq(users.tgId, targetTgId)).get()].filter(Boolean)
      : await db.select().from(users).all();
  } catch (error) {
    console.error("تعذر قراءة المستخدمين للتذكير:", error.message);
    return 0;
  }

  let sent = 0;

  for (const row of rows) {
    const prefs = normalizeRow(row);
    const tgId = Number(row.tgId);
    if (!tgId) continue;

    const wantsPrayer = prefs.prayNotif === 1 && (prefs.city || (prefs.lat && prefs.lon));
    const wantsWird = Boolean(prefs.wirdNotif);
    const wantsAdhkar = prefs.adhkarNotif === 1;
    if (!wantsPrayer && !wantsWird && !wantsAdhkar) continue;

    const now = nowInZone(prefs.tz || "UTC");

    if (wantsPrayer || wantsAdhkar) {
      const data = await getTimings(
        { city: prefs.city, lat: prefs.lat, lon: prefs.lon, tz: prefs.tz },
        prefs.method,
      ).catch(() => null);

      if (data) {
        if (wantsPrayer) {
          for (const prayer of PRAYERS) {
            const at = minutesOf(data.timings[prayer.key]) - prefs.prayOffset;
            if (!inWindow(now.minutes, at)) continue;

            const key = `pray:${prayer.key}:${now.iso}`;
            if (await alreadySent(tgId, key)) continue;

            const when = prefs.prayOffset
              ? `بعد ${prefs.prayOffset} دقيقة`
              : "الآن";
            await deliver(
              tgId,
              [
                `🕌 <b>حان وقت صلاة ${prayer.ar}</b> (${when})`,
                `<i>${data.timings[prayer.key]} — ${prefs.cityLabel || "موقعك"}</i>`,
                "",
                "﴿ حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ ﴾",
              ].join("\n"),
              {
                inline_keyboard: [
                  [{ text: "🕌 المواقيت", callback_data: "pr" }],
                  [{ text: "📿 أذكار الصلاة", callback_data: "zg:salah" }],
                ],
              },
            );
            await markSent(tgId, key);
            sent += 1;
          }
        }

        if (wantsAdhkar) {
          const morningAt = minutesOf(data.timings.Fajr) + 45;
          const eveningAt = minutesOf(data.timings.Asr) + 45;

          for (const slot of [
            { key: "morning", at: morningAt, label: "أذكار الصباح", icon: "🌅" },
            { key: "evening", at: eveningAt, label: "أذكار المساء", icon: "🌇" },
          ]) {
            if (!inWindow(now.minutes, slot.at)) continue;
            const key = `adhkar:${slot.key}:${now.iso}`;
            if (await alreadySent(tgId, key)) continue;

            await deliver(tgId, `📿 <b>${slot.label}</b>\nاقرأ أذكارك الآن بخشوع وطمأنينة.`, {
              inline_keyboard: [[{ text: `${slot.icon} ابدأ الأذكار`, callback_data: `zg:${slot.key}` }]],
            });
            await markSent(tgId, key);
            sent += 1;
          }
        }
      }
    }

    if (wantsWird && now.clock >= prefs.wirdNotif) {
      const key = `wird:${now.iso}`;
      if (!(await alreadySent(tgId, key))) {
        await deliver(
          tgId,
          [
            "🌙 <b>تذكير الورد اليومي</b>",
            `هدفك اليوم: <b>${prefs.wirdTarget}</b> آية.`,
            prefs.wirdDone === 1 ? "أتممت ورد اليوم، تقبّل الله." : "لم تُتمّ وردك بعد.",
          ].join("\n"),
          { inline_keyboard: [[{ text: "🌙 وردي اليوم", callback_data: "wd" }]] },
        );
        await markSent(tgId, key);
        sent += 1;
      }
    }
  }

  return sent;
}
