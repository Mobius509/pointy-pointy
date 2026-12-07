import "server-only";
import type { Db } from "@/server/db/client";
import { serviceDb } from "@/server/db/client";
import { must } from "@/server/api/errors";
import { addDays, todayInTimezone } from "@/server/domain/time";
import { arcadeMode, fourInARow, nextReward, rewardsToGrant, streakMonth, streakRun, streakWeek, type MonthDay, type StreakRun, type WeekDay } from "@/server/domain/streaks";
import { planOf } from "./family";

export type KidStreak = {
  streakId: string;
  name: string;
  daysRequired: number;
  bonusPoints: number;
  skipWeekends: boolean;
  run: Pick<StreakRun, "length" | "start" | "todayDone" | "restDay" | "todayLeft" | "todayToGo">;
  week: WeekDay[];
  month: MonthDay[];
  nextReward: { at: number; daysToGo: number };
  fourInARow: { points: number; rewardsSoFar: number; daysToGo: number };
};

const LOOKBACK_DAYS = 400;

// A kid's streaks, worked out from their approved tasks — and any reward
// they've reached but not been given yet is granted now (on Plus). Called
// after approvals and whenever streaks are shown, so nothing is missed.
// `month` (YYYY-MM, default this month) is the one the calendar shows.
export async function kidStreaks(db: Db, householdId: string, kidId: string, timezone: string, month?: string) {
  const today = todayInTimezone(timezone);
  const shownMonth = month ?? today.slice(0, 7);
  const since = addDays(today, -LOOKBACK_DAYS);

  const [streaks, done, excused, rewards, plan] = await Promise.all([
    db.from("streaks").select("*, streak_tasks(task_id)").eq("household_id", householdId).eq("active", true),
    db
      .from("completions")
      .select("task_id, completed_on")
      .eq("kid_id", kidId)
      .eq("status", "approved")
      .not("task_id", "is", null)
      .gte("completed_on", since),
    db.from("streak_excused_days").select("streak_id, day").eq("kid_id", kidId).gte("day", since),
    db.from("streak_rewards").select("streak_id, reached_on").eq("kid_id", kidId),
    planOf(db, householdId),
  ]);

  const doneDays = new Map<string, Set<string>>();
  for (const c of must(done)) {
    if (!c.task_id) continue;
    if (!doneDays.has(c.task_id)) doneDays.set(c.task_id, new Set());
    doneDays.get(c.task_id)!.add(c.completed_on);
  }

  const result: KidStreak[] = [];
  const toGrant: { streakId: string; day: string; inARow: number }[] = [];
  for (const s of must(streaks)) {
    const taskIds = s.streak_tasks.map((t) => t.task_id);
    const rules = {
      skipWeekends: s.skip_weekends,
      tasksNeeded: s.tasks_needed,
      excused: new Set(must(excused).filter((e) => e.streak_id === s.id).map((e) => e.day)),
    };
    const run = streakRun(taskIds, doneDays, today, rules);
    const granted = must(rewards).filter((r) => r.streak_id === s.id).map((r) => r.reached_on);
    const reached = rewardsToGrant(run, s.days_required, granted);
    if (plan.features.streakRewards) for (const g of reached) toGrant.push({ streakId: s.id, ...g });
    const next = nextReward(run, s.days_required);
    result.push({
      streakId: s.id,
      name: s.name,
      daysRequired: s.days_required,
      bonusPoints: s.bonus_points,
      skipWeekends: s.skip_weekends,
      run: {
        length: run.length,
        start: run.start,
        todayDone: run.todayDone,
        restDay: run.restDay,
        todayLeft: run.todayLeft,
        todayToGo: run.todayToGo,
      },
      week: streakWeek(taskIds, doneDays, today, rules),
      // Reward rings only where rewards are on (Plus).
      month: streakMonth(taskIds, doneDays, today, shownMonth, {
        ...rules,
        rewardDays: new Set(plan.features.streakRewards ? [...granted, ...reached.map((g) => g.day)] : []),
        daysToNextReward: plan.features.streakRewards ? next.daysToGo : null,
      }),
      nextReward: next,
      fourInARow: { points: s.four_in_a_row_points, ...fourInARow(run, s.days_required) },
    });
  }

  // Server-only write: a family member can't grant their own rewards.
  if (toGrant.length) {
    const admin = serviceDb();
    for (const g of toGrant) {
      must(await admin.rpc("grant_streak_reward", { streak_id: g.streakId, kid_id: kidId, reached_on: g.day, in_a_row: g.inARow }));
    }
  }

  return {
    streaks: result,
    arcade: arcadeMode(result.map((s) => ({ length: s.run.length, skipWeekends: s.skipWeekends }))),
    granted: toGrant.length,
  };
}
