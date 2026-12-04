"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "./Button";

// A form's submit button: disabled, with a busy label, while it sends.
export function SubmitButton({
  children,
  busy = "One moment…",
  variant = "primary",
  size = "md",
  full,
  name,
  value,
}: {
  children: React.ReactNode;
  busy?: string;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  size?: "md" | "sm";
  full?: boolean;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonClass({ variant, size, full })}>
      {pending ? busy : children}
    </button>
  );
}
