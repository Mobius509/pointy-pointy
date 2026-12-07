import { z } from "zod";
import { endpoint } from "../endpoint";
import { ApiError, must } from "../errors";
import { Id, Ok, ok } from "../models";
import { kidHousehold } from "@/server/services/family";
import { sendReminder } from "@/server/services/push";

export const registerPush = endpoint({
  method: "POST",
  path: "/households/{householdId}/push",
  tag: "Notifications",
  summary:
    "Turn on notifications for this browser or phone. A parent gets told when a kid marks something done; a kid device (with kidId) gets that kid's daily reminder.",
  access: "member",
  status: 201,
  params: z.object({ householdId: Id }),
  body: z.object({
    platform: z.enum(["web", "ios"]),
    endpoint: z.string().min(1).max(2000).describe("Web: the PushSubscription endpoint. iOS: the APNs device token."),
    keys: z.object({ p256dh: z.string(), auth: z.string() }).optional().describe("Web push keys"),
    kidId: Id.optional().describe("On a kid's device: whose reminders"),
  }),
  response: Ok,
  async handler({ db, params, body }) {
    if (body.platform === "web" && !body.keys) throw new ApiError("invalid", "Web push needs its keys.");
    must(
      await db.rpc("register_push", {
        household_id: params.householdId,
        platform: body.platform,
        endpoint: body.endpoint,
        keys: body.keys,
        kid_id: body.kidId,
      }),
    );
    return ok;
  },
});

export const unregisterPush = endpoint({
  method: "POST",
  path: "/push/unregister",
  tag: "Notifications",
  summary: "Turn off notifications for this browser or phone",
  access: "member",
  body: z.object({ endpoint: z.string().min(1).max(2000) }),
  response: Ok,
  async handler({ db, body }) {
    must(await db.from("push_subscriptions").delete().eq("endpoint", body.endpoint).select("id"));
    return ok;
  },
});

export const testReminder = endpoint({
  method: "POST",
  path: "/kids/{kidId}/reminders/test",
  tag: "Notifications",
  summary: "Send a kid's reminder to their devices now, to check it works",
  access: "account",
  params: z.object({ kidId: Id }),
  response: z.object({ delivered: z.number().int().describe("Devices it reached") }),
  async handler({ db, params }) {
    await kidHousehold(db, params.kidId); // the caller's family's kid (row-level security)
    const { delivered } = await sendReminder(params.kidId, { test: true });
    return { delivered };
  },
});
