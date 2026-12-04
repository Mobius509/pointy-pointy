import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const FILE = "docs/api/openapi.json";

describe("OpenAPI spec", async () => {
  const { openApiSpec } = await import("./openapi");
  const spec = JSON.stringify(openApiSpec(), null, 2) + "\n";

  it("has a unique operation for every method + path", () => {
    const parsed = JSON.parse(spec);
    const ops = Object.values(parsed.paths as Record<string, Record<string, { operationId: string }>>).flatMap((p) =>
      Object.values(p).map((o) => o.operationId),
    );
    expect(new Set(ops).size).toBe(ops.length);
    expect(ops.length).toBeGreaterThan(40);
  });

  // `UPDATE_OPENAPI=1 npm test` rewrites the checked-in copy.
  it("matches docs/api/openapi.json", () => {
    if (process.env.UPDATE_OPENAPI) writeFileSync(FILE, spec);
    expect(readFileSync(FILE, "utf8"), "Run `npm run api:spec` and commit docs/api/openapi.json").toBe(spec);
  });
});
