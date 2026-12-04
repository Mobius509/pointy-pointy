"use client";

import { useActionState } from "react";
import { Button, Field, Notice, SubmitButton } from "@/ui";
import { signIn } from "../actions";

export function SignInForm() {
  const [state, action] = useActionState(signIn, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
      <SubmitButton full busy="Signing in…">
        Sign in
      </SubmitButton>
      <Button href="/account/sign-up" variant="quiet">
        New here? Create a family account
      </Button>
    </form>
  );
}
