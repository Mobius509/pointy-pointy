import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, compact, must } from "../errors";
import { Id, Ok, ok, Streak, toStreak } from "../models";
import { householdTimezone, kidHousehold } from "@/server/services/family";
import { kidStreaks } from "@/server/services/streaks";
import type { Db } from "@/server/db/client";

const StreakFields = z.object({
  name: z.string().trim().min(1).max(60),
  daysRequired: z.number().int().min(2).max(365).describe("A reward every this many days in a row"),
  bonusPoints: z.number().int().min(0).max(1000),
  fourInARowPoints: z.number().int().min(0).max(5000).describe("Extra points for 4 rewards in a row"),
  tasksNeeded: z.number().int().min(1).nullable().describe("null: every task in it"),
  skipWeekends: z.boolean(),
  active: z.boolean(),
  taskIds: z.array(Id).min(1).max(50),
});

const toRow = (b: Partial<z.infer<typeof StreakFields>>) =>
  compact({
    name: b.name,
    days_required: b.daysRequired,
    bonus_points: b.bonusPoints,
    four_in_a_row_points: b.fourInARowPoints,
    tasks_needed: b.tasksNeeded,
    skip_weekends: b.skipWeekends,
    active: b.active,
  });

async function setTasks(db: Db, householdId: string, streakId: string, taskIds: string[]) {
  must(await db.from("streak_tasks").delete().eq("streak_id", streakId).select("streak_id"));
  must(await db.from("streak_tasks").insert(taskIds.map((task_id) => ({ household_id: householdId, streak_id: streakId, task_id }))));
}

async function oneStreak(db: Db, streakId: string) {
  const s = must(await db.from("streaks").select("*, streak_tasks(task_id)").eq("id", streakId).maybeSingle());
  return toStreak(s, s.streak_tasks.map((t) => t.task_id));
}

export const listStreaks = endpoint({
  method: "GET",
  path: "/households/{householdId}/streaks",
  tag: "Streaks",
  summary: "The family's streaks (the rules, not anyone's progress)",
  access: "member",
  params: z.object({ householdId: Id }),
  response: z.array(Streak),
  async handler({ db, params }) {
    const rows = must(await db.from("streaks").select("*, streak_tasks(task_id)").eq("household_id", params.householdId).order("created_at"));
    return rows.map((s) => toStreak(s, s.streak_tasks.map((t) => t.task_id)));
  },
});

export const addStreak = endpoint({
  method: "POST",
  path: "/households/{householdId}/streaks",
  tag: "Streaks",
  summary: "Add a streak: tasks to do every day for a reward",
  access: "account",
  status: 201,
  params: z.object({ householdId: Id }),
  body: StreakFields.partial({ bonusPoints: true, fourInARowPoints: true, tasksNeeded: true, skipWeekends: true, active: true }),
  response: Streak,
  async handler({ db, params, body }) {
    const s = must(
      await db
        .from("streaks")
        .insert({ ...toRow(body), name: body.name, days_required: body.daysRequired, household_id: params.householdId })
        .select("id")
        .single(),
    );
    await setTasks(db, params.householdId, s.id, body.taskIds);
    return oneStreak(db, s.id);
  },
});

export const updateStreak = endpoint({
  method: "PATCH",
  path: "/streaks/{streakId}",
  tag: "Streaks",
  summary: "Change a streak (its rules or tasks)",
  access: "account",
  params: z.object({ streakId: Id }),
  body: StreakFields.partial(),
  response: Streak,
  async handler({ db, params, body }) {
    const patch = toRow(body);
    const s = must(
      Object.keys(patch).length
        ? await db.from("streaks").update(patch).eq("id", params.streakId).select("household_id").maybeSingle()
        : await db.from("streaks").select("household_id").eq("id", params.streakId).maybeSingle(),
    );
    if (body.taskIds) await setTasks(db, s.household_id, params.streakId, body.taskIds);
    return oneStreak(db, params.streakId);
  },
});

export const removeStreak = endpoint({
  method: "DELETE",
  path: "/streaks/{streakId}",
  tag: "Streaks",
  summary: "Remove a streak (rewards already given stay)",
  access: "account",
  params: z.object({ streakId: Id }),
  response: Ok,
  async handler({ db, params }) {
    const removed = must(await db.from("streaks").delete().eq("id", params.streakId).select("id"));
    if (!removed.length) throw new ApiError("not_found", "Streak not found");
    return ok;
  },
});

const KidStreak = z
  .object({
    streakId: Id,
    name: z.string(),
    daysRequired: z.number().int(),
    bonusPoints: z.number().int(),
    skipWeekends: z.boolean(),
    run: z.object({
      length: z.number().int().describe("Days in a row so far"),
      start: z.string().nullable(),
      todayDone: z.boolean(),
      restDay: z.boolean(),
      todayLeft: z.array(Id).describe("Tasks still to do today"),
      todayToGo: z.number().int(),
    }),
    week: z.array(z.object({ day: z.string(), state: z.enum(["done", "missed", "today", "upcoming", "rest"]) })),
    month: z
      .array(
        z.object({
          day: z.string(),
          state: z.enum(["done", "missed", "today", "upcoming", "rest"]),
          excused: z.boolean().describe("A parent counted it"),
          reward: z.boolean().describe("A reward was reached that day"),
          nextReward: z.boolean().describe("The next reward lands here if no day is missed"),
        }),
      )
      .describe("Every day of the month asked for (default: this month)"),
    nextReward: z.object({ at: z.number().int(), daysToGo: z.number().int() }),
    fourInARow: z.object({
      points: z.number().int(),
      rewardsSoFar: z.number().int().describe("Toward the next bonus, 0–3"),
      daysToGo: z.number().int(),
    }),
  })
  .meta({ id: "KidStreak" });

export const getKidStreaks = endpoint({
  method: "GET",
  path: "/kids/{kidId}/streaks",
  tag: "Streaks",
  summary: "A kid's streaks: days in a row, this week, a month calendar, the next reward — and the arcade",
  access: "member",
  params: z.object({ kidId: Id }),
  query: z.object({
    month: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
      .optional()
      .describe("YYYY-MM for the calendar; default this month"),
  }),
  response: z
    .object({
      streaks: z.array(KidStreak),
      arcade: z.object({ mode: z.enum(["locked", "random", "pick"]), streakDays: z.number().int(), pickAt: z.number().int() }),
      granted: z.number().int().describe("Rewards given just now"),
    })
    .meta({ id: "KidStreaks" }),
  async handler({ db, params, query }) {
    const { householdId, timezone } = await kidHousehold(db, params.kidId);
    return kidStreaks(db, householdId, params.kidId, timezone, query.month);
  },
});

export const excuseDay = endpoint({
  method: "PUT",
  path: "/streaks/{streakId}/kids/{kidId}/excused/{day}",
  tag: "Streaks",
  summary: "Count a day for a kid's streak (sick, away…) so it doesn't break",
  access: "account",
  params: z.object({ streakId: Id, kidId: Id, day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  response: Ok,
  async handler({ db, params }) {
    const { householdId } = await kidHousehold(db, params.kidId);
    const tz = await householdTimezone(db, householdId);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
    if (params.day > today) throw new ApiError("invalid", "That day hasn't happened yet.");
    const { error } = await db
      .from("streak_excused_days")
      .upsert({ household_id: householdId, streak_id: params.streakId, kid_id: params.kidId, day: params.day }, { onConflict: "streak_id,kid_id,day", ignoreDuplicates: true });
    if (error) must({ data: null, error });
    await kidStreaks(db, householdId, params.kidId, tz);
    return ok;
  },
});

export const unexcuseDay = endpoint({
  method: "DELETE",
  path: "/streaks/{streakId}/kids/{kidId}/excused/{day}",
  tag: "Streaks",
  summary: "Stop counting an excused day",
  access: "account",
  params: z.object({ streakId: Id, kidId: Id, day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  response: Ok,
  async handler({ db, params }) {
    must(
      await db
        .from("streak_excused_days")
        .delete()
        .eq("streak_id", params.streakId)
        .eq("kid_id", params.kidId)
        .eq("day", params.day)
        .select("day"),
    );
    return ok;
  },
});
