import { redirect } from "next/navigation";
import { Card, CardTitle, PageHeader } from "@/ui";
import { call } from "@/server/api/call";
import { kidContext } from "../kid-context";
import { KidNav } from "../KidNav";

export const metadata = { title: "Arcade — Pointy Points" };

// Plus only. The games are rebuilt from scratch, on web first (docs/overhaul/PLAN.md).
export default async function Arcade() {
  const { detail, kid } = await kidContext();
  if (!kid || !detail.plan.features.games) redirect("/kid");
  const { tickets } = await call("getTickets", { params: { kidId: kid.id } });
  return (
    <>
      <KidNav arcade kidName={kid.name} />
      <main className="mx-auto grid max-w-ds-content items-start gap-4 px-6 pb-16 md:grid-cols-2">
        <div className="md:col-span-2">
          <PageHeader title="Arcade" />
        </div>
        <Card>
          <CardTitle>Arcade tickets: {tickets}</CardTitle>
          <p className="text-ds-sm text-ds-text-muted">Every streak reward gives you a ticket. Each ticket is one play.</p>
        </Card>
        <Card muted>
          <p className="text-ds-sm text-ds-text-muted">The games are on their way.</p>
        </Card>
      </main>
    </>
  );
}
