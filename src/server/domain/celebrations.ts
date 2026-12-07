// The celebrations, and which one plays. Free plays the starter ones;
// Plus, all of them. The server picks so web and iOS agree.
import type { PlanFeatures } from "./plans";
import { STARTER_CELEBRATIONS } from "./plans";

// Built so far (more come over from the old app, one at a time).
export const CELEBRATIONS = [{ id: "confetti", name: "Confetti shower" }] as const;
export type CelebrationId = (typeof CELEBRATIONS)[number]["id"];

export function availableCelebrations(features: PlanFeatures): CelebrationId[] {
  return CELEBRATIONS.map((c) => c.id).filter((id) => features.allCelebrations || (STARTER_CELEBRATIONS as readonly string[]).includes(id));
}

export function pickCelebration(features: PlanFeatures, random: () => number = Math.random): CelebrationId {
  const ids = availableCelebrations(features);
  return ids[Math.floor(random() * ids.length)] ?? "confetti";
}

// Points that earn a celebration: earned or given (not undos, redemptions
// or entries that were since undone).
export const CELEBRATED_KINDS = ["task", "proposal", "bonus", "streak_reward"] as const;
