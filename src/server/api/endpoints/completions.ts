import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, must } from "../errors";
import { Completion, Id, Ok, ok, PointEntry, toCompletion, toPointEntry } from "../models";
import { notifyParents } from "@/server/services/push";
import { kidHousehold } from "@/server/services/family";
import { kidStreaks } from "@/server/services/streaks";
import type { Db } from "@/server/db/client";

// After points change, catch up the kid's streak rewards.
async function afterApproval(db: Db, kidId: string) {
  const { householdId, timezone } = await kidHousehold(db, kidId);
  await kidStreaks(db, householdId, kidId, timezone);
}

export const listCompletions = endpoint({
  method: "GET",
  path: "/households/{householdId}/completions",
  tag: "Approvals",
  summary: "Tasks marked done and suggestions — by default, what's waiting for a parent",
  access: "member",
  params: z.object({ householdId: Id }),
  query: z.object({
    status: z.enum(["pending", "approved", "denied", "undone"]).default("pending"),
    kidId: Id.optional(),
    since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Days on or after (YYYY-MM-DD)"),
    limit: z.coerce.number().int().min(1).max(500).default(100),
  }),
  response: z.array(Completion),
  async handler({ db, params, query }) {
    let q = db
      .from("completions")
      .select("*")
      .eq("household_id", params.householdId)
      .eq("status", query.status)
      .order("created_at", { ascending: false })
      .limit(query.limit);
    if (query.kidId) q = q.eq("kid_id", query.kidId);
    if (query.since) q = q.gte("completed_on", query.since);
    return must(await q).map(toCompletion);
  },
});

export const markDone = endpoint({
  method: "POST",
  path: "/kids/{kidId}/completions",
  tag: "Approvals",
  summary: "A kid marks a task done, or suggests something extra — it waits for a parent",
  access: "member",
  status: 201,
  params: z.object({ kidId: Id }),
  body: z.union([
    z.object({ taskId: Id }),
    z.object({ proposal: z.string().trim().min(1).max(120).describe("What the kid did") }),
  ]),
  response: Completion,
  async handler({ db, caller, params, body }) {
    const { householdId, timezone } = await kidHousehold(db, params.kidId);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
    // Name, points, period and day are filled in by the database from the task.
    const row = must(
      await db
        .from("completions")
        .insert({
          household_id: householdId,
          kid_id: params.kidId,
          submitted_by: caller.id,
          completed_on: today,
          ...("taskId" in body
            ? { kind: "task" as const, task_id: body.taskId, name: "task" }
            : { kind: "proposal" as const, name: body.proposal }),
        })
        .select()
        .single(),
    );
    // Tell the parents (on a kid's device only — a parent marking it knows).
    if (caller.anonymous) {
      const kid = await db.from("kids").select("name").eq("id", params.kidId).maybeSingle();
      await notifyParents(householdId, {
        title: `${kid.data?.name ?? "A kid"} ${row.kind === "proposal" ? "did something extra" : "finished a task"}`,
        body: `${row.name} — waiting for your OK.`,
        url: "/parent",
        tag: `review-${params.kidId}`,
      }).catch(() => 0);
    }
    return toCompletion(row);
  },
});

export const cancelCompletion = endpoint({
  method: "DELETE",
  path: "/completions/{completionId}",
  tag: "Approvals",
  summary: "Take back something still waiting for a parent",
  access: "member",
  params: z.object({ completionId: Id }),
  response: Ok,
  async handler({ db, params }) {
    const removed = must(await db.from("completions").delete().eq("id", params.completionId).eq("status", "pending").select("id"));
    if (!removed.length) throw new ApiError("conflict", "It's not waiting any more — it may have been approved.");
    return ok;
  },
});

export const approve = endpoint({
  method: "POST",
  path: "/completions/{completionId}/approve",
  tag: "Approvals",
  summary: "Approve: the kid gets the points (a suggestion needs points)",
  access: "account",
  params: z.object({ completionId: Id }),
  body: z.object({ points: z.number().int().min(0).max(1000).optional() }),
  response: PointEntry,
  async handler({ db, params, body }) {
    const entry = must(await db.rpc("approve_completion", { completion_id: params.completionId, points: body.points }));
    await afterApproval(db, entry.kid_id);
    return toPointEntry(entry);
  },
});

export const deny = endpoint({
  method: "POST",
  path: "/completions/{completionId}/deny",
  tag: "Approvals",
  summary: "Deny: no points; the kid can try the task again",
  access: "account",
  params: z.object({ completionId: Id }),
  response: Completion,
  async handler({ db, params }) {
    return toCompletion(must(await db.rpc("deny_completion", { completion_id: params.completionId })));
  },
});

export const approveAll = endpoint({
  method: "POST",
  path: "/kids/{kidId}/approve-all",
  tag: "Approvals",
  summary: "Approve everything a kid has waiting (suggestions only if given points)",
  access: "account",
  params: z.object({ kidId: Id }),
  body: z.object({ proposalPoints: z.record(Id, z.number().int().min(0).max(1000)).default({}) }),
  response: z.object({ approved: z.number().int() }),
  async handler({ db, params, body }) {
    const approved = must(await db.rpc("approve_all", { kid_id: params.kidId, proposal_points: body.proposalPoints }));
    if (approved) await afterApproval(db, params.kidId);
    return { approved };
  },
});

export const recall = endpoint({
  method: "POST",
  path: "/completions/{completionId}/recall",
  tag: "Approvals",
  summary: "Take back an approved task (a kid: this period's only); its points come off",
  access: "member",
  params: z.object({ completionId: Id }),
  response: Completion,
  async handler({ db, params }) {
    return toCompletion(must(await db.rpc("recall_completion", { completion_id: params.completionId })));
  },
});
