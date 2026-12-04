"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { deleteCompletionAction } from "../_actions/approvals";
import { ConfirmDialog } from "@/app/_components/Dialog";

// Row-level ⋯ menu on Previously Approved entries. Currently just exposes
// Remove (subtracts the points and pulls the row out of history). Mirrors
// the v1 ActivityRowMenu.
export function ApprovedRowMenu({
  slug,
  id,
  label,
}: {
  slug: string;
  id: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onRemove = () => {
    setOpen(false);
    setConfirming(true);
  };
  const remove = () =>
    start(async () => {
      const fd = new FormData();
      fd.set("slug", slug);
      fd.set("id", id);
      await deleteCompletionAction(fd);
      setConfirming(false);
    });

  return (
    <div ref={ref} className="relative">
      <ConfirmDialog
        open={confirming}
        title={`Remove "${label}"?`}
        message="It comes out of the history and its points are subtracted."
        confirmLabel="Remove"
        danger
        pending={pending}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Row actions"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={pending}
        className="size-7 grid place-items-center rounded-full text-pp-primary/50 hover:bg-pp-soft hover:text-pp-primary/90 disabled:opacity-50"
      >
        ⋯
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 z-20 min-w-[10rem] rounded-xl bg-white ring-1 ring-pp-line shadow-md p-1"
        >
          <button
            type="button"
            role="menuitem"
            onClick={onRemove}
            className="w-full text-left text-sm rounded-lg px-3 py-2 text-rose-600 hover:bg-rose-50"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
