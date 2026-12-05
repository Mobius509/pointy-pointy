import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { describe, expect, it } from "vitest";
import { swiftClient } from "./swift";

const SPEC = "docs/api/openapi.json";
const FILE = "ios/PointyPoints/API/API.generated.swift";

describe("Swift API client", () => {
  const swift = swiftClient(JSON.parse(readFileSync(SPEC, "utf8")));

  it("has a method for every operation", () => {
    const spec = JSON.parse(readFileSync(SPEC, "utf8"));
    const ids = Object.values(spec.paths as Record<string, Record<string, { operationId: string }>>).flatMap((p) =>
      Object.values(p).map((o) => o.operationId),
    );
    for (const id of ids) expect(swift).toContain(`func ${id}(`);
  });

  // `npm run api:spec` rewrites it.
  it(`matches ${FILE}`, () => {
    if (process.env.UPDATE_OPENAPI) {
      mkdirSync(dirname(FILE), { recursive: true });
      writeFileSync(FILE, swift);
    }
    expect(readFileSync(FILE, "utf8"), "Run `npm run api:spec` and commit the Swift").toBe(swift);
  });
});
