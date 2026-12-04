import "server-only";
import * as Sentry from "@sentry/nextjs";
import type { z } from "zod";
import { dbForRequest } from "@/server/db/client";
import { ApiError } from "./errors";
import { ENDPOINTS, type Op } from "./endpoints";
import { execute, identify } from "./router";
import type { Endpoint } from "./endpoint";

// The web app's way into /api/v1: the same endpoints, run in-process from
// server components and server actions with the visitor's sign-in cookie.
// Same validation, access checks and row-level security as over HTTP, so
// web and iOS go through one set of rules.

type Def<O extends Op> = (typeof ENDPOINTS)[O];
type Spec<O extends Op, K extends "params" | "query" | "body"> = NonNullable<Def<O>[K]>;
// An endpoint without params/query/body leaves that schema as the bare ZodType.
type Field<O extends Op, K extends "params" | "query" | "body"> = z.ZodType extends Spec<O, K>
  ? { [P in K]?: never }
  : { [P in K]: z.input<Spec<O, K>> };
export type Input<O extends Op> = Field<O, "params"> & Field<O, "query"> & Field<O, "body">;
export type Output<O extends Op> = z.output<Def<O>["response"]>;

export type Result<T> = { ok: true; data: T } | { ok: false; code: ApiError["code"]; message: string };

// Throws ApiError on failure (use in pages: errors go to the error boundary).
export async function call<O extends Op>(op: O, input: Input<O> = {} as Input<O>): Promise<Output<O>> {
  const def = ENDPOINTS[op] as unknown as Endpoint;
  const req = new Request("http://internal/api/v1");
  const { db } = await dbForRequest(req);
  const caller = await identify(db, undefined, def);
  return (await execute(def, { db, caller, req }, input as never)) as Output<O>;
}

// Never throws: for server actions, so a form can show the message.
export async function attempt<O extends Op>(op: O, input: Input<O> = {} as Input<O>): Promise<Result<Output<O>>> {
  try {
    return { ok: true, data: await call(op, input) };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, code: e.code, message: e.message };
    Sentry.captureException(e);
    console.error(e);
    return { ok: false, code: "internal", message: "Something went wrong — try again." };
  }
}
