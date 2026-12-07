import { Button, Card, CardTitle, Chip, SubmitButton } from "@/ui";
import { call, type Output } from "@/server/api/call";
import { KidForm } from "../KidForm";
import { playGame } from "../actions";

type Detail = Output<"getHousehold">;

// The arcade: tickets, what a ticket does right now (the server decides:
// waiting for a streak, the arcade picks, or the kid picks), the games and
// the family's high scores. Shared with the parent's "Kid view" (preview).
export async function ArcadeScreen({ detail, kid, preview = false }: { detail: Detail; kid: Detail["kids"][number]; preview?: boolean }) {
  const [{ tickets }, streaks, games] = await Promise.all([
    call("getTickets", { params: { kidId: kid.id } }),
    call("getKidStreaks", { params: { kidId: kid.id }, query: {} }),
    call("listGames"),
  ]);
  const scores = await Promise.all(
    games.map((g) => call("topScores", { params: { householdId: detail.household.id, game: g.id }, query: { limit: 5 } })),
  );
  const nameOf = new Map(detail.kids.map((k) => [k.id, k.name]));
  const { mode, streakDays, pickAt } = streaks.arcade;
  const canPlay = !preview && tickets > 0 && mode !== "locked";

  const playButton = (game?: string, label = "Play — 1 ticket") =>
    canPlay ? (
      <KidForm action={playGame}>
        {game && <input type="hidden" name="game" value={game} />}
        <SubmitButton full busy="Getting it ready…">
          {label}
        </SubmitButton>
      </KidForm>
    ) : (
      <Button disabled full>
        {label}
      </Button>
    );

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Card className="md:col-span-2">
        <CardTitle aside={<Chip tone={tickets ? "strong" : "neutral"}>🎟️ {tickets}</Chip>}>Your tickets</CardTitle>
        <p className="text-ds-sm text-ds-text-muted">
          {tickets === 0
            ? "Every streak reward gives you a ticket. Each ticket is one game."
            : mode === "locked"
              ? "Start a streak to use your tickets — do today's streak tasks!"
              : mode === "random"
                ? `The arcade picks your game. Keep your streak going ${pickAt - streakDays} more day${pickAt - streakDays === 1 ? "" : "s"} to pick your own.`
                : "Your streak is so long you get to pick the game!"}
        </p>
        {mode === "random" && tickets > 0 && <div className="mt-3 max-w-xs">{playButton(undefined, "Spin for a game — 1 ticket")}</div>}
      </Card>

      {games.map((g, i) => (
        <Card key={g.id} as="article">
          <CardTitle>{g.name}</CardTitle>
          <p className="mb-3 text-ds-sm text-ds-text-muted">{g.blurb}</p>
          <h3 className="text-ds-sm font-bold">High scores</h3>
          {scores[i].length === 0 ? (
            <p className="text-ds-sm text-ds-text-muted">No scores yet — be the first!</p>
          ) : (
            <ol className="mb-3 text-ds-sm">
              {scores[i].map((s, n) => (
                <li key={s.id} className="flex justify-between border-b border-ds-line py-1.5">
                  <span>
                    {n + 1}. {s.kidId ? (nameOf.get(s.kidId) ?? s.initials ?? "?") : (s.initials ?? "Grown-up")}
                  </span>
                  <span className="font-bold tabular-nums">{s.score}</span>
                </li>
              ))}
            </ol>
          )}
          {mode === "pick" && tickets > 0 && playButton(g.id)}
        </Card>
      ))}
    </div>
  );
}
