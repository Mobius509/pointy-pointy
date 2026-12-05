import { Avatar, Card, Chip, PageHeader } from "@/ui";
import { call } from "@/server/api/call";
import { parentHousehold } from "@/server/session";

export const metadata = { title: "Activity — Pointy Points" };

// Everything that changed points, newest first, grouped by day.
export default async function Activity() {
  const { household } = await parentHousehold();
  const detail = await call("getHousehold", { params: { householdId: household.id } });
  const pages = await Promise.all(detail.kids.map((k) => call("listPoints", { params: { kidId: k.id }, query: { limit: 100 } })));
  const rows = pages
    .flatMap((p, i) => p.entries.map((e) => ({ ...e, kid: detail.kids[i].name })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const days = new Map<string, typeof rows>();
  for (const r of rows) {
    const d = new Date(r.createdAt).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", timeZone: household.timezone });
    days.set(d, [...(days.get(d) ?? []), r]);
  }
  return (
    <>
      <PageHeader title="Activity" />
      {rows.length === 0 && <p className="text-ds-sm text-ds-text-muted">Nothing yet — approvals and bonuses show up here.</p>}
      <div className="flex max-w-3xl flex-col gap-4">
        {[...days].map(([day, list]) => (
          <Card key={day}>
            <h2 className="mb-1 text-ds-xs font-bold uppercase tracking-wider text-ds-text-muted">{day}</h2>
            <ul className="divide-y divide-ds-line">
              {list.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={r.kid} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{r.label}</span>
                    <span className="text-ds-xs text-ds-text-muted">{r.kid}</span>
                  </span>
                  <Chip tone={r.amount < 0 ? "danger" : "neutral"}>
                    {r.amount > 0 ? "+" : ""}
                    {r.amount}
                  </Chip>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
