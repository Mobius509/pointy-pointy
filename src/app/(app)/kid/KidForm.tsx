"use client";

import { useActionState } from "react";
import { Notice } from "@/ui";
import type { KidState } from "./actions";

export function KidForm({
  action,
  children,
  className,
}: {
  action: (s: KidState, f: FormData) => Promise<KidState>;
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
