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
        className="grid size-8 place-items-center rounded-full text-kid-text/60 hover:bg-kid-track hover:text-kid-text disabled:opacity-50"
      >
        ⋯
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-20 mt-1 min-w-[10rem] rounded-[20px] bg-white p-1.5 shadow-xl shadow-kid-text/10"
        >
          <button
            type="button"
            role="menuitem"
            onClick={onRemove}
            className="w-full rounded-full px-3 py-2 text-left text-[15px] font-medium text-rose-600 hover:bg-rose-50"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
