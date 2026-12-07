"use client";

import { useCallback, useState, useTransition } from "react";
import { Button, Card, CardTitle, Notice, cx } from "@/ui";
import { WormGame } from "@/games/worm/WormGame";
import { saveScore } from "../../../actions";

type Saved = Awaited<ReturnType<typeof saveScore>>;

// Play the ticket's game, then save the score and show where it landed.
export function PlayGame({ ticketId, game, kids }: { ticketId: string; game: string; kids: { id: string; name: string }[] }) {
  const [result, setResult] = useState<{ score: number; saved: Saved | null } | null>(null);
  const [, startTransition] = useTransition();
  const nameOf = new Map(kids.map((k) => [k.id, k.name]));

  const over = useCallback(
    (score: number) => {
      setResult({ score, saved: null });
      startTransition(async () => {
        const saved = await saveScore(ticketId, game, score);
        setResult({ score, saved });
      });
    },
    [ticketId, game],
  );

  return (
    <div className="flex flex-col items-center gap-6">
      {!result && <WormGame onGameOver={over} />}
      {result && (
        <Card className="w-full max-w-ds-form text-center">
          <p className="text-ds-sm text-ds-text-muted">Game over</p>
          <p className="text-[64px] font-bold leading-tight tabular-nums">{result.score}</p>
          {result.saved?.error && <Notice tone="danger">{result.saved.error}</Notice>}
          {!result.saved && <p className="text-ds-sm text-ds-text-muted">Saving your score…</p>}
          {result.saved && result.saved.top.length > 0 && (
            <div className="mt-4 text-left">
              <CardTitle>High scores</CardTitle>
              <ol className="text-ds-md">
                {result.saved.top.map((s, n) => (
                  <li
                    key={s.id}
                    className={cx(
                      "flex justify-between rounded-ds-md px-2 py-1.5",
                      s.id === result.saved?.savedId && "bg-ds-primary font-bold text-ds-on-primary",
                    )}
                  >
                    <span>
                      {n + 1}. {s.kidId ? (nameOf.get(s.kidId) ?? s.initials ?? "?") : (s.initials ?? "Grown-up")}
                    </span>
                    <span className="tabular-nums">{s.score}</span>
                  </li>
                ))}
              </ol>
              {result.saved.savedId && !result.saved.top.some((s) => s.id === result.saved?.savedId) && (
                <p className="mt-2 text-ds-sm text-ds-text-muted">Not in the top five this time — keep going!</p>
              )}
            </div>
          )}
          <Button href="/kid/arcade" full className="mt-6">
            Back to the arcade
          </Button>
        </Card>
      )}
    </div>
  );
}
