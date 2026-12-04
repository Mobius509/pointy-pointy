import { describe, expect, it } from "vitest";
import { goalView, milestonesCrossed } from "./goals";

const ms = [
  { id: "b", name: "Amazon $25", emoji: null, points: 1250 },
  { id: "a", name: "Ice cream", emoji: "🍦", points: 750 },
];

describe("goalView", () => {
  it("shows progress and the next milestone", () => {
    const v = goalView(810, 5000, ms);
    expect(v).toMatchObject({ percent: 16, done: false, next: { milestone: { id: "b" }, pointsToGo: 440 } });
    expect(v.reached.map((m) => m.id)).toEqual(["a"]);
  });
  it("caps at 100% and is done at the target", () => {
    expect(goalView(6000, 5000, ms)).toMatchObject({ percent: 100, done: true, next: null });
  });
  it("copes with negative points and a zero target", () => {
    expect(goalView(-5, 0, []).percent).toBe(0);
  });
});

describe("milestonesCrossed", () => {
  it("lists milestones passed by new points, in order", () => {
    expect(milestonesCrossed(700, 1300, ms).map((m) => m.id)).toEqual(["a", "b"]);
    expect(milestonesCrossed(750, 800, ms)).toEqual([]);
  });
});
