// What each plan includes, and which plan a family is on right now.
//
// DRAFT: the free/Plus split below is a starting proposal, not decided.
// Change the numbers and switches here — everything else asks this file.

export type PlanId = "free" | "plus";

export type PlanFeatures = {
  maxKids: number;
  maxActiveGoalsPerKid: number;
  milestones: boolean; // stops on the way to a goal
  allGames: boolean; // false: the starter games only
  allCelebrations: boolean; // false: the starter celebrations only
  streakRewards: boolean; // bonus points + arcade tickets for streaks
  reminders: boolean; // daily "log your points" nudges
  themes: boolean; // kid colours
};

export const PLANS: Record<PlanId, PlanFeatures> = {
  free: {
    maxKids: 1,
    maxActiveGoalsPerKid: 1,
    milestones: false,
    allGames: false,
    allCelebrations: false,
    streakRewards: false,
    reminders: true,
    themes: true,
  },
  plus: {
    maxKids: 8,
    maxActiveGoalsPerKid: 5,
    milestones: true,
    allGames: true,
    allCelebrations: true,
    streakRewards: true,
    reminders: true,
    themes: true,
  },
};

// The starter games and celebrations on the free plan.
export const STARTER_GAMES = ["worm", "whack"] as const;
export const STARTER_CELEBRATIONS = ["confetti", "fireworks", "avatar-boom"] as const;

// A family's entitlements row (see the entitlements table).
export type Entitlement = {
  plan: PlanId;
  status: "active" | "trialing" | "past_due" | "cancelled" | "expired";
  current_period_end: string | null;
};

// Grace period after a failed renewal before Plus switches off.
export const PAST_DUE_GRACE_DAYS = 7;

// The plan in effect now: Plus while it's active or trialing and the period
// hasn't ended; during a failed renewal, for a short grace period;
// otherwise free. A cancelled Plus runs to the end of what was paid for.
export function effectivePlan(e: Entitlement | null, now: Date = new Date()): PlanId {
  if (!e || e.plan === "free") return "free";
  const end = e.current_period_end ? new Date(e.current_period_end).getTime() : null;
  const t = now.getTime();
  switch (e.status) {
    case "active":
    case "trialing":
    case "cancelled":
      return end === null || end > t ? "plus" : "free";
    case "past_due":
      return end !== null && end + PAST_DUE_GRACE_DAYS * 86_400_000 > t ? "plus" : "free";
    default:
      return "free";
  }
}

export const featuresFor = (e: Entitlement | null, now?: Date): PlanFeatures => PLANS[effectivePlan(e, now)];

// "Can they add one more?" checks, for the API to call before a write.
export type LimitCheck = { ok: true } | { ok: false; reason: string; upgrade: true };

export function canAddKid(features: PlanFeatures, currentKids: number): LimitCheck {
  return currentKids < features.maxKids
    ? { ok: true }
    : { ok: false, reason: features.maxKids === 1 ? "Your plan includes one kid." : `Your plan includes ${features.maxKids} kids.`, upgrade: true };
}

export function canAddGoal(features: PlanFeatures, activeGoalsForKid: number): LimitCheck {
  return activeGoalsForKid < features.maxActiveGoalsPerKid
    ? { ok: true }
    : {
        ok: false,
        reason:
          features.maxActiveGoalsPerKid === 1
            ? "Your plan includes one goal at a time."
            : `Your plan includes ${features.maxActiveGoalsPerKid} goals at a time.`,
        upgrade: true,
      };
}

export function canPlay(features: PlanFeatures, game: string): boolean {
  return features.allGames || (STARTER_GAMES as readonly string[]).includes(game);
}

export function canAddMilestones(features: PlanFeatures): LimitCheck {
  return features.milestones ? { ok: true } : { ok: false, reason: "Milestones are part of Plus.", upgrade: true };
}
