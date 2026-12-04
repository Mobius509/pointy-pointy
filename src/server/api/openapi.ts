import { z } from "zod";
import type { Endpoint } from "./endpoint";
import { ENDPOINTS } from "./endpoints";

// The OpenAPI 3.1 spec for /api/v1, generated from the endpoint
// definitions. Served at /api/v1/openapi.json and checked in as
// docs/api/openapi.json (CI fails if that copy is out of date); the iOS
// app's models are generated from it.

type Json = Record<string, unknown>;

const ERROR = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "object",
      required: ["code", "message"],
      properties: {
        code: {
          type: "string",
          enum: ["unauthenticated", "forbidden", "not_found", "conflict", "invalid", "rate_limited", "upgrade_required", "internal"],
        },
        message: { type: "string", description: "Safe to show to the person" },
      },
    },
  },
};

export function openApiSpec() {
  const components: Record<string, Json> = { Error: ERROR };

  // Named models (.meta({ id })) become shared components, referenced by $ref.
  const schema = (s: z.ZodType, io: "input" | "output"): Json => {
    const out = z.toJSONSchema(s, {
      io,
      target: "draft-2020-12",
      unrepresentable: "any",
    }) as Json & { $defs?: Record<string, Json>; $schema?: string };
    const { $defs, $schema: _drop, ...rest } = out;
    for (const [id, def] of Object.entries($defs ?? {})) components[id] = def;
    const id = (z.globalRegistry.get(s) as { id?: string } | undefined)?.id;
    if (id) {
      if (!("$ref" in rest)) components[id] = rest;
      return { $ref: `#/components/schemas/${id}` };
    }
    return rest;
  };

  // Tidy for code generators: local $defs refs → components, and no regex
  // on uuids (format: uuid says it), no JavaScript safe-integer bounds.
  const tidy = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(tidy);
    if (!v || typeof v !== "object") return v;
    const o = v as Json;
    return Object.fromEntries(
      Object.entries(o)
        .filter(([k]) => !(k === "pattern" && o.format === "uuid"))
        .filter(([k, x]) => !((k === "minimum" || k === "maximum") && Math.abs(x as number) === Number.MAX_SAFE_INTEGER))
        .map(([k, x]) => [k, k === "$ref" && typeof x === "string" ? x.replace("#/$defs/", "#/components/schemas/") : tidy(x)]),
    );
  };

  const paths: Record<string, Record<string, Json>> = {};
  for (const [operationId, def] of Object.entries(ENDPOINTS) as [string, Endpoint][]) {
    const parameters: Json[] = [];
    for (const [where, s] of [
      ["path", def.params],
      ["query", def.query],
    ] as const) {
      if (!s) continue;
      const obj = schema(s, "input") as { properties?: Record<string, Json>; required?: string[] };
      for (const [name, p] of Object.entries(obj.properties ?? {})) {
        const { description, ...rest } = p as Json & { description?: string };
        parameters.push({
          name,
          in: where,
          required: where === "path" || (obj.required ?? []).includes(name),
          ...(description ? { description } : {}),
          schema: rest,
        });
      }
    }
    const status = String(def.status ?? 200);
    (paths[`/api/v1${def.path}`] ??= {})[def.method.toLowerCase()] = {
      operationId,
      summary: def.summary,
      tags: [def.tag],
      "x-access": def.access,
      ...(parameters.length ? { parameters } : {}),
      ...(def.body
        ? { requestBody: { required: true, content: { "application/json": { schema: schema(def.body, "input") } } } }
        : {}),
      responses: {
        [status]: {
          description: "OK",
          content: {
            "application/json": {
              schema: { type: "object", required: ["data"], properties: { data: schema(def.response, "output") } },
            },
          },
        },
        default: { description: "Error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
      },
    };
  }

  return tidy({
    openapi: "3.1.0",
    info: {
      title: "Pointy Points API",
      version: "1.0.0",
      description:
        'One API for the web and iOS apps. Send the Supabase access token as "Authorization: Bearer <token>". ' +
        'x-access: "account" = a parent; "member" = a parent or a paired kid device; "device" = a kid device. ' +
        "Row-level security in the database decides what each caller can see and change.",
    },
    servers: [{ url: "/" }],
    security: [{ bearer: [] }],
    paths,
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
      schemas: Object.fromEntries(Object.entries(components).sort(([a], [b]) => a.localeCompare(b))),
    },
  }) as Json;
}
