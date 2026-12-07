"use client";

import { useState, useTransition } from "react";
import { Button } from "@/ui";
import { sendTestReminder } from "../../push-actions";

export function TestReminder({ kidId }: { kidId: string }) {
  const [msg, setMsg] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <span className="flex items-center gap-2">
      {msg && <span className="text-ds-xs text-ds-text-muted">{msg}</span>}
      <Button
        size="sm"
        variant="quiet"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await sendTestReminder(kidId);
            setMsg("error" in r ? r.error : r.delivered ? `Sent to ${r.delivered} device${r.delivered === 1 ? "" : "s"}` : "No devices have it turned on yet");
          })
        }
      >
        {pending ? "Sending…" : "Send a test"}
      </Button>
    </span>
  );
}
