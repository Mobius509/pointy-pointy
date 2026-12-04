import { cx } from "./cx";

// A white card on the page; `muted` for a grey box.
export function Card({
  children,
  muted,
  className,
  as: Tag = "section",
  ...rest
}: { children: React.ReactNode; muted?: boolean; className?: string; as?: "section" | "div" | "li" | "article" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag {...rest} className={cx("rounded-ds-lg p-4", muted ? "bg-ds-muted" : "bg-ds-surface border border-ds-line", className)}>
      {children}
    </Tag>
  );
}

export function CardTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-ds-lg font-bold text-ds-text">{children}</h2>
      {aside}
    </div>
  );
}
