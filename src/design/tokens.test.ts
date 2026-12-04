import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tokensCss } from "./tokens";

const FILE = "src/design/tokens.css";

describe("design tokens", () => {
  // `npm run design:tokens` rewrites the generated CSS.
  it("tokens.css is up to date", () => {
    if (process.env.UPDATE_TOKENS) writeFileSync(FILE, tokensCss());
    expect(readFileSync(FILE, "utf8"), "Run `npm run design:tokens`").toBe(tokensCss());
  });
});
