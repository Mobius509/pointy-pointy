import { Button, Card, CardTitle, PageHeader, SubmitButton } from "@/ui";
import { call } from "@/server/api/call";
import { parentHousehold } from "@/server/session";
import { signOut } from "../../account/actions";

export const metadata = { title: "Settings — Pointy Points" };

export default async function Settings() {
  const { household, me } = await parentHousehold();
  const [detail, devices] = await Promise.all([
    call("getHousehold", { params: { householdId: household.id } }),
    call("listDevices", { params: { householdId: household.id } }),
  ]);
  const plan = detail.plan;
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card>
          <CardTitle aside={detail.kids.length < plan.features.maxKids && <Button href="/parent/setup" size="sm" variant="secondary">Add a kid</Button>}>
            Kids
          </CardTitle>
          <ul className="text-ds-sm">
            {detail.kids.map((k) => (
              <li key={k.id} className="flex justify-between border-b border-ds-line py-2">
                <span className="font-medium">{k.name}</span>
                <span className="text-ds-text-muted">{k.hasPin ? "PIN set" : "No PIN"}</span>
              </li>
            ))}
          </ul>
          {detail.kids.length >= plan.features.maxKids && plan.plan === "free" && (
            <p className="mt-2 text-ds-xs text-ds-text-muted">Free includes one kid. Plus: up to 8.</p>
          )}
        </Card>
        <Card>
          <CardTitle aside={<Button href="/parent/pair" size="sm" variant="secondary">Pair a device</Button>}>Kids&apos; devices</CardTitle>
          {devices.filter((d) => !d.revoked).length === 0 ? (
            <p className="text-ds-sm text-ds-text-muted">No devices yet.</p>
          ) : (
            <ul className="text-ds-sm">
              {devices
                .filter((d) => !d.revoked)
                .map((d) => (
                  <li key={d.id} className="flex justify-between border-b border-ds-line py-2">
                    <span>{d.name ?? (d.platform === "ios" ? "iPhone or iPad" : "Web browser")}</span>
                    <span className="text-ds-text-muted">Paired {new Date(d.createdAt).toLocaleDateString()}</span>
                  </li>
                ))}
            </ul>
          )}
        </Card>
        <Card muted>
          <p className="font-bold">Still to come here</p>
          <p className="text-ds-sm text-ds-text-muted">Notifications, reminders, celebrations &amp; games, co-parents, family details.</p>
        </Card>
        <Card>
          <CardTitle>Plan</CardTitle>
          <p className="text-ds-sm">{plan.plan === "plus" ? "Plus" : "Free"}</p>
        </Card>
        <Card>
          <CardTitle>Account</CardTitle>
          <p className="mb-3 text-ds-sm text-ds-text-muted">Signed in as {me.displayName ?? "you"}</p>
          <form action={signOut}>
            <SubmitButton variant="secondary" busy="Signing out…">Sign out</SubmitButton>
          </form>
        </Card>
      </div>
    </>
  );
}
