import type { z } from "zod";
import type { Db } from "@/server/db/client";

// One API endpoint, defined once: where it lives, who may call it, what it
// takes and returns, and what it does. The router serves it and the OpenAPI
// spec (→ the iOS app's models) is generated from the same definition.

export type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

// Who may call it (row-level security still decides what they can touch):
// - "account": a signed-in parent account (not a kid device)
// - "member":  any signed-in caller — a parent or a paired kid device
// - "device":  an anonymous sign-in (a kid device, paired or not)
export type Access = "account" | "member" | "device";

export type Caller = { id: string; anonymous: boolean };

export type Ctx<P, Q, B> = {
  db: Db;
  caller: Caller;
  params: P;
  query: Q;
  body: B;
  req: Request;
};

export type Endpoint<
  P extends z.ZodType = z.ZodType,
  Q extends z.ZodType = z.ZodType,
  B extends z.ZodType = z.ZodType,
  R extends z.ZodType = z.ZodType,
> = {
  method: Method;
  path: `/${string}`; // e.g. "/kids/{kidId}/bonus"
  summary: string;
  tag: string;
  access: Access;
  params?: P;
  query?: Q;
  body?: B;
  response: R;
  status?: 200 | 201;
  handler: (ctx: Ctx<z.infer<P>, z.infer<Q>, z.infer<B>>) => Promise<z.infer<R>>;
};

export function endpoint<P extends z.ZodType, Q extends z.ZodType, B extends z.ZodType, R extends z.ZodType>(
  def: Endpoint<P, Q, B, R>,
): Endpoint<P, Q, B, R> {
  return def;
}
