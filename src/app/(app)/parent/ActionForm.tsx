"use client";

import { useActionState } from "react";
import { Notice } from "@/ui";
import type { ActionState } from "./actions";

// A small form that runs a server action and shows its error, if any.
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, run] = useActionState(action, undefined);
  return (
    <form action={run} className={className}>
      {children}
      {state?.error && <Notice tone="danger" className="mt-2 w-full">{state.error}</Notice>}
    </form>
  );
}
