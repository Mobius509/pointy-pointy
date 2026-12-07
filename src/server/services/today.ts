import "server-only";
import type { Db } from "@/server/db/client";
import { must } from "@/server/api/errors";
import { toTask } from "@/server/api/models";
import { addDays, computePeriodKey, todayInTimezone } from "@/server/domain/time";
import { kidHousehold } from "./family";

// A kid's tasks for now, each with where it stands this period (open,
// waiting for a parent, approved), and their suggestions waiting. Used by
// the kidToday endpoint and the daily reminder job.
export async function kidTodayView(db: Db, kidId: string) {
  const { householdId, timezone } = await kidHousehold(db, kidId);
  const today = todayInTimezone(timezone);
  const [tasks, done] = await Promise.all([
    db.from("tasks").select("*, task_assignments(kid_id)").eq("household_id", householdId).eq("active", true).order("sort_order").order("created_at"),
    db
      .from("completions")
      .select("id, task_id, kind, name, period_key, status")
      .eq("kid_id", kidId)
      .in("status", ["pending", "approved"])
      .gte("completed_on", addDays(today, -400)),
  ]);
  const completions = must(done);
  const mine = must(tasks).filter((t) => !t.task_assignments.length || t.task_assignments.some((a) => a.kid_id === kidId));
  return {
    today,
    tasks: mine.map((t) => {
      const period = computePeriodKey(t.frequency, timezone);
      const c = completions.find((x) => x.task_id === t.id && x.period_key === period);
      return {
        task: toTask(t, t.task_assignments.map((a) => a.kid_id)),
        state: !c ? ("open" as const) : c.status === "approved" ? ("approved" as const) : ("pending" as const),
        completionId: c?.id ?? null,
      };
    }),
    suggestions: completions.filter((c) => c.kind === "proposal" && c.status === "pending").map((c) => ({ id: c.id, name: c.name })),
  };
}
