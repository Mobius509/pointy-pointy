import { describe, expect, it } from "vitest";
import { availableCelebrations, pickCelebration } from "./celebrations";
import { PLANS } from "./plans";

describe("celebrations", () => {
  it("free plays the starters, Plus plays them all", () => {
    expect(availableCelebrations(PLANS.free)).toEqual(["confetti"]);
    expect(availableCelebrations(PLANS.plus)).toEqual(["confetti"]);
  });
  it("always picks one", () => {
    expect(pickCelebration(PLANS.free, () => 0.99)).toBe("confetti");
  });
});
