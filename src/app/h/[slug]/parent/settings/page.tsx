import { PushToggle } from "@/app/_components/PushToggle";
import { supabaseV2Admin } from "@/lib/supabase/v2-admin";
import { getCurrentUser, requireHouseholdAccess } from "@/lib/v2/auth";
import { getActiveGoalForKid, getKidGoalProgress, getKidProfiles, getMilestonesForGoal } from "@/lib/v2/data";
import { nextUpFor } from "@/lib/next-up";
import { getHighScores, getKidInitials, getParentScoreName, getParentsPlay } from "@/lib/v2/high-scores";
import { getHouseholdMembers, getPendingInvites } from "@/lib/v2/members";
import { updateHouseholdSettingsAction } from "../_actions/settings";
import { CelebrationGallery } from "../_components/CelebrationGallery";
import { CoParentManager } from "../_components/CoParentManager";
import { KidRemindersCard } from "../_components/KidRemindersCard";
import { KidsAdmin } from "../_components/KidsAdmin";
import { KidUrlCard } from "../_components/KidUrlCard";
import { AccordionCard, PageTitle } from "../_components/ui";

export const dynamic = "force-dynamic";

const COMMON_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Anchorage",
  "America/Honolulu",
  "America/Phoenix",
  "America/Toronto",
  "Europe/London",
  "Europe/Paris",
  "UTC",
];

export default async function ParentSettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const household = await requireHouseholdAccess(slug);
  const members = await getHouseholdMembers(household.id);
  const invites = await getPendingInvites(household.id);
  const kids = await getKidProfiles(household.id);
  const me = await getCurrentUser();
  const { data: reminderRows } = await supabaseV2Admin
    .from("kid_profiles")
    .select("id, reminder_time")
    .eq("household_id", household.id);
  const reminderByKid = new Map(
    (reminderRows ?? []).map((r) => [
      r.id as string,
      r.reminder_time ? (r.reminder_time as string).slice(0, 5) : null,
    ]),
  );

  const remindersOn = [...reminderByKid.values()].filter(Boolean).length;

  return (
    <div className="space-y-8">
      <PageTitle>Settings</PageTitle>

      {/* A card each, closed — open the one you need. */}
      <div className="space-y-2.5">
        <AccordionCard title="Kids" summary={kids.map((k) => k.name).join(", ") || "Add your first kid"} defaultOpen={kids.length === 0}>
          <KidsAdmin slug={slug} kids={kids} initials={await getKidInitials(household.id)} />
        </AccordionCard>

        <AccordionCard title="Kid sign-in link" summary="For their phone's home screen">
          <KidUrlCard slug={slug} />
        </AccordionCard>

        <AccordionCard title="Notifications" summary="When a kid finishes a task">
          <p className="kid-body opacity-70">
            Get notified on this device when a kid finishes a task or asks for bonus points. On iPhone, add Pointy
            Points to your home screen first.
          </p>
          <div className="mt-4">
            <PushToggle slug={slug} role="parent" label="Turn on notifications" />
          </div>
        </AccordionCard>

        {kids.length > 0 && (
          <AccordionCard title="Reminders" summary={remindersOn ? `${remindersOn} on` : "Off"}>
            <KidRemindersCard
              slug={slug}
              kids={kids.map((k) => ({
                id: k.id,
                name: k.name,
                avatar_emoji: k.avatar_emoji,
                reminderTime: reminderByKid.get(k.id) ?? null,
              }))}
            />
          </AccordionCard>
        )}

        <AccordionCard title="Celebrations & games" summary="Preview them, high scores">
          <CelebrationGallery
            slug={slug}
            kids={await Promise.all(
              kids.map(async (k) => {
                const goal = await getActiveGoalForKid(household.id, k.id);
                const progress = goal ? await getKidGoalProgress(household.id, k.id, goal) : 0;
                const milestones = goal ? await getMilestonesForGoal(household.id, goal.id) : [];
                const reached = milestones.filter((m) => m.points <= progress).sort((a, b) => b.points - a.points);
                return {
                  id: k.id,
                  name: k.name,
                  avatar_emoji: k.avatar_emoji,
                  nextUp: nextUpFor(progress, milestones, goal && { name: goal.name, targetPoints: goal.target_points }),
                  lastMilestone: reached[0]?.name ?? null,
                };
              }),
            )}
            highScores={await getHighScores(household.id)}
            parentsPlay={await getParentsPlay(household.id)}
            scoreName={me ? await getParentScoreName(household.id, me.id, me.email) : ""}
          />
        </AccordionCard>

        <AccordionCard title="Co-parents" summary={`${members.length} parent${members.length === 1 ? "" : "s"}`}>
          <CoParentManager slug={slug} members={members} invites={invites} />
        </AccordionCard>

        <AccordionCard title="Family" summary={household.name}>
          <p className="kid-body opacity-70">The daily checklist resets at midnight in this timezone.</p>
          <form action={updateHouseholdSettingsAction} className="mt-4 grid gap-3">
            <input type="hidden" name="slug" value={slug} />
            <div>
              <label className="label" htmlFor="settings-name">
                Family name
              </label>
              <input id="settings-name" name="name" defaultValue={household.name} maxLength={80} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="settings-tz">
                Timezone
              </label>
              <input
                id="settings-tz"
                name="timezone"
                defaultValue={household.timezone}
                required
                list="settings-tz-options"
                className="input"
              />
              <datalist id="settings-tz-options">
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz} />
                ))}
              </datalist>
            </div>
            <div>
              <button type="submit" className="kid-btn">
                Save
              </button>
            </div>
          </form>
        </AccordionCard>
      </div>
    </div>
  );
}
