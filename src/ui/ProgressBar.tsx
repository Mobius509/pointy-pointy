// A progress bar with optional markers (milestones) along it.
export function ProgressBar({
  value,
  max,
  label,
  markers = [],
}: {
  value: number;
  max: number;
  label: string;
  markers?: { at: number; label: string }[];
}) {
  const pct = (n: number) => `${Math.max(0, Math.min(100, (n / Math.max(1, max)) * 100))}%`;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className="relative h-3 rounded-ds-pill bg-ds-line"
    >
      <div className="h-full rounded-ds-pill bg-ds-primary transition-[width] duration-500" style={{ width: pct(value) }} />
      {markers.map((m) => (
        <span
          key={m.label + m.at}
          title={m.label}
          aria-hidden
          className={`absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${value >= m.at ? "bg-ds-surface" : "bg-ds-text-muted"}`}
          style={{ left: pct(m.at) }}
        />
      ))}
    </div>
  );
}
