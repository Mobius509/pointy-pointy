/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AVATAR_IDS, avatarId, type AvatarId } from "@/lib/avatar";

// Horizontal scrollable grid of selectable avatars. Mirrors the modal in
// the design — selected tile has an indigo checkmark badge, others have an
// empty pill placeholder.
//
// Controlled component: caller owns the value. We expose the current value
// as a hidden `<input name>` so the picker drops into a plain server-action
// form without extra wiring.
export function AvatarPicker({
  name = "avatar_emoji",
  defaultValue,
  onChange,
  bleed = false,
}: {
  name?: string;
  defaultValue?: string | null;
  onChange?: (avatar: AvatarId) => void;
  // When true, the picker reaches out over its card's 24px padding so the
  // tiles run to the card's edges (kid settings). Default off so the picker
  // stays self-contained in normal form layouts.
  bleed?: boolean;
}) {
  const [selected, setSelected] = useState<AvatarId>(avatarId(defaultValue));
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Render the currently-selected avatar first, then the rest in their
  // original order. Memoized so picking the same avatar doesn't churn.
  const orderedIds = useMemo(() => {
    return [selected, ...AVATAR_IDS.filter((id) => id !== selected)];
  }, [selected]);

  // After the order changes (i.e. a new avatar was picked), snap the
  // scroll container back to the start so the now-first tile is visible.
  useEffect(() => {
    scrollRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [selected]);

  const pick = (id: AvatarId) => {
    setSelected(id);
    onChange?.(id);
  };

  // The edges fade where there's more to see: on the right while there's
  // more to scroll to, and on the left once it's been scrolled.
  const [fade, setFade] = useState({ left: false, right: true });
  const updateFade = () => {
    const el = scrollRef.current;
    if (!el) return;
    setFade({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
  };
  useEffect(() => {
    updateFade();
    window.addEventListener("resize", updateFade);
    return () => window.removeEventListener("resize", updateFade);
  }, []);
  const FADE = 40; // px
  const mask = `linear-gradient(to right, ${fade.left ? "transparent" : "#000"} 0, #000 ${FADE}px, #000 calc(100% - ${FADE}px), ${
    fade.right ? "transparent" : "#000"
  } 100%)`;

  // `min-w-0` + `max-w-full` on the outer wrapper are critical: without
  // them CSS grid/flex parents would let the picker's intrinsic content
  // width (~5500px of tiles) drive their own size, blowing out the page
  // layout horizontally. In bleed mode the wrapper itself reaches out over
  // the card's padding (24px, the kid card's), so the tiles run to the
  // card's edges and the first one isn't cut off.
  return (
    <div className={`min-w-0 overflow-hidden ${bleed ? "-mx-6" : "max-w-full"}`}>
      <input type="hidden" name={name} value={selected} />
      {/* px gives the first/last tile room (and its ring); pt/pb give the
          ring and the scrollbar vertical room. */}
      <div
        ref={scrollRef}
        onScroll={updateFade}
        className="overflow-x-auto"
        style={{ WebkitMaskImage: mask, maskImage: mask }}
      >
        <div className={`flex w-max gap-3 sm:gap-4 pt-2 pb-4 ${bleed ? "px-6" : "px-1"}`}>
          {orderedIds.map((id) => {
            const isSelected = id === selected;
            return (
              <button
                key={id}
                type="button"
                onClick={() => pick(id)}
                aria-pressed={isSelected}
                aria-label={`Choose ${id} avatar`}
                className={`relative flex-shrink-0 rounded-[24px] bg-pp-soft transition active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-pp-primary ${
                  isSelected
                    ? "ring-2 ring-pp-primary"
                    : "ring-1 ring-pp-line hover:ring-pp-line"
                }`}
                style={{ width: 160, height: 160 }}
              >
                <img
                  src={`/avatars/${id}.png`}
                  alt=""
                  aria-hidden
                  className="absolute inset-0 w-full h-full object-contain p-3"
                />
                <span
                  aria-hidden
                  className={`absolute top-2.5 right-2.5 inline-flex items-center justify-center size-7 rounded-full ${
                    isSelected
                      ? "bg-pp-primary text-white"
                      : "bg-white ring-1 ring-pp-line"
                  }`}
                >
                  {isSelected && (
                    <svg viewBox="0 0 20 20" fill="none" className="size-4">
                      <path
                        d="M5 10l3 3 7-7"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
