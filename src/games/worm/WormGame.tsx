"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { newWorm, SIZE, speed, step, turn, type Cell, type Dir, type Worm } from "./engine";

// Worm, drawn on a canvas. Movement is eased between steps so the worm
// glides rather than jumps. Controls: swipe on the board, arrow keys/WASD,
// or the pad underneath. Colours come from the design tokens.

const KEYS: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

type Phase = "ready" | "countdown" | "playing" | "paused" | "over";

const token = (el: Element, name: string, fallback: string) => getComputedStyle(el).getPropertyValue(name).trim() || fallback;

export function WormGame({ onGameOver }: { onGameOver: (score: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const worm = useRef<Worm>(newWorm());
  const prev = useRef<Cell[]>([]);
  const acc = useRef(0);
  const phaseRef = useRef<Phase>("ready");
  const pops = useRef<{ x: number; y: number; t: number; golden: boolean }[]>([]);
  const [phase, setPhase] = useState<Phase>("ready");
  const [count, setCount] = useState(3);
  const [score, setScore] = useState(0);
  const reported = useRef(false);

  const go = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const press = useCallback((d: Dir) => {
    if (phaseRef.current === "playing") worm.current = turn(worm.current, d);
  }, []);

  // 3, 2, 1…
  const start = useCallback(() => {
    worm.current = newWorm();
    prev.current = worm.current.body;
    acc.current = 0;
    pops.current = [];
    reported.current = false;
    setScore(0);
    setCount(3);
    go("countdown");
  }, [go]);

  useEffect(() => {
    if (phase !== "countdown") return;
    const t = setTimeout(() => (count <= 1 ? go("playing") : setCount(count - 1)), 600);
    return () => clearTimeout(t);
  }, [phase, count, go]);

  // Keys.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
      if (d) {
        e.preventDefault();
        press(d);
      } else if (e.key === " " || e.key === "Escape") {
        if (phaseRef.current === "playing") go("paused");
        else if (phaseRef.current === "paused") go("playing");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, go]);

  // Pause when the tab or app goes to the background.
  useEffect(() => {
    const onHide = () => document.hidden && phaseRef.current === "playing" && go("paused");
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [go]);

  // Swipes on the board.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let from: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      from = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
      from = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      from = null;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [press]);

  // The loop: fixed-rate steps, drawn every frame with easing in between.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    const colors = {
      board: token(el, "--ds-color-surface-muted", "#eee"),
      grid: token(el, "--ds-color-line", "#ddd"),
      worm: token(el, "--ds-color-primary", "#222"),
      head: token(el, "--ds-color-text", "#000"),
      berry: token(el, "--ds-color-danger", "#d33"),
      golden: token(el, "--ds-color-warning", "#e9a400"),
      eye: token(el, "--ds-color-surface", "#fff"),
    };

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const w0 = worm.current;
      if (phaseRef.current === "playing" && w0.alive) {
        acc.current += dt * speed(w0.eaten);
        while (acc.current >= 1 && worm.current.alive) {
          acc.current -= 1;
          prev.current = worm.current.body;
          const r = step(worm.current);
          worm.current = r.worm;
          for (const ev of r.events) {
            if (ev === "ate" || ev === "ate-golden") {
              const h = r.worm.body[0];
              pops.current.push({ x: h.x, y: h.y, t: now, golden: ev === "ate-golden" });
              setScore(r.worm.score);
              navigator.vibrate?.(ev === "ate-golden" ? [20, 30, 20] : 12);
            }
            if (ev === "died") {
              navigator.vibrate?.(120);
              go("over");
            }
          }
        }
      }

      // Size to the element, crisp on retina.
      const px = el.clientWidth * devicePixelRatio;
      if (el.width !== px) {
        el.width = px;
        el.height = px;
      }
      const cell = el.width / SIZE;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.fillStyle = colors.board;
      ctx.fillRect(0, 0, el.width, el.height);
      ctx.fillStyle = colors.grid;
      for (let y = 0; y < SIZE; y++) for (let x = (y % 2); x < SIZE; x += 2) ctx.fillRect(x * cell, y * cell, cell, cell);

      const w = worm.current;
      const t = phaseRef.current === "playing" ? Math.min(1, acc.current) : 1;
      const ease = (a: number, b: number) => {
        // Moving across a wrap: snap rather than glide across the board.
        if (Math.abs(b - a) > 1) return b;
        return a + (b - a) * t;
      };

      // Berries (golden one pulses, and blinks as it's about to go).
      const dot = (c: Cell, color: string, scale: number) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc((c.x + 0.5) * cell, (c.y + 0.5) * cell, cell * 0.36 * scale, 0, Math.PI * 2);
        ctx.fill();
      };
      dot(w.berry, colors.berry, 1);
      if (w.golden && (w.golden.ttl > 10 || Math.floor(now / 120) % 2 === 0)) dot(w.golden, colors.golden, 1 + Math.sin(now / 140) * 0.12);

      // The worm: rounded segments, tail tapering, head on top.
      const n = w.body.length;
      for (let i = n - 1; i >= 0; i--) {
        const to = w.body[i];
        const from = prev.current[i] ?? prev.current[prev.current.length - 1] ?? to;
        const x = ease(from.x, to.x);
        const y = ease(from.y, to.y);
        const r = cell * (0.46 - (i / Math.max(n, 1)) * 0.14);
        ctx.fillStyle = i === 0 ? colors.head : colors.worm;
        ctx.beginPath();
        ctx.arc((x + 0.5) * cell, (y + 0.5) * cell, r, 0, Math.PI * 2);
        ctx.fill();
        if (i > 0) {
          // Fill the gap to the next segment so the body reads as one.
          const nb = w.body[i - 1];
          const nf = prev.current[i - 1] ?? nb;
          const nx = ease(nf.x, nb.x);
          const ny = ease(nf.y, nb.y);
          if (Math.abs(nx - x) <= 1 && Math.abs(ny - y) <= 1) {
            ctx.strokeStyle = colors.worm;
            ctx.lineWidth = r * 2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo((x + 0.5) * cell, (y + 0.5) * cell);
            ctx.lineTo((nx + 0.5) * cell, (ny + 0.5) * cell);
            ctx.stroke();
          }
        }
      }
      // Eyes, looking where it's going.
      const head = w.body[0];
      const hf = prev.current[0] ?? head;
      const hx = (ease(hf.x, head.x) + 0.5) * cell;
      const hy = (ease(hf.y, head.y) + 0.5) * cell;
      const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[w.dir];
      for (const side of [-1, 1]) {
        const ex = hx + look[0] * cell * 0.14 + look[1] * side * cell * 0.17;
        const ey = hy + look[1] * cell * 0.14 + look[0] * side * cell * 0.17;
        ctx.fillStyle = colors.eye;
        ctx.beginPath();
        ctx.arc(ex, ey, cell * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }

      // "+1" pops where a berry was eaten.
      pops.current = pops.current.filter((p) => now - p.t < 700);
      for (const p of pops.current) {
        const k = (now - p.t) / 700;
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = p.golden ? colors.golden : colors.head;
        ctx.font = `bold ${cell * 0.8}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(p.golden ? "+5" : "+1", (p.x + 0.5) * cell, (p.y + 0.2 - k) * cell);
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [go]);

  useEffect(() => {
    if (phase === "over" && !reported.current) {
      reported.current = true;
      onGameOver(worm.current.score);
    }
  }, [phase, onGameOver]);

  const pad = (d: Dir, label: string, cls: string) => (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        press(d);
      }}
      className={`flex size-16 items-center justify-center rounded-ds-lg bg-ds-muted text-ds-2xl font-bold active:bg-ds-line ${cls}`}
    >
      {{ up: "↑", down: "↓", left: "←", right: "→" }[d]}
    </button>
  );

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,560px)] flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between">
        <p className="text-ds-xl font-bold tabular-nums" aria-live="polite">
          Score {score}
        </p>
        {(phase === "playing" || phase === "paused") && (
          <button
            type="button"
            onClick={() => go(phase === "playing" ? "paused" : "playing")}
            className="min-h-ds-tap rounded-ds-md px-3 text-ds-sm font-bold"
          >
            {phase === "playing" ? "Pause" : "Resume"}
          </button>
        )}
      </div>
      <div className="relative w-full">
        <canvas
          ref={canvas}
          className="aspect-square w-full touch-none select-none rounded-ds-lg"
          role="img"
          aria-label={`Worm game board. Score ${score}.`}
        />
        {phase !== "playing" && phase !== "over" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-ds-lg" style={{ background: "color-mix(in srgb, var(--ds-color-surface) 85%, transparent)" }}>
            {phase === "ready" && (
              <>
                <p className="max-w-xs text-center text-ds-md">Swipe, use the arrows, or the pad. Eat berries, don&apos;t bite your tail. Gold berries are worth 5!</p>
                <button type="button" onClick={start} className="min-h-ds-tap rounded-ds-md bg-ds-primary px-8 text-ds-lg font-bold text-ds-on-primary">
                  Start
                </button>
              </>
            )}
            {phase === "countdown" && <p className="text-[96px] font-bold tabular-nums">{count}</p>}
            {phase === "paused" && (
              <button type="button" onClick={() => go("playing")} className="min-h-ds-tap rounded-ds-md bg-ds-primary px-8 text-ds-lg font-bold text-ds-on-primary">
                Resume
              </button>
            )}
          </div>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 md:hidden" aria-label="Direction pad">
        {pad("up", "Up", "col-start-2")}
        {pad("left", "Left", "col-start-1 row-start-2")}
        {pad("down", "Down", "col-start-2 row-start-2")}
        {pad("right", "Right", "col-start-3 row-start-2")}
      </div>
    </div>
  );
}
