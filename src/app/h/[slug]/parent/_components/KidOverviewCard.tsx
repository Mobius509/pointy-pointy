/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type {
  KidProfile,
  V2Completion,
  V2Goal,
  V2GoalMilestone,
  V2Task,
} from "@/lib/v2/data";
import { frequencyLabel, humanizeDate, type Frequency } from "@/lib/time";
import { avatarSrc } from "@/lib/avatar";
import { ApproveAllButton } from "./ApproveAllButton";
import { CountStreakDay, type StreakLine } from "./CountStreakDay";
import {
  approveCompletionAction,
  denyCompletionAction,
} from "../_actions/approvals";
import { ApprovedRowMenu } from "./ApprovedRowMenu";
import { BonusForKidButton } from "./BonusForKidButton";

type Props = {
  slug: string;
  kid: KidProfile;
  pending: V2Completion[];
  outstandingByFreq: Map<Frequency, V2Task[]>;
  recentApproved: V2Completion[];
  goal: V2Goal | null;
  progress: number;
  milestones: V2GoalMilestone[];
  // Their current streaks ("🔥 4 days Morning routine · reward in 3"), and
  // the "count this day" state for each.
  streaks?: StreakLine[];
};

const FREQUENCY_ORDER: Frequency[] = ["daily", "weekly", "biweekly", "monthly", "yearly"];

// One kid on the parent's Review page, in the kid app 2.0 look: a stack of
// white cards — who they are (points, goal, bonus), what's waiting on you,
// their streaks, what's still to do, and what was approved lately.
export function KidOverviewCard({
  slug,
  kid,
  pending,
  outstandingByFreq,
  recentApproved,
  goal,
  progress,
  milestones,
  streaks = [],
}: Props) {
  const goalPct = goal
    ? Math.min(100, Math.round((progress / Math.max(1, goal.target_points)) * 100))
    : 0;
  const outstanding = FREQUENCY_ORDER.map((f) => [f, outstandingByFreq.get(f) ?? []] as const).filter(
    ([, list]) => list.length > 0,
  );
  const nextMilestone = goal
    ? milestones.filter((m) => m.points > progress).sort((a, b) => a.points - b.points)[0]
    : undefined;

  return (
    <section className="space-y-3">
      {/* Who: avatar, name, points, goal. */}
      <div className="kid-card">
        <div className="flex items-center gap-4">
          <img src={avatarSrc(kid.avatar_emoji)} alt="" aria-hidden className="size-16 flex-shrink-0 object-contain" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[24px] font-medium leading-[28px] text-kid-text">{kid.name}</h2>
            <Link
              href={`/h/${slug}/parent/kid-view?kid=${kid.id}`}
              className="text-[14px] font-medium text-kid-text underline underline-offset-4 opacity-70"
            >
              See what {kid.name} sees
            </Link>
          </div>
          <div className="text-right">
            <div className="text-[32px] font-medium leading-none tabular-nums text-kid-text-strong">
              {progress.toLocaleString()}
            </div>
            <div className="mt-1 text-[13px] text-kid-text opacity-70">points</div>
          </div>
        </div>

        {goal && (
          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="kid-body font-medium">
                {goal.emoji ? `${goal.emoji} ` : ""}
                {goal.name}
              </span>
              <span className="text-[14px] tabular-nums text-kid-text opacity-70">
                {progress.toLocaleString()} / {goal.target_points.toLocaleString()}
              </span>
            </div>
            <div className="relative mt-2 h-3 rounded-full bg-kid-track">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-kid-strong transition-[width] duration-500 ease-out"
                style={{ width: `${goalPct}%` }}
              />
              {milestones.map((m) => (
                <span
                  key={m.id}
                  aria-hidden
                  title={`${m.name} · ${m.points.toLocaleString()}`}
                  className={`absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    progress >= m.points ? "bg-white" : "bg-kid-strong/40"
                  }`}
                  style={{ left: `${Math.min(100, (m.points / Math.max(1, goal.target_points)) * 100)}%` }}
                />
              ))}
            </div>
            {nextMilestone && (
              <p className="mt-2 text-[13px] text-kid-text opacity-70">
                Next: {nextMilestone.emoji ? `${nextMilestone.emoji} ` : ""}
                {nextMilestone.name} in {(nextMilestone.points - progress).toLocaleString()}
              </p>
            )}
          </div>
        )}

        <div className="mt-5">
          <BonusForKidButton slug={slug} kid={kid} />
        </div>
      </div>

      {/* What's waiting on you. */}
      <div className="kid-card" data-approvals>
        <div className="flex items-center justify-between gap-3">
          <h3 className="kid-title">
            To approve
            {pending.length > 0 && <span className="kid-chip ml-2 align-middle tabular-nums">{pending.length}</span>}
          </h3>
          {pending.length > 1 && <ApproveAllButton slug={slug} kidId={kid.id} count={pending.length} />}
        </div>
        {pending.length === 0 ? (
          <p className="kid-body mt-1 opacity-70">Nothing waiting on you.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {pending.map((c) => {
              const isProposal = c.task_id === null && c.is_bonus;
              return (
                <li key={c.id} className="rounded-[24px] bg-kid-page/60 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="kid-body font-medium">
                        {isProposal ? "💡 " : ""}
                        {c.task_name_snapshot}
                      </p>
                      <p className="text-[13px] text-kid-text opacity-70">
                        {isProposal ? "Suggested" : "Done"} {humanizeDate(c.completed_at)}
                      </p>
                    </div>
                    {!isProposal && <span className="kid-chip flex-shrink-0 bg-white tabular-nums">+{c.points_snapshot}</span>}
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <form action={denyCompletionAction}>
                      <input type="hidden" name="slug" value={slug} />
                      <input type="hidden" name="id" value={c.id} />
                      <button type="submit" className="kid-btn-quiet bg-white">
                        Deny
                      </button>
                    </form>
                    <form action={approveCompletionAction} className="flex items-center gap-2">
                      <input type="hidden" name="slug" value={slug} />
                      <input type="hidden" name="id" value={c.id} />
                      {isProposal && (
                        <input
                          name="points"
                          type="number"
                          min={0}
                          max={1000}
                          defaultValue={5}
                          required
                          aria-label="Points"
                          data-proposal-points={c.id}
                          className="w-16 rounded-full bg-white px-3 py-2.5 text-center text-[16px] text-kid-text focus:outline-none focus:ring-2 focus:ring-kid-strong"
                        />
                      )}
                      <button type="submit" className="kid-btn">
                        Approve
                      </button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {streaks.length > 0 && (
        <div className="kid-card">
          <h3 className="kid-title">Streaks</h3>
          <ul className="mt-3 space-y-3">
            {streaks.map((s) => (
              <li key={s.id}>
                <p className="kid-body">
                  <span className="font-medium">🔥 {s.name}</span>
                  <span className="opacity-70">
                    {" "}
                    · {s.days} day{s.days === 1 ? "" : "s"} · reward in {s.needed - (s.days % s.needed)}
                  </span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 empty:hidden">
                  <CountStreakDay slug={slug} kidId={kid.id} streak={s} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Still to do, grouped by how often. */}
      <div className="kid-card">
        <h3 className="kid-title">Still to do</h3>
        {outstanding.length === 0 ? (
          <p className="kid-body mt-1 opacity-70">All caught up 🎉</p>
        ) : (
          <div className="mt-3 space-y-4">
            {outstanding.map(([freq, list]) => (
              <div key={freq}>
                <p className="text-[13px] font-medium text-kid-text opacity-70">{frequencyLabel(freq)}</p>
                <ul className="mt-1.5 flex flex-wrap gap-2">
                  {list.map((t) => (
                    <li key={t.id} className="kid-chip gap-1.5 py-1.5 text-[14px]">
                      {t.name}
                      <span className="tabular-nums opacity-60">+{t.points}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {recentApproved.length > 0 && (
        <div className="kid-card">
          <h3 className="kid-title">Recently approved</h3>
          <ul className="mt-2 divide-y divide-kid-track">
            {recentApproved.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="kid-body block truncate">
                    {c.is_bonus ? "⭐ " : ""}
                    {c.task_name_snapshot}
                  </span>
                  <span className="block text-[13px] text-kid-text opacity-60">{humanizeDate(c.completed_at)}</span>
                </span>
                <span className="kid-chip tabular-nums">+{c.points_snapshot}</span>
                <ApprovedRowMenu slug={slug} id={c.id} label={c.task_name_snapshot} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
