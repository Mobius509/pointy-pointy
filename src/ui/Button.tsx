import Link from "next/link";
import { cx } from "./cx";

type Variant = "primary" | "secondary" | "quiet" | "danger";
type Common = { variant?: Variant; size?: "md" | "sm"; full?: boolean; className?: string; children: React.ReactNode };

const styles: Record<Variant, string> = {
  primary: "bg-ds-primary text-ds-on-primary hover:opacity-90",
  secondary: "bg-ds-surface text-ds-text border-[1.5px] border-ds-line hover:bg-ds-muted",
  quiet: "text-ds-text underline underline-offset-4 hover:opacity-80",
  danger: "bg-ds-danger-soft text-ds-danger hover:opacity-90",
};

export function buttonClass({ variant = "primary", size = "md", full, className }: Omit<Common, "children">) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-ds-md font-bold transition active:scale-[0.98]",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-focus",
    "disabled:opacity-50 disabled:pointer-events-none",
    size === "md" ? "min-h-ds-tap px-5 text-ds-md" : "min-h-[36px] px-3 text-ds-sm",
    variant === "quiet" && "px-2",
    full && "w-full",
    styles[variant],
    className,
  );
}

// A button, or a link that looks like one (pass href).
export function Button(
  props: Common &
    ({ href: string } | ({ href?: undefined } & React.ButtonHTMLAttributes<HTMLButtonElement>)),
) {
  const { variant, size, full, className, children, ...rest } = props;
  const cls = buttonClass({ variant, size, full, className });
  if ("href" in rest && rest.href !== undefined) {
    return (
      <Link href={rest.href} className={cls}>
        {children}
      </Link>
    );
  }
  const { href: _h, ...btn } = rest as React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
  return (
    <button type="button" {...btn} className={cls}>
      {children}
    </button>
  );
}
