import { playConfetti, stopConfetti } from "./confetti";

// The new app's celebrations (ids match src/server/domain/celebrations.ts).
export const PLAYERS: Record<string, { play: () => Promise<void>; stop: () => void }> = {
  confetti: { play: playConfetti, stop: stopConfetti },
};
