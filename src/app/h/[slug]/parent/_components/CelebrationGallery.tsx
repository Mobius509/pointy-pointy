"use client";

import { useEffect, useState, useTransition } from "react";
import { CELEBRATIONS, playCelebration, unlockAudio } from "@/app/_components/celebrations";
import { CelebrationScreen, type HighScore } from "@/app/_components/CelebrationScreen";
import { avatarSrc } from "@/lib/avatar";
import { ConfirmDialog } from "@/app/_components/Dialog";
import type { NextUp } from "@/lib/next-up";
import {
  clearHighScoresAction,
  setParentsPlayAction,
  setScoreNameAction,
  submitParentHighScoreAction,
} from "../_actions/high-scores";

// `nextUp` / `lastMilestone` are the kid's real ones, so the preview's
// "Next up" pill matches what they'd actually see.
type Kid = {
  id: string;
  name: string;
  avatar_emoji: string;
  nextUp: NextUp | null;
  lastMilestone: string | null;
};

const SAMPLE_ITEMS = [
  { id: "s1", name: "Make lunch", points: 5, isBonus: false },
  { id: "s2", name: "Practice piano", points: 5, isBonus: false },
  { id: "s3", name: "Helped with groceries", points: 15, isBonus: true },
];

const SAMPLE_TOTAL = SAMPLE_ITEMS.reduce((sum, i) => sum + i.points, 0);

// Parent Settings → Celebrations: preview every effect the kid view can
// play when points are approved, plus the full "points approved" screen.
export function CelebrationGallery({
  slug,
  kids,
  highScores,
  parentsPlay,
  scoreName,
}: {
  slug: string;
  kids: Kid[];
  highScores: Record<string, HighScore>;
  // "Parents can set high scores": when on, this parent's gallery games
  // count, under `scoreName` ("DAD").
  parentsPlay: boolean;
  scoreName: string;
}) {
  const [play, setPlay] = useState(parentsPlay);
  const [name, setName] = useState(scoreName);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const togglePlay = () => {
    const next = !play;
    setPlay(next);
    start(async () => {
      const res = await setParentsPlayAction(slug, next);
      if (!res.ok) setPlay(!next);
    });
  };
  const saveName = () =>
    start(async () => {
      const res = await setScoreNameAction(slug, name);
      setSaved(res.ok ? "Saved." : res.error ?? "Couldn't save.");
    });
  // Clearing a game's high score asks first, in a dialog.
  const [confirmClear, setConfirmClear] = useState<string | null>(null);
  const [clearing, startClear] = useTransition();
  const clearScore = (game: string) =>
    startClear(async () => {
      await clearHighScoresAction(slug, game);
      setConfirmClear(null);
    });
  const clearName = CELEBRATIONS.find((c) => c.id === confirmClear)?.name ?? "";
  const clearBest = confirmClear ? highScores[confirmClear] : undefined;
  const [kidId, setKidId] = useState(kids[0]?.id);
  // Which effect the preview screen should force ("" = random), and
  // whether it's the celebration or straight into its game.
  const [preview, setPreview] = useState<{ id: string; mode: "celebration" | "game" } | null>(null);
  // Links straight to one: …/parent/settings?play=pong opens its
  // celebration full screen, ?game=pong goes straight into the game.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const game = q.get("game");
    const play = q.get("play");
    if (game && CELEBRATIONS.some((c) => c.id === game && c.game?.kind === "score")) setPreview({ id: game, mode: "game" });
    else if (play && CELEBRATIONS.some((c) => c.id === play)) setPreview({ id: play, mode: "celebration" });
  }, []);

  const kid = kids.find((k) => k.id === kidId) ?? kids[0];
  const src = avatarSrc(kid?.avatar_emoji);

  return (
    <section>
      <ConfirmDialog
        open={confirmClear !== null}
        title={`Clear the ${clearName} high score?`}
        message={
          clearBest
            ? `🏆 ${clearBest.score} · ${clearBest.initials} will be wiped and the next game sets a new record. This can't be undone.`
            : undefined
        }
        confirmLabel="Clear high score"
        danger
        pending={clearing}
        onConfirm={() => confirmClear && clearScore(confirmClear)}
        onCancel={() => setConfirmClear(null)}
      />
      <p className="kid-body opacity-70">
        When points get approved, your kid sees one of these at random the next
        time they open Pointy Points.
      </p>

      {/* Parents in the high score race. */}
      <div className="mt-4 rounded-[24px] bg-kid-track p-4">
        <label className="flex items-center justify-between gap-3">
          <span>
            <span className="kid-body block font-medium">Parents can set high scores</span>
            <span className="mt-0.5 block text-[13px] leading-[18px] text-kid-text opacity-70">
              Play from here to set a record — the kids get a “can you beat it?” notification.
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={play}
            disabled={pending}
            onChange={togglePlay}
            className="size-6 shrink-0 accent-kid-strong"
          />
        </label>
        {play && (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="block">
              <span className="label">Your initials</span>
              <input
                value={name}
                maxLength={3}
                onChange={(e) => {
                  setName(e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase());
                  setSaved(null);
                }}
                placeholder="DAD"
                className="input w-24 bg-white text-center font-medium tracking-widest"
              />
            </label>
            <button type="button" onClick={saveName} disabled={pending || !name} className="kid-btn">
              Save
            </button>
            {saved && <span className="pb-3 text-[13px] text-kid-text opacity-70">{saved}</span>}
          </div>
        )}
      </div>

      {kids.length > 1 && (
        <label className="mt-4 block max-w-xs">
          <span className="label">Preview with</span>
          <select className="input" value={kidId} onChange={(e) => setKidId(e.target.value)}>
            {kids.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <ul className="mt-4 divide-y divide-kid-track">
        {CELEBRATIONS.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-3">
            <div className="flex-1 min-w-0">
              <p className="kid-body font-medium">{c.name}</p>
              <p className="mt-0.5 text-[13px] leading-[18px] text-kid-text opacity-70">{c.description}</p>
              {highScores[c.id] && highScores[c.id].score > 0 && (
                <p className="mt-1 text-[13px] font-medium tabular-nums text-kid-text">
                  🏆 High score: {highScores[c.id].score} · {highScores[c.id].initials}
                  <button
                    type="button"
                    onClick={() => setConfirmClear(c.id)}
                    className="ml-2 underline underline-offset-2 opacity-70"
                  >
                    Clear
                  </button>
                </p>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-center gap-1">
              {c.game?.kind === "score" ? (
                // A mini game: straight into the game, or its celebration.
                <button
                  type="button"
                  className="kid-btn px-4 py-2 text-[14px]"
                  onClick={() => {
                    unlockAudio();
                    setPreview({ id: c.id, mode: "game" });
                  }}
                >
                  Play
                </button>
              ) : (
                <button
                  type="button"
                  className="kid-btn px-4 py-2 text-[14px]"
                  onClick={() => {
                    unlockAudio();
                    void playCelebration({ avatarSrc: src, points: SAMPLE_TOTAL }, c.id);
                  }}
                >
                  Play
                </button>
              )}
              <button
                type="button"
                className="text-[13px] font-medium text-kid-text underline underline-offset-2 opacity-70"
                onClick={() => {
                  unlockAudio();
                  setPreview({ id: c.id, mode: "celebration" });
                }}
              >
                {c.game?.kind === "score" ? "Celebration" : "Full screen"}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-4">
        <button type="button" className="kid-btn-quiet" onClick={() => {
            unlockAudio();
            setPreview({ id: "", mode: "celebration" });
          }}>
          🎲 Surprise me (what {kid?.name ?? "your kid"} sees)
        </button>
      </div>

      {preview !== null && (
        <CelebrationScreen
          // Fresh screen (and effect pick) for every preview.
          key={`${preview.mode}:${preview.id}`}
          avatarSrc={src}
          total={SAMPLE_TOTAL}
          items={SAMPLE_ITEMS}
          milestonesUnlocked={kid?.lastMilestone ? [{ name: kid.lastMilestone }] : []}
          nextUp={kid?.nextUp ?? null}
          effectId={preview.id || undefined}
          mode={preview.mode}
          highScores={highScores}
          onSubmitHighScore={
            play
              ? async (game, score) => {
                  const res = await submitParentHighScoreAction(slug, game, score);
                  return res.ok ? { best: res.best, isNew: res.isNew } : null;
                }
              : undefined
          }
          onClose={() => setPreview(null)}
        />
      )}
    </section>
  );
}
