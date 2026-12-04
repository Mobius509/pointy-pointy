/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { EmojiField } from "../_components/EmojiField";
import { requireHouseholdAccess } from "@/lib/v2/auth";
import {
  getActiveGoalForKid,
  getAllGoalsForKid,
  getKidGoalProgress,
  getKidProfiles,
  getMilestonesForGoal,
} from "@/lib/v2/data";
import { avatarSrc } from "@/lib/avatar";
import {
  redeemGoalAction,
  startNewGoalAction,
  updateGoalAction,
} from "../_actions/goal";
import { MilestonesManager } from "../_components/MilestonesManager";
import { EditCard, PageTitle } from "../_components/ui";

export const dynamic = "force-dynamic";

export default async function ParentGoalPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ kid?: string }>;
}) {
  const { slug } = await params;
  const { kid: kidParam } = await searchParams;
  const household = await requireHouseholdAccess(slug);
  const kids = await getKidProfiles(household.id);

  if (kids.length === 0) {
    return (
      <div className="space-y-8">
        <PageTitle>Goal</PageTitle>
        <section className="kid-card">
          <p className="kid-body">Add a kid first in Settings.</p>
        </section>
      </div>
    );
  }

  const selectedKid = kids.find((k) => k.id === kidParam) ?? kids[0];
  const active = await getActiveGoalForKid(household.id, selectedKid.id);
  const all = await getAllGoalsForKid(household.id, selectedKid.id);
  const progress = active
    ? await getKidGoalProgress(household.id, selectedKid.id, active)
    : 0;
  const milestones = active
    ? await getMilestonesForGoal(household.id, active.id)
    : [];

  const past = all.filter((g) => g.redeemed_at);
  const pct = active ? Math.min(100, Math.round((progress / Math.max(1, active.target_points)) * 100)) : 0;

  return (
    <div className="space-y-8">
      <PageTitle>Goal</PageTitle>

      <KidPicker slug={slug} kids={kids} selectedId={selectedKid.id} basePath="/parent/goal" />

      {active ? (
        <section className="space-y-2.5">
          {/* The goal: what it is, how far along, and its details to edit. */}
          <div className="kid-card">
            <div className="flex items-center gap-4">
              <span className="text-[44px] leading-none" aria-hidden>
                {active.emoji || "🎯"}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[24px] font-medium leading-[28px] text-kid-text">{active.name}</h2>
                <p className="kid-body opacity-70">{selectedKid.name}&apos;s goal</p>
              </div>
            </div>
            <div className="mt-5 flex items-baseline justify-between text-[14px] text-kid-text">
              <span className="font-medium tabular-nums">{progress.toLocaleString()} points</span>
              <span className="tabular-nums opacity-70">{active.target_points.toLocaleString()}</span>
            </div>
            <div className="relative mt-2 h-3 rounded-full bg-kid-track">
              <div className="absolute inset-y-0 left-0 rounded-full bg-kid-strong" style={{ width: `${pct}%` }} />
            </div>

            <details className="group mt-5 border-t border-kid-track pt-4">
              <summary className="kid-body cursor-pointer list-none font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden">
                Edit goal
              </summary>
              <form action={updateGoalAction} className="mt-4 grid grid-cols-[1fr_5rem] gap-3">
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="id" value={active.id} />
                <div className="col-span-2">
                  <label className="label" htmlFor="goal-name">Name</label>
                  <input id="goal-name" name="name" defaultValue={active.name} required className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="goal-target">Target points</label>
                  <input
                    id="goal-target"
                    name="target_points"
                    type="number"
                    min={1}
                    max={1_000_000}
                    defaultValue={active.target_points}
                    required
                    className="input"
                  />
                </div>
                <EmojiField defaultValue={active.emoji} />
                <div className="col-span-2 flex flex-wrap items-center gap-2">
                  <button type="submit" className="kid-btn">Save</button>
                </div>
              </form>
              <form action={redeemGoalAction} className="mt-4">
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="id" value={active.id} />
                <button type="submit" className="kid-btn-quiet">
                  🎉 Mark redeemed
                </button>
                <p className="mt-1.5 text-[13px] text-kid-text opacity-70">Archives this goal so you can start the next one.</p>
              </form>
            </details>
          </div>

          <MilestonesManager slug={slug} goal={active} progress={progress} milestones={milestones} />
        </section>
      ) : (
        <section className="kid-card">
          <p className="kid-body">{selectedKid.name} doesn&apos;t have a goal right now — start one below.</p>
        </section>
      )}

      <EditCard title={active ? "+ Start a new goal" : "+ Start a goal"} add>
        {active && (
          <p className="kid-body mb-4 opacity-70">
            Closes {selectedKid.name}&apos;s current goal and starts fresh. Past completions stay in Activity.
          </p>
        )}
        <form action={startNewGoalAction} className="grid grid-cols-[1fr_5rem] gap-3">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="kid_profile_id" value={selectedKid.id} />
          <div className="col-span-2">
            <label className="label" htmlFor="new-goal-name">Name</label>
            <input id="new-goal-name" name="name" required className="input" placeholder="Trip to the trampoline park" />
          </div>
          <div>
            <label className="label" htmlFor="new-goal-target">Target points</label>
            <input
              id="new-goal-target"
              name="target_points"
              type="number"
              min={1}
              max={1_000_000}
              defaultValue={1000}
              required
              className="input"
            />
          </div>
          <EmojiField />
          <div className="col-span-2">
            <button type="submit" className="kid-btn">Start goal</button>
          </div>
        </form>
      </EditCard>

      {past.length > 0 && (
        <section className="kid-card">
          <h2 className="kid-title">Past goals</h2>
          <ul className="mt-2 divide-y divide-kid-track">
            {past.map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="kid-body block truncate font-medium">
                    {g.emoji ? `${g.emoji} ` : ""}
                    {g.name}
                  </span>
                  <span className="block text-[13px] text-kid-text opacity-60">
                    Started {new Date(g.started_at).toLocaleDateString()}
                    {g.redeemed_at && ` · Redeemed ${new Date(g.redeemed_at).toLocaleDateString()}`}
                  </span>
                </span>
                <span className="kid-chip tabular-nums">{g.target_points.toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function KidPicker({
  slug,
  kids,
  selectedId,
  basePath,
}: {
  slug: string;
  kids: Awaited<ReturnType<typeof getKidProfiles>>;
  selectedId: string;
  basePath: string;
}) {
  if (kids.length <= 1) return null;
  return (
    <nav className="flex flex-wrap gap-2">
      {kids.map((k) => (
        <Link
          key={k.id}
          href={`/h/${slug}${basePath}?kid=${k.id}`}
          className={`inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-[15px] font-medium transition ${
            k.id === selectedId ? "bg-white text-kid-text" : "bg-kid-chip/60 text-kid-text/70 hover:bg-white/60"
          }`}
        >
          <img src={avatarSrc(k.avatar_emoji)} alt="" aria-hidden className="size-7 object-contain" />
          {k.name}
        </Link>
      ))}
    </nav>
  );
}
