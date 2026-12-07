import { describe, expect, it } from "vitest";
import { GOLDEN_POINTS, newWorm, SIZE, step, turn, type Worm } from "./engine";

const fixed = (n = 0) => () => n;
const at = (w: Worm, patch: Partial<Worm>): Worm => ({ ...w, ...patch });

describe("worm", () => {
  it("starts in the middle heading right, three long", () => {
    const w = newWorm(fixed());
    expect(w.body).toHaveLength(3);
    expect(w.dir).toBe("right");
    expect(w.alive).toBe(true);
  });

  it("moves one cell a step and wraps at the edge", () => {
    let w = at(newWorm(fixed()), { body: [{ x: SIZE - 1, y: 0 }, { x: SIZE - 2, y: 0 }, { x: SIZE - 3, y: 0 }] });
    w = at(w, { berry: { x: 5, y: 5, golden: false, ttl: 0 } });
    w = step(w).worm;
    expect(w.body[0]).toEqual({ x: 0, y: 0 });
    expect(w.body).toHaveLength(3);
  });

  it("ignores turning straight back, and queues two quick turns", () => {
    let w = newWorm(fixed());
    w = turn(w, "left");
    expect(w.queue).toEqual([]);
    w = turn(turn(w, "up"), "left");
    expect(w.queue).toEqual(["up", "left"]);
    w = step(w).worm;
    expect(w.dir).toBe("up");
    w = step(w).worm;
    expect(w.dir).toBe("left");
  });

  it("eats a berry: a point, and it grows by one", () => {
    let w = newWorm(fixed());
    const head = w.body[0];
    w = at(w, { berry: { x: head.x + 1, y: head.y, golden: false, ttl: 0 } });
    const r = step(w, fixed(0.5));
    expect(r.events).toContain("ate");
    expect(r.worm.score).toBe(1);
    w = step(r.worm, fixed(0.5)).worm;
    expect(w.body).toHaveLength(4);
  });

  it("a golden berry shows up after every fifth, is worth more, and fades", () => {
    let w = at(newWorm(fixed()), { eaten: 4 });
    const head = w.body[0];
    w = at(w, { berry: { x: head.x + 1, y: head.y, golden: false, ttl: 0 } });
    const r = step(w, fixed(0.1));
    expect(r.events).toEqual(["ate", "golden-appeared"]);
    const g = r.worm.golden!;
    expect(g.golden).toBe(true);

    const eat = step(at(r.worm, { golden: { ...g, x: wrapX(r.worm.body[0].x + 1), y: r.worm.body[0].y } }));
    expect(eat.events).toContain("ate-golden");
    expect(eat.worm.score).toBe(1 + GOLDEN_POINTS);

    const fade = step(at(r.worm, { golden: { ...g, x: 0, y: 0, ttl: 1 }, berry: { x: 1, y: 1, golden: false, ttl: 0 } }));
    expect(fade.events).toContain("golden-gone");
    expect(fade.worm.golden).toBeNull();
  });

  it("biting its own body ends the game", () => {
    // A 5-long worm curled so turning down runs into itself.
    let w = at(newWorm(fixed()), {
      body: [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 4, y: 6 },
        { x: 5, y: 6 },
        { x: 6, y: 6 },
      ],
      dir: "right",
    });
    w = turn(w, "down");
    const r = step(w);
    expect(r.events).toEqual(["died"]);
    expect(r.worm.alive).toBe(false);
  });

  it("can follow its own tail (the tail moves away)", () => {
    const w = at(newWorm(fixed()), {
      body: [
        { x: 5, y: 5 },
        { x: 5, y: 6 },
        { x: 6, y: 6 },
        { x: 6, y: 5 },
      ],
      dir: "up",
      queue: ["right"],
      berry: { x: 0, y: 0, golden: false, ttl: 0 },
    });
    expect(step(w).worm.alive).toBe(true);
  });
});

const wrapX = (x: number) => (x + SIZE) % SIZE;
