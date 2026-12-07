"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { attempt } from "@/server/api/call";
import { parentHousehold, parentSession } from "@/server/session";

export type ActionState = { error?: string; ok?: string; code?: { code: string; expiresAt: string } } | undefined;

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string) => (f.get(k) === null || s(f, k) === "" ? undefined : Number(s(f, k)));

// Set up the family and the first kid.
export async function setUpFamily(_: ActionState, form: FormData): Promise<ActionState> {
  const { household } = await parentSession();
  let hid = household?.id;
  if (!hid) {
    const h = await attempt("createHousehold", {
      body: { name: s(form, "family"), timezone: s(form, "timezone") || "UTC", acceptTerms: form.get("consent") === "on" || undefined },
    });
    if (!h.ok) return { error: h.message };
    hid = h.data.id;
  }
  const kid = await attempt("addKid", { params: { householdId: hid }, body: { name: s(form, "kid") } });
  if (!kid.ok) return { error: kid.message };
  const pin = s(form, "pin");
  if (pin) {
    const p = await attempt("setPin", { params: { kidId: kid.data.id }, body: { pin } });
    if (!p.ok) return { error: p.message };
  }
  redirect("/parent/pair");
}

export async function makePairingCode(): Promise<ActionState> {
  const { household } = await parentHousehold();
  const r = await attempt("createPairingCode", { params: { householdId: household.id } });
  return r.ok ? { code: r.data } : { error: r.message };
}

async function done<T extends { ok: boolean; message?: string }>(r: T, path = "/parent"): Promise<ActionState> {
  revalidatePath(path);
  return r.ok ? { ok: "Done" } : { error: r.message };
}

export async function approve(_: ActionState, form: FormData): Promise<ActionState> {
  return done(await attempt("approve", { params: { completionId: s(form, "id") }, body: { points: n(form, "points") } }));
}
export async function deny(_: ActionState, form: FormData): Promise<ActionState> {
  return done(await attempt("deny", { params: { completionId: s(form, "id") } }));
}
export async function approveAll(_: ActionState, form: FormData): Promise<ActionState> {
  return done(await attempt("approveAll", { params: { kidId: s(form, "kidId") }, body: {} }));
}
export async function giveBonus(_: ActionState, form: FormData): Promise<ActionState> {
  return done(
    await attempt("awardBonus", {
      params: { kidId: s(form, "kidId") },
      body: { points: n(form, "points") ?? 0, label: s(form, "label") || "Bonus" },
    }),
  );
}
export async function undo(_: ActionState, form: FormData): Promise<ActionState> {
  return done(await attempt("undoPoints", { params: { entryId: s(form, "id") } }));
}

export async function addTask(_: ActionState, form: FormData): Promise<ActionState> {
  const { household } = await parentHousehold();
  const r = await attempt("addTask", {
    params: { householdId: household.id },
    body: {
      name: s(form, "name"),
      description: s(form, "description") || null,
      points: n(form, "points") ?? 0,
      frequency: (s(form, "frequency") || "daily") as "daily",
      kidIds: form.getAll("kidIds").map(String),
    },
  });
  return done(r, "/parent/tasks");
}
export async function removeTask(_: ActionState, form: FormData): Promise<ActionState> {
  return done(await attempt("removeTask", { params: { taskId: s(form, "id") } }), "/parent/tasks");
}

export async function addGoal(_: ActionState, form: FormData): Promise<ActionState> {
  return done(
    await attempt("addGoal", {
      params: { kidId: s(form, "kidId") },
      body: { name: s(form, "name"), targetPoints: n(form, "target") ?? 0 },
    }),
    "/parent/goal",
  );
}
export async function redeemGoal(_: ActionState, form: FormData): Promise<ActionState> {
  return done(await attempt("redeemGoal", { params: { goalId: s(form, "id") } }), "/parent/goal");
}

// Streaks: tasks to do every day in a row, for a reward.
function streakBody(form: FormData) {
  const needed = s(form, "tasksNeeded");
  return {
    name: s(form, "name"),
    taskIds: form.getAll("taskIds").map(String),
    daysRequired: n(form, "daysRequired") ?? 7,
    bonusPoints: n(form, "bonusPoints") ?? 0,
    fourInARowPoints: n(form, "fourInARowPoints") ?? 0,
    tasksNeeded: needed === "" || needed === "all" ? null : Number(needed),
    skipWeekends: form.get("skipWeekends") === "on",
  };
}
export async function addStreak(_: ActionState, form: FormData): Promise<ActionState> {
  const { household } = await parentHousehold();
  const body = streakBody(form);
  if (!body.taskIds.length) return { error: "Pick at least one task for the streak." };
  return done(await attempt("addStreak", { params: { householdId: household.id }, body }), "/parent/tasks");
}
export async function updateStreak(_: ActionState, form: FormData): Promise<ActionState> {
  const body = streakBody(form);
  if (!body.taskIds.length) return { error: "Pick at least one task for the streak." };
  const id = s(form, "id");
  const r = await attempt("updateStreak", {
    params: { streakId: id },
    body: { ...body, active: form.get("active") === "on" },
  });
  revalidatePath(`/parent/streaks/${id}`);
  return done(r, "/parent/tasks");
}
export async function removeStreak(_: ActionState, form: FormData): Promise<ActionState> {
  const r = await attempt("removeStreak", { params: { streakId: s(form, "id") } });
  if (!r.ok) return { error: r.message };
  revalidatePath("/parent/tasks");
  redirect("/parent/tasks");
}
// Count a missed day (sick, away…) so the streak doesn't break — or stop counting it.
export async function toggleExcused(_: ActionState, form: FormData): Promise<ActionState> {
  const params = { streakId: s(form, "streakId"), kidId: s(form, "kidId"), day: s(form, "day") };
  const r = form.get("excused") === "1" ? await attempt("unexcuseDay", { params }) : await attempt("excuseDay", { params });
  return done(r, `/parent/streaks/${params.streakId}`);
}

// Settings.
export async function updateFamily(_: ActionState, form: FormData): Promise<ActionState> {
  const { household } = await parentHousehold();
  return done(
    await attempt("updateHousehold", { params: { householdId: household.id }, body: { name: s(form, "name"), timezone: s(form, "timezone") } }),
    "/parent/settings",
  );
}
export async function updateKidSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const kidId = s(form, "kidId");
  const r = await attempt("updateKid", {
    params: { kidId },
    body: { name: s(form, "name"), reminderTime: s(form, "reminderTime") || null },
  });
  if (!r.ok) return { error: r.message };
  const pin = s(form, "pin");
  if (pin) {
    const p = await attempt("setPin", { params: { kidId }, body: { pin } });
    if (!p.ok) return { error: p.message };
  }
  if (form.get("clearPin") === "on") {
    const p = await attempt("setPin", { params: { kidId }, body: { pin: null } });
    if (!p.ok) return { error: p.message };
  }
  revalidatePath("/parent/settings");
  return { ok: "Saved" };
}
export async function removeKidForGood(_: ActionState, form: FormData): Promise<ActionState> {
  if (form.get("sure") !== "on") return { error: "Tick the box to confirm." };
  return done(await attempt("removeKid", { params: { kidId: s(form, "kidId") } }), "/parent/settings");
}
export async function unpairDevice(_: ActionState, form: FormData): Promise<ActionState> {
  return done(await attempt("updateDevice", { params: { deviceId: s(form, "id") }, body: { revoked: true } }), "/parent/settings");
}
export async function makeInvite(): Promise<ActionState> {
  const { household } = await parentHousehold();
  const r = await attempt("createInvite", { params: { householdId: household.id } });
  return r.ok ? { code: r.data } : { error: r.message };
}
export async function removeParent(_: ActionState, form: FormData): Promise<ActionState> {
  const { household } = await parentHousehold();
  const r = await attempt("removeMember", { params: { householdId: household.id, userId: s(form, "userId") } });
  if (!r.ok) return { error: r.message };
  if (form.get("self") === "1") redirect("/parent/setup");
  return done(r, "/parent/settings");
}
export async function updateMyName(_: ActionState, form: FormData): Promise<ActionState> {
  return done(await attempt("updateMe", { body: { displayName: s(form, "name") } }), "/parent/settings");
}
// Join another parent's family with their invite code.
export async function joinFamily(_: ActionState, form: FormData): Promise<ActionState> {
  const r = await attempt("acceptInvite", {
    body: { code: s(form, "code").replace(/[^A-Za-z0-9]/g, ""), acceptTerms: form.get("consent") === "on" || undefined },
  });
  if (!r.ok) return { error: r.code === "not_found" ? "That code didn't work — check it, or ask for a new one." : r.message };
  redirect("/parent");
}
