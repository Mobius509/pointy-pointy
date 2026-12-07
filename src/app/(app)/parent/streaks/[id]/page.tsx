import { notFound } from "next/navigation";
import { Card, CardTitle, Chip, PageHeader, StreakCalendar, SubmitButton, cx, shiftMonth } from "@/ui";
import { call } from "@/server/api/call";
import { parentHousehold } from "@/server/session";
import { validMonth } from "../../../kid/screens/Stats";
import { ActionForm } from "../../ActionForm";
import { StreakForm } from "../../StreakForm";
import { removeStreak, toggleExcused } from "../../actions";

export const metadata = { title: "Streak — Pointy Points" };

// One streak: change it, and each kid's month — tap a missed day to count it
// (sick, away…) so the streak doesn't break; tap it again to undo.
export default async function StreakPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ month?: string }> }) {
  const { household } = await parentHousehold();
  const { id } = await params;
  const month = validMonth((await searchParams).month);
  const [streaks, tasks, detail] = await Promise.all([
    call("listStreaks", { params: { householdId: household.id } }),
    call("listTasks", { params: { householdId: household.id } }),
    call("getHousehold", { params: { householdId: household.id } }),
  ]);
  const streak = streaks.find((s) => s.id === id);
  if (!streak) notFound();
  const kids = await Promise.all(
    detail.kids.map(async (k) => ({ kid: k, streaks: await call("getKidStreaks", { params: { kidId: k.id }, query: { month } }) })),
  );
  const thisMonth = new Date().toISOString().slice(0, 7);
  const base = `/parent/streaks/${id}`;

  return (
    <>
      <PageHeader title={streak.name} back="/parent/tasks" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-4">
          {kids.map(({ kid, streaks: ks }) => {
            const mine = ks.streaks.find((s) => s.streakId === id);
            if (!mine) return null;
            const shown = mine.month[0]?.day.slice(0, 7) ?? thisMonth;
            return (
              <Card key={kid.id}>
                <CardTitle aside={<Chip tone={mine.run.length ? "strong" : "neutral"}>🔥 {mine.run.length}</Chip>}>{kid.name}</CardTitle>
                <StreakCalendar
                  days={mine.month}
                  prevHref={`${base}?month=${shiftMonth(shown, -1)}`}
                  nextHref={shown < thisMonth ? `${base}?month=${shiftMonth(shown, 1)}` : undefined}
                  renderDay={(d, cell) =>
                    d.state === "missed" || d.excused ? (
                      <ActionForm action={toggleExcused}>
                        <input type="hidden" name="streakId" value={id} />
                        <input type="hidden" name="kidId" value={kid.id} />
                        <input type="hidden" name="day" value={d.day} />
                        <input type="hidden" name="excused" value={d.excused ? "1" : "0"} />
                        <button
                          type="submit"
                          title={d.excused ? "Stop counting this day" : "Count this day"}
                          className={cx("w-full rounded-full", !d.excused && "hover:bg-ds-muted")}
                        >
                          {cell}
                        </button>
                      </ActionForm>
                    ) : (
                      cell
                    )
                  }
                />
                <p className="mt-2 text-ds-xs text-ds-text-muted">Tap a missed day to count it (sick, away…). Tap again to undo.</p>
              </Card>
            );
          })}
        </div>
        <div className="flex flex-col gap-4 lg:sticky lg:top-24">
          <Card>
            <CardTitle>Change it</CardTitle>
            <StreakForm tasks={tasks} streak={streak} rewards={detail.plan.features.streakRewards} />
          </Card>
          <Card>
            <ActionForm action={removeStreak}>
              <input type="hidden" name="id" value={id} />
              <SubmitButton variant="danger" full busy="Removing…">
                Remove this streak
              </SubmitButton>
            </ActionForm>
            <p className="mt-2 text-ds-xs text-ds-text-muted">Rewards already given stay.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
