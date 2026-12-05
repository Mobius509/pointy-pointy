// The design tokens — every colour, size, radius and motion value the new
// app uses, in one place. Web gets them as CSS variables (tokens.css,
// generated: `npm run design:tokens`); iOS will get a generated Swift file
// from the same source. Components use tokens, never raw values, so the
// real designs change this file, not the pages.
//
// PLACEHOLDER: grey-box values until the designs arrive.

export const tokens = {
  color: {
    page: "#F4F4F4", // behind everything
    surface: "#FFFFFF", // cards, sheets, bars
    surfaceMuted: "#ECECEC", // grey boxes, inputs' wells, chips
    line: "#D6D6D6", // borders, dividers, progress track
    text: "#232323",
    textMuted: "#5C5C5C", // 4.5:1+ on surface and surfaceMuted
    primary: "#3F3F3F", // main buttons, active tab, progress fill
    onPrimary: "#FFFFFF",
    focus: "#1F6FEB", // focus ring (the one non-grey, for accessibility)
    success: "#2F6B3A",
    successSoft: "#E3EFE5",
    warning: "#7A5A00",
    warningSoft: "#F6EBCB",
    danger: "#A3262A",
    dangerSoft: "#F7E1E1",
  },
  radius: { sm: "8px", md: "12px", lg: "16px", xl: "24px", pill: "999px" },
  shadow: { float: "0 6px 24px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.06)" }, // floating bars and menus
  space: { 1: "4px", 2: "8px", 3: "12px", 4: "16px", 5: "20px", 6: "24px", 8: "32px", 10: "40px" },
  font: {
    family: "var(--font-figtree), ui-sans-serif, system-ui, -apple-system, sans-serif",
    size: { xs: "12px", sm: "13px", md: "15px", lg: "17px", xl: "21px", "2xl": "26px", "3xl": "32px" },
    weight: { regular: "400", medium: "500", bold: "700" },
  },
  size: { tap: "44px", content: "1200px", form: "560px" }, // minimum touch target; page width; width of forms and single-column screens
  motion: { fast: "120ms", base: "200ms", slow: "400ms", ease: "cubic-bezier(.2,.8,.2,1)" },
} as const;

type Tree = { readonly [k: string]: string | Tree };

// tokens → `--ds-color-page: #F4F4F4;` …
export function tokensCss(): string {
  const lines: string[] = [];
  const walk = (node: Tree, path: string[]) => {
    for (const [k, v] of Object.entries(node)) {
      const p = [...path, k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)];
      if (typeof v === "string") lines.push(`  --ds-${p.join("-")}: ${v};`);
      else walk(v, p);
    }
  };
  walk(tokens as unknown as Tree, []);
  return `/* Generated from src/design/tokens.ts — don't edit; run \`npm run design:tokens\`. */\n:root {\n${lines.join("\n")}\n}\n`;
}
