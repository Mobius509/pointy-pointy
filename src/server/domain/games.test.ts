import { describe, expect, it } from "vitest";
import { chooseGame, GAMES } from "./games";

describe("chooseGame", () => {
  it("keeps tickets waiting without a streak", () => {
    expect(chooseGame("locked", "worm")).toEqual({ ok: false, reason: "Start a streak to use your tickets." });
  });
  it("picks for the kid in random mode, whatever they asked for", () => {
    expect(chooseGame("random", "nope", () => 0)).toEqual({ ok: true, game: GAMES[0].id });
  });
  it("lets them pick after two weeks in a row — a real game only", () => {
    expect(chooseGame("pick", "worm")).toEqual({ ok: true, game: "worm" });
    expect(chooseGame("pick", "nope").ok).toBe(false);
  });
});
