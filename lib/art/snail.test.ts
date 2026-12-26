import { describe, expect, it } from 'vitest';
import type { Land, RidePad, Vec2 } from './lizard-ride';
import {
  boostSnail,
  canBoost,
  DOOR,
  EYES,
  type Flex,
  flexed,
  HUB,
  newSnail,
  SHELL_R,
  SNAIL,
  type Snail,
  snailSeat,
  stanceOf,
  stepSnail,
  takeSnailEvents,
} from './snail';

const FLAT: Land = { floor: () => 0, hold: (p) => p };
const pad = (o: Partial<RidePad> = {}): RidePad => ({ x: 0, y: 0, fire: false, ...o });
const DT = 1 / 60;
const go = (s: Snail, secs: number, p = pad(), land = FLAT, each?: () => void) => {
  for (let i = 0; i < Math.round(secs / DT); i++) {
    stepSnail(s, land, p, DT);
    each?.();
  }
};
const REST: Flex = { t: 0, tuck: 0, look: 0, bend: 0, sand: [0, 0, 0, 0] };

describe('the snail crawling', () => {
  it('goes where it faces, no faster than a crawl, and stops when you let go', () => {
    const s = newSnail(FLAT, [0, 0], 0);
    go(s, 4, pad({ y: 1 }));
    expect(s.speed).toBeCloseTo(SNAIL.crawl, 3);
    expect(s.pos[1]).toBeGreaterThan(30);
    expect(s.pos[0]).toBeCloseTo(0, 3);
    go(s, 2);
    expect(s.speed).toBe(0);
    go(s, 2, pad({ y: -1 }));
    expect(s.speed).toBeCloseTo(-SNAIL.back, 3);
  });

  it('turns right when you steer right', () => {
    const s = newSnail(FLAT, [0, 0], 0);
    go(s, 1, pad({ x: 1, y: 1 }));
    // Facing +z, its right is -x.
    expect(s.pos[0]).toBeLessThan(-0.5);
  });

  it('lies on the sand, and is held out of rocks', () => {
    const slope: Land = { floor: (_, z) => z * 0.3, hold: ([x, z]) => [x, Math.min(20, z)] };
    const s = newSnail(slope, [0, 0], 0);
    go(s, 6, pad({ y: 1 }), slope);
    expect(s.pos[1]).toBeCloseTo(20, 3);
    expect(s.y).toBeCloseTo(6, 1);
    expect(s.speed).toBeLessThan(SNAIL.crawl);
  });
});

describe('the super boost', () => {
  it('slides in, rolls off far faster than it crawls, and comes out by itself', () => {
    const s = newSnail(FLAT, [0, 0], 0);
    expect(boostSnail(s)).toBe(true);
    expect(boostSnail(s)).toBe(false);
    go(s, SNAIL.in + 1.5);
    expect(s).toMatchObject({ mode: 'roll', tuck: 1, boosting: true });
    expect(s.speed).toBeCloseTo(SNAIL.roll, 0);
    expect(s.heat).toBeGreaterThan(0.8);
    go(s, SNAIL.time + SNAIL.out + 1);
    expect(s).toMatchObject({ mode: 'crawl', tuck: 0, spin: 0, boosting: false });
    expect(s.heat).toBeLessThan(0.05);
    expect(s.pos[1]).toBeGreaterThan(110);
    expect(takeSnailEvents(s).map((e) => e.type)).toEqual(['tuck', 'roll', 'out']);
    expect(takeSnailEvents(s)).toEqual([]);
  });

  it('needs a moment before it can go again', () => {
    const s = newSnail(FLAT, [0, 0], 0);
    boostSnail(s);
    go(s, 1);
    let wait = 0;
    while (s.mode === 'roll') go(s, DT);
    while (!canBoost(s) && wait < 20) {
      go(s, DT);
      wait += DT;
    }
    expect(wait).toBeGreaterThan(SNAIL.rest);
    expect(wait).toBeLessThan(SNAIL.rest + 2);
    expect(boostSnail(s)).toBe(true);
  });

  it('only shows its face with the mouth of the shell down', () => {
    const s = newSnail(FLAT, [0, 0], 0);
    boostSnail(s);
    go(s, 8, pad(), FLAT, () => {
      const turns = s.spin / (Math.PI * 2);
      if (s.tuck < 1) expect(Math.abs(turns - Math.round(turns))).toBeLessThan(1e-6);
    });
  });

  it('can be steered, and stopped early', () => {
    const s = newSnail(FLAT, [0, 0], 0);
    boostSnail(s);
    go(s, SNAIL.in + 1, pad({ x: -1 }));
    expect(s.yaw).toBeGreaterThan(0.4);
    go(s, 1.6, pad({ y: -1 }));
    expect(s.mode).not.toBe('roll');
  });

  it('gives up against a wall instead of grinding on it', () => {
    const wall: Land = { floor: () => 0, hold: ([x, z]) => [x, Math.min(10, z)] };
    const s = newSnail(wall, [0, 0], 0);
    boostSnail(s);
    go(s, 2, pad(), wall);
    expect(s.pos[1]).toBeLessThanOrEqual(10);
    expect(s.speed).toBeLessThan(SNAIL.roll * 0.8);
  });

  it('flies off a crest and lands, and never sinks into the dunes', () => {
    const dunes: Land = { floor: (_, z) => 7 * Math.sin(z / 14), hold: (p) => p };
    const s = newSnail(dunes, [0, 0], 0);
    boostSnail(s);
    let flew = false;
    go(s, 9, pad(), dunes, () => {
      flew ||= s.air;
      expect(s.y).toBeGreaterThan(dunes.floor(...s.pos) - 1.4);
      expect(Number.isFinite(s.speed)).toBe(true);
    });
    expect(flew).toBe(true);
    expect(s.air).toBe(false);
    const hits = takeSnailEvents(s).filter((e) => e.type === 'touch');
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) expect(h.type === 'touch' && h.hard).toBeGreaterThanOrEqual(0.3);
    // Not in the air: there is nothing to push off from.
    expect(boostSnail({ ...s, mode: 'crawl', rest: 0, air: true })).toBe(false);
  });
});

describe('where you sit', () => {
  it('is over the shell, behind its shoulders, whichever way it faces', () => {
    const at: Vec2 = [10, 20];
    const s = newSnail(FLAT, at, Math.PI / 2);
    const [x, y, z] = snailSeat(s);
    expect(x).toBeCloseTo(10 + HUB[2]);
    expect(z).toBeCloseTo(20);
    expect(y).toBeGreaterThan(4);
  });

  it('hardly rises as it rolls, and the shell comes down onto the sand', () => {
    const seat = (tuck: number) => stanceOf(tuck).up + stanceOf(tuck).saddle;
    expect(Math.abs(seat(1) - seat(0))).toBeLessThan(0.4);
    expect(stanceOf(1).up).toBe(SHELL_R);
    // Clear of the shell's widest reach.
    expect(stanceOf(1).saddle).toBeGreaterThan(SHELL_R + 0.3);
  });
});

describe('its soft body', () => {
  it('is itself at rest', () => {
    const p = flexed([0.4, 1, -1], REST);
    expect(p[0]).toBeCloseTo(0.4);
    expect(p[1]).toBeCloseTo(1);
    expect(p[2]).toBeCloseTo(-1);
  });

  it('slides wholly into the mouth of its shell', () => {
    for (const p of [EYES, [0, 0.1, -4] as const, [1.2, 0.1, 1] as const]) {
      const q = flexed([...p], { ...REST, tuck: 1 });
      expect(Math.hypot(q[0] - DOOR[0], q[1] - DOOR[1], q[2] - DOOR[2])).toBeLessThan(0.4);
    }
  });

  it('turns its head without moving its foot, lies on humps, and curves into a turn', () => {
    const nose = [0, 2.6, 3.7] as const;
    expect(flexed([...nose], { ...REST, look: 1 })[0]).toBeGreaterThan(0.4);
    expect(flexed([0, 0.1, 2], { ...REST, look: 1 })[0]).toBeCloseTo(0);
    expect(flexed([0, 0.6, -2], { ...REST, sand: [0, 0.5, 0, 0] })[1]).toBeCloseTo(1.1);
    expect(flexed([0, 0.6, -4], { ...REST, bend: 0.05 })[0]).toBeCloseTo(0.4);
  });
});
