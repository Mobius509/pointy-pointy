import { redirect } from "next/navigation";
import { KidExtra } from "../../_components/KidExtra";
import { KidTaskList } from "../../_components/KidTaskList";
import { loadKidPage } from "../../_lib/kid-page";
import { streakOf } from "../../_lib/streak-of";

export const dynamic = "force-dynamic";

// The Tasks tab (the big ✓): today's tasks, a card each, then "did
// something extra?".
export default async function KidTasksPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { home } = await loadKidPage(slug);
  if (!home) redirect(`/h/${slug}`);
  return (
    <div className="space-y-2.5 pt-2">
      <h1 className="px-1 pb-1 text-[28px] font-medium leading-[30px] text-kid-text">Today&apos;s tasks</h1>
      <KidTaskList slug={slug} items={home.view.items} streakOf={streakOf(home)} />
      <KidExtra slug={slug} pendingProposals={home.view.pendingProposals} />
    </div>
  );
}
