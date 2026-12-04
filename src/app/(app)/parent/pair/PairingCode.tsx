"use client";

import { useState, useTransition } from "react";
import { Button, Card, Notice } from "@/ui";
import { makePairingCode, type ActionState } from "../actions";

export function PairingCode() {
  const [state, setState] = useState<ActionState>();
  const [pending, start] = useTransition();
  const make = () => start(async () => setState(await makePairingCode()));
  const code = state?.code;
  return (
    <Card className="flex flex-col items-center gap-3 text-center">
      <div aria-hidden className="flex size-44 items-center justify-center rounded-ds-md bg-ds-muted text-ds-xs text-ds-text-muted">
        QR code
      </div>
      {code ? (
        <>
          <span className="text-ds-xs font-bold uppercase tracking-wider text-ds-text-muted">Type this code</span>
          <span className="font-mono text-ds-3xl font-bold tracking-[0.2em]" aria-label={code.code.split("").join(" ")}>
            {code.code.slice(0, 4)} {code.code.slice(4)}
          </span>
          <span className="text-ds-sm text-ds-text-muted">
            Works until {new Date(code.expiresAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
          </span>
        </>
      ) : null}
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
      <Button onClick={make} disabled={pending} variant={code ? "secondary" : "primary"}>
        {pending ? "Making a code…" : code ? "New code" : "Show a pairing code"}
      </Button>
    </Card>
  );
}
