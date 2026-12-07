"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { attempt } from "@/server/api/call";
import { authClient, currentKidId, deviceSession, setCurrentKid } from "@/server/session";

export type KidState = { error?: string } | undefined;
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// Join a family with the parent's code: this browser signs in anonymously
// (no account, no email), then pairs.
export async function join(_: KidState, form: FormData): Promise<KidState> {
  const code = s(form, "code").replace(/[^A-Za-z0-9]/g, "");
  if (code.length < 6) return { error: "Type the whole code from the grown-up's phone." };
  const db = await authClient();
  const { data } = await db.auth.getClaims();
  if (!data?.claims?.is_anonymous) {
    if (data?.claims?.sub) return { error: "A parent is signed in on this browser. Sign out first, or use the kid's own device." };
    const { error } = await db.auth.signInAnonymously();
    if (error) return { error: "Couldn't start — try again in a moment." };
  }
  const r = await attempt("pairDevice", { body: { code, platform: "web" } });
  if (!r.ok) return { error: r.code === "not_found" ? "That code didn't work — check it, or ask for a new one." : r.message };
  redirect("/kid");
}

// "Who's playing?" — pick a kid (and their PIN, if they have one).
export async function pickKid(_: KidState, form: FormData): Promise<KidState> {
  await deviceSession();
  const kidId = s(form, "kidId");
  const pin = s(form, "pin");
  if (form.get("hasPin") === "1") {
    const r = await attempt("verifyPin", { params: { kidId }, body: { pin } });
    if (!r.ok) return { error: r.code === "rate_limited" ? "Too many tries — wait 5 minutes." : r.message };
    if (!r.data.ok) return { error: "That PIN isn't right." };
  }
  await setCurrentKid(kidId);
  redirect("/kid");
}

export async function switchKid() {
  await setCurrentKid(null);
  redirect("/kid");
}

async function kid() {
  const id = await currentKidId();
  if (!id) redirect("/kid");
  return id;
}

export async function markDone(_: KidState, form: FormData): Promise<KidState> {
  const r = await attempt("markDone", { params: { kidId: await kid() }, body: { taskId: s(form, "taskId") } });
  revalidatePath("/kid/tasks");
  return r.ok ? undefined : { error: r.message };
}
export async function takeBack(_: KidState, form: FormData): Promise<KidState> {
  const r = await attempt("cancelCompletion", { params: { completionId: s(form, "id") } });
  revalidatePath("/kid/tasks");
  return r.ok ? undefined : { error: r.message };
}
export async function recall(_: KidState, form: FormData): Promise<KidState> {
  const r = await attempt("recall", { params: { completionId: s(form, "id") } });
  revalidatePath("/kid/tasks");
  return r.ok ? undefined : { error: r.message };
}
export async function suggest(_: KidState, form: FormData): Promise<KidState> {
  const proposal = s(form, "proposal");
  if (!proposal) return { error: "What did you do?" };
  const r = await attempt("markDone", { params: { kidId: await kid() }, body: { proposal } });
  revalidatePath("/kid/tasks");
  return r.ok ? undefined : { error: r.message };
}

// Spend a ticket: the server picks the game (or takes the kid's pick, once
// they're allowed), then off to play it.
export async function playGame(_: KidState, form: FormData): Promise<KidState> {
  const game = s(form, "game") || undefined;
  const r = await attempt("play", { params: { kidId: await kid() }, body: { game } });
  if (!r.ok) return { error: r.message };
  revalidatePath("/kid/arcade");
  redirect(`/kid/arcade/play/${r.data.ticketId}?game=${r.data.game}`);
}

// The score from a ticket's game, and the family's top five after it.
export async function saveScore(ticketId: string, game: string, score: number) {
  const kidId = await kid();
  const { household } = await deviceSession();
  const r = await attempt("postScore", { params: { householdId: household.id, game }, body: { score, kidId, ticketId } });
  const top = await attempt("topScores", { params: { householdId: household.id, game }, query: { limit: 5 } });
  revalidatePath("/kid/arcade");
  return {
    error: r.ok ? undefined : r.message,
    savedId: r.ok ? r.data.id : null,
    top: top.ok ? top.data : [],
  };
}

// The celebration has played: don't show those points again.
export async function celebrated(through: string) {
  await attempt("markCelebrated", { params: { kidId: await kid() }, body: { through } });
}
