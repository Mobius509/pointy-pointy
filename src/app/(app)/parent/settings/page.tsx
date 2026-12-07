import { Button, Card, CardTitle, Checkbox, Chip, Field, PageHeader, Select, SubmitButton } from "@/ui";
import { call } from "@/server/api/call";
import { parentHousehold } from "@/server/session";
import { signOut } from "../../account/actions";
import { ActionForm } from "../ActionForm";
import { removeKidForGood, removeParent, unpairDevice, updateFamily, updateKidSettings, updateMyName } from "../actions";
import { CELEBRATIONS, availableCelebrations } from "@/server/domain/celebrations";
import { CelebrationPreview } from "./CelebrationPreview";
import { InviteCode } from "./InviteCode";
import { NotificationsCard } from "./NotificationsCard";

export const metadata = { title: "Settings — Pointy Points" };

const TIMEZONES = Intl.supportedValuesOf("timeZone");

export default async function Settings() {
  const { household, me } = await parentHousehold();
  const [detail, devices, members] = await Promise.all([
    call("getHousehold", { params: { householdId: household.id } }),
    call("listDevices", { params: { householdId: household.id } }),
    call("listMembers", { params: { householdId: household.id } }),
  ]);
  const plan = detail.plan;
  const owner = members.find((m) => m.you)?.role === "owner";
  const paired = devices.filter((d) => !d.revoked);

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle aside={detail.kids.length < plan.features.maxKids && <Button href="/parent/setup" size="sm" variant="secondary">Add a kid</Button>}>
              Kids
            </CardTitle>
            {detail.kids.length >= plan.features.maxKids && plan.plan === "free" && (
              <p className="mb-2 text-ds-xs text-ds-text-muted">Free includes one kid. Plus: up to 8.</p>
            )}
            <ul className="flex flex-col">
              {detail.kids.map((k) => (
                <li key={k.id} className="border-b border-ds-line py-3 last:border-0">
                  <details>
                    <summary className="flex min-h-ds-tap cursor-pointer items-center justify-between gap-3">
                      <span className="font-bold">{k.name}</span>
                      <span className="flex gap-1.5">
                        <Chip>{k.hasPin ? "PIN set" : "No PIN"}</Chip>
                        {k.reminderTime && <Chip>Reminder {k.reminderTime.slice(0, 5)}</Chip>}
                      </span>
                    </summary>
                    <ActionForm action={updateKidSettings} className="mt-3 flex flex-col gap-3">
                      <input type="hidden" name="kidId" value={k.id} />
                      <Field label="First name" name="name" defaultValue={k.name} maxLength={40} required />
                      <Field
                        label="Daily reminder"
                        hint="A nudge on their device to log their points, if tasks are left. Blank: none."
                        name="reminderTime"
                        type="time"
                        defaultValue={k.reminderTime?.slice(0, 5) ?? ""}
                      />
                      <Field
                        label={k.hasPin ? "New PIN" : "PIN"}
                        name="pin"
                        inputMode="numeric"
                        pattern="[0-9]{4,8}"
                        placeholder="4–8 digits"
                        autoComplete="off"
                      />
                      {k.hasPin && <Checkbox name="clearPin" label="Remove the PIN" />}
                      <SubmitButton size="sm" busy="Saving…">
                        Save
                      </SubmitButton>
                    </ActionForm>
                    <ActionForm action={removeKidForGood} className="mt-4 flex flex-col gap-2 rounded-ds-md bg-ds-danger-soft p-3">
                      <input type="hidden" name="kidId" value={k.id} />
                      <Checkbox name="sure" label={`Remove ${k.name} and all their points, goals and history. This can't be undone.`} />
                      <SubmitButton size="sm" variant="danger" busy="Removing…">
                        Remove {k.name}
                      </SubmitButton>
                    </ActionForm>
                  </details>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardTitle aside={<Button href="/parent/pair" size="sm" variant="secondary">Pair a device</Button>}>Kids&apos; devices</CardTitle>
            {paired.length === 0 ? (
              <p className="text-ds-sm text-ds-text-muted">No devices yet.</p>
            ) : (
              <ul className="text-ds-sm">
                {paired.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 border-b border-ds-line py-2 last:border-0">
                    <span>
                      <span className="block font-medium">{d.name ?? (d.platform === "ios" ? "iPhone or iPad" : "Web browser")}</span>
                      <span className="text-ds-xs text-ds-text-muted">Paired {new Date(d.createdAt).toLocaleDateString()}</span>
                    </span>
                    <ActionForm action={unpairDevice}>
                      <input type="hidden" name="id" value={d.id} />
                      <SubmitButton size="sm" variant="quiet" busy="…">
                        Unpair
                      </SubmitButton>
                    </ActionForm>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardTitle>Celebrations</CardTitle>
            <p className="mb-2 text-ds-sm text-ds-text-muted">When you approve points, the kid sees one of these next time they open the app.</p>
            <ul className="text-ds-sm">
              {CELEBRATIONS.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 border-b border-ds-line py-2 last:border-0">
                  <span>
                    {c.name}
                    {!availableCelebrations(plan.features).includes(c.id) && <Chip className="ml-2">Plus</Chip>}
                  </span>
                  <CelebrationPreview id={c.id} kidName={detail.kids[0]?.name ?? "Sam"} />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-ds-xs text-ds-text-muted">More celebrations are on the way.</p>
          </Card>

          <NotificationsCard householdId={household.id} kids={detail.kids} />
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Family</CardTitle>
            <ActionForm action={updateFamily} className="flex flex-col gap-3">
              <Field label="Family name" name="name" defaultValue={detail.household.name} maxLength={80} required />
              <Select label="Time zone" name="timezone" defaultValue={detail.household.timezone}>
                {!TIMEZONES.includes(detail.household.timezone) && <option value={detail.household.timezone}>{detail.household.timezone}</option>}
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
              <p className="-mt-1 text-ds-xs text-ds-text-muted">Days (and streaks) start at midnight here.</p>
              <SubmitButton size="sm" busy="Saving…">
                Save
              </SubmitButton>
            </ActionForm>
          </Card>

          <Card>
            <CardTitle>Parents</CardTitle>
            <ul className="mb-3 text-ds-sm">
              {members.map((m) => (
                <li key={m.userId} className="flex items-center justify-between gap-3 border-b border-ds-line py-2 last:border-0">
                  <span>
                    <span className="font-medium">{m.name ?? "A parent"}</span>
                    {m.you && <span className="text-ds-text-muted"> (you)</span>}
                    {m.role === "owner" && <Chip className="ml-2">Owner</Chip>}
                  </span>
                  {((owner && !m.you) || (m.you && m.role !== "owner")) && (
                    <ActionForm action={removeParent}>
                      <input type="hidden" name="userId" value={m.userId} />
                      {m.you && <input type="hidden" name="self" value="1" />}
                      <SubmitButton size="sm" variant="quiet" busy="…">
                        {m.you ? "Leave" : "Remove"}
                      </SubmitButton>
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
            <InviteCode />
          </Card>

          <Card>
            <CardTitle>Plan</CardTitle>
            <p className="text-ds-sm">{plan.plan === "plus" ? "Plus" : "Free"}</p>
            {plan.plan === "free" && (
              <p className="mt-1 text-ds-xs text-ds-text-muted">Plus adds more kids and goals, milestones, the arcade, every celebration and streak rewards. (Upgrading comes with billing.)</p>
            )}
          </Card>

          <Card>
            <CardTitle>Account</CardTitle>
            <ActionForm action={updateMyName} className="mb-4 flex items-end gap-2">
              <Field label="Your name" name="name" defaultValue={me.displayName ?? ""} maxLength={80} required className="flex-1" />
              <SubmitButton size="sm" variant="secondary" busy="…">
                Save
              </SubmitButton>
            </ActionForm>
            <form action={signOut}>
              <SubmitButton variant="secondary" busy="Signing out…">
                Sign out
              </SubmitButton>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
