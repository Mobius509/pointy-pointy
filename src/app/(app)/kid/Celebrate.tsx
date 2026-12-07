"use client";

import { useState } from "react";
import { CelebrationOverlay } from "@/celebrations/CelebrationOverlay";
import { celebrated } from "./actions";

// Plays the kid's celebration once, then marks it seen.
export function Celebrate(props: { kidName: string; celebration: string; points: number; items: { label: string; amount: number }[]; through: string }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <CelebrationOverlay
      name={props.kidName}
      celebration={props.celebration}
      points={props.points}
      items={props.items}
      onDone={() => {
        setOpen(false);
        void celebrated(props.through);
      }}
    />
  );
}
