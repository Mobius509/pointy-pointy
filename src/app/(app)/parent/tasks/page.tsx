import { Card, CardTitle, Checkbox, Chip, Field, PageHeader, Select, SubmitButton } from "@/ui";
import { call } from "@/server/api/call";
import { parentHousehold } from "@/server/session";
import { frequencyLabel } from "@/server/domain/time";
import Link from "next/link";
import { ActionForm } from "../ActionForm";
import { StreakForm } from "../StreakForm";
import { addTask, removeTask } from "../actions";

export const metadata = { title: "Tasks — Pointy Points" };

export default async function Tasks() {
  const { household } = await parentHousehold();
  const [tasks, streaks, detail] = await Promise.all([
    call("listTasks", { params: { householdId: household.id } }),
    call("listStreaks", { params: { householdId: household.id } }),
    call("getHousehold", { params: { householdId: household.id } }),
  ]);
  const kidName = new Map(detail.kids.map((k) => [k.id, k.name]));
  const taskName = new Map(tasks.map((t) => [t.id, t.name]));

  return (
    <>
      <PageHeader title="Tasks" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-3">
          {tasks.length === 0 && <p className="text-ds-sm text-ds-text-muted">No tasks yet — add the first one.</p>}
          {tasks.map((t) => (
            <Card key={t.id} as="article" className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">{t.name}</h2>
                {t.description && <p className="text-ds-sm text-ds-text-muted">{t.description}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Chip>{frequencyLabel(t.frequency)}</Chip>
                  <Chip>+{t.points}</Chip>
                  <Chip>{t.kidIds.length ? t.kidIds.map((id) => kidName.get(id) ?? "?").join(", ") : "Everyone"}</Chip>
                </div>
              </div>
              <ActionForm action={removeTask}>
                <input type="hidden" name="id" value={t.id} />
                <SubmitButton size="sm" variant="quiet" busy="…">
                  Remove
                </SubmitButton>
              </ActionForm>
            </Card>
          ))}

          <h2 className="mt-6 text-ds-xl font-bold">Streaks</h2>
          {streaks.length === 0 && <p className="text-ds-sm text-ds-text-muted">No streaks yet — pick some daily tasks to do in a row for a reward.</p>}
          {streaks.map((s) => (
            <Card key={s.id} as="article">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold">
                  <Link href={`/parent/streaks/${s.id}`} className="underline-offset-4 hover:underline">
                    {s.name}
                  </Link>
                </h3>
                <Link href={`/parent/streaks/${s.id}`} className="text-ds-sm font-bold underline underline-offset-4">
                  Calendar &amp; edit
                </Link>
              </div>
              <p className="text-ds-sm text-ds-text-muted">{s.taskIds.map((id) => taskName.get(id) ?? "?").join(", ")}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Chip>
                  Every {s.daysRequired} days: +{s.bonusPoints}
                </Chip>
                {s.fourInARowPoints > 0 && <Chip>4 in a row: +{s.fourInARowPoints}</Chip>}
                {s.skipWeekends && <Chip>Skips weekends</Chip>}
                {s.tasksNeeded && <Chip>Any {s.tasksNeeded}</Chip>}
                {!s.active && <Chip tone="warning">Off</Chip>}
              </div>
            </Card>
          ))}
          {!detail.plan.features.streakRewards && (
            <Card muted>
              <p className="font-bold">Streak rewards are part of Plus</p>
              <p className="text-ds-sm text-ds-text-muted">
                On Free, kids still see their streak. Bonus points and arcade tickets switch on with Plus.
              </p>
            </Card>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Add a task</CardTitle>
            <ActionForm action={addTask} className="flex flex-col gap-3">
              <Field label="Name" name="name" placeholder="Empty the dishwasher" required />
              <Field label="What to do (optional)" name="description" placeholder="Plates and cups away" />
              <div className="flex gap-3">
                <Field label="Points" name="points" type="number" min={0} max={1000} defaultValue={10} className="w-24" required />
                <Select label="How often" name="frequency" defaultValue="daily" className="flex-1">
                  <option value="daily">Every day</option>
                  <option value="weekly">Every week</option>
                  <option value="biweekly">Every two weeks</option>
                  <option value="monthly">Every month</option>
                  <option value="yearly">Every year</option>
                </Select>
              </div>
              {detail.kids.length > 1 && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1 text-ds-sm font-medium">For (none ticked: everyone)</legend>
                  {detail.kids.map((k) => (
                    <Checkbox key={k.id} name="kidIds" value={k.id} label={k.name} />
                  ))}
                </fieldset>
              )}
              <SubmitButton busy="Adding…">Add task</SubmitButton>
            </ActionForm>
          </Card>
          <Card>
            <CardTitle>Add a streak</CardTitle>
            <StreakForm tasks={tasks} rewards={detail.plan.features.streakRewards} />
          </Card>
        </div>
      </div>
    </>
  );
}
