import type { V2Goal, V2GoalMilestone } from "@/lib/v2/data";
import { EmojiField } from "./EmojiField";
import {
  createMilestoneAction,
  deleteMilestoneAction,
  updateMilestoneAction,
} from "../_actions/milestones";

// The goal's milestones — small rewards along the way (ice cream at 500 on
// a 5,000-point dog goal). The kid sees them as dots on their progress bar
// that light up as they pass. A row each; tap one to edit it.
export function MilestonesManager({
  slug,
  goal,
  progress,
  milestones,
}: {
  slug: string;
  goal: V2Goal;
  progress: number;
  milestones: V2GoalMilestone[];
}) {
  const fields = (m?: V2GoalMilestone) => (
    <>
      <div className="col-span-2">
        <label className="label" htmlFor={`ms-${m?.id ?? "new"}-name`}>Reward</label>
        <input
          id={`ms-${m?.id ?? "new"}-name`}
          name="name"
          defaultValue={m?.name}
          required
          maxLength={60}
          className="input"
          placeholder="Ice cream"
        />
      </div>
      <div>
        <label className="label" htmlFor={`ms-${m?.id ?? "new"}-points`}>At points</label>
        <input
          id={`ms-${m?.id ?? "new"}-points`}
          name="points"
          type="number"
          min={1}
          max={goal.target_points - 1}
          defaultValue={m?.points}
          required
          className="input"
          placeholder="500"
        />
      </div>
      <EmojiField defaultValue={m?.emoji} />
    </>
  );

  return (
    <div className="kid-card">
      <h2 className="kid-title">Milestones</h2>
      <p className="kid-body mt-1 opacity-70">Small rewards on the way — they light up on the progress bar when reached.</p>

      {milestones.length > 0 && (
        <ul className="mt-3 divide-y divide-kid-track">
          {milestones.map((m) => {
            const unlocked = progress >= m.points;
            return (
              <li key={m.id}>
                <details className="group py-2.5">
                  <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                    <span className="w-7 text-center text-[22px] leading-none" aria-hidden>
                      {m.emoji || "⭐"}
                    </span>
                    <span className="kid-body min-w-0 flex-1 truncate font-medium">{m.name}</span>
                    <span className="text-[14px] tabular-nums text-kid-text opacity-70">{m.points.toLocaleString()}</span>
                    {unlocked && <span className="kid-chip bg-emerald-100 text-emerald-800">✓</span>}
                  </summary>
                  <form action={updateMilestoneAction} className="mt-3 grid grid-cols-[1fr_5rem] gap-3">
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="id" value={m.id} />
                    {fields(m)}
                    <div className="col-span-2">
                      <button type="submit" className="kid-btn">Save</button>
                    </div>
                  </form>
                  <form action={deleteMilestoneAction} className="mt-3 text-right">
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className="px-2 text-[14px] font-medium text-rose-600 underline underline-offset-4">
                      Remove
                    </button>
                  </form>
                </details>
              </li>
            );
          })}
        </ul>
      )}

      <details className="group mt-3">
        <summary className="kid-btn-quiet cursor-pointer list-none [&::-webkit-details-marker]:hidden">+ Add a milestone</summary>
        <form action={createMilestoneAction} className="mt-4 grid grid-cols-[1fr_5rem] gap-3">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="goal_id" value={goal.id} />
          {fields()}
          <div className="col-span-2">
            <button type="submit" className="kid-btn">Add milestone</button>
          </div>
        </form>
      </details>
    </div>
  );
}
