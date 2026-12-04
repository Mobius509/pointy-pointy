import { TabBar } from "@/ui";
import { parentSession } from "@/server/session";

const TABS = [
  { label: "Review", href: "/parent", exact: true },
  { label: "Tasks", href: "/parent/tasks" },
  { label: "Goal", href: "/parent/goal" },
  { label: "Activity", href: "/parent/activity" },
  { label: "Settings", href: "/parent/settings" },
];

// The parent app: one column, tabs along the bottom once there's a family.
export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const { household } = await parentSession();
  return (
    <>
      <main className="mx-auto max-w-ds-content px-5 pb-28">{children}</main>
      {household && <TabBar tabs={TABS} label="Parent app" />}
    </>
  );
}
