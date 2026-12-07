import Link from "next/link";
import { Card, Chip, PageHeader, cx } from "@/ui";
import { call } from "@/server/api/call";
import { parentHousehold } from "@/server/session";
import { StatsScreen, validMonth } from "../../kid/screens/Stats";
import { TasksScreen } from "../../kid/screens/Tasks";
import { ArcadeScreen } from "../../kid/screens/Arcade";

export const metadata = { title: "Kid view — Pointy Points" };

type Tab = "stats" | "tasks" | "arcade";

// "See what Sam sees": the kid's own screens, look-don't-touch.
export default async function KidView({ searchParams }: { searchParams: Promise<{ kid?: string; tab?: string; month?: string }> }) {
  const { household } = await parentHousehold();
  const q = await searchParams;
  const detail = await call("getHousehold", { params: { householdId: household.id } });
  const kid = detail.kids.find((k) => k.id === q.kid) ?? detail.kids[0];
  const games = detail.plan.features.games;
  const tabs: { id: Tab; label: string }[] = [
    { id: "stats", label: "Stats" },
    { id: "tasks", label: "Tasks" },
    ...(games ? [{ id: "arcade" as const, label: "Arcade" }] : []),
  ];
  const tab: Tab = tabs.some((t) => t.id === q.tab) ? (q.tab as Tab) : "stats";
  const href = (k: string, t: Tab) => `/parent/kid-view?kid=${k}&tab=${t}`;

  return (
    <>
      <PageHeader title="Kid view" back="/parent" />
      {!kid ? (
        <Card muted>
          <p className="text-ds-sm text-ds-text-muted">Add a kid first.</p>
        </Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            {detail.kids.length > 1 && (
              <nav aria-label="Whose view" className="flex flex-wrap gap-2">
                {detail.kids.map((k) => (
                  <Link
                    key={k.id}
                    href={href(k.id, tab)}
                    aria-current={k.id === kid.id ? "page" : undefined}
                    className={cx(
                      "min-h-ds-tap rounded-ds-pill px-4 py-2 text-ds-sm font-bold",
                      k.id === kid.id ? "bg-ds-primary text-ds-on-primary" : "bg-ds-muted text-ds-text",
                    )}
                  >
                    {k.name}
                  </Link>
                ))}
              </nav>
            )}
            <nav aria-label={`${kid.name}'s screens`} className="flex gap-1 rounded-ds-pill bg-ds-muted p-1">
              {tabs.map((t) => (
                <Link
                  key={t.id}
                  href={href(kid.id, t.id)}
                  aria-current={t.id === tab ? "page" : undefined}
                  className={cx(
                    "min-h-[36px] rounded-ds-pill px-4 py-1.5 text-ds-sm font-bold",
                    t.id === tab ? "bg-ds-surface text-ds-text shadow-sm" : "text-ds-text-muted",
                  )}
                >
                  {t.label}
                </Link>
              ))}
            </nav>
          </div>
          <p className="mb-4">
            <Chip>What {kid.name} sees — buttons are switched off here</Chip>
          </p>
          {tab === "stats" && <StatsScreen detail={detail} kid={kid} month={validMonth(q.month)} base={href(kid.id, "stats")} preview />}
          {tab === "tasks" && <TasksScreen detail={detail} kid={kid} preview />}
          {tab === "arcade" && <ArcadeScreen detail={detail} kid={kid} preview />}
        </>
      )}
    </>
  );
}
