// Streak arithmetic, kept free of the database so it's easy to reason
// about (and test). Dates are YYYY-MM-DD in the family's timezone.
import { addDays } from "./time";

export type StreakRun = {
  length: number; // days in a row, counting today if today is done
  days: string[]; // the counted days, oldest first
  start: string | null; // first day of the run
  todayDone: boolean;
  restDay: boolean; // today is a weekend and the streak skips weekends
  todayLeft: string[]; // task ids not done today (any of them can count)
  todayToGo: number; // how many more of them today needs
};

// Saturday or Sunday (dates are calendar days, so UTC noon is safe).
export const isWeekend = (day: string) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());

export type StreakDayRules = {
  skipWeekends?: boolean;
  tasksNeeded?: number | null; // how many of the tasks make a day (null: all of them)
  excused?: Set<string>; // days a parent counted anyway
};

// The streak's rule for a day: whether it's a rest day (a weekend with "skip
// weekends" — neither counts nor breaks the run), how many of its tasks
// were done, and whether that's enough (or a parent counted it).
export function streakDay(
  taskIds: string[],
  doneDays: Map<string, Set<string>>, // task id → days it was done (approved)
  { skipWeekends = false, tasksNeeded = null, excused = new Set() }: StreakDayRules = {},
) {
  const need = taskIds.length ? Math.min(tasksNeeded ?? taskIds.length, taskIds.length) : 0;
  const doneCount = (day: string) => taskIds.filter((t) => doneDays.get(t)?.has(day)).length;
  const rest = (day: string) => skipWeekends && isWeekend(day);
  const done = (day: string) => excused.has(day) || (need > 0 && doneCount(day) >= need);
  return { need, doneCount, rest, done };
}

// A day counts when enough of its tasks are done (above). The run is
// counted back from today when today is done, otherwise from yesterday — so
// the streak stays alive until midnight. Rest days are passed over: Friday
// then Monday is two in a row with "skip weekends".
export function streakRun(
  taskIds: string[],
  doneDays: Map<string, Set<string>>,
  today: string,
  { maxDays = 400, ...rules }: StreakDayRules & { maxDays?: number } = {},
): StreakRun {
  const day0 = streakDay(taskIds, doneDays, rules);
  const restDay = day0.rest(today);
  const todayDone = !restDay && day0.done(today);
  const counted: string[] = [];
  let day = todayDone ? today : addDays(today, -1);
  for (let looked = 0; looked < maxDays; looked++, day = addDays(day, -1)) {
    if (day0.rest(day)) continue;
    if (!day0.done(day)) break;
    counted.push(day);
  }
  counted.reverse();
  return {
    length: counted.length,
    days: counted,
    start: counted[0] ?? null,
    todayDone,
    restDay,
    todayLeft: restDay || todayDone ? [] : taskIds.filter((t) => !doneDays.get(t)?.has(today)),
    todayToGo: restDay || todayDone ? 0 : Math.max(0, day0.need - day0.doneCount(today)),
  };
}

// Every reward the run has reached: at N, 2N, 3N… counted days. `number`:
// which reward in a row it is.
export function rewardSteps(run: StreakRun, daysRequired: number): { number: number; reachedOn: string }[] {
  if (daysRequired < 1) return [];
  const steps = [];
  for (let k = 1; k * daysRequired <= run.length; k++) {
    steps.push({ number: k, reachedOn: run.days[k * daysRequired - 1] });
  }
  return steps;
}

// The next reward: which day count it's at and how many more days.
export function nextReward(run: StreakRun, daysRequired: number) {
  const at = (Math.floor(run.length / daysRequired) + 1) * daysRequired;
  return { at, daysToGo: at - run.length };
}

// What using an arcade ticket does right now, from the kid's best current
// streak: nothing without a streak going, a random game once there is one,
// and their pick of game after two weeks in a row (two school weeks — 10
// days — for a streak that skips weekends).
export type ArcadeMode = "locked" | "random" | "pick";
export function arcadeMode(runs: { length: number; skipWeekends: boolean }[]): {
  mode: ArcadeMode;
  streakDays: number;
  pickAt: number;
} {
  let best = 0;
  let pickAt = 14;
  let pick = false;
  for (const r of runs) {
    const need = r.skipWeekends ? 10 : 14;
    if (r.length >= need) pick = true;
    if (r.length > best) {
      best = r.length;
      pickAt = need;
    }
  }
  return { mode: pick ? "pick" : best > 0 ? "random" : "locked", streakDays: best, pickAt };
}

// This week (Monday on) for the streak card's day pills: each day done,
// missed, today (not done yet), still to come, or a rest day (a weekend in a
// streak that skips them).
export type WeekDay = { day: string; state: "done" | "missed" | "today" | "upcoming" | "rest" };
export function streakWeek(
  taskIds: string[],
  doneDays: Map<string, Set<string>>,
  today: string,
  rules: StreakDayRules = {},
): WeekDay[] {
  const day0 = streakDay(taskIds, doneDays, rules);
  const dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const monday = addDays(today, -dow);
  const week: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(monday, i);
    week.push({
      day,
      state: day0.rest(day)
        ? "rest"
        : day0.done(day)
          ? "done"
          : day < today
            ? "missed"
            : day === today
              ? "today"
              : "upcoming",
    });
  }
  return week;
}

// The streak just ended: no run now, but there was one that finished in
// the last few (counted) days — for the "you lost your streak" greeting.
export function brokeRecently(
  taskIds: string[],
  doneDays: Map<string, Set<string>>,
  today: string,
  { within = 3, ...rules }: StreakDayRules & { within?: number } = {},
): boolean {
  const day0 = streakDay(taskIds, doneDays, rules);
  let day = addDays(today, -1);
  for (let counted = 0; counted < within; day = addDays(day, -1)) {
    if (day0.rest(day)) continue;
    counted++;
    if (day0.done(day)) return true;
  }
  return false;
}

// The rewards a run has reached that haven't been granted yet — what the
// server passes to grant_streak_reward (one per day reached), with where
// each falls in the run (1st, 2nd… in a row; every 4th earns the bonus).
export function rewardsToGrant(
  run: StreakRun,
  daysRequired: number,
  alreadyGranted: Iterable<string>,
): { day: string; inARow: number }[] {
  const granted = new Set(alreadyGranted);
  return rewardSteps(run, daysRequired)
    .filter((s) => !granted.has(s.reachedOn))
    .map((s) => ({ day: s.reachedOn, inARow: s.number }));
}

// "4 in a row": four rewards without a break (four weeks, for a reward
// every 7 days) earn the streak's bonus points; then it counts again.
export const BONUS_EVERY = 4;

export function fourInARow(run: StreakRun, daysRequired: number) {
  const rewards = daysRequired < 1 ? 0 : Math.floor(run.length / daysRequired);
  const nextAt = (Math.floor(rewards / BONUS_EVERY) + 1) * BONUS_EVERY; // the reward that brings it
  return {
    rewardsSoFar: rewards % BONUS_EVERY, // toward the next bonus (0–3)
    daysToGo: nextAt * daysRequired - run.length,
  };
}

// A month of a streak for the calendar: every day done (or counted by a
// parent), missed, a rest day, today, or still to come — with the days a
// reward was reached ringed, and the day the next one lands if the run
// keeps going. `month` is YYYY-MM.
export type MonthDay = {
  day: string;
  state: "done" | "missed" | "today" | "upcoming" | "rest";
  excused: boolean;
  reward: boolean; // a reward was reached that day
  nextReward: boolean; // the next reward lands here if nothing is missed
};
export function streakMonth(
  taskIds: string[],
  doneDays: Map<string, Set<string>>,
  today: string,
  month: string,
  { rewardDays = new Set<string>(), daysToNextReward = null, ...rules }: StreakDayRules & {
    rewardDays?: Set<string>;
    daysToNextReward?: number | null; // counted days still to go (from today, if today isn't done)
  } = {},
): MonthDay[] {
  const day0 = streakDay(taskIds, doneDays, rules);
  const excused = rules.excused ?? new Set<string>();

  // Walk forward over counted (non-rest) days to where the next reward lands.
  let nextOn: string | null = null;
  if (daysToNextReward !== null && daysToNextReward > 0) {
    let left = daysToNextReward;
    let d = day0.done(today) && !day0.rest(today) ? addDays(today, 1) : today;
    for (let guard = 0; guard < 800; guard++, d = addDays(d, 1)) {
      if (day0.rest(d)) continue;
      if (--left === 0) {
        nextOn = d;
        break;
      }
    }
  }

  const days: MonthDay[] = [];
  for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) {
    const state: MonthDay["state"] = day0.rest(d)
      ? "rest"
      : day0.done(d) && d <= today
        ? "done"
        : d < today
          ? "missed"
          : d === today
            ? "today"
            : "upcoming";
    days.push({
      day: d,
      state,
      excused: excused.has(d) && state === "done",
      reward: rewardDays.has(d),
      nextReward: d === nextOn,
    });
  }
  return days;
}
