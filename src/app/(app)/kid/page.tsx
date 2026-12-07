import { PageHeader } from "@/ui";
import { call } from "@/server/api/call";
import { Celebrate } from "./Celebrate";
import { kidContext } from "./kid-context";
import { KidNav } from "./KidNav";
import { WhoIsPlaying } from "./WhoIsPlaying";
import { StatsScreen, validMonth } from "./screens/Stats";

export const metadata = { title: "Pointy Points" };

export default async function KidHome({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { detail, kid } = await kidContext();
  if (!kid)
    return (
      <main className="mx-auto max-w-ds-form px-6 pb-10">
        <PageHeader title="Who's playing?" />
        <WhoIsPlaying kids={detail.kids.map((k) => ({ id: k.id, name: k.name, hasPin: k.hasPin }))} />
      </main>
    );

  const { month } = await searchParams;
  const celebration = await call("getCelebration", { params: { kidId: kid.id } });
  return (
    <>
      {celebration && (
        <Celebrate
          kidName={kid.name}
          celebration={celebration.celebration}
          points={celebration.points}
          items={celebration.items}
          through={celebration.through}
        />
      )}
      <KidNav arcade={detail.plan.features.games} kidName={kid.name} />
      <main className="mx-auto max-w-ds-content px-6 pb-16 pt-6">
        <StatsScreen detail={detail} kid={kid} month={validMonth(month)} base="/kid" />
      </main>
    </>
  );
}
