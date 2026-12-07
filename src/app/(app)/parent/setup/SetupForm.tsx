"use client";

import { useActionState, useEffect, useState } from "react";
import { Checkbox, Field, Notice, SubmitButton } from "@/ui";
import { setUpFamily } from "../actions";

// askTerms: a first Google / Apple sign-in hasn't given the consent the email
// sign-up form asks for, so it's asked here (create_household needs it).
export function SetupForm({ hasFamily, askTerms }: { hasFamily: boolean; askTerms: boolean }) {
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
      {askTerms && (
        <div className="rounded-ds-md bg-ds-muted p-4">
          <Checkbox
            name="consent"
            required
            label="I'm the parent or guardian of the kids I'll add, I'm 18 or over, and I agree to the Terms and Privacy Policy — including that we keep only a kid's first name and avatar."
          />
        </div>
      )}
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
      <SubmitButton full busy="Saving…">
        Next: set up their device
      </SubmitButton>
    </form>
  );
}
