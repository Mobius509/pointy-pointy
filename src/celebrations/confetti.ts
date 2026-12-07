import confetti from "canvas-confetti";

// Confetti shower: cannons from both sides, then confetti raining from the
// top for a few seconds. Colours come from the design tokens (plus a few
// party colours until the designs set them). Resolves when the last pieces
// have mostly fallen.
const PARTY = ["#ff5d5d", "#ffb020", "#2fbf71", "#3b82f6", "#a855f7"];

function tokenColors(): string[] {
  const css = getComputedStyle(document.documentElement);
  const tokens = ["--ds-color-primary", "--ds-color-warning", "--ds-color-success"].map((t) => css.getPropertyValue(t).trim()).filter((c) => c.startsWith("#"));
  return [...tokens, ...PARTY];
}

export async function playConfetti(): Promise<void> {
  const base = { colors: tokenColors(), zIndex: 60, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 90, angle: 60, spread: 70, startVelocity: 60, origin: { x: 0, y: 0.75 } });
  confetti({ ...base, particleCount: 90, angle: 120, spread: 70, startVelocity: 60, origin: { x: 1, y: 0.75 } });
  const end = Date.now() + 3000;
  await new Promise<void>((resolve) => {
    (function frame() {
      confetti({ ...base, particleCount: 4, startVelocity: 0, gravity: 0.6, ticks: 400, drift: Math.random() - 0.5, origin: { x: Math.random(), y: -0.05 } });
      if (Date.now() < end) requestAnimationFrame(frame);
      else resolve();
    })();
  });
}

export const stopConfetti = () => confetti.reset();
