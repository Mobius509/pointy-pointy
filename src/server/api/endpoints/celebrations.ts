import { z } from "zod";
import { endpoint } from "../endpoint";
import { must } from "../errors";
import { Id, Ok, ok } from "../models";
import { CELEBRATED_KINDS, pickCelebration } from "@/server/domain/celebrations";
import { kidHousehold, planOf } from "@/server/services/family";

const Celebration = z
  .object({
    celebration: z.string().describe("Which one to play, e.g. confetti"),
    points: z.number().int().describe("Points earned since the last celebration"),
    items: z.array(z.object({ label: z.string(), amount: z.number().int() })).describe("What they were for (latest first, up to 5)"),
    through: z.string().describe("Pass back to markCelebrated once it's played"),
  })
  .meta({ id: "Celebration" });

export const getCelebration = endpoint({
  method: "GET",
  path: "/kids/{kidId}/celebration",
  tag: "Celebrations",
  summary: "Points to celebrate since the kid last saw a celebration (null: nothing new)",
  access: "member",
  params: z.object({ kidId: Id }),
  response: Celebration.nullable(),
  async handler({ db, params }) {
    const { householdId } = await kidHousehold(db, params.kidId);
    const kid = must(await db.from("kids").select("celebrated_through").eq("id", params.kidId).maybeSingle());
    const [entries, plan] = await Promise.all([
      db
        .from("point_entries")
        .select("id, amount, label, created_at")
        .eq("kid_id", params.kidId)
        .in("kind", [...CELEBRATED_KINDS])
        .gt("amount", 0)
        .gt("created_at", kid.celebrated_through)
        .order("created_at", { ascending: false })
        .limit(100),
      planOf(db, householdId),
    ]);
    const recent = must(entries);
    const undone = recent.length
      ? new Set(
          must(await db.from("point_entries").select("reverses_id").in("reverses_id", recent.map((e) => e.id))).map((r) => r.reverses_id),
        )
      : new Set();
    const fresh = recent.filter((e) => !undone.has(e.id));
    if (!fresh.length) return null;
    return {
      celebration: pickCelebration(plan.features),
      points: fresh.reduce((n, e) => n + e.amount, 0),
      items: fresh.slice(0, 5).map((e) => ({ label: e.label, amount: e.amount })),
      through: recent[0].created_at,
    };
  },
});

export const markCelebrated = endpoint({
  method: "POST",
  path: "/kids/{kidId}/celebration/seen",
  tag: "Celebrations",
  summary: "The celebration has played: don't show these points again",
  access: "member",
  params: z.object({ kidId: Id }),
  body: z.object({ through: z.string().describe("From getCelebration") }),
  response: Ok,
  async handler({ db, params, body }) {
    const { error } = await db.rpc("mark_celebrated", { kid_id: params.kidId, through: body.through });
    if (error) must({ data: null, error });
    return ok;
  },
});
