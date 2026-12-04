"use client";

import { useActionState, useEffect, useState } from "react";
import { Field, Notice, SubmitButton } from "@/ui";
import { setUpFamily } from "../actions";

export function SetupForm({ hasFamily }: { hasFamily: boolean }) {
  const [state, action] = useActionState(setUpFamily, undefined);
  const [tz, setTz] = useState("UTC");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser knows its time zone; the server doesn't
  useEffect(() => setTz(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  return (
    <form action={action} className="flex flex-col gap-4">
      {!hasFamily && <Field label="Family name" name="family" placeholder="The Parkers" required />}
      <input type="hidden" name="timezone" value={tz} />
      {!hasFamily && <p className="-mt-2 text-ds-xs text-ds-text-muted">Time zone: {tz} (from this device)</p>}
      <h2 className="mt-2 text-ds-lg font-bold">{hasFamily ? "Your kid" : "Add your first kid"}</h2>
      <Field label="First name" name="kid" placeholder="Sam" required />
      <div className="flex flex-col gap-1.5 text-ds-sm font-medium">
        Avatar
        <div aria-hidden className="flex h-16 items-center justify-center rounded-ds-md bg-ds-muted text-ds-xs font-normal text-ds-text-muted">
          Avatar picker (with the designs)
        </div>
      </div>
      <Field label="Kid PIN (optional)" name="pin" inputMode="numeric" pattern="[0-9]{4}" placeholder="4 digits" hint="Keeps brothers and sisters out of each other's points on a shared device." />
      <p className="text-ds-xs text-ds-text-muted">A first name and an avatar is all we keep about a kid.</p>
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
      <SubmitButton full busy="Saving…">
        Next: set up their device
      </SubmitButton>
    </form>
  );
}
