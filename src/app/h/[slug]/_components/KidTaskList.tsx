"use client";

import { useState, useTransition } from "react";
import { frequencyLabel, type Frequency } from "@/lib/time";
import {
  cancelPendingTaskForTodayAction,
  completeTaskForTodayAction,
  recallApprovedTaskAction,
} from "../_actions/kid-completions";
import { CheckIcon } from "./KidIcons";

type ItemState = "open" | "pending" | "approved";

type Item = {
  id: string;
  name: string;
  description: string | null;
  points: number;
  frequency: Frequency;
  state: ItemState;
};

// The kid app 2.0's Tasks tab: a card per task — its name and what to do
// across the top, then how often and the points, and the button: Done →
// waiting for a parent (tap to take it back) → Approved (with Recall).
// A task that's part of a streak is marked 🔥 (with the streak's name) and
// outlined, so it's obvious which ones keep the streak going.
// The 1.0 page keeps its own list (V2DailyChecklist). `readOnly`: a
// parent's "Kid view" (the buttons don't do anything).
export function KidTaskList({
  slug,
  items,
  streakOf = {},
  readOnly = false,
}: {
  slug: string;
  items: Item[];
  streakOf?: Record<string, string>; // task id → the streak it's part of
  readOnly?: boolean;
}) {
  const [state, setState] = useState<Record<string, ItemState>>(() =>
    Object.fromEntries(items.map((i) => [i.id, i.state])),
  );
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Optimistic: show the new state at once, put it back if the server says no.
  const change = (item: Item, to: ItemState, from: ItemState, run: () => Promise<{ ok: boolean; error?: string }>) => {
    if (readOnly) return;
    setError(null);
    setState((s) => ({ ...s, [item.id]: to }));
    startTransition(async () => {
      const res = await run();
      if (!res.ok) {
        setState((s) => ({ ...s, [item.id]: from }));
        setError(res.error ?? "That didn't work — try again.");
      }
    });
  };

  if (items.length === 0)
    return (
      <section className="kid-card">
        <p className="kid-body">No tasks yet — ask a parent to add some!</p>
      </section>
    );

  const done = items.filter((i) => state[i.id] !== "open").length;

  return (
    <div className="space-y-2.5">
      <p className="px-1 text-[15px] font-medium text-kid-text">
        {done === items.length ? "All done — nice work! 🎉" : `${done} of ${items.length} done`}
      </p>
      {error && (
        <p role="alert" className="rounded-[20px] bg-rose-50 px-4 py-3 text-[14px] text-rose-700">
          {error}
        </p>
      )}
      <ul className="space-y-2.5">
        {items.map((item) => {
          const s = state[item.id];
          return (
            <li
              key={item.id}
              className={`kid-card space-y-4 transition ${s === "approved" ? "opacity-80" : ""} ${
                streakOf[item.id] ? "ring-2 ring-inset ring-orange-300" : ""
              }`}
            >
              <div>
                <h2 className="text-[21px] font-medium leading-[26px] text-kid-text">{item.name}</h2>
                {item.description && <p className="kid-body mt-1 opacity-80">{item.description}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {streakOf[item.id] && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-[13px] font-medium text-orange-700">
                      🔥 {streakOf[item.id]}
                    </span>
                  )}
                  <span className="kid-chip">{frequencyLabel(item.frequency)}</span>
                  <span className="kid-chip tabular-nums">+{item.points}</span>
                </div>
                <div className="flex items-center gap-2">
                  {s === "open" && (
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => change(item, "pending", "open", () => completeTaskForTodayAction(slug, item.id))}
                      className="kid-btn"
                    >
                      <CheckIcon className="size-5" />
                      Done
                    </button>
                  )}
                  {s === "pending" && (
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => change(item, "open", "pending", () => cancelPendingTaskForTodayAction(slug, item.id))}
                      aria-label="Waiting for a parent — tap to take it back"
                      className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-5 py-2.5 text-[16px] font-medium text-amber-800 transition active:scale-[0.98]"
                    >
                      ⏳ Waiting for OK
                    </button>
                  )}
                  {s === "approved" && (
                    <>
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => change(item, "open", "approved", () => recallApprovedTaskAction(slug, item.id))}
                        className="rounded-full px-3 py-2.5 text-[15px] font-medium text-kid-text underline underline-offset-4 opacity-70"
                      >
                        Recall
                      </button>
                      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-5 py-2.5 text-[16px] font-medium text-emerald-800">
                        ✓ Approved!
                      </span>
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
