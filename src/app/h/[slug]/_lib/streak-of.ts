import type { KidHome } from "@/lib/v2/kid-home";

// Which streak each task is part of (task id → the streak's name), for
// marking streak tasks on the Tasks tab.
export function streakOf(home: KidHome): Record<string, string> {
  const map: Record<string, string> = {};
  for (const { streak } of home.streaks) for (const id of streak.taskIds) map[id] ??= streak.name;
  return map;
}
