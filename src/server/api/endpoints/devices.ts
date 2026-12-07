import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, must } from "../errors";
import { Device, Household, Id, Ok, ok, toDevice, toHousehold } from "../models";

const Code = z.object({ code: z.string(), expiresAt: z.string() }).meta({ id: "Code" });

// Pairing: a parent makes a short code; the kid's device (signed in
// anonymously) enters it and joins the family.

export const createPairingCode = endpoint({
  method: "POST",
  path: "/households/{householdId}/pairing-codes",
  tag: "Devices",
  summary: "Make a code to pair a kid's device (good for 15 minutes)",
  access: "account",
  status: 201,
  params: z.object({ householdId: Id }),
  response: Code,
  async handler({ db, params }) {
    const [row] = must(await db.rpc("create_pairing_code", { household_id: params.householdId }));
    if (!row) throw new ApiError("internal", "Couldn't make a code");
    return { code: row.code, expiresAt: row.expires_at };
  },
});

export const pairDevice = endpoint({
  method: "POST",
  path: "/devices/pair",
  tag: "Devices",
  summary: "On a kid's device: enter the parent's code to join the family",
  access: "device",
  status: 201,
  body: z.object({
    code: z.string().trim().min(4).max(20),
    platform: z.enum(["ios", "web"]),
    name: z.string().trim().max(60).optional(),
  }),
  response: z.object({ device: Device, household: Household }).meta({ id: "Pairing" }),
  async handler({ db, body }) {
    const device = must(await db.rpc("pair_device", { code: body.code, platform: body.platform, name: body.name }));
    const household = must(await db.from("households").select("*").eq("id", device.household_id).maybeSingle());
    return { device: toDevice(device), household: toHousehold(household) };
  },
});

export const listDevices = endpoint({
  method: "GET",
  path: "/households/{householdId}/devices",
  tag: "Devices",
  summary: "Kids' devices paired to the family",
  access: "account",
  params: z.object({ householdId: Id }),
  response: z.array(Device),
  async handler({ db, params }) {
    return must(await db.from("kid_devices").select("*").eq("household_id", params.householdId).order("created_at")).map(toDevice);
  },
});

export const updateDevice = endpoint({
  method: "PATCH",
  path: "/devices/{deviceId}",
  tag: "Devices",
  summary: "Rename a device, or unpair it (it loses access at once)",
  access: "account",
  params: z.object({ deviceId: Id }),
  body: z.object({ name: z.string().trim().max(60).optional(), revoked: z.literal(true).optional() }),
  response: Device,
  async handler({ db, params, body }) {
    const patch = {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.revoked ? { revoked_at: new Date().toISOString() } : {}),
    };
    return toDevice(must(await db.from("kid_devices").update(patch).eq("id", params.deviceId).select().maybeSingle()));
  },
});

export const removeDevice = endpoint({
  method: "DELETE",
  path: "/devices/{deviceId}",
  tag: "Devices",
  summary: "Forget a device",
  access: "account",
  params: z.object({ deviceId: Id }),
  response: Ok,
  async handler({ db, params }) {
    const removed = must(await db.from("kid_devices").delete().eq("id", params.deviceId).select("id"));
    if (!removed.length) throw new ApiError("not_found", "Device not found");
    return ok;
  },
});

// Invites: another parent joins the family with a code.

export const createInvite = endpoint({
  method: "POST",
  path: "/households/{householdId}/invites",
  tag: "Family",
  summary: "Invite another parent: a code good for 7 days",
  access: "account",
  status: 201,
  params: z.object({ householdId: Id }),
  response: Code,
  async handler({ db, params }) {
    const [row] = must(await db.rpc("create_invite", { household_id: params.householdId }));
    if (!row) throw new ApiError("internal", "Couldn't make an invite");
    return { code: row.code, expiresAt: row.expires_at };
  },
});

export const acceptInvite = endpoint({
  method: "POST",
  path: "/invites/accept",
  tag: "Family",
  summary: "Join a family with an invite code",
  access: "account",
  body: z.object({
    code: z.string().trim().min(4).max(20),
    acceptTerms: z.boolean().optional().meta({ description: "Needed when Me.termsAccepted is false (first Google / Apple sign-in)." }),
  }),
  response: Household,
  async handler({ db, caller, body }) {
    // Same consent as starting a family: parent or guardian, Terms and Privacy.
    const profile = must(await db.from("profiles").select("terms_accepted_at").eq("id", caller.id).maybeSingle());
    if (!profile.terms_accepted_at) {
      if (!body.acceptTerms) throw new ApiError("invalid", "Please confirm you're the parent or guardian and agree to the terms.");
      must(await db.from("profiles").update({ terms_accepted_at: new Date().toISOString() }).eq("id", caller.id).select("id").maybeSingle());
    }
    const householdId = must(await db.rpc("accept_invite", { code: body.code }));
    return toHousehold(must(await db.from("households").select("*").eq("id", householdId).maybeSingle()));
  },
});
