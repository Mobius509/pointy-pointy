import type { Metadata, Viewport } from "next";
import { figtree } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pointy Points",
  description: "Earn points toward your big goal!",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets env(safe-area-inset-*) report the home bar / notch (see
  // .pb-safe-bottom in globals.css).
  viewportFit: "cover",
  // Browser chrome color — matches --pp-bg-top in globals.css (meta tags
  // can't read CSS variables).
  themeColor: "#F4D9F6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body className="font-sans tracking-[-0.02em]">{children}</body>
    </html>
  );
}
