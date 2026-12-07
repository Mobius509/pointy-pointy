"use client";

import { useState, useTransition } from "react";
import { Button, Notice } from "@/ui";
import { makeInvite, type ActionState } from "../actions";

// "Invite another parent": a code they type after signing up (good 7 days).
export function InviteCode() {
  const [state, setState] = useState<ActionState>();
  const [pending, start] = useTransition();
  const code = state?.code;
  return (
    <div className="flex flex-col items-start gap-3">
      {code && (
        <div>
          <span className="block font-mono text-ds-2xl font-bold tracking-[0.15em]" aria-label={code.code.split("").join(" ")}>
            {code.code}
          </span>
          <span className="text-ds-xs text-ds-text-muted">
            They sign up, then choose &ldquo;Join a family&rdquo; and type it. Works until {new Date(code.expiresAt).toLocaleDateString()}.
          </span>
        </div>
      )}
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => start(async () => setState(await makeInvite()))}>
        {pending ? "Making a code…" : code ? "New code" : "Invite another parent"}
      </Button>
    </div>
  );
}
