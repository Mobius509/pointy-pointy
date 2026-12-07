import { Checkbox, Field, Select, SubmitButton } from "@/ui";
import type { Output } from "@/server/api/call";
import { ActionForm } from "./ActionForm";
import { addStreak, updateStreak } from "./actions";

type Streak = Output<"listStreaks">[number];
type Task = Output<"listTasks">[number];

// Add or change a streak: its tasks, how many of them make a day, how often
// a reward comes and what it's worth. Rewards (points + an arcade ticket)
// are Plus; on Free the streak is still tracked.
export function StreakForm({ tasks, streak, rewards }: { tasks: Task[]; streak?: Streak; rewards: boolean }) {
  const daily = tasks.filter((t) => t.frequency === "daily" && t.active);
  return (
    <ActionForm action={streak ? updateStreak : addStreak} className="flex flex-col gap-3">
      {streak && <input type="hidden" name="id" value={streak.id} />}
      <Field label="Name" name="name" placeholder="Morning routine" defaultValue={streak?.name} maxLength={60} required />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-ds-sm font-medium">Tasks (daily ones)</legend>
        {daily.length === 0 && <p className="text-ds-sm text-ds-text-muted">Add a daily task first.</p>}
        {daily.map((t) => (
          <Checkbox key={t.id} name="taskIds" value={t.id} label={t.name} defaultChecked={streak?.taskIds.includes(t.id)} />
        ))}
      </fieldset>
      <Select label="A day counts when…" name="tasksNeeded" defaultValue={streak?.tasksNeeded ? String(streak.tasksNeeded) : "all"}>
        <option value="all">All of them are done</option>
        {[1, 2, 3, 4, 5].map((k) => (
          <option key={k} value={k}>
            Any {k} {k === 1 ? "is" : "are"} done
          </option>
        ))}
      </Select>
      <Checkbox name="skipWeekends" label="Weekends off (they don't count or break it)" defaultChecked={streak?.skipWeekends} />
      <div className="flex flex-wrap gap-3">
        <Field
          label="Reward every"
          hint="days in a row"
          name="daysRequired"
          type="number"
          min={2}
          max={365}
          defaultValue={streak?.daysRequired ?? 7}
          className="w-32"
          required
        />
        <Field label="Reward points" name="bonusPoints" type="number" min={0} max={1000} defaultValue={streak?.bonusPoints ?? 20} className="w-32" />
        <Field
          label="4 in a row bonus"
          hint="points, on top"
          name="fourInARowPoints"
          type="number"
          min={0}
          max={5000}
          defaultValue={streak?.fourInARowPoints ?? 50}
          className="w-32"
        />
      </div>
      {!rewards && <p className="text-ds-xs text-ds-text-muted">Rewards switch on with Plus — the streak is tracked either way.</p>}
      {streak && <Checkbox name="active" label="On" defaultChecked={streak.active} />}
      <SubmitButton busy={streak ? "Saving…" : "Adding…"}>{streak ? "Save" : "Add streak"}</SubmitButton>
    </ActionForm>
  );
}
