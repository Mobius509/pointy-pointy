/* eslint-disable @next/next/no-img-element */
import { requireHouseholdAccess } from "@/lib/v2/auth";
import { getHouseholdRecentCompletions, getKidProfiles } from "@/lib/v2/data";
import { avatarSrc } from "@/lib/avatar";
import Link from "next/link";
import { todayInTimezone } from "@/lib/time";
import { ApprovedRowMenu } from "../_components/ApprovedRowMenu";
import { PageTitle } from "../_components/ui";

export const dynamic = "force-dynamic";

export default async function ParentActivityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const household = await requireHouseholdAccess(slug);
  const items = await getHouseholdRecentCompletions(household.id, 200);
  const kids = await getKidProfiles(household.id);
  const kidById = new Map(kids.map((k) => [k.id, k]));

  // Group by date.
  const groups = new Map<string, typeof items>();
  for (const c of items) {
    const arr = groups.get(c.completed_on) ?? [];
    arr.push(c);
    groups.set(c.completed_on, arr);
  }

  const today = todayInTimezone(household.timezone);
  const dayLabel = (day: string) => {
    if (day === today) return "Today";
    const d = new Date(`${day}T12:00:00Z`);
    const diff = Math.round((new Date(`${today}T12:00:00Z`).getTime() - d.getTime()) / 86_400_000);
    if (diff === 1) return "Yesterday";
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  };

  return (
    <div className="space-y-8">
      <PageTitle>Activity</PageTitle>

      {items.length === 0 ? (
        <section className="kid-card">
          <p className="kid-body opacity-70">Nothing yet — finished tasks and bonuses show up here.</p>
        </section>
      ) : (
        <div className="space-y-2.5">
          {[...groups.entries()].map(([day, dayItems]) => {
            const dayTotal = dayItems
              .filter((c) => c.status === "approved")
              .reduce((sum, c) => sum + c.points_snapshot, 0);
            return (
              <section key={day} className="kid-card">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="kid-title">{dayLabel(day)}</h2>
                  <span className="kid-chip tabular-nums">+{dayTotal}</span>
                </div>
                <ul className="mt-2 divide-y divide-kid-track">
                  {dayItems.map((c) => {
                    const pending = c.status === "pending";
                    const kid = c.kid_profile_id ? kidById.get(c.kid_profile_id) : undefined;
                    return (
                      <li key={c.id} className="flex items-center gap-3 py-2.5">
                        {kid && kids.length > 1 && (
                          <img
                            src={avatarSrc(kid.avatar_emoji)}
                            alt={kid.name}
                            title={kid.name}
                            className="size-8 flex-shrink-0 object-contain"
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="kid-body block truncate">
                            {c.is_bonus ? "⭐ " : ""}
                            {c.task_name_snapshot}
                          </span>
                          {c.note && <span className="block text-[13px] text-kid-text opacity-60">{c.note}</span>}
                        </span>
                        {pending ? (
                          <Link href={`/h/${slug}/parent`} className="kid-chip bg-amber-100 text-amber-800">
                            ⏳ To approve
                          </Link>
                        ) : (
                          <>
                            <span className="kid-chip tabular-nums">+{c.points_snapshot}</span>
                            <ApprovedRowMenu slug={slug} id={c.id} label={c.task_name_snapshot} />
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
