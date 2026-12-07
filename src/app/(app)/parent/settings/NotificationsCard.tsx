import { Card, CardTitle } from "@/ui";
import type { Output } from "@/server/api/call";
import { PushSwitch } from "../../PushSwitch";
import { TestReminder } from "./TestReminder";

// Notifications: this browser (for the parent), and each kid's reminder.
export function NotificationsCard({ householdId, kids }: { householdId: string; kids: Output<"getHousehold">["kids"] }) {
  const withReminder = kids.filter((k) => k.reminderTime);
  return (
    <Card>
      <CardTitle>Notifications</CardTitle>
      <PushSwitch
        householdId={householdId}
        onLabel="On for this browser: you'll hear when a kid marks something done."
        offLabel="Get told on this browser when a kid marks something done."
      />
      <h3 className="mt-4 text-ds-sm font-bold">Kids&apos; reminders</h3>
      <p className="mb-2 text-ds-xs text-ds-text-muted">
        Set a time on each kid (above). The kid turns notifications on from their own device, under Stats.
      </p>
      {withReminder.length === 0 ? (
        <p className="text-ds-sm text-ds-text-muted">No reminders set.</p>
      ) : (
        <ul className="text-ds-sm">
          {withReminder.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-3 border-b border-ds-line py-2 last:border-0">
              <span>
                {k.name} · {k.reminderTime!.slice(0, 5)}
              </span>
              <TestReminder kidId={k.id} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
