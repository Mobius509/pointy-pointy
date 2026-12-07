import { Button, Card, CardTitle, Chip, Field, SubmitButton } from "@/ui";
import { call, type Output } from "@/server/api/call";
import { frequencyLabel } from "@/server/domain/time";
import { KidForm } from "../KidForm";
import { markDone, recall, suggest, takeBack } from "../actions";

type Detail = Output<"getHousehold">;

// Today's tasks, and "Did something extra?". Shared by the kid app and the
// parent's "Kid view" (preview: the buttons are switched off).
export async function TasksScreen({
  detail,
  kid,
  preview = false,
}: {
  detail: Detail;
  kid: Detail["kids"][number];
  preview?: boolean;
}) {
  const [today, streaks] = await Promise.all([
    call("kidToday", { params: { kidId: kid.id } }),
    call("listStreaks", { params: { householdId: detail.household.id } }),
  ]);
  const streakOf = new Map(
    streaks
      .filter((s) => s.active)
      .flatMap((s) => s.taskIds.map((t) => [t, s.name] as const)),
  );
  const done = today.tasks.filter((t) => t.state !== "open").length;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="flex flex-col gap-3">
        <p className="font-bold">
          {today.tasks.length === 0
            ? "No tasks yet — ask a grown-up to add some!"
            : done === today.tasks.length
              ? "All done — nice work!"
              : `${done} of ${today.tasks.length} done`}
        </p>
        {today.tasks.map(({ task, state, completionId }) => (
          <Card
            key={task.id}
            as="article"
            className={
              streakOf.has(task.id) ? "border-2 border-ds-primary" : ""
            }
          >
            <h2 className="text-ds-lg font-bold">{task.name}</h2>
            {task.description && (
              <p className="text-ds-sm text-ds-text-muted">
                {task.description}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {streakOf.has(task.id) && (
                  <Chip tone="strong">Streak: {streakOf.get(task.id)}</Chip>
                )}
                <Chip>{frequencyLabel(task.frequency)}</Chip>
                <Chip>+{task.points}</Chip>
              </div>
              {state === "open" && preview && <Button disabled>Done</Button>}
              {state === "open" && !preview && (
                <KidForm action={markDone}>
                  <input type="hidden" name="taskId" value={task.id} />
                  <SubmitButton busy="…">Done</SubmitButton>
                </KidForm>
              )}
              {state === "pending" && preview && (
                <Chip className="px-4 py-2 text-ds-md">Waiting for OK</Chip>
              )}
              {state === "pending" && !preview && (
                <KidForm action={takeBack}>
                  <input type="hidden" name="id" value={completionId ?? ""} />
                  <SubmitButton variant="secondary" busy="…">
                    Waiting for OK
                  </SubmitButton>
                </KidForm>
              )}
              {state === "approved" && (
                <div className="flex items-center gap-2">
                  {!preview && (
                    <KidForm action={recall}>
                      <input
                        type="hidden"
                        name="id"
                        value={completionId ?? ""}
                      />
                      <SubmitButton variant="quiet" size="sm" busy="…">
                        Recall
                      </SubmitButton>
                    </KidForm>
                  )}
                  <Chip tone="success" className="px-4 py-2 text-ds-md">
                    Approved!
                  </Chip>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
      <Card className="lg:sticky lg:top-24">
        <CardTitle>Did something extra?</CardTitle>
        <p className="mb-3 text-ds-sm text-ds-text-muted">
          Tell a grown-up what you did — they&apos;ll decide the points.
        </p>
        {preview ? (
          <Button disabled full>
            Tell a grown-up
          </Button>
        ) : (
          <KidForm action={suggest} className="flex flex-col gap-3">
            <Field
              label="What did you do?"
              name="proposal"
              maxLength={120}
              required
            />
            <SubmitButton busy="Sending…">Send</SubmitButton>
          </KidForm>
        )}
        {today.suggestions.length > 0 && (
          <div className="mt-4">
            <h3 className="text-ds-sm font-bold text-ds-text-muted">
              Waiting on a grown-up
            </h3>
            <ul className="mt-1 text-ds-md">
              {today.suggestions.map((s) => (
                <li key={s.id}>{s.name}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
