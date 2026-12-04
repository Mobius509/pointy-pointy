import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, must } from "../errors";
import { Id } from "../models";
import { canPlay } from "@/server/domain/plans";
import { kidHousehold, planOf } from "@/server/services/family";

const Game = z.string().regex(/^[a-z0-9-]{1,40}$/).describe("Game id, e.g. worm");

export const getTickets = endpoint({
  method: "GET",
  path: "/kids/{kidId}/tickets",
  tag: "Arcade",
  summary: "How many arcade tickets a kid has to spend",
  access: "member",
  params: z.object({ kidId: Id }),
  response: z.object({ tickets: z.number().int() }).meta({ id: "Tickets" }),
  async handler({ db, params }) {
    const { count, error } = await db
      .from("arcade_tickets")
      .select("id", { count: "exact", head: true })
      .eq("kid_id", params.kidId)
      .is("used_at", null);
    if (error) must({ data: null, error });
    return { tickets: count ?? 0 };
  },
});

export const play = endpoint({
  method: "POST",
  path: "/kids/{kidId}/play",
  tag: "Arcade",
  summary: "Spend a ticket to play a game",
  access: "member",
  params: z.object({ kidId: Id }),
  body: z.object({ game: Game }),
  response: z.object({ ticketId: Id, game: z.string(), ticketsLeft: z.number().int() }).meta({ id: "Play" }),
  async handler({ db, params, body }) {
    const { householdId } = await kidHousehold(db, params.kidId);
    const plan = await planOf(db, householdId);
    if (!canPlay(plan.features, body.game)) throw new ApiError("upgrade_required", "That game is part of Plus.");
    const t = must(await db.rpc("use_ticket", { kid_id: params.kidId, game: body.game }));
    const { count } = await db
      .from("arcade_tickets")
      .select("id", { count: "exact", head: true })
      .eq("kid_id", params.kidId)
      .is("used_at", null);
    return { ticketId: t.id, game: body.game, ticketsLeft: count ?? 0 };
  },
});

const Score = z
  .object({ id: Id, game: z.string(), score: z.number().int(), kidId: Id.nullable(), initials: z.string().nullable(), createdAt: z.string() })
  .meta({ id: "Score" });

export const topScores = endpoint({
  method: "GET",
  path: "/households/{householdId}/games/{game}/scores",
  tag: "Arcade",
  summary: "The family's high scores in a game",
  access: "member",
  params: z.object({ householdId: Id, game: Game }),
  query: z.object({ limit: z.coerce.number().int().min(1).max(50).default(10) }),
  response: z.array(Score),
  async handler({ db, params, query }) {
    const rows = must(
      await db
        .from("game_scores")
        .select("*")
        .eq("household_id", params.householdId)
        .eq("game", params.game)
        .order("score", { ascending: false })
        .limit(query.limit),
    );
    return rows.map((r) => ({ id: r.id, game: r.game, score: r.score, kidId: r.kid_id, initials: r.initials, createdAt: r.created_at }));
  },
});

export const postScore = endpoint({
  method: "POST",
  path: "/households/{householdId}/games/{game}/scores",
  tag: "Arcade",
  summary: "Record a score (a kid's from their device, or a parent's own)",
  access: "member",
  status: 201,
  params: z.object({ householdId: Id, game: Game }),
  body: z.object({
    score: z.number().int().min(0).max(10_000_000),
    kidId: Id.optional().describe("On a kid's device: whose score"),
    initials: z.string().regex(/^[A-Za-z0-9]{1,3}$/).transform((s) => s.toUpperCase()).optional(),
  }),
  response: Score,
  async handler({ db, caller, params, body }) {
    if (caller.anonymous && !body.kidId) throw new ApiError("invalid", "Whose score is it? (kidId)");
    const r = must(
      await db
        .from("game_scores")
        .insert({
          household_id: params.householdId,
          game: params.game,
          score: body.score,
          initials: body.initials ?? null,
          ...(caller.anonymous ? { kid_id: body.kidId! } : { user_id: caller.id }),
        })
        .select()
        .single(),
    );
    return { id: r.id, game: r.game, score: r.score, kidId: r.kid_id, initials: r.initials, createdAt: r.created_at };
  },
});
