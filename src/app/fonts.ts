import { Figtree } from "next/font/google";

// Figtree — the app's font everywhere (parents, sign-in and the kid app; the
// iOS app bundles the same one). Variable weight, so every Tailwind weight
// renders true. Self-hosted by Next at build time; no request to Google
// from the browser.
export const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});
