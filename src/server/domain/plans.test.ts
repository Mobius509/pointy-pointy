import { describe, expect, it } from "vitest";
import { PLANS, canAddGoal, canAddKid, canAddMilestones, canPlay, effectivePlan, featuresFor } from "./plans";

const now = new Date("2026-12-04T12:00:00Z");
const later = "2027-01-04T12:00:00Z";
const earlier = "2026-11-30T12:00:00Z";

describe("effectivePlan", () => {
  it("is free without a subscription", () => {
    expect(effectivePlan(null, now)).toBe("free");
    expect(effectivePlan({ plan: "free", status: "active", current_period_end: null }, now)).toBe("free");
  });
  it("is Plus while active or trialing", () => {
    expect(effectivePlan({ plan: "plus", status: "active", current_period_end: later }, now)).toBe("plus");
    expect(effectivePlan({ plan: "plus", status: "trialing", current_period_end: later }, now)).toBe("plus");
  });
  it("a cancelled Plus runs to the end of what was paid for", () => {
    expect(effectivePlan({ plan: "plus", status: "cancelled", current_period_end: later }, now)).toBe("plus");
    expect(effectivePlan({ plan: "plus", status: "cancelled", current_period_end: earlier }, now)).toBe("free");
  });
  it("a failed renewal gets a week's grace", () => {
    expect(effectivePlan({ plan: "plus", status: "past_due", current_period_end: "2026-12-01T12:00:00Z" }, now)).toBe("plus");
    expect(effectivePlan({ plan: "plus", status: "past_due", current_period_end: "2026-11-20T12:00:00Z" }, now)).toBe("free");
  });
  it("expired is free", () => {
    expect(effectivePlan({ plan: "plus", status: "expired", current_period_end: later }, now)).toBe("free");
  });
});

describe("limits", () => {
  it("caps kids and goals by plan", () => {
    expect(canAddKid(PLANS.free, 0)).toEqual({ ok: true });
    expect(canAddKid(PLANS.free, 1)).toMatchObject({ ok: false, reason: "Your plan includes one kid.", upgrade: true });
    expect(canAddKid(PLANS.plus, 7)).toEqual({ ok: true });
    expect(canAddGoal(PLANS.free, 1)).toMatchObject({ ok: false, reason: "Your plan includes one goal at a time." });
    expect(canAddGoal(PLANS.plus, 1)).toEqual({ ok: true });
    expect(canAddMilestones(PLANS.free)).toMatchObject({ ok: false, reason: "Milestones are part of Plus." });
    expect(canAddMilestones(PLANS.plus)).toEqual({ ok: true });
  });
  it("free plays the starter games; Plus plays them all", () => {
    expect(canPlay(PLANS.free, "worm")).toBe(true);
    expect(canPlay(PLANS.free, "plinko")).toBe(false);
    expect(canPlay(featuresFor({ plan: "plus", status: "active", current_period_end: later }, now), "plinko")).toBe(true);
  });
});
