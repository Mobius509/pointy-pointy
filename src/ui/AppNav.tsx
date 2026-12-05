"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cx } from "./cx";

export type NavLink = { label: string; href: string; exact?: boolean };

// The web app's top bar: brand, section links, and anything on the right
// (family name, sign out, "Not Sam?"). On narrow screens the links fold into
// a menu. (iOS uses its own native navigation.)
export function AppNav({ links, label, home, aside }: { links: NavLink[]; label: string; home: string; aside?: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (l: NavLink) => (l.exact ? path === l.href : path === l.href || path.startsWith(`${l.href}/`));

  return (
    <header className="sticky top-0 z-20 border-b border-ds-line bg-ds-surface">
      <div className="mx-auto flex min-h-16 max-w-ds-content items-center gap-6 px-6">
        <Link href={home} className="text-ds-lg font-bold text-ds-text">
          Pointy Points
        </Link>
        {links.length > 0 && (
          <nav aria-label={label} className="hidden flex-1 md:block">
            <ul className="flex gap-1">
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={isActive(l) ? "page" : undefined}
                    className={cx(
                      "inline-flex min-h-ds-tap items-center rounded-ds-md px-3 text-ds-md",
                      isActive(l) ? "bg-ds-muted font-bold text-ds-text" : "font-medium text-ds-text-muted hover:text-ds-text",
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="ml-auto hidden items-center gap-3 md:flex">{aside}</div>
        {(links.length > 0 || aside) && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="app-menu"
            className="ml-auto min-h-ds-tap rounded-ds-md border border-ds-line px-4 text-ds-sm font-bold md:hidden"
          >
            {open ? "Close" : "Menu"}
          </button>
        )}
      </div>
      {open && (
        <div id="app-menu" className="border-t border-ds-line px-6 pb-4 md:hidden">
          <nav aria-label={label}>
            <ul className="flex flex-col py-2">
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(l) ? "page" : undefined}
                    className={cx("flex min-h-ds-tap items-center text-ds-md", isActive(l) ? "font-bold" : "font-medium text-ds-text-muted")}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {aside && <div className="flex flex-wrap items-center gap-3 border-t border-ds-line pt-3">{aside}</div>}
        </div>
      )}
    </header>
  );
}
