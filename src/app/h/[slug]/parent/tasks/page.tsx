import { requireHouseholdAccess } from "@/lib/v2/auth";
import { getAllTasks, getKidProfiles, type V2Task } from "@/lib/v2/data";
import { getKidStreaks, getStreaks, type Streak } from "@/lib/v2/streaks";
import { frequencyLabel } from "@/lib/time";
import {
  createTaskAction,
  deleteTaskAction,
  moveTaskDownAction,
  moveTaskUpAction,
  updateTaskAction,
} from "../_actions/tasks";
import { createStreakAction, updateStreakAction } from "../_actions/streaks";
import { DeleteStreakButton } from "../_components/DeleteStreakButton";
import { EditCard, PageTitle } from "../_components/ui";

export const dynamic = "force-dynamic";

const FREQUENCY_OPTIONS = [
  "daily",
  "weekly",
  "biweekly",
  "monthly",
  "yearly",
] as const;

export default async function ParentTasksPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const household = await requireHouseholdAccess(slug);
  const [allTasks, streaks, kids] = await Promise.all([
    getAllTasks(household.id),
    getStreaks(household.id),
    getKidProfiles(household.id),
  ]);
  const tasks = allTasks.filter((t) => t.recurring);
  // Streaks are "days in a row", so they're built from daily tasks.
  const dailyTasks = tasks.filter((t) => t.frequency === "daily");
  // Each kid's current run on each streak ("Freya 🔥 4 days · reward in 3").
  const progress = await Promise.all(
    kids.map(async (kid) => ({
      kid,
      runs: new Map(
        (await getKidStreaks({ householdId: household.id, kidProfileId: kid.id, timezone: household.timezone })).map(
          (ks) => [ks.streak.id, ks.run.length],
        ),
      ),
    })),
  );

  const streaksOf = (taskId: string) => streaks.filter((st) => st.taskIds.includes(taskId));
  const freqSelect = (id: string, value: string) => (
    <select id={id} name="frequency" defaultValue={value} className="input">
      {FREQUENCY_OPTIONS.map((f) => (
        <option key={f} value={f}>
          {frequencyLabel(f)}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-8">
      <PageTitle>Tasks</PageTitle>

      {/* Tasks: a card each — name and chips; tap to edit. */}
      <section className="space-y-2.5">
        <p className="kid-body px-1 opacity-80">Every kid sees these on their Tasks tab.</p>
        {tasks.length === 0 && (
          <div className="kid-card">
            <p className="kid-body opacity-70">No tasks yet — add the first one below.</p>
          </div>
        )}
        {tasks.map((t, i) => (
          <EditCard
            key={t.id}
            muted={!t.active}
            title={t.name}
            chips={
              <>
                {streaksOf(t.id).map((st) => (
                  <span key={st.id} className="kid-chip bg-orange-100 text-orange-700">
                    🔥 {st.name}
                  </span>
                ))}
                <span className="kid-chip">{frequencyLabel(t.frequency)}</span>
                <span className="kid-chip tabular-nums">+{t.points}</span>
                {!t.active && <span className="kid-chip bg-slate-100 text-slate-600">Paused</span>}
              </>
            }
          >
            <form action={updateTaskAction} className="grid grid-cols-2 gap-3">
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="id" value={t.id} />
              <div className="col-span-2">
                <label className="label" htmlFor={`t-${t.id}-name`}>Name</label>
                <input id={`t-${t.id}-name`} name="name" defaultValue={t.name} required className="input" />
              </div>
              <div className="col-span-2">
                <label className="label" htmlFor={`t-${t.id}-desc`}>What to do (optional)</label>
                <input id={`t-${t.id}-desc`} name="description" defaultValue={t.description ?? ""} className="input" />
              </div>
              <div>
                <label className="label" htmlFor={`t-${t.id}-points`}>Points</label>
                <input id={`t-${t.id}-points`} name="points" type="number" min={0} max={1000} defaultValue={t.points} className="input" />
              </div>
              <div>
                <label className="label" htmlFor={`t-${t.id}-freq`}>How often</label>
                {freqSelect(`t-${t.id}-freq`, t.frequency)}
              </div>
              <label className="kid-body flex items-center gap-2 font-medium col-span-2">
                <input type="checkbox" name="active" defaultChecked={t.active} className="size-4 accent-kid-strong" />
                Active
              </label>
              <div className="col-span-2">
                <button type="submit" className="kid-btn">Save</button>
              </div>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-kid-track pt-4">
              <form action={moveTaskUpAction}>
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="id" value={t.id} />
                <button type="submit" disabled={i === 0} className="kid-btn-quiet px-4 py-2 text-[14px] disabled:opacity-40">
                  ↑ Move up
                </button>
              </form>
              <form action={moveTaskDownAction}>
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="id" value={t.id} />
                <button
                  type="submit"
                  disabled={i === tasks.length - 1}
                  className="kid-btn-quiet px-4 py-2 text-[14px] disabled:opacity-40"
                >
                  ↓ Move down
                </button>
              </form>
              <form action={deleteTaskAction} className="ml-auto">
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="id" value={t.id} />
                <button type="submit" className="px-2 text-[14px] font-medium text-rose-600 underline underline-offset-4">
                  Delete
                </button>
              </form>
            </div>
          </EditCard>
        ))}

        <EditCard title="+ Add a task" add>
          <form action={createTaskAction} className="grid grid-cols-2 gap-3">
            <input type="hidden" name="slug" value={slug} />
            <div className="col-span-2">
              <label className="label" htmlFor="new-name">Name</label>
              <input id="new-name" name="name" required className="input" placeholder="Make bed" />
            </div>
            <div className="col-span-2">
              <label className="label" htmlFor="new-desc">What to do (optional)</label>
              <input id="new-desc" name="description" className="input" placeholder="Pillows up, blanket smooth" />
            </div>
            <div>
              <label className="label" htmlFor="new-points">Points</label>
              <input id="new-points" name="points" type="number" min={0} max={1000} defaultValue={5} required className="input" />
            </div>
            <div>
              <label className="label" htmlFor="new-frequency">How often</label>
              {freqSelect("new-frequency", "daily")}
            </div>
            <div className="col-span-2">
              <button type="submit" className="kid-btn">Add task</button>
            </div>
          </form>
        </EditCard>
      </section>

      {/* Streaks: same pattern. */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[22px] font-medium leading-[26px] text-kid-text">Streaks</h2>
        <p className="kid-body px-1 opacity-80">
          Daily tasks done so many days in a row earn bonus points and an arcade ticket. Missing a day starts it over.
        </p>
        {streaks.map((s) => (
          <EditCard
            key={s.id}
            muted={!s.active}
            title={`🔥 ${s.name}`}
            chips={
              <>
                <span className="kid-chip">{s.days_required} days</span>
                <span className="kid-chip tabular-nums">+{s.bonus_points}</span>
                {s.active &&
                  progress.map(({ kid, runs }) => (
                    <span key={kid.id} className="kid-chip bg-orange-100 text-orange-700">
                      {kid.name} · {runs.get(s.id) ?? 0} day{(runs.get(s.id) ?? 0) === 1 ? "" : "s"}
                    </span>
                  ))}
                {!s.active && <span className="kid-chip bg-slate-100 text-slate-600">Paused</span>}
              </>
            }
          >
            <form action={updateStreakAction}>
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="id" value={s.id} />
              <StreakFields streak={s} dailyTasks={dailyTasks} idPrefix={`streak-${s.id}`} />
              <label className="kid-body mt-3 flex items-center gap-2 font-medium">
                <input type="checkbox" name="active" defaultChecked={s.active} className="size-4 accent-kid-strong" />
                Active
              </label>
              <button type="submit" className="kid-btn mt-4">Save</button>
            </form>
            <div className="mt-4 border-t border-kid-track pt-4 text-right">
              <DeleteStreakButton slug={slug} id={s.id} name={s.name} />
            </div>
          </EditCard>
        ))}

        <EditCard title="+ Add a streak" add>
          {dailyTasks.length === 0 ? (
            <p className="kid-body opacity-70">Add a daily task first — streaks are built from daily tasks.</p>
          ) : (
            <form action={createStreakAction}>
              <input type="hidden" name="slug" value={slug} />
              <StreakFields dailyTasks={dailyTasks} idPrefix="new-streak" />
              <button type="submit" className="kid-btn mt-4">Add streak</button>
            </form>
          )}
        </EditCard>
      </section>
    </div>
  );
}

// Name, which daily tasks (and how many of them a day needs), days in a
// row, bonus points — for adding and editing a streak.
function StreakFields({
  streak,
  dailyTasks,
  idPrefix,
}: {
  streak?: Streak;
  dailyTasks: V2Task[];
  idPrefix: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <label className="label" htmlFor={`${idPrefix}-name`}>
          Streak name
        </label>
        <input
          id={`${idPrefix}-name`}
          name="name"
          required
          defaultValue={streak?.name}
          placeholder="Morning routine"
          className="input"
        />
      </div>
      <fieldset className="col-span-2">
        <legend className="label">Tasks in this streak</legend>
        <div className="flex flex-wrap gap-2">
          {dailyTasks.map((t) => (
            <label
              key={t.id}
              className="flex cursor-pointer items-center gap-2 rounded-full bg-kid-track px-3.5 py-2 text-[15px] font-medium text-kid-text has-[:checked]:bg-kid-strong has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-kid-text"
            >
              <input
                type="checkbox"
                name="task_ids"
                value={t.id}
                defaultChecked={streak?.taskIds.includes(t.id)}
                className="sr-only"
              />
              {t.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="col-span-2">
        <label className="label" htmlFor={`${idPrefix}-needed`}>
          How many of these each day
        </label>
        <input
          id={`${idPrefix}-needed`}
          name="tasks_needed"
          type="number"
          min={1}
          max={50}
          defaultValue={streak?.tasks_needed ?? ""}
          placeholder="All of them"
          className="input max-w-[12rem]"
        />
        <p className="mt-1.5 text-[13px] text-kid-text opacity-70">
          Leave blank to need every task. Pick 3 of 4 and any three count (no lunch on Fridays? reading instead
          is fine).
        </p>
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-days`}>
          Days in a row
        </label>
        <input
          id={`${idPrefix}-days`}
          name="days_required"
          type="number"
          min={2}
          max={365}
          defaultValue={streak?.days_required ?? 7}
          required
          className="input"
        />
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-bonus`}>
          Bonus points
        </label>
        <input
          id={`${idPrefix}-bonus`}
          name="bonus_points"
          type="number"
          min={0}
          max={1000}
          defaultValue={streak?.bonus_points ?? 10}
          required
          className="input"
        />
      </div>
      <label className="kid-body flex flex-wrap items-center gap-x-2 font-medium col-span-2">
        <input
          type="checkbox"
          name="skip_weekends"
          defaultChecked={streak?.skip_weekends ?? false}
          className="size-4 accent-kid-strong"
        />
        Skip weekends
        <span className="w-full pl-6 text-[13px] font-normal opacity-70">School days only — Sat &amp; Sun don&apos;t count or break it.</span>
      </label>
    </div>
  );
}
