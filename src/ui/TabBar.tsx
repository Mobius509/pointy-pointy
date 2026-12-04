"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./cx";

export type Tab = { label: string; href: string; exact?: boolean };

// The bottom tab bar (parent and kid apps). Icons come with the designs.
export function TabBar({ tabs, label }: { tabs: Tab[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-20 border-t border-ds-line bg-ds-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-ds-content">
        {tabs.map((t) => {
          const active = t.exact ? path === t.href : path === t.href || path.startsWith(`${t.href}/`);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex min-h-[56px] flex-col items-center justify-center gap-1 text-ds-xs",
                  active ? "font-bold text-ds-text" : "font-medium text-ds-text-muted",
                )}
              >
                <span aria-hidden className={cx("size-6 rounded-ds-sm", active ? "bg-ds-primary" : "bg-ds-line")} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
