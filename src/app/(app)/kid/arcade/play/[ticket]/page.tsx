import { redirect } from "next/navigation";
import { kidContext } from "../../../kid-context";
import { PlayGame } from "./PlayGame";

export const metadata = { title: "Play — Pointy Points" };

// One game for one ticket (spent on the arcade page).
export default async function Play({ params, searchParams }: { params: Promise<{ ticket: string }>; searchParams: Promise<{ game?: string }> }) {
  const { detail, kid } = await kidContext();
  if (!kid || !detail.plan.features.games) redirect("/kid");
  const { ticket } = await params;
  const { game } = await searchParams;
  if (game !== "worm") redirect("/kid/arcade");
  return (
    <main className="mx-auto max-w-ds-content px-4 pb-10 pt-4">
      <PlayGame ticketId={ticket} game={game} kids={detail.kids.map((k) => ({ id: k.id, name: k.name }))} />
    </main>
  );
}
