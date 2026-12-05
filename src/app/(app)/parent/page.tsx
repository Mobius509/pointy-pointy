import { Avatar, Button, Card, CardTitle, Chip, Field, PageHeader, ProgressBar, SubmitButton } from "@/ui";
import { call } from "@/server/api/call";
import { parentHousehold } from "@/server/session";
import { ActionForm } from "./ActionForm";
import { approve, approveAll, deny, giveBonus, undo } from "./actions";

export const metadata = { title: "Review — Pointy Points" };

// Review: each kid — points and goal, what's waiting on you, and what was
// approved lately (with Undo).
export default async function Review() {
  const { household } = await parentHousehold();
  const detail = await call("getHousehold", {
    params: { householdId: household.id },
  });
  if (!detail.kids.length)
    return (
      <>
        <PageHeader title="Review" />
        <Card className="flex flex-col gap-3">
          <p>Add your first kid to get started.</p>
          <Button href="/parent/setup">Add a kid</Button>
        </Card>
      </>
    );

  const perKid = await Promise.all(
    detail.kids.map(async (kid) => {
      const [pending, goals, points] = await Promise.all([
        call("listCompletions", {
          params: { householdId: household.id },
          query: { status: "pending", kidId: kid.id },
        }),
        call("listGoals", { params: { kidId: kid.id }, query: {} }),
        call("listPoints", { params: { kidId: kid.id }, query: { limit: 5 } }),
      ]);
      const undone = new Set(points.entries.map((e) => e.reversesId).filter((id): id is string => !!id));
      return { kid, pending, goal: goals[0] ?? null, points, undone };
    }),
  );

  return (
    <>
      <PageHeader title="Review" />
      <div className="flex flex-col gap-8">
        {perKid.map(({ kid, pending, goal, points, undone }) => (
          <section key={kid.id} aria-label={kid.name} className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Card className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <Avatar name={kid.name} size={56} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-ds-xl font-bold">{kid.name}</h2>
                  <a href={`/parent/kid-view?kid=${kid.id}`} className="text-ds-sm text-ds-text-muted underline underline-offset-4">
                    See what {kid.name} sees
                  </a>
                </div>
                <div className="text-right">
                  <div className="text-ds-3xl font-bold tabular-nums">{points.balance.toLocaleString()}</div>
                  <div className="text-ds-xs text-ds-text-muted">points</div>
                </div>
              </div>
              {goal && (
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-ds-sm">
                    <span className="font-bold">{goal.name}</span>
                    <span className="tabular-nums text-ds-text-muted">
                      {goal.points} / {goal.targetPoints}
                    </span>
                  </div>
                  <ProgressBar
                    value={goal.points}
                    max={goal.targetPoints}
                    label={`${goal.name}: ${goal.percent}%`}
                    markers={
                      goal.milestonesActive
                        ? goal.milestones.map((m) => ({
                            at: m.points,
                            label: m.name,
                          }))
                        : []
                    }
                  />
                  {goal.next && (
                    <p className="text-ds-xs text-ds-text-muted">
                      Next: {goal.next.milestone.name} in {goal.next.pointsToGo}
                    </p>
                  )}
                </div>
              )}
              <details className="rounded-ds-md bg-ds-muted p-3">
                <summary className="cursor-pointer text-ds-sm font-bold">Give {kid.name} a bonus</summary>
                <ActionForm action={giveBonus} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="kidId" value={kid.id} />
                  <Field label="Points" name="points" type="number" min={1} max={1000} defaultValue={5} className="w-24" required />
                  <Field label="What for?" name="label" placeholder="Helping out" className="min-w-0 flex-1" required />
                  <SubmitButton size="sm" busy="Giving…">
                    Give
                  </SubmitButton>
                </ActionForm>
              </details>
            </Card>

            <div className="flex flex-col gap-4">
              <Card>
                <CardTitle
                  aside={
                    pending.length > 1 && (
                      <ActionForm action={approveAll}>
                        <input type="hidden" name="kidId" value={kid.id} />
                        <SubmitButton size="sm" busy="Approving…">
                          Approve all
                        </SubmitButton>
                      </ActionForm>
                    )
                  }
                >
                  To approve {pending.length > 0 && <Chip>{pending.length}</Chip>}
                </CardTitle>
                {pending.length === 0 ? (
                  <p className="text-ds-sm text-ds-text-muted">Nothing waiting on you.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {pending.map((c) => (
                      <li key={c.id} className="flex flex-col gap-3 rounded-ds-md bg-ds-muted p-3">
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-bold">{c.name}</p>
                            <p className="text-ds-xs text-ds-text-muted">
                              {c.kind === "proposal" ? "Suggested" : "Done"} {c.completedOn}
                            </p>
                          </div>
                          {c.kind === "task" && <Chip className="bg-ds-surface">+{c.points}</Chip>}
                        </div>
                        <div className="flex flex-wrap items-end justify-end gap-2">
                          <ActionForm action={deny}>
                            <input type="hidden" name="id" value={c.id} />
                            <SubmitButton size="sm" variant="secondary" busy="…">
                              Deny
                            </SubmitButton>
                          </ActionForm>
                          <ActionForm action={approve} className="flex items-end gap-2">
                            <input type="hidden" name="id" value={c.id} />
                            {c.kind === "proposal" && (
                              <Field
                                label="Points"
                                name="points"
                                type="number"
                                min={0}
                                max={1000}
                                defaultValue={5}
                                className="w-20"
                                required
                              />
                            )}
                            <SubmitButton size="sm" busy="…">
                              Approve
                            </SubmitButton>
                          </ActionForm>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {points.entries.length > 0 && (
                <Card>
                  {/* Undo makes a reversal entry; the original stays in the list, marked undone. */}
                  <CardTitle>Recently</CardTitle>
                  <ul className="divide-y divide-ds-line">
                    {points.entries.map((e) => (
                      <li key={e.id} className="flex items-center gap-3 py-2.5">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{e.label}</span>
                          <span className="text-ds-xs text-ds-text-muted">{new Date(e.createdAt).toLocaleDateString()}</span>
                        </span>
                        <Chip tone={e.amount < 0 ? "danger" : "neutral"}>
                          {e.amount > 0 ? "+" : ""}
                          {e.amount}
                        </Chip>
                        {undone.has(e.id) ? (
                          <span className="text-ds-xs text-ds-text-muted">Undone</span>
                        ) : (
                          e.kind !== "reversal" && (
                            <ActionForm action={undo}>
                              <input type="hidden" name="id" value={e.id} />
                              <SubmitButton size="sm" variant="quiet" busy="…">
                                Undo
                              </SubmitButton>
                            </ActionForm>
                          )
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
