import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, must } from "../errors";
import { Household, Id, Kid, Plan, toHousehold, toKid } from "../models";
import { planOf } from "@/server/services/family";

const Me = z
  .object({
    id: Id,
    kind: z.enum(["parent", "device"]),
    displayName: z.string().nullable(),
    termsAccepted: z.boolean().meta({ description: "Has accepted the Terms (parent or guardian, 18+). False after a first Google / Apple sign-in: ask before starting a family." }),
    households: z.array(Household.extend({ role: z.enum(["owner", "parent", "device"]) })),
  })
  .meta({ id: "Me" });

export const getMe = endpoint({
  method: "GET",
  path: "/me",
  tag: "Family",
  summary: "Who's signed in, and their families (a kid device: the one it's paired to)",
  access: "member",
  response: Me,
  async handler({ db, caller }) {
    if (caller.anonymous) {
      const { data: device } = await db
        .from("kid_devices")
        .select("revoked_at, households(*)")
        .eq("user_id", caller.id)
        .maybeSingle();
      const h = device?.households && !device.revoked_at ? [{ ...toHousehold(device.households), role: "device" as const }] : [];
      return { id: caller.id, kind: "device" as const, displayName: null, termsAccepted: false, households: h };
    }
    const [profile, members] = await Promise.all([
      db.from("profiles").select("display_name, terms_accepted_at").eq("id", caller.id).maybeSingle(),
      db.from("household_members").select("role, households(*)").eq("user_id", caller.id),
    ]);
    return {
      id: caller.id,
      kind: "parent" as const,
      displayName: profile.data?.display_name ?? null,
      termsAccepted: Boolean(profile.data?.terms_accepted_at),
      households: must(members).flatMap((m) => (m.households ? [{ ...toHousehold(m.households), role: m.role }] : [])),
    };
  },
});

export const createHousehold = endpoint({
  method: "POST",
  path: "/households",
  tag: "Family",
  summary: "Start a family (you become its owner)",
  access: "account",
  status: 201,
  body: z.object({
    name: z.string().trim().min(1).max(80),
    timezone: z.string().min(1),
    acceptTerms: z.boolean().optional().meta({ description: "Needed when Me.termsAccepted is false (first Google / Apple sign-in)." }),
  }),
  response: Household,
  async handler({ db, body }) {
    return toHousehold(
      must(await db.rpc("create_household", { name: body.name, timezone: body.timezone, accept_terms: body.acceptTerms ?? false })),
    );
  },
});

const HouseholdDetail = z
  .object({
    household: Household,
    kids: z.array(Kid.extend({ balance: z.number().int(), hasPin: z.boolean() })),
    plan: Plan,
  })
  .meta({ id: "HouseholdDetail" });

export const getHousehold = endpoint({
  method: "GET",
  path: "/households/{householdId}",
  tag: "Family",
  summary: "A family: its kids (with balances) and plan",
  access: "member",
  params: z.object({ householdId: Id }),
  response: HouseholdDetail,
  async handler({ db, params }) {
    const hid = params.householdId;
    const [household, kids, balances, pins, plan] = await Promise.all([
      db.from("households").select("*").eq("id", hid).maybeSingle(),
      db.from("kids").select("*").eq("household_id", hid).is("archived_at", null).order("sort_order"),
      db.from("kid_balances").select("kid_id, balance").eq("household_id", hid),
      db.rpc("kids_with_pin", { household_id: hid }),
      planOf(db, hid),
    ]);
    const balanceOf = new Map(must(balances).map((b) => [b.kid_id, b.balance ?? 0]));
    const withPin = new Set(must(pins));
    return {
      household: toHousehold(must(household)),
      kids: must(kids).map((k) => ({ ...toKid(k), balance: balanceOf.get(k.id) ?? 0, hasPin: withPin.has(k.id) })),
      plan,
    };
  },
});

export const updateHousehold = endpoint({
  method: "PATCH",
  path: "/households/{householdId}",
  tag: "Family",
  summary: "Rename the family or change its timezone",
  access: "account",
  params: z.object({ householdId: Id }),
  body: z.object({ name: z.string().trim().min(1).max(80).optional(), timezone: z.string().min(1).optional() }),
  response: Household,
  async handler({ db, params, body }) {
    if (body.timezone && !Intl.supportedValuesOf("timeZone").includes(body.timezone) && body.timezone !== "UTC") {
      throw new ApiError("invalid", `Unknown timezone: ${body.timezone}`);
    }
    return toHousehold(must(await db.from("households").update(body).eq("id", params.householdId).select().maybeSingle()));
  },
});
