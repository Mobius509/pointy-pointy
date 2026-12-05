// The design tokens — every colour, size, radius and motion value the new
// app uses, in one place. Web gets them as CSS variables (tokens.css,
// generated: `npm run design:tokens`); iOS gets a generated Swift file from
// the same source (ios/PointyPoints/Design/Tokens.generated.swift). Components use tokens, never raw values, so the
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

// tokens → Swift (`DS.Color.page`, `DS.Radius.md` …) for the iOS app.
export function tokensSwift(): string {
  const name = (k: string) => {
    const c = k.replace(/-([a-z])/g, (_, x: string) => x.toUpperCase());
    return /^[0-9]/.test(c) ? `s${c}` : c === "2xl" ? "xxl" : c === "3xl" ? "xxxl" : c;
  };
  const px = (v: string) => Number(v.replace("px", ""));
  const color = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const c = (s: number) => (((n >> s) & 255) / 255).toFixed(3);
    return `SwiftUI.Color(red: ${c(16)}, green: ${c(8)}, blue: ${c(0)})`;
  };
  const group = (title: string, entries: string[]) => `    enum ${title} {\n${entries.map((e) => `        ${e}`).join("\n")}\n    }`;
  const nums = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `static let ${name(k)}: CGFloat = ${px(v)}`);
  const sizeName = (k: string) => (k === "2xl" ? "xxl" : k === "3xl" ? "xxxl" : k);
  // The first layer of the shadow: "x y blur rgba(0, 0, 0, a)".
  const shadow = tokens.shadow.float.match(/^(-?\d+)p?x? (-?\d+)px (\d+)px rgba\(0, 0, 0, ([\d.]+)\)/);
  const blocks = [
    group(
      "Color",
      Object.entries(tokens.color).map(([k, v]) => `static let ${k} = ${color(v)}`),
    ),
    group("Radius", nums(tokens.radius)),
    group("Space", nums(tokens.space)),
    group("FontSize", Object.entries(tokens.font.size).map(([k, v]) => `static let ${sizeName(k)}: CGFloat = ${px(v)}`)),
    group("Size", nums(tokens.size)),
    group(
      "Motion",
      Object.entries(tokens.motion)
        .filter(([, v]) => v.endsWith("ms"))
        .map(([k, v]) => `static let ${k}: Double = ${Number(v.replace("ms", "")) / 1000}`),
    ),
    group(
      "Shadow",
      shadow
        ? [
            `/// ${tokens.shadow.float}`,
            `static let floatColor = SwiftUI.Color.black.opacity(${shadow[4]})`,
            `static let floatRadius: CGFloat = ${Number(shadow[3]) / 2}`,
            `static let floatY: CGFloat = ${shadow[2]}`,
          ]
        : [],
    ),
    group("Font", [`/// Bundled (ios/PointyPoints/Fonts); the web uses the same.`, `static let family = "Figtree"`]),
  ];
  return `// Generated from src/design/tokens.ts — don't edit; run \`npm run design:tokens\`.\n\nimport SwiftUI\n\nenum DS {\n${blocks.join("\n\n")}\n}\n`;
}
