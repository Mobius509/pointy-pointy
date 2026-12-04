import { TabBar } from "@/ui";

// Stats · Tasks · Arcade. The arcade is Plus only — on Free there's no tab
// (no upgrade prompts aimed at kids).
export function KidTabs({ arcade }: { arcade: boolean }) {
  const tabs = [
    { label: "Stats", href: "/kid", exact: true },
    { label: "Tasks", href: "/kid/tasks" },
    ...(arcade ? [{ label: "Arcade", href: "/kid/arcade" }] : []),
  ];
  return <TabBar tabs={tabs} label="Kid app" />;
}
