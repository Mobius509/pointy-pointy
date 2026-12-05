import { AppNav } from "@/ui";
import { parentSession } from "@/server/session";
import { signOut } from "../account/actions";

const LINKS = [
  { label: "Review", href: "/parent", exact: true },
  { label: "Tasks", href: "/parent/tasks" },
  { label: "Goal", href: "/parent/goal" },
  { label: "Activity", href: "/parent/activity" },
  { label: "Settings", href: "/parent/settings" },
];

// The parent app on web: a top bar with the sections (once there's a family)
// and a wide page underneath.
export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const { household } = await parentSession();
  return (
    <>
      <AppNav
        label="Parent app"
        home="/parent"
        links={household ? LINKS : []}
        aside={
          <>
            {household && <span className="text-ds-sm text-ds-text-muted">{household.name}</span>}
            <form action={signOut}>
              <button type="submit" className="min-h-ds-tap rounded-ds-md px-3 text-ds-sm font-bold text-ds-text">
                Sign out
              </button>
            </form>
          </>
        }
      />
      <main className="mx-auto max-w-ds-content px-6 pb-16">{children}</main>
    </>
  );
}
