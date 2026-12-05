import { AppNav } from "@/ui";
import { switchKid } from "./actions";

// Stats · Tasks · Arcade, and "Not Sam?" to hand the device over. The arcade
// is Plus only — on Free there's no link (no upgrade prompts aimed at kids).
export function KidNav({ arcade, kidName }: { arcade: boolean; kidName: string }) {
  const links = [
    { label: "Stats", href: "/kid", exact: true },
    { label: "Tasks", href: "/kid/tasks" },
    ...(arcade ? [{ label: "Arcade", href: "/kid/arcade" }] : []),
  ];
  return (
    <AppNav
      label="Kid app"
      home="/kid"
      links={links}
      aside={
        <form action={switchKid}>
          <button type="submit" className="min-h-ds-tap rounded-ds-pill bg-ds-primary px-4 text-ds-sm font-bold text-ds-on-primary">
            Not {kidName}?
          </button>
        </form>
      }
    />
  );
}
