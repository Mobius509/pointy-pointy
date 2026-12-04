import "@/design/tokens.css";

// The new app (overhaul): token-styled, grey-box for now. The old app
// (/h/…) keeps its own look until cutover.
export default function NewAppLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-ds-page font-sans text-ds-text tracking-normal">{children}</div>;
}
