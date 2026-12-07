import { describe, expect, it } from "vitest";
import { reminderText } from "./reminders";

describe("reminderText", () => {
  it("says nothing when they're all done", () => {
    expect(reminderText({ left: 0, streak: null })).toBeNull();
  });
  it("counts what's left, and mentions a streak at risk", () => {
    expect(reminderText({ left: 1, streak: null })?.body).toBe("You have 1 task left today.");
    expect(reminderText({ left: 2, streak: { name: "Mornings", days: 6 } })?.body).toBe(
      "You have 2 tasks left today. Keep your 6-day Mornings streak going!",
    );
  });
  it("a test always says something", () => {
    expect(reminderText({ left: 0, streak: null, test: true })?.title).toBe("Test reminder ⭐");
  });
});
