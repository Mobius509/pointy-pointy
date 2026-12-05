import { Card, PageHeader } from "@/ui";
import { parentHousehold } from "@/server/session";

export const metadata = { title: "Kid view — Pointy Points" };

// "See what Sam sees" — the kid's screens, look-don't-touch. Built after the
// kid app's screens settle.
export default async function KidView() {
  await parentHousehold();
  return (
    <div className="mx-auto max-w-ds-form">
      <PageHeader title="Kid view" back="/parent" />
      <Card muted>
        <p className="text-ds-sm text-ds-text-muted">Coming next: the kid&apos;s Stats, Tasks and Arcade, with the buttons switched off.</p>
      </Card>
    </div>
  );
}
