"use server";

import { attempt } from "@/server/api/call";
import { currentKidId } from "@/server/session";

type Result = { ok: true } | { ok: false; error: string };

// This browser's push subscription (PushSubscription.toJSON()), for the
// signed-in parent, or — on a kid's device — the kid using it.
export async function turnOnPush(householdId: string, sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }, forKid: boolean): Promise<Result> {
  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) return { ok: false, error: "This browser didn't give us a subscription." };
  const kidId = forKid ? ((await currentKidId()) ?? undefined) : undefined;
  if (forKid && !kidId) return { ok: false, error: "Pick who's playing first." };
  const r = await attempt("registerPush", {
    params: { householdId },
    body: { platform: "web", endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, kidId },
  });
  return r.ok ? { ok: true } : { ok: false, error: r.message };
}

export async function turnOffPush(endpoint: string): Promise<Result> {
  const r = await attempt("unregisterPush", { body: { endpoint } });
  return r.ok ? { ok: true } : { ok: false, error: r.message };
}

export async function sendTestReminder(kidId: string): Promise<{ delivered: number } | { error: string }> {
  const r = await attempt("testReminder", { params: { kidId } });
  return r.ok ? r.data : { error: r.message };
}
