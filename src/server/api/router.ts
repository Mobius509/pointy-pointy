import "server-only";
import * as Sentry from "@sentry/nextjs";
import { z } from "zod";
import { dbForRequest, type Db } from "@/server/db/client";
import { ApiError } from "./errors";
import type { Caller, Endpoint, Method } from "./endpoint";
import { ENDPOINTS } from "./endpoints";
import { openApiSpec } from "./openapi";

export const API_PREFIX = "/api/v1";

type Compiled = { def: Endpoint; regex: RegExp; keys: string[] };

const compiled: Compiled[] = Object.values(ENDPOINTS).map((def) => {
  const keys: string[] = [];
  const pattern = def.path.replace(/\{(\w+)\}/g, (_, k: string) => {
    keys.push(k);
    return "([^/]+)";
  });
  return { def: def as Endpoint, regex: new RegExp(`^${pattern}$`), keys };
});

function match(method: string, path: string) {
  let pathMatched = false;
  for (const c of compiled) {
    const m = c.regex.exec(path);
    if (!m) continue;
    pathMatched = true;
    if (c.def.method !== method) continue;
    const params = Object.fromEntries(c.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    return { c, params };
  }
  if (pathMatched) throw new ApiError("invalid", `${method} isn't supported here`);
  throw new ApiError("not_found", "No such endpoint");
}

function parse<T extends z.ZodType>(schema: T | undefined, value: unknown, where: string): z.infer<T> {
  if (!schema) return undefined as z.infer<T>;
  const r = schema.safeParse(value);
  if (!r.success) {
    throw new ApiError(
      "invalid",
      `Check the ${where}: ${r.error.issues.map((i) => `${i.path.join(".") || where} ${i.message}`).join("; ")}`,
      r.error.issues,
    );
  }
  return r.data;
}

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Who's calling (from their token or sign-in cookie), checked against the
// endpoint's access level.
export async function identify(db: Db, token: string | undefined, def: Endpoint): Promise<Caller> {
  const { data: claims } = await db.auth.getClaims(token);
  const sub = claims?.claims?.sub;
  if (!sub) throw new ApiError("unauthenticated", "Sign in first");
  const caller: Caller = { id: sub, anonymous: Boolean(claims.claims.is_anonymous) };
  if (def.access === "account" && caller.anonymous) throw new ApiError("forbidden", "A parent needs to do that");
  if (def.access === "device" && !caller.anonymous) throw new ApiError("forbidden", "Do this from the kid's device");
  return caller;
}

// Validate the input and run the endpoint — shared by HTTP and in-process calls.
export async function execute(
  def: Endpoint,
  ctx: { db: Db; caller: Caller; req: Request },
  input: { params?: unknown; query?: unknown; body?: unknown },
) {
  return def.handler({
    ...ctx,
    params: parse(def.params, input.params ?? {}, "path"),
    query: parse(def.query, input.query ?? {}, "query"),
    body: parse(def.body, input.body, "body"),
  });
}

export async function handle(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const path = url.pathname.slice(API_PREFIX.length) || "/";
    if (req.method === "GET" && path === "/openapi.json") return json(200, openApiSpec());
    const { c, params } = match(req.method as Method, path);
    const def = c.def;

    const { db, token } = await dbForRequest(req);
    const caller = await identify(db, token, def);

    let rawBody: unknown;
    if (def.body) {
      try {
        const text = await req.text();
        rawBody = text.trim() ? JSON.parse(text) : {};
      } catch {
        throw new ApiError("invalid", "The request body isn't valid JSON");
      }
    }
    const result = await execute(def, { db, caller, req }, { params, query: Object.fromEntries(url.searchParams), body: rawBody });
    return json(def.status ?? 200, { data: result ?? null });
  } catch (e) {
    if (e instanceof ApiError) {
      return json(e.status, { error: { code: e.code, message: e.message } });
    }
    Sentry.captureException(e);
    console.error(e);
    return json(500, { error: { code: "internal", message: "Something went wrong — try again." } });
  }
}
