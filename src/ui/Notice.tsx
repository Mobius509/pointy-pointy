import { cx } from "./cx";

type Tone = "info" | "success" | "warning" | "danger";
const tones: Record<Tone, string> = {
  info: "bg-ds-muted text-ds-text",
  success: "bg-ds-success-soft text-ds-success",
  warning: "bg-ds-warning-soft text-ds-warning",
  danger: "bg-ds-danger-soft text-ds-danger",
};

// A message in a box. Errors are announced to screen readers.
export function Notice({ children, tone = "info", className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return (
    <p role={tone === "danger" ? "alert" : undefined} className={cx("rounded-ds-md px-4 py-3 text-ds-sm", tones[tone], className)}>
      {children}
    </p>
  );
}
