import { redirect } from "next/navigation";
import { Card, CardTitle, PageHeader } from "@/ui";
import { call } from "@/server/api/call";
import { kidContext } from "../kid-context";
import { KidTabs } from "../KidTabs";

export const metadata = { title: "Arcade — Pointy Points" };

// Plus only. The games themselves move over in phase 4.
export default async function Arcade() {
  const { detail, kid } = await kidContext();
  if (!kid || !detail.plan.features.games) redirect("/kid");
  const { tickets } = await call("getTickets", { params: { kidId: kid.id } });
  return (
    <>
      <main className="mx-auto flex max-w-ds-content flex-col gap-3 px-5 pb-28">
        <PageHeader title="Arcade" />
        <Card>
          <CardTitle>Arcade tickets: {tickets}</CardTitle>
          <p className="text-ds-sm text-ds-text-muted">Every streak reward gives you a ticket. Each ticket is one play.</p>
        </Card>
        <Card muted>
          <p className="text-ds-sm text-ds-text-muted">The games come over from today&apos;s app next.</p>
        </Card>
      </main>
      <KidTabs arcade />
    </>
  );
}
