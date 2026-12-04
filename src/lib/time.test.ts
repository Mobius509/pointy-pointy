import { describe, expect, it } from "vitest";
import { addDays, computePeriodKey, localTimeInTimezone, todayInTimezone } from "./time";

describe("todayInTimezone", () => {
  // 2026-03-01 03:30 UTC is still Feb 28 evening in Los Angeles.
  const now = new Date("2026-03-01T03:30:00Z");
  it("uses the family's timezone, not the server's", () => {
    expect(todayInTimezone("America/Los_Angeles", now)).toBe("2026-02-28");
    expect(todayInTimezone("Europe/London", now)).toBe("2026-03-01");
  });
});

describe("addDays", () => {
  it("crosses months and leap days", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("ignores daylight saving changes", () => {
    expect(addDays("2026-03-07", 1)).toBe("2026-03-08"); // US DST starts
    expect(addDays("2026-11-01", 1)).toBe("2026-11-02"); // US DST ends
  });
});

describe("localTimeInTimezone", () => {
  it("is 24h HH:MM in the timezone", () => {
    expect(localTimeInTimezone("America/New_York", new Date("2026-07-04T23:05:00Z"))).toBe("19:05");
  });
});

describe("computePeriodKey", () => {
  const tz = "America/New_York";
  const at = (iso: string) => new Date(iso);
  it("buckets daily, monthly and yearly by the local date", () => {
    // 02:00 UTC on Jan 1 is still Dec 31 in New York.
    const nye = at("2027-01-01T02:00:00Z");
    expect(computePeriodKey("daily", tz, nye)).toBe("D-2026-12-31");
    expect(computePeriodKey("monthly", tz, nye)).toBe("M-2026-12");
    expect(computePeriodKey("yearly", tz, nye)).toBe("Y-2026");
  });
  it("weeks start on Monday (ISO weeks)", () => {
    const sunday = computePeriodKey("weekly", tz, at("2026-12-06T17:00:00Z"));
    const monday = computePeriodKey("weekly", tz, at("2026-12-07T17:00:00Z"));
    expect(sunday).toBe("W-2026-49");
    expect(monday).toBe("W-2026-50");
  });
  it("uses the ISO year at the year boundary", () => {
    // Thu 2026-12-31 is in ISO week 53 of 2026; Mon 2027-01-04 starts week 1.
    expect(computePeriodKey("weekly", tz, at("2026-12-31T17:00:00Z"))).toBe("W-2026-53");
    expect(computePeriodKey("weekly", tz, at("2027-01-04T17:00:00Z"))).toBe("W-2027-01");
  });
  it("pairs weeks for biweekly", () => {
    const w1 = computePeriodKey("biweekly", tz, at("2026-01-05T17:00:00Z")); // week 2
    const w2 = computePeriodKey("biweekly", tz, at("2026-01-12T17:00:00Z")); // week 3
    const w3 = computePeriodKey("biweekly", tz, at("2026-01-19T17:00:00Z")); // week 4
    expect(w2).toBe(w3);
    expect(w1).not.toBe(w2);
  });
});
