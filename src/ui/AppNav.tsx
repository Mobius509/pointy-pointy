"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cx } from "./cx";

export type NavLink = { label: string; href: string; exact?: boolean };

// The web app's floating top bar: brand, section links, and anything on the
// right (family name, sign out, "Not Sam?"). On phones the links fold into a
// hamburger menu. (iOS uses its own native navigation.)
export function AppNav({ links, label, home, aside }: { links: NavLink[]; label: string; home: string; aside?: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (l: NavLink) => (l.exact ? path === l.href : path === l.href || path.startsWith(`${l.href}/`));

  return (
    <header className="sticky top-0 z-20 px-4 pt-3 md:px-6 md:pt-4">
      <div className="mx-auto max-w-ds-content rounded-ds-xl bg-ds-surface shadow-ds-float">
        <div className="flex min-h-14 items-center gap-4 pl-5 pr-2">
          <Link href={home} className="text-ds-lg font-bold text-ds-text">
            Pointy Points
          </Link>
          {links.length > 0 && (
            <nav aria-label={label} className="hidden flex-1 justify-center md:flex">
              <ul className="flex gap-1">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={isActive(l) ? "page" : undefined}
                      className={cx(
                        "inline-flex min-h-10 items-center rounded-ds-pill px-4 text-ds-md",
                        isActive(l) ? "bg-ds-primary font-bold text-ds-on-primary" : "font-medium text-ds-text-muted hover:text-ds-text",
                      )}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className="ml-auto hidden items-center gap-2 md:flex">{aside}</div>
          {(links.length > 0 || aside) && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="app-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="ml-auto flex size-11 items-center justify-center rounded-ds-pill text-ds-text md:hidden"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          )}
        </div>
        {open && (
          <div id="app-menu" className="border-t border-ds-line px-5 pb-4 md:hidden">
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
      </div>
    </header>
  );
}
