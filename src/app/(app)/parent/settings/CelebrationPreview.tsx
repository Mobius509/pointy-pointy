"use client";

import { useState } from "react";
import { Button } from "@/ui";
import { CelebrationOverlay } from "@/celebrations/CelebrationOverlay";

// Play a celebration here to see what the kids see (nothing is marked).
export function CelebrationPreview({ id, kidName }: { id: string; kidName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Preview
      </Button>
      {open && (
        <CelebrationOverlay
          name={kidName}
          celebration={id}
          points={25}
          items={[
            { label: "Make bed", amount: 5 },
            { label: "Homework", amount: 20 },
          ]}
          onDone={() => setOpen(false)}
        />
      )}
    </>
  );
}
