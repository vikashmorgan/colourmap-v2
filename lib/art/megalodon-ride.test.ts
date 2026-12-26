import { describe, expect, it } from 'vitest';
import {
  aheadOf,
  BREAKS,
  DASH,
  DRIFT,
  lunge,
  meets,
  newSharkRide,
  type Pirate,
  REACH,
  SEA,
  type SharkEvent,
  type SharkPad,
  type SharkRide,
  STILL,
  sharkCue,
  stepSharkRide,
  takeSharkEvents,
  type V3,
} from './megalodon-ride';

const seeded = (seed = 11) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
/** A ride with nothing in it, so each test puts in what it needs. */
const empty = (): SharkRide => {
  const r = newSharkRide(seeded());
  r.rocks = [];
  r.wait = 1e9;
  return r;
};
const run = (r: SharkRide, secs: number, pad: Partial<SharkPad> = {}) => {
  const seen: SharkEvent[] = [];
  for (let t = 0; t < secs; t += 1 / 60) {
    stepSharkRide(r, { ...STILL, ...pad }, 1 / 60);
    seen.push(...takeSharkEvents(r));
  }
  return seen;
};
const pirate = (pos: V3): Pirate => ({
  id: 2,
  pos,
  vel: [0, 0, 0],
  hp: 0.9,
  angle: 0,
  far: 100,
  lift: 0,
  cool: 99,
});
const types = (e: SharkEvent[]) => e.map((x) => x.type);

describe('how the megalodon swims', () => {
  it('goes forward by itself, and right and up where the stick points', () => {
    const r = empty();
    run(r, 1);
    expect(r.shark.pos[2]).toBeGreaterThan(DRIFT * 0.9);
    run(r, 1, { x: 1, y: 1 });
    // Right is -x when you face +z.
    expect(aheadOf(r.shark.yaw, r.shark.pitch)[0]).toBeLessThan(-0.2);
    expect(r.shark.pitch).toBeGreaterThan(0.2);
  });

  it('never loops over, and levels out when you let go', () => {
    const r = empty();
    run(r, 6, { y: 1 });
    expect(r.shark.pitch).toBeLessThan(Math.PI / 2 - 0.3);
    run(r, 8);
    expect(Math.abs(r.shark.pitch)).toBeLessThan(0.1);
  });

  it('lunges, then has to rest before the next one', () => {
    const r = empty();
    expect(lunge(r)).toBe(true);
    expect(lunge(r)).toBe(false);
    run(r, 0.8);
    expect(r.shark.speed).toBeGreaterThan(DASH * 0.8);
    run(r, 1);
    expect(lunge(r)).toBe(false);
    run(r, 2.5);
    expect(lunge(r)).toBe(true);
  });

  it('comes round by itself at the edge, even held straight on', () => {
    const r = empty();
    r.shark.pos = [0, 0, SEA - 10];
    run(r, 40, { x: 0.3 });
    expect(Math.hypot(...r.shark.pos)).toBeLessThan(SEA + 140);
  });
});

describe('its laser eyes', () => {
  it('find a pirate off to the side and burn it', () => {
    const r = empty();
    r.wait = -1;
    r.pirates = [pirate([40, 5, 110])];
    const seen = run(r, 2.5, { fire: true });
    expect(types(seen)).toContain('burn');
    expect(types(seen)).toContain('pop');
    expect(r.taken).toBe(1);
    expect(r.pirates).toHaveLength(0);
  });

  it('do nothing until you hold Fire', () => {
    const r = empty();
    r.pirates = [pirate([0, 0, 110])];
    run(r, 2);
    expect(r.taken).toBe(0);
    expect(r.gaze.on).toBe(true);
  });

  it('break a small rock, stop at a big one, and never reach what hides behind it', () => {
    const r = empty();
    r.rocks = [{ pos: [0, 0, 90], r: 6, shape: 0, hp: 0.5 }];
    expect(types(run(r, 1.5, { fire: true }))).toContain('smash');
    const q = empty();
    q.rocks = [{ pos: [0, 0, 160], r: 30, shape: 0, hp: 1 }];
    q.pirates = [{ ...pirate([0, 0, 215]), far: 215 }];
    run(q, 0.8, { fire: true });
    expect(q.rocks[0].hp).toBe(1);
    expect(q.pirates[0].hp).toBe(0.9);
    expect(q.gaze.at[2]).toBeLessThan(140);
  });

  it('meet a ball at its near side, and miss one behind or beside', () => {
    expect(meets([0, 0, 0], [0, 0, 1], [0, 0, 50], 10)).toBeCloseTo(40);
    expect(meets([0, 0, 0], [0, 0, 1], [0, 0, -50], 10)).toBeNull();
    expect(meets([0, 0, 0], [0, 0, 1], [20, 0, 50], 10)).toBeNull();
  });
});

describe('what it runs into', () => {
  it('swallows a pirate in a lunge, and only then', () => {
    const r = empty();
    r.wait = -1;
    r.pirates = [pirate([0, 0, 16])];
    r.pirates[0].hp = 1;
    lunge(r);
    expect(types(run(r, 0.4))).toContain('eat');
    expect(r.taken).toBe(1);
  });

  it('breaks a small rock in a lunge and slides off a big one', () => {
    const r = empty();
    r.rocks = [{ pos: [0, 0, 60], r: 8, shape: 0, hp: 1 }];
    lunge(r);
    expect(types(run(r, 1))).toContain('smash');
    const q = empty();
    q.rocks = [{ pos: [1, 0, 60], r: 30, shape: 0, hp: 1 }];
    const seen = run(q, 6);
    expect(types(seen)).toContain('bump');
    const d = Math.hypot(q.shark.pos[0] - 1, q.shark.pos[1], q.shark.pos[2] - 60);
    expect(d).toBeGreaterThan(30);
  });

  it('rings when a pirate hits it, and swims on', () => {
    const r = empty();
    r.pirates = [{ ...pirate([0, 30, 100]), cool: 0 }];
    const seen = types(run(r, 3));
    expect(seen).toContain('shot');
    expect(seen).toContain('clang');
    expect(r.shark.speed).toBeGreaterThan(DRIFT * 0.9);
  });
});

describe('the pirates and the rocks', () => {
  it('come in waves that grow, with a quiet stretch between', () => {
    const r = empty();
    r.wait = 0.1;
    const first = run(r, 1);
    expect(first).toContainEqual({ type: 'wave', count: 3 });
    r.pirates = [];
    expect(types(run(r, 0.1))).toContain('clear');
    expect(run(r, 6)).toContainEqual({ type: 'wave', count: 4 });
  });

  it('circle close enough to be shot, and stay out of the rocks', () => {
    const r = newSharkRide(seeded());
    r.wait = 0;
    run(r, 12);
    const { pos } = r.shark;
    for (const p of r.pirates) {
      expect(Math.hypot(...p.pos.map((v, i) => v - pos[i]))).toBeLessThan(REACH);
      for (const o of r.rocks)
        expect(Math.hypot(...p.pos.map((v, i) => v - o.pos[i]))).toBeGreaterThan(o.r);
    }
  });

  it('leave a clear start and a way between every two rocks', () => {
    const { rocks } = newSharkRide(seeded(5));
    expect(rocks.some((o) => o.r > BREAKS)).toBe(true);
    expect(rocks.some((o) => o.r <= BREAKS)).toBe(true);
    rocks.forEach((a, i) => {
      expect(Math.hypot(...a.pos) - a.r).toBeGreaterThan(30);
      for (const b of rocks.slice(i + 1))
        expect(Math.hypot(...a.pos.map((v, k) => v - b.pos[k])) - a.r - b.r).toBeGreaterThan(15);
    });
  });
});

describe('its sounds', () => {
  const ear = { pos: [0, 0, 0] as V3, yaw: 0 };
  it('has one for everything that happens, quieter far away', () => {
    const pos: V3 = [0, 0, 20];
    const all: SharkEvent[] = [
      { type: 'wave', count: 3 },
      { type: 'clear' },
      { type: 'lunge' },
      { type: 'burn', pos },
      { type: 'pop', pos },
      { type: 'eat', pos },
      { type: 'smash', pos, r: 5 },
      { type: 'bump', pos },
      { type: 'shot', pos },
      { type: 'clang', pos },
    ];
    for (const e of all) expect(sharkCue(e, ear)?.gain).toBeGreaterThan(0);
    const near = sharkCue({ type: 'pop', pos }, ear)?.gain ?? 0;
    expect(sharkCue({ type: 'pop', pos: [0, 0, 400] }, ear)?.gain).toBeLessThan(near / 3);
  });
});
