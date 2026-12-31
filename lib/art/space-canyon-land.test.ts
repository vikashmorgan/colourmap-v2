import { describe, expect, it } from 'vitest';
import {
  besideCanyon,
  bridgeFeet,
  CANYON_BRIDGES,
  CANYON_COURSE,
  CANYON_GATE_LIST,
  CANYON_GATES,
  CANYON_JUMPS,
  CANYON_LENGTH,
  CANYON_START,
  CANYON_STEP,
  CAVE,
  canyonAt,
  canyonBar,
  canyonBend,
  canyonEdge,
  canyonFeet,
  canyonFloor,
  canyonHalf,
  canyonHold,
  canyonLine,
  canyonProfile,
  canyonRoof,
  canyonSolids,
  canyonWater,
  caveRoof,
  caveTop,
  deckAt,
  faceAt,
  GRAVES,
  HALL,
  hallAt,
  inCanyon,
  inCave,
  MOUTH,
  MOUTH_S,
  onCanyon,
  outOfCanyon,
  PASSAGE,
  PASSAGE_FREE,
  POSTS,
  ROUNDS,
  roughAt,
  SHACK,
  SHELVES,
  SPLITS,
  STREAM,
  streamShore,
  WATCHERS,
  WATER,
  WRECK,
  wallHigh,
} from './space-canyon-land';

const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const every = (step: number) =>
  Array.from({ length: Math.floor(CANYON_LENGTH / step) }, (_, i) => i * step);

describe('the canyon loop', () => {
  it('comes back to where it began without a kink', () => {
    const [a, b] = [canyonAt(0), canyonAt(CANYON_LENGTH)];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
    for (const s of every(20))
      expect(Math.abs(turn(canyonAt(s + 20).yaw - canyonAt(s).yaw))).toBeLessThan(0.25);
  });

  it('knows how far along and beside a place is', () => {
    for (const s of every(430))
      for (const off of [-40, 0, 35]) {
        const at = onCanyon(...besideCanyon(s, off));
        expect(Math.abs(at.s - s)).toBeLessThan(2);
        expect(at.off).toBeCloseTo(off, 0);
      }
  });

  it('keeps its arms well apart', () => {
    const near = 450 / CANYON_STEP;
    const n = CANYON_COURSE.length;
    let least = Number.POSITIVE_INFINITY;
    for (let i = 0; i < n; i += 2)
      for (let j = i + near; j < n && n - j + i >= near; j += 2) {
        const [p, q] = [CANYON_COURSE[i], CANYON_COURSE[j]];
        least = Math.min(least, Math.hypot(p[0] - q[0], p[1] - q[1]));
      }
    expect(least).toBeGreaterThan(300);
  });

  it('stays behind the wall, whose passage opens on it', () => {
    for (const [x] of CANYON_COURSE) expect(x).toBeLessThan(MOUTH.x);
    expect(canyonFloor(MOUTH.x + 5, MOUTH.z)).toBeNull();
    expect(canyonFloor(0, 0)).toBeNull();
  });
});

describe('the way through it', () => {
  it('runs in his order: shack, canyon, wreck, graves, round gates, mine', () => {
    const order = [CANYON_START, SHACK.s, WRECK.s, GRAVES.to, ROUNDS[0], CAVE.from, HALL.from];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(CAVE.to).toBeLessThan(CANYON_LENGTH);
    expect(ROUNDS.length).toBeGreaterThan(1);
  });

  it('is wide, walled on both sides, and banked up from the middle', () => {
    for (const s of every(200)) {
      expect(canyonHalf(s)).toBeGreaterThanOrEqual(26);
      // Round the shack it lies open to the desert.
      for (const side of [1, -1] as const)
        if (inCave(s) < -30 && s < 7490)
          expect(canyonProfile(s, side * (canyonEdge(s) + 60))).toBeGreaterThan(
            canyonProfile(s, 0) + 20,
          );
    }
  });

  it('has gates in order round the loop, and jumps between them', () => {
    expect(CANYON_GATE_LIST).toHaveLength(CANYON_GATES);
    for (let i = 1; i < CANYON_GATES; i++)
      expect(CANYON_GATE_LIST[i].s).toBeGreaterThan(CANYON_GATE_LIST[i - 1].s);
    expect(CANYON_JUMPS.filter((j) => inCave(j.s) < 0)).toHaveLength(3);
  });

  it('throws you up in the mine too, but not in the yellow hall', () => {
    const inside = CANYON_JUMPS.filter((j) => inCave(j.s) > 0);
    expect(inside).toHaveLength(2);
    expect(inside.every((j) => hallAt(j.s) === 0)).toBe(true);
    for (const j of inside) {
      const off = 26 * (j.side ?? 0);
      const rise = canyonProfile(j.s - 1, off) - canyonProfile(j.s + j.down + 2, off);
      expect(rise).toBeGreaterThan(3);
      // Under the roof, however high you go.
      expect(caveRoof(j.s, off) - canyonProfile(j.s, off)).toBeGreaterThan(30);
      if (j.side)
        expect(canyonProfile(j.s, -off)).toBeLessThan(canyonProfile(j.s, off) - j.h * 0.5);
    }
  });

  it('throws you out of the dark into the daylight', () => {
    const last = CANYON_JUMPS.filter((j) => inCave(j.s) > 0).at(-1);
    expect(last?.s).toBeGreaterThan(CAVE.to - 60);
    expect(last?.side).toBeUndefined();
  });

  it('leaves room on a side of whatever stands in the middle, and leads you there', () => {
    for (const p of SPLITS) {
      const s = (p.from + p.to) / 2;
      const free = Math.max(canyonEdge(s) - (p.off + p.half), canyonEdge(s) + (p.off - p.half));
      expect(free).toBeGreaterThan(20);
      // Whatever side you would like to be on, you are led past it, and not into a wall.
      for (let off = -40; off <= 40; off += 2) {
        const lane = canyonLine(s, off);
        expect(Math.abs(lane - p.off)).toBeGreaterThan(p.half + 6);
        expect(Math.abs(lane)).toBeLessThan(canyonEdge(s) - 6);
      }
      expect(canyonLine(s, 0)).toBeCloseTo(canyonLine(s + CANYON_LENGTH, 0), 5);
    }
    expect(canyonLine(300, 7)).toBe(7);
  });

  it('has nothing in the middle but two walls to choose a side of', () => {
    const middle = SPLITS.filter((p) => Math.abs(p.off) - p.half < 30);
    expect(middle).toHaveLength(2);
    for (const p of middle) expect(p.to - p.from).toBeGreaterThan(100);
  });

  it('is evenly spaced all round, and bends to the left all through its two long stretches', () => {
    CANYON_COURSE.forEach((p, i) => {
      const q = CANYON_COURSE[(i + 1) % CANYON_COURSE.length];
      expect(Math.abs(Math.hypot(q[0] - p[0], q[1] - p[1]) - 10)).toBeLessThan(0.8);
    });
    for (let s = 2270; s < 3000; s += 20) expect(canyonBend(s)).toBeGreaterThan(0.0009);
    for (let s = PASSAGE.from + 40; s < PASSAGE.to; s += 20)
      expect(canyonBend(s)).toBeGreaterThan(0.0005);
    expect(PASSAGE.to - PASSAGE.from).toBeGreaterThan(500);
  });

  it('is longer between the graveyard and the round gates, with a gate, a jump and a high road there', () => {
    expect(CANYON_LENGTH).toBe(7800);
    const [from, to] = [GRAVES.to, ROUNDS[0] - 100];
    expect(to - from).toBeGreaterThan(600);
    const there = (s: number) => s > from && s < to;
    expect(CANYON_BRIDGES.filter((b) => there(b.s))).toHaveLength(1);
    expect(CANYON_JUMPS.filter((j) => there(j.s))).toHaveLength(1);
    expect(SHELVES.filter((p) => there(p.from) && there(p.to))).toHaveLength(1);
    // It winds both ways.
    const bends = every(20).filter(there).map(canyonBend);
    expect(Math.max(...bends)).toBeGreaterThan(0.002);
    expect(Math.min(...bends)).toBeLessThan(-0.002);
  });

  it('has two tunnels in the mine, the bright stream all through one of them', () => {
    const wall = SPLITS.find((p) => inCave(p.from) > 0 && p.to - p.from > 80);
    if (!wall) throw new Error('no wall');
    for (let s = wall.from; s <= wall.to; s += 6) {
      expect(streamShore(s, -26)).toBeLessThan(6);
      for (let off = wall.off - wall.half; off < canyonHalf(s); off += 3)
        expect(streamShore(s, off)).toBeGreaterThan(0);
    }
  });

  it('leaves the yellow hall free to flow through, water from bank to bank', () => {
    expect(SPLITS.some((p) => p.to > HALL.from && p.from < HALL.to)).toBe(false);
    for (const s of [4890, 4950, 5010])
      for (const off of [-20, 0, 20])
        expect(canyonWater(...besideCanyon(s, off))).toBeGreaterThan(0);
  });

  it('holds you out of the pillars and the walls, and nowhere else', () => {
    const p = SPLITS.find((q) => q.off === -45) as (typeof SPLITS)[number];
    const s = (p.from + p.to) / 2;
    const [x, z] = besideCanyon(s, p.off + 1);
    const out = canyonHold(x, z, 3);
    if (!out) throw new Error('went through a pillar');
    expect(Math.abs(onCanyon(out.x, out.z).off - p.off)).toBeGreaterThan(p.half + 2.5);
    expect(canyonHold(...besideCanyon(300, 0), 3)).toBeNull();
    expect(out.soft).toBeFalsy();
    // Up the round side of the sandy passage it only turns you.
    const m = (PASSAGE.from + PASSAGE.to) / 2;
    expect(canyonHold(...besideCanyon(m, PASSAGE_FREE - 2), 3)).toBeNull();
    const side = canyonHold(...besideCanyon(m, PASSAGE_FREE + 5), 3);
    expect(side?.soft).toBe(true);
    expect(side && onCanyon(side.x, side.z).off).toBeCloseTo(PASSAGE_FREE, 0);
    const wall = canyonHold(...besideCanyon(300, canyonEdge(300) + 20), 3);
    expect(wall && onCanyon(wall.x, wall.z).off).toBeCloseTo(canyonEdge(300) - 3, 0);
  });
});

describe('the bridges', () => {
  it('never lie level, and leave air to race under', () => {
    for (const b of CANYON_BRIDGES) {
      const [p, q] = bridgeFeet(b);
      expect(Math.abs(p[1] - q[1])).toBeGreaterThan(2);
      const floor = canyonProfile(b.s, 0);
      for (const u of [0.3, 0.4, 0.5, 0.6, 0.7])
        expect(deckAt(b, u)[1] - floor).toBeGreaterThan(20);
    }
  });

  it('are solid to a ship, and the desert is levelled under it all', () => {
    expect(canyonSolids(-320)).toHaveLength(CANYON_BRIDGES.length * 13);
    expect(canyonFeet().length).toBeGreaterThan(20);
  });

  it('carry guards with rifles; by the friendly start nobody is armed', () => {
    const guards = WATCHERS.filter((w) => w.gate !== undefined);
    expect(guards.filter((w) => w.mood === 'guard').length).toBeGreaterThan(20);
    expect(guards.every((w) => w.armed)).toBe(true);
    const start = WATCHERS.filter(
      (w) => w.gate === undefined && Math.abs(onCanyon(w.at[0], w.at[2]).s - CANYON_START) < 100,
    );
    expect(start.length).toBeGreaterThan(10);
    expect(start.some((w) => w.armed || w.mood === 'guard')).toBe(false);
  });
});

describe('the people with a place of their own', () => {
  it('stand beside the way, not in it, and not in the rock', () => {
    for (const p of POSTS) {
      const { s, off } = onCanyon(p.at[0], p.at[2]);
      if (p.part === 'guard') continue;
      // Clear of where the four line up and race.
      expect(Math.abs(off)).toBeGreaterThan(26);
      expect(Math.abs(off)).toBeLessThan(canyonEdge(s));
    }
  });

  it('have the miners in the mine and the friends by the shack', () => {
    const s = (who: string) => {
      const p = POSTS.find((q) => q.who === who);
      return p ? onCanyon(p.at[0], p.at[2]).s : Number.NaN;
    };
    for (const who of ['cinder', 'bucket', 'hardhat', 'canary', 'lamp', 'candle', 'box', 'stoker'])
      expect(inCave(s(who))).toBeGreaterThan(0);
    for (const who of ['halo', 'ingot', 'semaphore'])
      expect(Math.abs(s(who) - CANYON_START)).toBeLessThan(240);
  });

  it('leave the heavy guards the middle of their bridges', () => {
    const guards = POSTS.filter((p) => p.part === 'guard');
    expect(guards).toHaveLength(3);
    for (const g of guards)
      for (const w of WATCHERS)
        expect(Math.hypot(w.at[0] - g.at[0], w.at[2] - g.at[2])).toBeGreaterThanOrEqual(3);
  });
});

describe('the cave', () => {
  it('has its roof over the way and the tableland over that', () => {
    expect(inCave(CAVE.from - 50)).toBeLessThan(0);
    for (const s of [4160, 4560, 4960, 5820]) {
      expect(inCave(s)).toBeGreaterThan(0);
      expect(caveRoof(s, 0)).toBeGreaterThan(canyonProfile(s, 0) + 30);
      expect(caveTop(s)).toBeGreaterThan(caveRoof(s, 0));
    }
  });

  it('has still water in the crystal hall and a stream along the mine', () => {
    const [x, z] = besideCanyon((HALL.from + HALL.to) / 2, 0);
    expect(canyonWater(x, z)).toBeGreaterThan(0);
    expect(canyonProfile((HALL.from + HALL.to) / 2, 0)).toBeLessThan(WATER);
    expect(canyonWater(...besideCanyon(600, 0))).toBe(0);
    expect(canyonWater(0, 0)).toBe(0);
    const s = (STREAM.from + STREAM.to) / 2;
    const shores = Array.from({ length: 81 }, (_, i) => streamShore(s, i - 40));
    expect(Math.min(...shores)).toBeLessThan(0);
    expect(Math.max(...shores)).toBeGreaterThan(0);
    expect(streamShore(600, 0)).toBeGreaterThan(0);
  });
});

describe('flying there', () => {
  it('lifts you off the floor, keeps you out of the walls, and leaves you alone in the open', () => {
    const [x, z] = besideCanyon(600, 0);
    const floor = canyonProfile(600, 0);
    expect(outOfCanyon([x, floor - 3, z], 5)?.[1]).toBeCloseTo(floor + 5, 1);
    expect(outOfCanyon([x, floor + 40, z], 5)).toBeNull();
    expect(outOfCanyon([0, 0, 0], 5)).toBeNull();
    const y = floor + 40;
    const [wx, wz] = besideCanyon(600, faceAt(600, 1, 40) + 12);
    const out = outOfCanyon([wx, y, wz], 5);
    if (!out) throw new Error('flew into the rock');
    expect(out[1]).toBe(y);
    expect(onCanyon(out[0], out[2]).off).toBeLessThan(faceAt(600, 1, 40) + 1);
  });

  it('keeps you under the cave roof, or over the tableland', () => {
    const [x, z] = besideCanyon(4960, 0);
    const [roof, top] = [caveRoof(4960, 0), caveTop(4960)];
    expect(outOfCanyon([x, roof + 1, z], 4)?.[1]).toBeCloseTo(roof - 4, 3);
    expect(outOfCanyon([x, top - 1, z], 4)?.[1]).toBeCloseTo(top + 4, 3);
  });

  it('has walls as high as they say', () => {
    for (const s of every(700)) expect(wallHigh(s, 1)).toBeGreaterThan(40);
  });
});

describe('the canyon for whoever rides freely', () => {
  it('is entered from the passage up an even ramp', () => {
    let last = 0;
    for (let d = 2; d < 190; d += 4) {
      const y = canyonFloor(MOUTH.x - d, MOUTH.z) as number;
      expect(Math.abs(y - last)).toBeLessThan(1.8);
      last = y;
    }
    expect(last).toBeGreaterThan(15);
    expect(roughAt(MOUTH_S, 150 * Math.sign(onCanyon(MOUTH.x, MOUTH.z).off))).toBe(0);
    expect(roughAt(MOUTH_S + 2000, 150)).toBe(1);
  });

  it('holds you between its walls or outside them, and lets you in by the passage', () => {
    const [x, z] = besideCanyon(600, canyonEdge(600) + 6);
    const [ix, iz] = canyonBar(x, z, 2);
    expect(Math.abs(onCanyon(ix, iz).off)).toBeLessThanOrEqual(canyonEdge(600) - 1);
    expect(inCanyon(ix, iz)).toBe(true);
    const [ox, oz] = besideCanyon(600, canyonEdge(600) + 30);
    const out = onCanyon(...canyonBar(ox, oz, 2));
    expect(Math.abs(out.off)).toBeGreaterThan(canyonEdge(600) + 30);
    expect(canyonBar(MOUTH.x - 80, MOUTH.z, 2)).toEqual([MOUTH.x - 80, MOUTH.z]);
    expect(canyonBar(0, 0, 2)).toEqual([0, 0]);
    expect(inCanyon(0, 0)).toBe(false);
  });

  it('has rock overhead only in the cave', () => {
    const deep = besideCanyon(4660, 0);
    expect(canyonRoof(...deep)).toBeGreaterThan((canyonFloor(...deep) as number) + 20);
    expect(canyonRoof(...deep)).toBeLessThan(100);
    expect(canyonRoof(...besideCanyon(600, 0))).toBe(Number.POSITIVE_INFINITY);
    expect(canyonRoof(0, 0)).toBe(Number.POSITIVE_INFINITY);
  });
});
