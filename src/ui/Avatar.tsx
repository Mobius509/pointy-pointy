import { cx } from "./cx";

// Placeholder avatar: a grey circle with the first letter. The real avatar
// art comes with the designs.
export function Avatar({ name, size = 44, className }: { name: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("inline-flex flex-none items-center justify-center rounded-full bg-ds-line font-bold text-ds-text", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
