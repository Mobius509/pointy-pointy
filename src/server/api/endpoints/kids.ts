import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, compact, must } from "../errors";
import { Id, Kid, Ok, ok, toKid } from "../models";
import { canAddKid } from "@/server/domain/plans";
import { planOf, upgrade } from "@/server/services/family";

const KidFields = z.object({
  name: z.string().trim().min(1).max(40),
  avatar: z.string().min(1).max(40),
  hue: z.number().int().min(0).max(359).nullable(),
  initials: z.string().regex(/^[A-Za-z0-9]{1,3}$/).transform((s) => s.toUpperCase()).nullable(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable(),
  sortOrder: z.number().int(),
});

const toRow = (b: Partial<z.infer<typeof KidFields>>) => ({
  name: b.name,
  avatar: b.avatar,
  hue: b.hue,
  initials: b.initials,
  reminder_time: b.reminderTime,
  sort_order: b.sortOrder,
});

export const addKid = endpoint({
  method: "POST",
  path: "/households/{householdId}/kids",
  tag: "Kids",
  summary: "Add a kid (first name and avatar only)",
  access: "account",
  status: 201,
  params: z.object({ householdId: Id }),
  body: KidFields.partial().required({ name: true }),
  response: Kid,
  async handler({ db, params, body }) {
    const hid = params.householdId;
    const [plan, count] = await Promise.all([
      planOf(db, hid),
      db.from("kids").select("id", { count: "exact", head: true }).eq("household_id", hid).is("archived_at", null),
    ]);
    upgrade(canAddKid(plan.features, count.count ?? 0));
    return toKid(must(await db.from("kids").insert({ ...toRow(body), name: body.name, household_id: hid }).select().single()));
  },
});

export const updateKid = endpoint({
  method: "PATCH",
  path: "/kids/{kidId}",
  tag: "Kids",
  summary: "Change a kid's name, avatar, colour, initials or reminder",
  access: "account",
  params: z.object({ kidId: Id }),
  body: KidFields.partial().extend({ archived: z.boolean().optional() }),
  response: Kid,
  async handler({ db, params, body }) {
    const { archived, ...fields } = body;
    const patch = compact(toRow(fields));
    const update = archived === undefined ? patch : { ...patch, archived_at: archived ? new Date().toISOString() : null };
    return toKid(must(await db.from("kids").update(update).eq("id", params.kidId).select().maybeSingle()));
  },
});

export const removeKid = endpoint({
  method: "DELETE",
  path: "/kids/{kidId}",
  tag: "Kids",
  summary: "Remove a kid and all their history",
  access: "account",
  params: z.object({ kidId: Id }),
  response: Ok,
  async handler({ db, params }) {
    const removed = must(await db.from("kids").delete().eq("id", params.kidId).select("id"));
    if (!removed.length) throw new ApiError("not_found", "Not found");
    return ok;
  },
});

export const setPin = endpoint({
  method: "PUT",
  path: "/kids/{kidId}/pin",
  tag: "Kids",
  summary: "Set a kid's PIN (4–8 digits), or clear it with null",
  access: "account",
  params: z.object({ kidId: Id }),
  body: z.object({ pin: z.string().regex(/^\d{4,8}$/).nullable() }),
  response: Ok,
  async handler({ db, params, body }) {
    const { error } = await db.rpc("set_kid_pin", { kid_id: params.kidId, pin: body.pin as string });
    if (error) must({ data: null, error });
    return ok;
  },
});

export const verifyPin = endpoint({
  method: "POST",
  path: "/kids/{kidId}/pin/verify",
  tag: "Kids",
  summary: "Check a kid's PIN on a shared device (five wrong tries lock it for five minutes)",
  access: "member",
  params: z.object({ kidId: Id }),
  body: z.object({ pin: z.string().max(8) }),
  response: z.object({ ok: z.boolean() }),
  async handler({ db, params, body }) {
    return { ok: must(await db.rpc("verify_kid_pin", { kid_id: params.kidId, pin: body.pin })) };
  },
});
