"use client";

import { useEffect, useState } from "react";
import { Avatar, Button } from "@/ui";
import { PLAYERS } from "./index";

// "You earned N points!": the kid's avatar, the points counting up, what
// they were for, and the celebration playing over it. Closing it (or it
// finishing) calls onDone, which marks it seen.
export function CelebrationOverlay({
  name,
  celebration,
  points,
  items,
  onDone,
}: {
  name: string;
  celebration: string;
  points: number;
  items: { label: string; amount: number }[];
  onDone: () => void;
}) {
  const [shown, setShown] = useState(0);
  const player = PLAYERS[celebration] ?? PLAYERS.confetti;

  useEffect(() => {
    void player.play();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const ms = reduce ? 0 : 1200;
    let raf = 0;
    const tick = (t: number) => {
      const k = ms ? Math.min(1, (t - start) / ms) : 1;
      setShown(Math.round(points * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      player.stop();
    };
  }, [player, points]);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="celebrate-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ds-page p-6">
      <div className="flex w-full max-w-ds-form flex-col items-center gap-4 text-center">
        <Avatar name={name} size={112} />
        <h1 id="celebrate-title" className="text-ds-2xl font-bold">
          Way to go, {name}!
        </h1>
        <div className="flex size-48 flex-col items-center justify-center rounded-full border-[12px] border-ds-primary bg-ds-surface">
          <span className="text-[56px] font-bold leading-none tabular-nums" aria-hidden>
            +{shown}
          </span>
          <span className="text-ds-sm text-ds-text-muted">points</span>
        </div>
        <p className="sr-only">You earned {points} points.</p>
        <ul className="text-ds-md">
          {items.map((it, i) => (
            <li key={i}>
              {it.label} <span className="font-bold tabular-nums">+{it.amount}</span>
            </li>
          ))}
        </ul>
        <Button autoFocus full onClick={onDone} className="mt-2 max-w-xs">
          Yay!
        </Button>
      </div>
    </div>
  );
}
