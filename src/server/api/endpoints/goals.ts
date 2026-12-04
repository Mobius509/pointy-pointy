import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, compact, must } from "../errors";
import { Goal, Id, Milestone, Ok, ok, toMilestone } from "../models";
import { canAddGoal, canAddMilestones } from "@/server/domain/plans";
import { goalView } from "@/server/domain/goals";
import { kidHousehold, planOf, upgrade } from "@/server/services/family";
import type { Db } from "@/server/db/client";

const MilestoneInput = z.object({
  name: z.string().trim().min(1).max(60),
  emoji: z.string().max(16).nullable().optional(),
  points: z.number().int().min(1).max(1_000_000),
});

// Goals with their progress and milestones, as the API returns them.
// Milestones are part of Plus. Without it they're kept, not deleted: a
// parent still sees them, marked inactive (milestonesActive: false), and
// they come back when the family is on Plus again; a kid doesn't see them.
async function goalsWhere(
  db: Db,
  filter: { kidId?: string; goalId?: string; status?: "active" | "all" },
  forKid = false,
) {
  let q = db.from("goals").select("*, goal_milestones(*)").order("started_at", { ascending: false });
  if (filter.kidId) q = q.eq("kid_id", filter.kidId);
  if (filter.goalId) q = q.eq("id", filter.goalId);
  if (filter.status !== "all") q = q.eq("status", "active");
  const goals = must(await q);
  if (!goals.length) return [];
  const [progress, plan] = await Promise.all([
    db.from("goal_progress").select("goal_id, points").in("goal_id", goals.map((g) => g.id)),
    planOf(db, goals[0].household_id),
  ]);
  const pointsOf = new Map(must(progress).map((p) => [p.goal_id, p.points ?? 0]));
  const active = plan.features.milestones;
  return goals.map((g): z.infer<typeof Goal> => {
    const all = g.goal_milestones.map(toMilestone).sort((a, b) => a.points - b.points);
    const milestones = active || !forKid ? all : [];
    const view = goalView(pointsOf.get(g.id) ?? 0, g.target_points, active ? all : []);
    return {
      id: g.id,
      kidId: g.kid_id,
      name: g.name,
      emoji: g.emoji,
      targetPoints: g.target_points,
      status: g.status,
      startedAt: g.started_at,
      endedAt: g.ended_at,
      points: view.points,
      percent: view.percent,
      milestones,
      milestonesActive: active,
      next: view.next,
    };
  });
}

async function oneGoal(db: Db, goalId: string) {
  const [g] = await goalsWhere(db, { goalId, status: "all" });
  if (!g) throw new ApiError("not_found", "Goal not found");
  return g;
}

export const listGoals = endpoint({
  method: "GET",
  path: "/kids/{kidId}/goals",
  tag: "Goals",
  summary: "A kid's goals with progress (active by default)",
  access: "member",
  params: z.object({ kidId: Id }),
  query: z.object({ status: z.enum(["active", "all"]).default("active") }),
  response: z.array(Goal),
  async handler({ db, caller, params, query }) {
    return goalsWhere(db, { kidId: params.kidId, status: query.status }, caller.anonymous);
  },
});

export const addGoal = endpoint({
  method: "POST",
  path: "/kids/{kidId}/goals",
  tag: "Goals",
  summary: "Start a goal for a kid (points count from now)",
  access: "account",
  status: 201,
  params: z.object({ kidId: Id }),
  body: z.object({
    name: z.string().trim().min(1).max(60),
    emoji: z.string().max(16).nullable().optional(),
    targetPoints: z.number().int().min(1).max(1_000_000),
    milestones: z.array(MilestoneInput).max(20).default([]),
  }),
  response: Goal,
  async handler({ db, params, body }) {
    const { householdId } = await kidHousehold(db, params.kidId);
    const [plan, active] = await Promise.all([
      planOf(db, householdId),
      db.from("goals").select("id", { count: "exact", head: true }).eq("kid_id", params.kidId).eq("status", "active"),
    ]);
    upgrade(canAddGoal(plan.features, active.count ?? 0));
    if (body.milestones.length) upgrade(canAddMilestones(plan.features));
    const goal = must(
      await db
        .from("goals")
        .insert({ household_id: householdId, kid_id: params.kidId, name: body.name, emoji: body.emoji ?? null, target_points: body.targetPoints })
        .select("id")
        .single(),
    );
    if (body.milestones.length)
      must(
        await db.from("goal_milestones").insert(
          body.milestones.map((m, i) => ({ household_id: householdId, goal_id: goal.id, name: m.name, emoji: m.emoji ?? null, points: m.points, sort_order: i })),
        ),
      );
    return oneGoal(db, goal.id);
  },
});

export const updateGoal = endpoint({
  method: "PATCH",
  path: "/goals/{goalId}",
  tag: "Goals",
  summary: "Rename a goal, change its target, or cancel it",
  access: "account",
  params: z.object({ goalId: Id }),
  body: z.object({
    name: z.string().trim().min(1).max(60).optional(),
    emoji: z.string().max(16).nullable().optional(),
    targetPoints: z.number().int().min(1).max(1_000_000).optional(),
    cancelled: z.literal(true).optional(),
  }),
  response: Goal,
  async handler({ db, params, body }) {
    const patch = compact({
      name: body.name,
      emoji: body.emoji,
      target_points: body.targetPoints,
      ...(body.cancelled ? { status: "cancelled" as const, ended_at: new Date().toISOString() } : {}),
    });
    const rows = must(await db.from("goals").update(patch).eq("id", params.goalId).eq("status", "active").select("id"));
    if (!rows.length) throw new ApiError("conflict", "Only an active goal can be changed.");
    return oneGoal(db, params.goalId);
  },
});

export const redeemGoal = endpoint({
  method: "POST",
  path: "/goals/{goalId}/redeem",
  tag: "Goals",
  summary: "Mark a goal as reached and handed over",
  access: "account",
  params: z.object({ goalId: Id }),
  response: Goal,
  async handler({ db, params }) {
    must(await db.rpc("redeem_goal", { goal_id: params.goalId }));
    return oneGoal(db, params.goalId);
  },
});

export const addMilestone = endpoint({
  method: "POST",
  path: "/goals/{goalId}/milestones",
  tag: "Goals",
  summary: "Add a milestone on the way to a goal (Plus)",
  access: "account",
  status: 201,
  params: z.object({ goalId: Id }),
  body: MilestoneInput,
  response: Milestone,
  async handler({ db, params, body }) {
    const goal = must(await db.from("goals").select("household_id").eq("id", params.goalId).maybeSingle());
    upgrade(canAddMilestones((await planOf(db, goal.household_id)).features));
    return toMilestone(
      must(
        await db
          .from("goal_milestones")
          .insert({ household_id: goal.household_id, goal_id: params.goalId, name: body.name, emoji: body.emoji ?? null, points: body.points })
          .select()
          .single(),
      ),
    );
  },
});

export const updateMilestone = endpoint({
  method: "PATCH",
  path: "/milestones/{milestoneId}",
  tag: "Goals",
  summary: "Change a milestone (Plus)",
  access: "account",
  params: z.object({ milestoneId: Id }),
  body: MilestoneInput.partial(),
  response: Milestone,
  async handler({ db, params, body }) {
    const m = must(await db.from("goal_milestones").select("household_id").eq("id", params.milestoneId).maybeSingle());
    upgrade(canAddMilestones((await planOf(db, m.household_id)).features));
    const patch = compact(body);
    return toMilestone(must(await db.from("goal_milestones").update(patch).eq("id", params.milestoneId).select().maybeSingle()));
  },
});

export const removeMilestone = endpoint({
  method: "DELETE",
  path: "/milestones/{milestoneId}",
  tag: "Goals",
  summary: "Remove a milestone (works on any plan)",
  access: "account",
  params: z.object({ milestoneId: Id }),
  response: Ok,
  async handler({ db, params }) {
    const removed = must(await db.from("goal_milestones").delete().eq("id", params.milestoneId).select("id"));
    if (!removed.length) throw new ApiError("not_found", "Milestone not found");
    return ok;
  },
});
