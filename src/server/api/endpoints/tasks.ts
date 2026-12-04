import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, compact, must } from "../errors";
import { Frequency, Id, Ok, ok, Task, toTask } from "../models";
import { addDays, computePeriodKey, todayInTimezone } from "@/server/domain/time";
import { kidHousehold } from "@/server/services/family";
import type { Db } from "@/server/db/client";

const TaskFields = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(280).nullable(),
  points: z.number().int().min(0).max(1000),
  frequency: Frequency,
  sortOrder: z.number().int(),
  active: z.boolean(),
  kidIds: z.array(Id).describe("Who it's for; empty means every kid"),
});

const toRow = (b: Partial<z.infer<typeof TaskFields>>) =>
  compact({
    name: b.name,
    description: b.description === "" ? null : b.description,
    points: b.points,
    frequency: b.frequency,
    sort_order: b.sortOrder,
    active: b.active,
  });

async function setAssignments(db: Db, taskId: string, householdId: string, kidIds: string[]) {
  must(await db.from("task_assignments").delete().eq("task_id", taskId).select("task_id"));
  if (kidIds.length) {
    const { error } = await db
      .from("task_assignments")
      .insert(kidIds.map((kid_id) => ({ task_id: taskId, kid_id, household_id: householdId })));
    if (error) must({ data: null, error });
  }
}

export const listTasks = endpoint({
  method: "GET",
  path: "/households/{householdId}/tasks",
  tag: "Tasks",
  summary: "The family's tasks, in order",
  access: "member",
  params: z.object({ householdId: Id }),
  response: z.array(Task),
  async handler({ db, params }) {
    const rows = must(
      await db.from("tasks").select("*, task_assignments(kid_id)").eq("household_id", params.householdId).order("sort_order").order("created_at"),
    );
    return rows.map((t) => toTask(t, t.task_assignments.map((a) => a.kid_id)));
  },
});

export const addTask = endpoint({
  method: "POST",
  path: "/households/{householdId}/tasks",
  tag: "Tasks",
  summary: "Add a task",
  access: "account",
  status: 201,
  params: z.object({ householdId: Id }),
  body: TaskFields.partial().required({ name: true, points: true }),
  response: Task,
  async handler({ db, params, body }) {
    const hid = params.householdId;
    const row = must(
      await db
        .from("tasks")
        .insert({ ...toRow(body), name: body.name, points: body.points, household_id: hid })
        .select()
        .single(),
    );
    if (body.kidIds?.length) await setAssignments(db, row.id, hid, body.kidIds);
    return toTask(row, body.kidIds ?? []);
  },
});

export const updateTask = endpoint({
  method: "PATCH",
  path: "/tasks/{taskId}",
  tag: "Tasks",
  summary: "Change a task (a done task keeps the points it had when done)",
  access: "account",
  params: z.object({ taskId: Id }),
  body: TaskFields.partial(),
  response: Task,
  async handler({ db, params, body }) {
    const patch = toRow(body);
    const row = Object.keys(patch).length
      ? must(await db.from("tasks").update(patch).eq("id", params.taskId).select().maybeSingle())
      : must(await db.from("tasks").select().eq("id", params.taskId).maybeSingle());
    if (body.kidIds) await setAssignments(db, row.id, row.household_id, body.kidIds);
    const kidIds = body.kidIds ?? must(await db.from("task_assignments").select("kid_id").eq("task_id", row.id)).map((a) => a.kid_id);
    return toTask(row, kidIds);
  },
});

export const removeTask = endpoint({
  method: "DELETE",
  path: "/tasks/{taskId}",
  tag: "Tasks",
  summary: "Delete a task (points already earned stay)",
  access: "account",
  params: z.object({ taskId: Id }),
  response: Ok,
  async handler({ db, params }) {
    const removed = must(await db.from("tasks").delete().eq("id", params.taskId).select("id"));
    if (!removed.length) throw new ApiError("not_found", "Not found");
    return ok;
  },
});

const TodayTask = z
  .object({
    task: Task,
    state: z.enum(["open", "pending", "approved"]).describe("This period: not done, waiting for a parent, approved"),
    completionId: Id.nullable(),
  })
  .meta({ id: "TodayTask" });

export const kidToday = endpoint({
  method: "GET",
  path: "/kids/{kidId}/today",
  tag: "Tasks",
  summary: "A kid's tasks for now, each with where it stands this period, and their suggestions waiting",
  access: "member",
  params: z.object({ kidId: Id }),
  response: z
    .object({
      today: z.string(),
      tasks: z.array(TodayTask),
      suggestions: z.array(z.object({ id: Id, name: z.string() })),
    })
    .meta({ id: "KidToday" }),
  async handler({ db, params }) {
    const { householdId, timezone } = await kidHousehold(db, params.kidId);
    const [tasks, done] = await Promise.all([
      db.from("tasks").select("*, task_assignments(kid_id)").eq("household_id", householdId).eq("active", true).order("sort_order").order("created_at"),
      db
        .from("completions")
        .select("id, task_id, kind, name, period_key, status")
        .eq("kid_id", params.kidId)
        .in("status", ["pending", "approved"])
        .gte("completed_on", addDays(todayInTimezone(timezone), -400)),
    ]);
    const completions = must(done);
    const mine = must(tasks).filter((t) => !t.task_assignments.length || t.task_assignments.some((a) => a.kid_id === params.kidId));
    return {
      today: todayInTimezone(timezone),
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
  },
});
