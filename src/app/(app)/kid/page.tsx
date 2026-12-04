import Link from "next/link";
import { Avatar, Button, Card, CardTitle, Chip, PageHeader, ProgressBar } from "@/ui";
import { call } from "@/server/api/call";
import { kidContext } from "./kid-context";
import { KidTabs } from "./KidTabs";
import { WhoIsPlaying } from "./WhoIsPlaying";
import { switchKid } from "./actions";

export const metadata = { title: "Pointy Points" };

export default async function KidHome() {
  const { detail, kid } = await kidContext();
  if (!kid)
    return (
      <main className="mx-auto max-w-ds-content px-5 pb-10">
        <PageHeader title="Who's playing?" />
        <WhoIsPlaying kids={detail.kids.map((k) => ({ id: k.id, name: k.name, hasPin: k.hasPin }))} />
      </main>
    );

  const [streaks, goals, tickets] = await Promise.all([
    call("getKidStreaks", { params: { kidId: kid.id } }),
    call("listGoals", { params: { kidId: kid.id }, query: {} }),
    detail.plan.features.games ? call("getTickets", { params: { kidId: kid.id } }) : null,
  ]);
  const goal = goals[0];
  const streak = streaks.streaks[0];

  return (
    <>
      <main className="mx-auto flex max-w-ds-content flex-col gap-4 px-5 pb-28">
        <div className="flex justify-end pt-4">
          <form action={switchKid}>
            <button type="submit" className="min-h-ds-tap rounded-ds-pill bg-ds-primary px-4 text-ds-sm font-bold text-ds-on-primary">
              Not {kid.name}?
            </button>
          </form>
        </div>
        <Card className="flex items-center gap-4">
          <Avatar name={kid.name} size={64} />
          <div className="flex-1">
            <h1 className="text-ds-2xl font-bold">Hi {kid.name}!</h1>
            <p className="text-ds-sm text-ds-text-muted">{kid.balance.toLocaleString()} points</p>
          </div>
        </Card>

        {streak ? (
          <Card>
            <CardTitle aside={<Chip>{streak.run.length} days</Chip>}>This month&apos;s streak</CardTitle>
            <p className="text-ds-sm text-ds-text-muted">{streak.name}</p>
            <div aria-hidden className="my-3 flex h-40 items-center justify-center rounded-ds-md bg-ds-muted text-ds-xs text-ds-text-muted">
              Month calendar (done, missed, rest days; reward days ringed)
            </div>
            {detail.plan.features.streakRewards && (
              <p className="text-ds-sm">
                {streak.fourInARow.rewardsSoFar} of 4 rewards in a row · next reward in {streak.nextReward.daysToGo} day
                {streak.nextReward.daysToGo === 1 ? "" : "s"}
              </p>
            )}
            {!streak.run.todayDone && !streak.run.restDay && (
              <Button href="/kid/tasks" full className="mt-3">
                {streak.run.todayToGo} task{streak.run.todayToGo === 1 ? "" : "s"} left today
              </Button>
            )}
          </Card>
        ) : null}

        {goal && (
          <Card className="flex flex-col gap-3">
            <div aria-hidden className="mx-auto flex size-44 flex-col items-center justify-center rounded-full border-[16px] border-ds-line">
              <span className="text-ds-3xl font-bold tabular-nums">{goal.points}</span>
              <span className="text-ds-xs text-ds-text-muted">points</span>
            </div>
            <p className="text-center font-bold">
              {goal.percent}% towards {goal.name}
            </p>
            <ProgressBar value={goal.points} max={goal.targetPoints} label={`${goal.name}: ${goal.percent}%`} />
            {goal.next && <p className="text-center text-ds-sm text-ds-text-muted">Next: {goal.next.milestone.name} — {goal.next.pointsToGo} to go</p>}
          </Card>
        )}

        {tickets && (
          <Link href="/kid/arcade" className="block">
            <Card className="flex items-center justify-between">
              <span className="font-bold">Arcade tickets</span>
              <Chip>{tickets.tickets}</Chip>
            </Card>
          </Link>
        )}
      </main>
      <KidTabs arcade={detail.plan.features.games} />
    </>
  );
}
