"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/app/_components/Dialog";
import { deleteStreakAction } from "../_actions/streaks";

export function DeleteStreakButton({ slug, id, name }: { slug: string; id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="px-2 text-[14px] font-medium text-rose-600 underline underline-offset-4">
        Delete streak
      </button>
      <ConfirmDialog
        open={open}
        title={`Delete "${name}"?`}
        message="Rewards already earned stay, but this streak stops counting."
        confirmLabel="Delete streak"
        danger
        pending={pending}
        onConfirm={() =>
          start(async () => {
            await deleteStreakAction(slug, id);
            setOpen(false);
          })
        }
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
