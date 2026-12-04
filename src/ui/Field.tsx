import { cx } from "./cx";

const input =
  "min-h-ds-tap w-full rounded-ds-md border-[1.5px] border-ds-line bg-ds-surface px-3 text-ds-md text-ds-text placeholder:text-ds-text-muted focus:outline focus:outline-2 focus:outline-ds-focus";

// A labelled text input (any <input> props pass through).
export function Field({ label, hint, className, ...props }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cx("flex flex-col gap-1.5 text-ds-sm font-medium text-ds-text", className)}>
      {label}
      <input {...props} className={input} />
      {hint && <span className="text-ds-xs font-normal text-ds-text-muted">{hint}</span>}
    </label>
  );
}

export function Select({ label, children, className, ...props }: { label: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={cx("flex flex-col gap-1.5 text-ds-sm font-medium text-ds-text", className)}>
      {label}
      <select {...props} className={input}>
        {children}
      </select>
    </label>
  );
}

export function Checkbox({ label, ...props }: { label: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex items-start gap-3 text-ds-sm text-ds-text">
      <input type="checkbox" {...props} className="mt-0.5 size-5 flex-none accent-[var(--ds-color-primary)]" />
      <span>{label}</span>
    </label>
  );
}
