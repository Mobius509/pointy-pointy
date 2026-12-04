import { cx } from "./cx";

type Tone = "neutral" | "strong" | "success" | "warning" | "danger";
const tones: Record<Tone, string> = {
  neutral: "bg-ds-muted text-ds-text",
  strong: "bg-ds-primary text-ds-on-primary",
  success: "bg-ds-success-soft text-ds-success",
  warning: "bg-ds-warning-soft text-ds-warning",
  danger: "bg-ds-danger-soft text-ds-danger",
};

export function Chip({ children, tone = "neutral", className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-ds-pill px-2.5 py-0.5 text-ds-xs font-medium tabular-nums", tones[tone], className)}>
      {children}
    </span>
  );
}
