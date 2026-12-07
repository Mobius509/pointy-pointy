import { redirect } from "next/navigation";
import { PageHeader } from "@/ui";
import { kidContext } from "../kid-context";
import { KidNav } from "../KidNav";
import { ArcadeScreen } from "../screens/Arcade";

export const metadata = { title: "Arcade — Pointy Points" };

// Plus only. Games are rebuilt from scratch, on web first (docs/overhaul/PLAN.md).
export default async function Arcade() {
  const { detail, kid } = await kidContext();
  if (!kid || !detail.plan.features.games) redirect("/kid");
  return (
    <>
      <KidNav arcade kidName={kid.name} />
      <main className="mx-auto max-w-ds-content px-6 pb-16">
        <PageHeader title="Arcade" />
        <ArcadeScreen detail={detail} kid={kid} />
      </main>
    </>
  );
}
