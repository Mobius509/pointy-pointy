import { z } from "zod";
import type { Database } from "@/server/db/types";

// The shapes the API returns (camelCase), and how database rows become
// them. These feed the OpenAPI spec and, from it, the iOS app's models.

type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

export const Id = z.uuid();
const Timestamp = z.string().describe("ISO 8601 date-time");
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("YYYY-MM-DD, in the family's timezone");
export const Frequency = z.enum(["daily", "weekly", "biweekly", "monthly", "yearly"]);

export const Household = z
  .object({ id: Id, slug: z.string(), name: z.string(), timezone: z.string() })
  .meta({ id: "Household" });
export const toHousehold = (r: Row<"households">): z.infer<typeof Household> => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  timezone: r.timezone,
});

export const Kid = z
  .object({
    id: Id,
    householdId: Id,
    name: z.string(),
    avatar: z.string(),
    hue: z.number().int().nullable(),
    initials: z.string().nullable(),
    reminderTime: z.string().nullable().describe("HH:MM:SS, the family's timezone"),
    sortOrder: z.number().int(),
    archived: z.boolean(),
  })
  .meta({ id: "Kid" });
export const toKid = (r: Row<"kids">): z.infer<typeof Kid> => ({
  id: r.id,
  householdId: r.household_id,
  name: r.name,
  avatar: r.avatar,
  hue: r.hue,
  initials: r.initials,
  reminderTime: r.reminder_time,
  sortOrder: r.sort_order,
  archived: r.archived_at !== null,
});

export const Task = z
  .object({
    id: Id,
    name: z.string(),
    description: z.string().nullable(),
    points: z.number().int(),
    frequency: Frequency,
    sortOrder: z.number().int(),
    active: z.boolean(),
    kidIds: z.array(Id).describe("Who it's for; empty means every kid"),
  })
  .meta({ id: "Task" });
export const toTask = (r: Row<"tasks">, kidIds: string[] = []): z.infer<typeof Task> => ({
  id: r.id,
  name: r.name,
  description: r.description,
  points: r.points,
  frequency: r.frequency,
  sortOrder: r.sort_order,
  active: r.active,
  kidIds,
});

export const Completion = z
  .object({
    id: Id,
    kidId: Id,
    taskId: Id.nullable(),
    kind: z.enum(["task", "proposal"]),
    name: z.string(),
    points: z.number().int().nullable(),
    periodKey: z.string().nullable(),
    completedOn: Day,
    status: z.enum(["pending", "approved", "denied", "undone"]),
    note: z.string().nullable(),
    createdAt: Timestamp,
    decidedAt: Timestamp.nullable(),
  })
  .meta({ id: "Completion" });
export const toCompletion = (r: Row<"completions">): z.infer<typeof Completion> => ({
  id: r.id,
  kidId: r.kid_id,
  taskId: r.task_id,
  kind: r.kind,
  name: r.name,
  points: r.points,
  periodKey: r.period_key,
  completedOn: r.completed_on,
  status: r.status,
  note: r.note,
  createdAt: r.created_at,
  decidedAt: r.decided_at,
});

export const PointEntry = z
  .object({
    id: Id,
    kidId: Id,
    amount: z.number().int(),
    kind: z.enum(["task", "proposal", "bonus", "streak_reward", "adjustment", "reversal"]),
    label: z.string(),
    note: z.string().nullable(),
    completionId: Id.nullable(),
    reversesId: Id.nullable(),
    createdAt: Timestamp,
  })
  .meta({ id: "PointEntry" });
export const toPointEntry = (r: Row<"point_entries">): z.infer<typeof PointEntry> => ({
  id: r.id,
  kidId: r.kid_id,
  amount: r.amount,
  kind: r.kind,
  label: r.label,
  note: r.note,
  completionId: r.completion_id,
  reversesId: r.reverses_id,
  createdAt: r.created_at,
});

export const Milestone = z
  .object({ id: Id, name: z.string(), emoji: z.string().nullable(), points: z.number().int() })
  .meta({ id: "Milestone" });
export const toMilestone = (r: Row<"goal_milestones">): z.infer<typeof Milestone> => ({
  id: r.id,
  name: r.name,
  emoji: r.emoji,
  points: r.points,
});

export const Goal = z
  .object({
    id: Id,
    kidId: Id,
    name: z.string(),
    emoji: z.string().nullable(),
    targetPoints: z.number().int(),
    status: z.enum(["active", "redeemed", "cancelled"]),
    startedAt: Timestamp,
    endedAt: Timestamp.nullable(),
    points: z.number().int().describe("Earned while the goal ran"),
    percent: z.number().int(),
    milestones: z.array(Milestone).describe("Without Plus: still listed for parents (inactive), empty for kids"),
    milestonesActive: z.boolean().describe("false: the family isn't on Plus — milestones are kept but paused"),
    next: z.object({ milestone: Milestone, pointsToGo: z.number().int() }).nullable(),
  })
  .meta({ id: "Goal" });

export const Streak = z
  .object({
    id: Id,
    name: z.string(),
    daysRequired: z.number().int(),
    bonusPoints: z.number().int(),
    fourInARowPoints: z.number().int().describe("Extra points for 4 rewards in a row"),
    tasksNeeded: z.number().int().nullable().describe("null: every task in it"),
    skipWeekends: z.boolean(),
    active: z.boolean(),
    taskIds: z.array(Id),
  })
  .meta({ id: "Streak" });
export const toStreak = (r: Row<"streaks">, taskIds: string[]): z.infer<typeof Streak> => ({
  id: r.id,
  name: r.name,
  daysRequired: r.days_required,
  bonusPoints: r.bonus_points,
  fourInARowPoints: r.four_in_a_row_points,
  tasksNeeded: r.tasks_needed,
  skipWeekends: r.skip_weekends,
  active: r.active,
  taskIds,
});

export const Device = z
  .object({
    id: Id,
    name: z.string().nullable(),
    platform: z.enum(["ios", "web"]),
    lastSeenAt: Timestamp.nullable(),
    revoked: z.boolean(),
    createdAt: Timestamp,
  })
  .meta({ id: "Device" });
export const toDevice = (r: Row<"kid_devices">): z.infer<typeof Device> => ({
  id: r.id,
  name: r.name,
  platform: r.platform as "ios" | "web",
  lastSeenAt: r.last_seen_at,
  revoked: r.revoked_at !== null,
  createdAt: r.created_at,
});

export const Plan = z
  .object({
    plan: z.enum(["free", "plus"]).describe("In effect now"),
    status: z.string(),
    renewsOrEndsAt: Timestamp.nullable(),
    features: z.object({
      maxKids: z.number().int(),
      maxActiveGoalsPerKid: z.number().int(),
      milestones: z.boolean(),
      games: z.boolean().describe("The arcade"),
      allCelebrations: z.boolean(),
      streakRewards: z.boolean(),
      reminders: z.boolean(),
      themes: z.boolean(),
    }),
  })
  .meta({ id: "Plan" });

export const Ok = z.object({ ok: z.literal(true) }).meta({ id: "Ok" });
export const ok = { ok: true as const };
