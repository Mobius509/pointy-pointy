// The arcade's games, and which one a ticket plays. Shared by web and iOS
// through the API: the server decides, the apps just show it.
import type { ArcadeMode } from "./streaks";

export const GAMES = [{ id: "worm", name: "Worm", blurb: "Eat the berries, grow longer, don't bite your tail." }] as const;
export type GameId = (typeof GAMES)[number]["id"];
export const isGame = (id: string): id is GameId => GAMES.some((g) => g.id === id);

export type TicketChoice = { ok: true; game: GameId } | { ok: false; reason: string };

// Locked (no streak going): tickets wait. Random: the arcade picks. Pick
// (two weeks in a row): the kid chooses.
export function chooseGame(mode: ArcadeMode, wanted: string | undefined, random: () => number = Math.random): TicketChoice {
  if (mode === "locked") return { ok: false, reason: "Start a streak to use your tickets." };
  if (mode === "random" || !wanted) return { ok: true, game: GAMES[Math.floor(random() * GAMES.length)].id };
  return isGame(wanted) ? { ok: true, game: wanted } : { ok: false, reason: "That game isn't in the arcade." };
}
