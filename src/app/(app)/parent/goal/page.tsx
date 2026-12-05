import { Button, Card, CardTitle, Chip, Field, Notice, PageHeader, ProgressBar, SubmitButton } from "@/ui";
import { call } from "@/server/api/call";
import { parentHousehold } from "@/server/session";
import { ActionForm } from "../ActionForm";
import { addGoal, redeemGoal } from "../actions";

export const metadata = { title: "Goal — Pointy Points" };

export default async function Goal() {
  const { household } = await parentHousehold();
  const detail = await call("getHousehold", { params: { householdId: household.id } });
  const goals = await Promise.all(detail.kids.map((k) => call("listGoals", { params: { kidId: k.id }, query: { status: "all" } })));
  const plan = detail.plan.features;

  return (
    <>
      <PageHeader title="Goal" />
      <div className="flex flex-col gap-8">
        {detail.kids.map((kid, i) => {
          const active = goals[i].filter((g) => g.status === "active");
          const past = goals[i].filter((g) => g.status !== "active");
          return (
            <section key={kid.id} aria-label={kid.name} className="grid items-start gap-4 md:grid-cols-2">
              {detail.kids.length > 1 && <h2 className="text-ds-xl font-bold md:col-span-2">{kid.name}</h2>}
              {active.map((g) => (
                <Card key={g.id} className="flex flex-col gap-3">
                  <CardTitle>{g.name}</CardTitle>
                  <ProgressBar value={g.points} max={g.targetPoints} label={`${g.name}: ${g.percent}%`} />
                  <p className="text-ds-sm text-ds-text-muted">
                    {g.points} of {g.targetPoints} points
                  </p>
                  {g.milestones.length > 0 && (
                    <div className={g.milestonesActive ? "" : "rounded-ds-md border border-ds-line bg-ds-muted p-3"}>
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="font-bold">Milestones</h3>
                        {!g.milestonesActive && <Chip>Paused</Chip>}
                      </div>
                      <ul className={g.milestonesActive ? "" : "opacity-60"}>
                        {g.milestones.map((m) => (
                          <li key={m.id} className="flex justify-between border-b border-ds-line py-2 text-ds-sm">
                            <span>{m.name}</span>
                            <span className="text-ds-text-muted">{m.points}</span>
                          </li>
                        ))}
                      </ul>
                      {!g.milestonesActive && (
                        <p className="mt-3 text-ds-sm">
                          Milestones are part of Plus. They&apos;re paused, not deleted — {kid.name} doesn&apos;t see them for now. Keep your
                          Plus subscription to bring them back.
                        </p>
                      )}
                    </div>
                  )}
                  {g.points >= g.targetPoints ? (
                    <ActionForm action={redeemGoal}>
                      <input type="hidden" name="id" value={g.id} />
                      <SubmitButton size="sm" busy="…">Reached — hand it over</SubmitButton>
                    </ActionForm>
                  ) : (
                    <p className="text-ds-sm text-ds-text-muted">{g.targetPoints - g.points} points to go.</p>
                  )}
                </Card>
              ))}
              {active.length < plan.maxActiveGoalsPerKid ? (
                <Card>
                  <CardTitle>{active.length ? "Start another goal" : `Start a goal for ${kid.name}`}</CardTitle>
                  <ActionForm action={addGoal} className="flex flex-wrap items-end gap-3">
                    <input type="hidden" name="kidId" value={kid.id} />
                    <Field label="What for?" name="name" placeholder="New bike" className="min-w-0 flex-1" required />
                    <Field label="Points" name="target" type="number" min={1} defaultValue={500} className="w-28" required />
                    <SubmitButton busy="Starting…">Start</SubmitButton>
                  </ActionForm>
                </Card>
              ) : (
                <Notice>Your plan includes {plan.maxActiveGoalsPerKid === 1 ? "one goal" : `${plan.maxActiveGoalsPerKid} goals`} at a time.</Notice>
              )}
              {past.length > 0 && (
                <Card>
                  <CardTitle>Past goals</CardTitle>
                  <ul>
                    {past.map((g) => (
                      <li key={g.id} className="flex justify-between border-b border-ds-line py-2 text-ds-sm">
                        <span>{g.name}</span>
                        <span className="text-ds-text-muted">{g.status === "redeemed" ? "Reached" : "Cancelled"}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </section>
          );
        })}
        {!detail.kids.length && <Button href="/parent/setup">Add a kid</Button>}
      </div>
    </>
  );
}
