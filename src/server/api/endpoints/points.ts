import { z } from "zod";
import { endpoint } from "../endpoint";
import { must } from "../errors";
import { Id, PointEntry, toPointEntry } from "../models";

export const listPoints = endpoint({
  method: "GET",
  path: "/kids/{kidId}/points",
  tag: "Points",
  summary: "A kid's points history (newest first) and balance",
  access: "member",
  params: z.object({ kidId: Id }),
  query: z.object({
    limit: z.coerce.number().int().min(1).max(500).default(50),
    before: z.string().datetime({ offset: true }).optional().describe("For the next page: entries before this time"),
  }),
  response: z.object({ balance: z.number().int(), entries: z.array(PointEntry) }).meta({ id: "PointsPage" }),
  async handler({ db, params, query }) {
    let q = db.from("point_entries").select("*").eq("kid_id", params.kidId).order("created_at", { ascending: false }).limit(query.limit);
    if (query.before) q = q.lt("created_at", query.before);
    const [entries, balance] = await Promise.all([q, db.from("kid_balances").select("balance").eq("kid_id", params.kidId).maybeSingle()]);
    return { balance: must(balance).balance ?? 0, entries: must(entries).map(toPointEntry) };
  },
});

export const awardBonus = endpoint({
  method: "POST",
  path: "/kids/{kidId}/bonus",
  tag: "Points",
  summary: "Give a kid bonus points",
  access: "account",
  status: 201,
  params: z.object({ kidId: Id }),
  body: z.object({
    points: z.number().int().min(1).max(1000),
    label: z.string().trim().min(1).max(120),
    note: z.string().trim().max(280).optional(),
  }),
  response: PointEntry,
  async handler({ db, params, body }) {
    return toPointEntry(
      must(await db.rpc("award_bonus", { kid_id: params.kidId, points: body.points, label: body.label, note: body.note })),
    );
  },
});

export const undoPoints = endpoint({
  method: "POST",
  path: "/points/{entryId}/undo",
  tag: "Points",
  summary: "Undo points (a bonus or an approval); a task can then be done again",
  access: "account",
  params: z.object({ entryId: Id }),
  response: PointEntry,
  async handler({ db, params }) {
    return toPointEntry(must(await db.rpc("undo_entry", { entry_id: params.entryId })));
  },
});
