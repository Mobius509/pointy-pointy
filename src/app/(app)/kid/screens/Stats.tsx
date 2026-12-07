import Link from "next/link";
import { Avatar, Button, Card, CardTitle, Chip, ProgressBar, StreakCalendar, shiftMonth } from "@/ui";
import { call, type Output } from "@/server/api/call";
import { PushSwitch } from "../../PushSwitch";

type Detail = Output<"getHousehold">;

// ?month=YYYY-MM from the URL, if it is one.
export const validMonth = (m?: string) => (m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : undefined);
type Kid = Detail["kids"][number];

// The kid's Stats: hello and points, each streak with its month calendar,
// the goal, and arcade tickets. Shared by the kid app and the parent's "Kid
// view" (preview: nothing to tap except the calendar's months).
// `base` is the page's own path (for month links), e.g. /kid.
export async function StatsScreen({
  detail,
  kid,
  month,
  base,
  preview = false,
}: {
  detail: Detail;
  kid: Kid;
  month?: string;
  base: string;
  preview?: boolean;
}) {
  const [streaks, goals, tickets] = await Promise.all([
    call("getKidStreaks", { params: { kidId: kid.id }, query: { month } }),
    call("listGoals", { params: { kidId: kid.id }, query: {} }),
    detail.plan.features.games ? call("getTickets", { params: { kidId: kid.id } }) : null,
  ]);
  const goal = goals[0];
  const rewards = detail.plan.features.streakRewards;
  const thisMonth = new Date().toISOString().slice(0, 7);
  const sep = base.includes("?") ? "&" : "?";
  const monthHref = (m: string) => `${base}${sep}month=${m}`;

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Card className="flex items-center gap-4 md:col-span-2">
        <Avatar name={kid.name} size={64} />
        <div className="flex-1">
          <h1 className="text-ds-2xl font-bold">Hi {kid.name}!</h1>
          <p className="text-ds-sm text-ds-text-muted">{kid.balance.toLocaleString()} points</p>
        </div>
      </Card>

      {streaks.streaks.map((streak) => {
        const shown = streak.month[0]?.day.slice(0, 7) ?? thisMonth;
        return (
          <Card key={streak.streakId}>
            <CardTitle aside={<Chip tone={streak.run.length ? "strong" : "neutral"}>🔥 {streak.run.length} {streak.run.length === 1 ? "day" : "days"}</Chip>}>
              {streak.name}
            </CardTitle>
            <StreakCalendar
              days={streak.month}
              prevHref={monthHref(shiftMonth(shown, -1))}
              nextHref={shown < thisMonth ? monthHref(shiftMonth(shown, 1)) : undefined}
            />
            {rewards && (
              <p className="mt-3 text-ds-sm">
                Next reward in {streak.nextReward.daysToGo} day{streak.nextReward.daysToGo === 1 ? "" : "s"}
                {streak.fourInARow.points > 0 && (
                  <>
                    {" "}
                    · {streak.fourInARow.rewardsSoFar} of 4 rewards in a row (+{streak.fourInARow.points} at 4)
                  </>
                )}
              </p>
            )}
            {streak.run.restDay && <p className="mt-3 text-ds-sm text-ds-text-muted">Rest day today — your streak is safe.</p>}
            {!streak.run.todayDone &&
              !streak.run.restDay &&
              (preview ? (
                <Button disabled full className="mt-3">
                  {streak.run.todayToGo} task{streak.run.todayToGo === 1 ? "" : "s"} left today
                </Button>
              ) : (
                <Button href="/kid/tasks" full className="mt-3">
                  {streak.run.todayToGo} task{streak.run.todayToGo === 1 ? "" : "s"} left today
                </Button>
              ))}
          </Card>
        );
      })}

      {goal && (
        <Card className="flex flex-col gap-3">
          <div
            aria-hidden
            className="mx-auto flex size-44 flex-col items-center justify-center rounded-full border-[16px] border-ds-line"
          >
            <span className="text-ds-3xl font-bold tabular-nums">{goal.points}</span>
            <span className="text-ds-xs text-ds-text-muted">points</span>
          </div>
          <p className="text-center font-bold">
            {goal.percent}% towards {goal.name}
          </p>
          <ProgressBar value={goal.points} max={goal.targetPoints} label={`${goal.name}: ${goal.percent}%`} />
          {goal.next && (
            <p className="text-center text-ds-sm text-ds-text-muted">
              Next: {goal.next.milestone.name} — {goal.next.pointsToGo} to go
            </p>
          )}
        </Card>
      )}

      {kid.reminderTime && !preview && (
        <Card>
          <CardTitle>Reminder</CardTitle>
          <PushSwitch
            householdId={detail.household.id}
            forKid
            onLabel={`On: this device reminds you at ${reminderLabel(kid.reminderTime)} if tasks are left.`}
            offLabel={`Get a reminder on this device at ${reminderLabel(kid.reminderTime)} if tasks are left.`}
          />
        </Card>
      )}

      {tickets &&
        (preview ? (
          <Card className="flex items-center justify-between">
            <span className="font-bold">Arcade tickets</span>
            <Chip>{tickets.tickets}</Chip>
          </Card>
        ) : (
          <Link href="/kid/arcade" className="block">
            <Card className="flex items-center justify-between">
              <span className="font-bold">Arcade tickets</span>
              <Chip>{tickets.tickets}</Chip>
            </Card>
          </Link>
        ))}
    </div>
  );
}

const reminderLabel = (t: string) =>
  new Date(`2000-01-01T${t.slice(0, 5)}:00`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
