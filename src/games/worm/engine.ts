// Worm — the game's rules, with no drawing or timers, so they're easy to
// test and to mirror in Swift. The board wraps at the edges (kind to small
// thumbs); biting your own tail ends the game.

export const SIZE = 18; // cells per side
export type Cell = { x: number; y: number };
export type Dir = "up" | "down" | "left" | "right";
export type Berry = Cell & { golden: boolean; ttl: number }; // ttl: steps left (golden only)

export type Worm = {
  body: Cell[]; // head first
  dir: Dir;
  queue: Dir[]; // turns pressed but not taken yet (up to 2, so quick double-turns work)
  grow: number; // segments still to add
  berry: Berry;
  golden: Berry | null;
  score: number;
  eaten: number;
  alive: boolean;
};

export type StepEvent = "ate" | "ate-golden" | "golden-appeared" | "golden-gone" | "died";

const DELTA: Record<Dir, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
const wrap = (n: number) => (n + SIZE) % SIZE;

export const GOLDEN_POINTS = 5;
export const GOLDEN_STEPS = 40;
const GOLDEN_EVERY = 5; // a golden berry after every 5th berry

// Steps per second: starts gentle and speeds up with each berry.
export const speed = (eaten: number) => Math.min(13, 6 + eaten * 0.3);

function freeCell(occupied: Cell[], random: () => number): Cell {
  const free: Cell[] = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (!occupied.some((c) => c.x === x && c.y === y)) free.push({ x, y });
  return free[Math.floor(random() * free.length)] ?? { x: 0, y: 0 };
}

export function newWorm(random: () => number = Math.random): Worm {
  const mid = Math.floor(SIZE / 2);
  const body = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  return { body, dir: "right", queue: [], grow: 0, berry: { ...freeCell(body, random), golden: false, ttl: 0 }, golden: null, score: 0, eaten: 0, alive: true };
}

// A turn from the player. Reversing straight into yourself is ignored, as
// is pressing the way you're already going.
export function turn(w: Worm, dir: Dir): Worm {
  const last = w.queue[w.queue.length - 1] ?? w.dir;
  if (dir === last || dir === OPPOSITE[last] || w.queue.length >= 2) return w;
  return { ...w, queue: [...w.queue, dir] };
}

export function step(w: Worm, random: () => number = Math.random): { worm: Worm; events: StepEvent[] } {
  if (!w.alive) return { worm: w, events: [] };
  const events: StepEvent[] = [];
  const [next, ...queue] = w.queue;
  const dir = next ?? w.dir;
  const head = { x: wrap(w.body[0].x + DELTA[dir].x), y: wrap(w.body[0].y + DELTA[dir].y) };

  // The tail moves out of the way this step unless the worm is growing.
  const keep = w.grow > 0 ? w.body : w.body.slice(0, -1);
  if (keep.some((c) => same(c, head))) return { worm: { ...w, dir, queue, alive: false }, events: ["died"] };

  const body = [head, ...keep];
  let grow = Math.max(0, w.grow - 1);
  let { berry, golden, score, eaten } = w;

  if (same(head, berry)) {
    score += 1;
    eaten += 1;
    grow += 1;
    events.push("ate");
    berry = { ...freeCell([...body, ...(golden ? [golden] : [])], random), golden: false, ttl: 0 };
    if (eaten % GOLDEN_EVERY === 0 && !golden) {
      golden = { ...freeCell([...body, berry], random), golden: true, ttl: GOLDEN_STEPS };
      events.push("golden-appeared");
    }
  } else if (golden && same(head, golden)) {
    score += GOLDEN_POINTS;
    grow += 2;
    golden = null;
    events.push("ate-golden");
  }
  if (golden && events[events.length - 1] !== "golden-appeared") {
    golden = golden.ttl <= 1 ? null : { ...golden, ttl: golden.ttl - 1 };
    if (!golden) events.push("golden-gone");
  }
  return { worm: { body, dir, queue, grow, berry, golden, score, eaten, alive: true }, events };
}
