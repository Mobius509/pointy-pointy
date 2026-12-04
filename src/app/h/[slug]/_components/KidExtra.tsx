"use client";

import { useState, useTransition } from "react";
import type { V2Completion } from "@/lib/v2/data";
import { cancelKidProposalAction, submitKidProposalAction } from "../_actions/kid-completions";

// The kid app 2.0's "Did something extra?": tell a parent what you did and
// they decide the points; what's still waiting is listed underneath. The
// 1.0 page keeps its own (V2KidProposal). `readOnly`: a parent's "Kid view".
export function KidExtra({
  slug,
  pendingProposals,
  readOnly = false,
}: {
  slug: string;
  pendingProposals: V2Completion[];
  readOnly?: boolean;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || readOnly) return;
    setError(null);
    setSent(trimmed);
    setName("");
    startTransition(async () => {
      const res = await submitKidProposalAction(slug, trimmed);
      if (!res.ok) {
        setError(res.error);
        setSent(null);
      }
    });
  };

  const onCancel = (id: string) => {
    if (readOnly) return;
    setError(null);
    startTransition(async () => {
      const res = await cancelKidProposalAction(slug, id);
      if (!res.ok) setError(res.error);
    });
  };

  return (
    <section className="kid-card">
      <h2 className="kid-title">Did something extra?</h2>
      <p className="kid-body mt-1 opacity-80">Tell a parent what you did — they&apos;ll decide how many points it&apos;s worth.</p>
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <textarea
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          rows={2}
          placeholder="What was it?"
          aria-label="What did you do?"
          disabled={pending || readOnly}
          className="w-full resize-none rounded-[22px] bg-kid-page px-4 py-3 text-[16px] text-kid-text placeholder:text-kid-text/50 focus:outline-none focus:ring-2 focus:ring-kid-strong"
        />
        <button type="submit" disabled={pending || readOnly || !name.trim()} className="kid-btn w-full">
          {pending ? "Sending…" : "Send to Parents"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-[14px] text-rose-600">
          {error}
        </p>
      )}
      {sent && !error && <p className="kid-body mt-3">⏳ Sent “{sent}” for a parent to look at.</p>}

      {pendingProposals.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[15px] font-medium text-kid-text opacity-70">Waiting on a parent</h3>
          <ul className="mt-2 space-y-2">
            {pendingProposals.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-[20px] bg-amber-50 px-4 py-3">
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-amber-800">⏳ {p.task_name_snapshot}</span>
                <button
                  type="button"
                  onClick={() => onCancel(p.id)}
                  disabled={readOnly}
                  className="text-[14px] font-medium text-rose-600 underline underline-offset-4"
                >
                  Cancel
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
