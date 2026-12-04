"use client";

import { useActionState } from "react";
import { Checkbox, Field, Notice, SubmitButton } from "@/ui";
import { signUp } from "../actions";

export function SignUpForm() {
  const [state, action] = useActionState(signUp, undefined);
  if (state?.sent)
    return (
      <Notice tone="success">
        Check {state.sent} for a link to confirm your address. It brings you back here to set up your family.
      </Notice>
    );
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-ds-sm text-ds-text-muted">For parents and guardians. Kids never make an account.</p>
      <Field label="Your name" name="name" autoComplete="given-name" required />
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters" />
      <div className="rounded-ds-md bg-ds-muted p-4">
        <Checkbox
          name="consent"
          required
          label="I'm the parent or guardian of the kids I'll add, I'm 18 or over, and I agree to the Terms and Privacy Policy — including that we keep only a kid's first name and avatar."
        />
      </div>
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
      <SubmitButton full busy="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  );
}
