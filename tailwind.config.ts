import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Brand palette — values live in globals.css (:root --pp-*).
      colors: {
        // The new app's design tokens (src/design/tokens.ts → tokens.css).
        ds: {
          page: "var(--ds-color-page)",
          surface: "var(--ds-color-surface)",
          muted: "var(--ds-color-surface-muted)",
          line: "var(--ds-color-line)",
          text: "var(--ds-color-text)",
          "text-muted": "var(--ds-color-text-muted)",
          primary: "var(--ds-color-primary)",
          "on-primary": "var(--ds-color-on-primary)",
          focus: "var(--ds-color-focus)",
          success: "var(--ds-color-success)",
          "success-soft": "var(--ds-color-success-soft)",
          warning: "var(--ds-color-warning)",
          "warning-soft": "var(--ds-color-warning-soft)",
          danger: "var(--ds-color-danger)",
          "danger-soft": "var(--ds-color-danger-soft)",
        },
        pp: {
          primary: "rgb(var(--pp-primary) / <alpha-value>)",
          "primary-strong": "rgb(var(--pp-primary-strong) / <alpha-value>)",
          accent: "rgb(var(--pp-accent) / <alpha-value>)",
          muted: "rgb(var(--pp-muted) / <alpha-value>)",
          line: "rgb(var(--pp-line) / <alpha-value>)",
          tint: "rgb(var(--pp-tint) / <alpha-value>)",
          "tint-hover": "rgb(var(--pp-tint-hover) / <alpha-value>)",
          soft: "rgb(var(--pp-soft) / <alpha-value>)",
          hover: "rgb(var(--pp-hover) / <alpha-value>)",
          "party-pink": "rgb(var(--pp-party-pink) / <alpha-value>)",
          "party-yellow": "rgb(var(--pp-party-yellow) / <alpha-value>)",
          "party-cyan": "rgb(var(--pp-party-cyan) / <alpha-value>)",
          "party-red": "rgb(var(--pp-party-red) / <alpha-value>)",
        },
        // The kid app's palette, in the kid's own hue — values in
        // globals.css (:root --kid-*), overridden per kid by the kid layout
        // (src/lib/kid-palette.ts).
        kid: {
          page: "rgb(var(--kid-page) / <alpha-value>)",
          chip: "rgb(var(--kid-chip) / <alpha-value>)",
          panel: "rgb(var(--kid-panel) / <alpha-value>)",
          "panel-soft": "rgb(var(--kid-panel-soft) / <alpha-value>)",
          strong: "rgb(var(--kid-strong) / <alpha-value>)",
          "strong-deep": "rgb(var(--kid-strong-deep) / <alpha-value>)",
          track: "rgb(var(--kid-track) / <alpha-value>)",
          text: "rgb(var(--kid-text) / <alpha-value>)",
          "text-strong": "rgb(var(--kid-text-strong) / <alpha-value>)",
          nav: "rgb(var(--kid-nav) / <alpha-value>)",
        },
      },
      borderRadius: {
        "ds-sm": "var(--ds-radius-sm)",
        "ds-md": "var(--ds-radius-md)",
        "ds-lg": "var(--ds-radius-lg)",
        "ds-xl": "var(--ds-radius-xl)",
        "ds-pill": "var(--ds-radius-pill)",
      },
      fontSize: {
        "ds-xs": "var(--ds-font-size-xs)",
        "ds-sm": "var(--ds-font-size-sm)",
        "ds-md": "var(--ds-font-size-md)",
        "ds-lg": "var(--ds-font-size-lg)",
        "ds-xl": "var(--ds-font-size-xl)",
        "ds-2xl": "var(--ds-font-size-2xl)",
        "ds-3xl": "var(--ds-font-size-3xl)",
      },
      minHeight: { "ds-tap": "var(--ds-size-tap)" },
      minWidth: { "ds-tap": "var(--ds-size-tap)" },
      boxShadow: { "ds-float": "var(--ds-shadow-float)" },
      maxWidth: { "ds-content": "var(--ds-size-content)", "ds-form": "var(--ds-size-form)" },
      fontFamily: {
        kid: ["var(--font-figtree)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        sans: [
          "var(--font-figtree)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      animation: {
        "pop-in": "pop-in 0.3s ease-out",
        "wiggle": "wiggle 0.6s ease-in-out",
      },
      keyframes: {
        "pop-in": {
          "0%": { transform: "scale(0.7)", opacity: "0" },
          "60%": { transform: "scale(1.1)", opacity: "1" },
          "100%": { transform: "scale(1)" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(0deg)" },
          "25%": { transform: "rotate(-6deg)" },
          "75%": { transform: "rotate(6deg)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
