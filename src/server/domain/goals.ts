// Goal progress, for the progress bar and "next up".

export type Milestone = { id: string; name: string; emoji: string | null; points: number };

export type GoalView = {
  points: number;
  target: number;
  percent: number; // 0–100, whole
  done: boolean;
  next: { milestone: Milestone; pointsToGo: number } | null; // the next milestone not reached
  reached: Milestone[]; // milestones reached, lowest first
};

export function goalView(points: number, target: number, milestones: Milestone[]): GoalView {
  const safeTarget = Math.max(1, target);
  const sorted = [...milestones].sort((a, b) => a.points - b.points);
  const reached = sorted.filter((m) => m.points <= points);
  const nextMilestone = sorted.find((m) => m.points > points && m.points < safeTarget);
  return {
    points,
    target: safeTarget,
    percent: Math.max(0, Math.min(100, Math.floor((points / safeTarget) * 100))),
    done: points >= safeTarget,
    next: nextMilestone ? { milestone: nextMilestone, pointsToGo: nextMilestone.points - points } : null,
    reached,
  };
}

// Milestones newly reached when points go from `before` to `after` — for
// the celebration ("You unlocked Ice cream!").
export function milestonesCrossed(before: number, after: number, milestones: Milestone[]): Milestone[] {
  return milestones.filter((m) => m.points > before && m.points <= after).sort((a, b) => a.points - b.points);
}
