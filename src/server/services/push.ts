import "server-only";
import webpush from "web-push";
import { serviceDb } from "@/server/db/client";
import { must } from "@/server/api/errors";
import { localTimeInTimezone, todayInTimezone } from "@/server/domain/time";
import { reminderText } from "@/server/domain/reminders";
import { kidTodayView } from "./today";
import { kidStreaks } from "./streaks";

// Sending notifications. Reads every subscription in a family, so it uses
// the admin key (row-level security only shows people their own) — called
// from the reminder job and after a kid marks something done; nothing else.
//
// Web push is signed with this deployment's VAPID keys (never the live
// app's). iOS (APNs) is the iOS follow-up: those subscriptions are skipped.

export type Push = { title: string; body: string; url: string; tag?: string };

let vapid: boolean | undefined;
function webPushReady() {
  if (vapid !== undefined) return vapid;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (vapid = false);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:support@pointypoints.app", pub, priv);
  return (vapid = true);
}

async function send(rows: { id: string; platform: string; endpoint: string; keys: unknown }[], msg: Push) {
  const admin = serviceDb();
  let delivered = 0;
  for (const r of rows) {
    if (r.platform !== "web" || !webPushReady()) continue;
    try {
      await webpush.sendNotification({ endpoint: r.endpoint, keys: r.keys as { p256dh: string; auth: string } }, JSON.stringify(msg));
      delivered++;
      await admin.from("push_subscriptions").update({ last_used_at: new Date().toISOString() }).eq("id", r.id);
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await admin.from("push_subscriptions").delete().eq("id", r.id); // unsubscribed
    }
  }
  return delivered;
}

export async function notifyKid(householdId: string, kidId: string, msg: Push) {
  const rows = must(await serviceDb().from("push_subscriptions").select("id, platform, endpoint, keys").eq("household_id", householdId).eq("kid_id", kidId));
  return send(rows, msg);
}

// The family's parents (their own subscriptions, not kid devices).
export async function notifyParents(householdId: string, msg: Push) {
  const admin = serviceDb();
  const parents = must(await admin.from("household_members").select("user_id").eq("household_id", householdId)).map((m) => m.user_id);
  if (!parents.length) return 0;
  const rows = must(
    await admin.from("push_subscriptions").select("id, platform, endpoint, keys").eq("household_id", householdId).is("kid_id", null).in("user_id", parents),
  );
  return send(rows, msg);
}

// One kid's reminder, now: what's left today, and a streak it would break.
export async function sendReminder(kidId: string, { test = false } = {}) {
  const admin = serviceDb();
  const kid = must(await admin.from("kids").select("id, name, household_id, households(timezone)").eq("id", kidId).maybeSingle());
  const tz = kid.households?.timezone ?? "UTC";
  const [today, streaks] = await Promise.all([kidTodayView(admin, kidId), kidStreaks(admin, kid.household_id, kidId, tz)]);
  const left = today.tasks.filter((t) => t.state === "open").length;
  const atRisk = streaks.streaks
    .filter((s) => s.run.length > 0 && !s.run.todayDone && !s.run.restDay && s.run.todayLeft.length > 0)
    .sort((a, b) => b.run.length - a.run.length)[0];
  const text = reminderText({ left, streak: atRisk ? { name: atRisk.name, days: atRisk.run.length } : null, test });
  if (!text) return { left, delivered: 0 };
  const delivered = await notifyKid(kid.household_id, kidId, { ...text, url: "/kid/tasks", tag: "reminder" });
  return { left, delivered };
}

// Every kid whose reminder time has passed today (family's timezone) and
// hasn't had today's yet. Run every 15 minutes; last_reminded_on makes
// repeat runs harmless.
export async function runDueReminders(now = new Date()) {
  const admin = serviceDb();
  const kids = must(
    await admin.from("kids").select("id, reminder_time, last_reminded_on, households(timezone)").not("reminder_time", "is", null).is("archived_at", null),
  );
  let sent = 0;
  for (const k of kids) {
    const tz = k.households?.timezone ?? "UTC";
    const today = todayInTimezone(tz, now);
    if (k.last_reminded_on === today || k.reminder_time!.slice(0, 5) > localTimeInTimezone(tz, now)) continue;
    // Claim today's first, so two overlapping runs can't both send.
    const claimed = must(
      await admin
        .from("kids")
        .update({ last_reminded_on: today })
        .eq("id", k.id)
        .or(`last_reminded_on.is.null,last_reminded_on.neq.${today}`)
        .select("id"),
    );
    if (!claimed.length) continue;
    if ((await sendReminder(k.id)).delivered > 0) sent++;
  }
  return { checked: kids.length, sent };
}
