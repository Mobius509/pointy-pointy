import { describe, expect, it } from "vitest";
import { arcadeMode, brokeRecently, nextReward, rewardSteps, streakMonth, streakRun, streakWeek } from "./streaks";
import { addDays } from "./time";

// task id → the days it was done
const done = (entries: Record<string, string[]>) =>
  new Map(Object.entries(entries).map(([t, days]) => [t, new Set(days)]));

// Wed 2026-12-02 … dates below are around that week.
const TODAY = "2026-12-02";

describe("streakRun", () => {
  it("counts back from today when today is done", () => {
    const run = streakRun(["a"], done({ a: ["2026-11-30", "2026-12-01", TODAY] }), TODAY);
    expect(run).toMatchObject({ length: 3, start: "2026-11-30", todayDone: true, todayToGo: 0 });
  });

  it("stays alive until midnight: counts from yesterday when today isn't done", () => {
    const run = streakRun(["a"], done({ a: ["2026-11-30", "2026-12-01"] }), TODAY);
    expect(run).toMatchObject({ length: 2, todayDone: false, todayLeft: ["a"], todayToGo: 1 });
  });

  it("a missed day breaks it", () => {
    const run = streakRun(["a"], done({ a: ["2026-11-29", "2026-12-01"] }), TODAY);
    expect(run.length).toBe(1);
  });

  it("needs every task unless tasksNeeded says otherwise", () => {
    const days = done({ a: ["2026-12-01"], b: [] });
    expect(streakRun(["a", "b"], days, TODAY).length).toBe(0);
    expect(streakRun(["a", "b"], days, TODAY, { tasksNeeded: 1 }).length).toBe(1);
  });

  it("skips weekends without breaking (Fri then Mon is two in a row)", () => {
    // Fri 2026-11-27, Mon 2026-11-30, Tue 2026-12-01
    const days = done({ a: ["2026-11-27", "2026-11-30", "2026-12-01"] });
    expect(streakRun(["a"], days, TODAY).length).toBe(2);
    expect(streakRun(["a"], days, TODAY, { skipWeekends: true }).length).toBe(3);
  });

  it("is a rest day on a weekend that's skipped", () => {
    const run = streakRun(["a"], done({ a: ["2026-12-04"] }), "2026-12-05", { skipWeekends: true });
    expect(run).toMatchObject({ restDay: true, length: 1, todayToGo: 0 });
  });

  it("a day a parent counted (excused) counts", () => {
    const run = streakRun(["a"], done({ a: ["2026-11-30"] }), TODAY, { excused: new Set(["2026-12-01"]) });
    expect(run.length).toBe(2);
  });

  it("no tasks, no streak", () => {
    expect(streakRun([], done({}), TODAY).length).toBe(0);
  });
});

describe("rewards", () => {
  const run = streakRun(["a"], done({ a: ["2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01"] }), TODAY);
  it("reaches a reward every N days", () => {
    expect(run.length).toBe(7);
    expect(rewardSteps(run, 3)).toEqual([
      { number: 1, reachedOn: "2026-11-27" },
      { number: 2, reachedOn: "2026-11-30" },
    ]);
    expect(nextReward(run, 3)).toEqual({ at: 9, daysToGo: 2 });
  });
  it("ignores nonsense targets", () => {
    expect(rewardSteps(run, 0)).toEqual([]);
  });
});

describe("arcadeMode", () => {
  it("is locked without a streak, random with one, pick after two weeks", () => {
    expect(arcadeMode([]).mode).toBe("locked");
    expect(arcadeMode([{ length: 3, skipWeekends: false }]).mode).toBe("random");
    expect(arcadeMode([{ length: 14, skipWeekends: false }]).mode).toBe("pick");
    expect(arcadeMode([{ length: 10, skipWeekends: true }])).toEqual({ mode: "pick", streakDays: 10, pickAt: 10 });
  });
});

describe("streakWeek", () => {
  it("labels Monday to Sunday", () => {
    const week = streakWeek(["a"], done({ a: ["2026-11-30"] }), TODAY, { skipWeekends: true });
    expect(week.map((d) => d.state)).toEqual(["done", "missed", "today", "upcoming", "upcoming", "rest", "rest"]);
    expect(week[0].day).toBe("2026-11-30");
  });
});

describe("brokeRecently", () => {
  it("is true when a run ended in the last few days", () => {
    expect(brokeRecently(["a"], done({ a: ["2026-11-29"] }), TODAY)).toBe(true);
    expect(brokeRecently(["a"], done({ a: ["2026-11-20"] }), TODAY)).toBe(false);
  });
});

describe("rewardsToGrant", () => {
  it("lists reward days not granted yet", async () => {
    const { rewardsToGrant } = await import("./streaks");
    const run = streakRun(["a"], done({ a: ["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", TODAY] }), TODAY);
    expect(rewardsToGrant(run, 3, [])).toEqual([
      { day: "2026-11-29", inARow: 1 },
      { day: TODAY, inARow: 2 },
    ]);
    expect(rewardsToGrant(run, 3, ["2026-11-29"])).toEqual([{ day: TODAY, inARow: 2 }]);
  });
});

describe("fourInARow", () => {
  const days = (n: number) => Array.from({ length: n }, (_, i) => addDays(TODAY, i - n + 1));
  it("counts rewards toward the 4-in-a-row bonus, then starts again", async () => {
    const { fourInARow } = await import("./streaks");
    const at = (n: number) => fourInARow(streakRun(["a"], done({ a: days(n) }), TODAY), 7);
    expect(at(17)).toEqual({ rewardsSoFar: 2, daysToGo: 11 });
    expect(at(27)).toEqual({ rewardsSoFar: 3, daysToGo: 1 });
    expect(at(28)).toEqual({ rewardsSoFar: 0, daysToGo: 28 });
  });
});

describe("streakMonth", () => {
  it("marks each day of the month done, missed, today, upcoming or rest", () => {
    const days = done({ a: ["2026-12-01"] });
    const m = streakMonth(["a"], days, TODAY, "2026-12", { skipWeekends: true });
    expect(m).toHaveLength(31);
    expect(m[0]).toMatchObject({ day: "2026-12-01", state: "done" });
    expect(m[1]).toMatchObject({ day: TODAY, state: "today" });
    expect(m[2].state).toBe("upcoming");
    expect(m[4]).toMatchObject({ day: "2026-12-05", state: "rest" }); // Saturday
  });

  it("shows a past month as done or missed", () => {
    const m = streakMonth(["a"], done({ a: ["2026-11-03"] }), TODAY, "2026-11");
    expect(m).toHaveLength(30);
    expect(m[2].state).toBe("done");
    expect(m[3].state).toBe("missed");
  });

  it("flags days a parent counted, and reward days", () => {
    const m = streakMonth(["a"], done({}), TODAY, "2026-12", {
      excused: new Set(["2026-12-01"]),
      rewardDays: new Set(["2026-12-01"]),
    });
    expect(m[0]).toMatchObject({ state: "done", excused: true, reward: true });
  });

  it("rings the day the next reward lands, passing over rest days", () => {
    // Today (Wed) not done; 3 counted days to go: Wed, Thu, Fri.
    const m = streakMonth(["a"], done({}), TODAY, "2026-12", { skipWeekends: true, daysToNextReward: 3 });
    expect(m.find((d) => d.nextReward)?.day).toBe("2026-12-04");
    // Today done: counting starts tomorrow — Thu, Fri, (weekend), Mon.
    const m2 = streakMonth(["a"], done({ a: [TODAY] }), TODAY, "2026-12", { skipWeekends: true, daysToNextReward: 3 });
    expect(m2.find((d) => d.nextReward)?.day).toBe("2026-12-07");
  });
});
