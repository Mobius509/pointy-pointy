import Link from "next/link";
import { cx } from "./cx";

export type CalendarDay = {
  day: string; // YYYY-MM-DD
  state: "done" | "missed" | "today" | "upcoming" | "rest";
  excused: boolean;
  reward: boolean;
  nextReward: boolean;
};

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

const LABEL: Record<CalendarDay["state"], string> = {
  done: "done",
  missed: "missed",
  today: "today, not done yet",
  upcoming: "still to come",
  rest: "rest day",
};

export const monthTitle = (month: string) =>
  new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export const shiftMonth = (month: string, by: number) => {
  const d = new Date(`${month}-01T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
};

// A streak's month: done, missed, rest days; reward days starred, and where
// the next reward lands if nothing's missed. Parents can wrap each day
// (renderDay) to make it a "count this day" button.
export function StreakCalendar({
  days,
  prevHref,
  nextHref,
  renderDay,
  className,
}: {
  days: CalendarDay[];
  prevHref?: string;
  nextHref?: string;
  renderDay?: (d: CalendarDay, cell: React.ReactNode) => React.ReactNode;
  className?: string;
}) {
  if (!days.length) return null;
  const month = days[0].day.slice(0, 7);
  const lead = (new Date(`${days[0].day}T12:00:00Z`).getUTCDay() + 6) % 7; // Monday first
  const hasReward = days.some((d) => d.reward || d.nextReward);

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between">
        {prevHref ? (
          <Link href={prevHref} scroll={false} className="min-h-ds-tap px-2 py-2 text-ds-sm font-bold" aria-label="Previous month">
            ‹
          </Link>
        ) : (
          <span />
        )}
        <h3 className="text-ds-sm font-bold">{monthTitle(month)}</h3>
        {nextHref ? (
          <Link href={nextHref} scroll={false} className="min-h-ds-tap px-2 py-2 text-ds-sm font-bold" aria-label="Next month">
            ›
          </Link>
        ) : (
          <span />
        )}
      </div>
      <ol className="grid grid-cols-7 gap-1 text-center" aria-label={`${monthTitle(month)} streak`}>
        {WEEKDAYS.map((w, i) => (
          <li key={`h${i}`} aria-hidden className="text-ds-xs font-medium text-ds-text-muted">
            {w}
          </li>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <li key={`pad${i}`} aria-hidden />
        ))}
        {days.map((d) => {
          const n = Number(d.day.slice(8));
          const cell = (
            <span
              className={cx(
                "relative mx-auto flex aspect-square w-full max-w-11 items-center justify-center rounded-full text-ds-sm tabular-nums",
                d.state === "done" && (d.excused ? "bg-ds-success-soft text-ds-success" : "bg-ds-primary text-ds-on-primary font-bold"),
                d.state === "missed" && "text-ds-text-muted line-through decoration-ds-danger decoration-2",
                d.state === "rest" && "bg-ds-muted text-ds-text-muted",
                d.state === "today" && "border-2 border-ds-primary font-bold",
                d.state === "upcoming" && "text-ds-text",
                d.nextReward && "outline-dashed outline-2 outline-offset-1 outline-ds-warning",
              )}
            >
              {n}
              {(d.reward || d.nextReward) && (
                <span aria-hidden className="absolute -right-1 -top-1 text-[11px] leading-none">
                  {d.reward ? "⭐" : "🎁"}
                </span>
              )}
            </span>
          );
          const label = [
            `${n} ${monthTitle(month)}`,
            LABEL[d.state],
            d.excused && "counted by a parent",
            d.reward && "reward reached",
            d.nextReward && "next reward",
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <li key={d.day} aria-label={label}>
              {renderDay ? renderDay(d, cell) : cell}
            </li>
          );
        })}
      </ol>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-ds-xs text-ds-text-muted" aria-hidden>
        <li className="flex items-center gap-1">
          <span className="size-3 rounded-full bg-ds-primary" /> Done
        </li>
        {days.some((d) => d.excused) && (
          <li className="flex items-center gap-1">
            <span className="size-3 rounded-full bg-ds-success-soft" /> Counted by a parent
          </li>
        )}
        {days.some((d) => d.state === "rest") && (
          <li className="flex items-center gap-1">
            <span className="size-3 rounded-full bg-ds-muted" /> Rest day
          </li>
        )}
        {hasReward && <li>⭐ Reward · 🎁 Next reward</li>}
      </ul>
    </div>
  );
}
