import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { describe, expect, it } from "vitest";
import { tokensCss, tokensSwift } from "./tokens";

// `npm run design:tokens` rewrites the generated files.
const FILES: [string, () => string][] = [
  ["src/design/tokens.css", tokensCss],
  ["ios/PointyPoints/Design/Tokens.generated.swift", tokensSwift],
];

describe("design tokens", () => {
  for (const [file, make] of FILES) {
    it(`${file} is up to date`, () => {
      if (process.env.UPDATE_TOKENS) {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, make());
      }
      expect(readFileSync(file, "utf8"), "Run `npm run design:tokens`").toBe(make());
    });
  }
});
