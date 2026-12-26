import { describe, expect, it } from 'vitest';
import { newEggs, SAND_SLOTS, SKY_SLOTS } from './dali-eggs';
import {
  ACTS,
  closeDoor,
  DOOR,
  doorOf,
  footAt,
  GREAT,
  mayStep,
  NEAR,
  newStroll,
  petPosts,
  ROUND,
  STRIDE,
  type Stroll,
  stepStroll,
  strokeAt,
  TIME,
  upOf,
  workOf,
} from './dali-stroll';
import type { Land, Vec2 } from './lizard-ride';

const flat: Land = { floor: () => 0, hold: (p) => p };
const FAR: Vec2 = [9999, 9999];
const run = (s: Stroll, you: Vec2, secs: number, land = flat, eggs = newEggs()) => {
  const told: string[] = [];
  for (let t = 0; t < secs; t += 0.05) {
    const e = stepStroll(s, eggs, land, you, 0.05);
    if (e) told.push(e);
  }
  return told;
};
const beside = (s: Stroll, d: number): Vec2 => [s.pos[0] + d, s.pos[1]];
/** The next thing he does will be a door. */
const atDoor = () => Object.assign(newStroll(), { act: ACTS.indexOf('door') });
const opened = () => {
  const s = atDoor();
  const you = beside(s, 8);
  const told = run(s, you, TIME.turn + TIME.paint + 1.2);
  return { s, you, told };
};

describe("Dalí's walk", () => {
  it('goes round his circle at his own pace, facing the way he goes', () => {
    const s = newStroll();
    const from = [...s.pos];
    expect(run(s, FAR, 4)).toEqual([]);
    expect(s.far).toBeCloseTo(4 * ROUND.pace, 0);
    expect(Math.hypot(s.pos[0] - ROUND.at[0], s.pos[1] - ROUND.at[1])).toBeCloseTo(ROUND.r);
    const way = Math.atan2(s.pos[0] - from[0], s.pos[1] - from[1]);
    expect(Math.abs(s.yaw - way)).toBeLessThan(0.4);
  });

  it('goes where the land lets him', () => {
    const s = newStroll();
    run(s, FAR, 1, { floor: () => 0, hold: () => [1, 2] });
    expect(s.pos).toEqual([1, 2]);
  });

  it('keeps a foot still on the ground, then swings it forward', () => {
    expect(footAt(0).z).toBeCloseTo(STRIDE / 2);
    expect(footAt(0.3)).toMatchObject({ y: 0 });
    expect(footAt(0.3).z - footAt(0.4).z).toBeCloseTo((STRIDE * 0.1) / 0.6);
    expect(footAt(0.8).y).toBeGreaterThan(0.05);
    expect(footAt(1.2)).toEqual(footAt(0.2 + 1));
  });
});

describe('the door he paints', () => {
  it('is begun when you come near, and opens once it is drawn', () => {
    const { s, you, told } = opened();
    expect(told).toEqual(['paint', 'open']);
    expect(doorOf(s)).toEqual({ drawn: 1, open: 1 });
    expect(s.walk).toBeLessThan(0.01);
    // It faces you, and he faces it.
    const { pos, yaw } = s.door as NonNullable<Stroll['door']>;
    const toYou = Math.atan2(you[0] - s.pos[0], you[1] - s.pos[1]);
    expect(yaw).toBeCloseTo(toYou);
    expect(Math.sin(s.yaw - Math.atan2(pos[0] - s.pos[0], pos[1] - s.pos[1]))).toBeCloseTo(0, 1);
  });

  it('is drawn little by little, up one side, over the top and down the other', () => {
    const s = atDoor();
    run(s, beside(s, 8), TIME.turn + TIME.paint / 2);
    expect(doorOf(s).drawn).toBeGreaterThan(0.3);
    expect(doorOf(s).drawn).toBeLessThan(0.7);
    expect(doorOf(s).open).toBe(0);
    expect(strokeAt(0)).toEqual([-1, -1]);
    const top = strokeAt(0.5);
    expect(top[0]).toBeCloseTo(0);
    expect(top[1]).toBe(1);
    expect(strokeAt(1)[0]).toBe(1);
    expect(strokeAt(1)[1]).toBeCloseTo(-1);
    // Evenly, whatever the door's shape.
    const across = strokeAt(0.5 + 0.01)[0] * DOOR.half;
    expect(across).toBeCloseTo(0.01 * (4 * DOOR.tall + 2 * DOOR.half));
  });

  it('lets you through only while it is open and you are close', () => {
    const { s, you } = opened();
    expect(mayStep(s, you)).toBe(true);
    expect(mayStep(s, beside(s, NEAR.step + 5))).toBe(false);
    expect(mayStep(newStroll(), you)).toBe(false);
  });

  it('goes when you have been through, and he rests before the next', () => {
    const { s, you } = opened();
    closeDoor(s);
    expect(mayStep(s, you)).toBe(false);
    run(s, you, TIME.fade / 2);
    expect(doorOf(s).open).toBeGreaterThan(0);
    closeDoor(s);
    run(s, you, TIME.fade / 2 + 0.2);
    expect(s).toMatchObject({ mode: 'walk', door: null });
    expect(doorOf(s)).toEqual({ drawn: 0, open: 0 });
    expect(run(s, beside(s, 3), TIME.rest - 1)).toEqual([]);
    expect(s.mode).toBe('walk');
    expect(run(s, beside(s, 3), 1.4)).toEqual(['egg']);
  });

  it('goes when you ride away', () => {
    const { s } = opened();
    run(s, FAR, 0.1);
    expect(s.mode).toBe('fade');
  });

  it('does not wait for ever for one who does not come', () => {
    const s = atDoor();
    const you = beside(s, NEAR.step + 15);
    run(s, you, TIME.turn + TIME.paint + TIME.hold - 1);
    expect(s.mode).toBe('open');
    run(s, you, 3);
    expect(['fade', 'walk']).toContain(s.mode);
    const { s: kept, you: close } = opened();
    run(kept, close, TIME.hold + 5);
    expect(kept.mode).toBe('open');
  });

  it('is not for one who is far off: he does the next thing instead', () => {
    const s = atDoor();
    expect(run(s, beside(s, NEAR.paint + 40), 0.1)).toEqual(['egg']);
    expect(run(newStroll(), beside(s, NEAR.see + 60), 5)).toEqual([]);
  });

  it('has nothing to close while he walks', () => {
    const s = newStroll();
    closeDoor(s);
    expect(s.mode).toBe('walk');
  });
});

describe('the eggs he paints', () => {
  it('drops one before him into a free place, and walks on', () => {
    const s = newStroll();
    const eggs = newEggs();
    const you = beside(s, 20);
    expect(run(s, you, TIME.turn + 1, flat, eggs)).toEqual(['egg']);
    const w = s.work as NonNullable<Stroll['work']>;
    expect(w.sky).toBe(false);
    expect(workOf(w).drawn).toBeGreaterThan(0.3);
    expect(workOf(w).real).toBe(0);
    // He faces it.
    const way = Math.atan2(w.pos[0] - s.pos[0], w.pos[1] - s.pos[1]);
    expect(Math.cos(s.yaw - way)).toBeGreaterThan(0.95);
    run(s, you, TIME.egg + TIME.real, flat, eggs);
    expect(s).toMatchObject({ mode: 'walk', work: null });
    expect(eggs.sand).toHaveLength(4);
    expect(eggs.sand[3]).toMatchObject({ slot: w.slot, state: 'fall' });
  });

  it('passes on to the ride when no place is free', () => {
    const s = newStroll();
    const eggs = newEggs();
    eggs.sand = SAND_SLOTS.map((_, slot) => ({ ...eggs.sand[0], slot }));
    expect(run(s, beside(s, 20), 0.1, flat, eggs)).toEqual(['tap']);
  });
});

describe('the ride', () => {
  const riding = () => Object.assign(newStroll(), { act: ACTS.indexOf('ride') });

  it('begins with a tap: the pet grows, and he goes up on it', () => {
    const s = riding();
    const you = beside(s, 30);
    expect(run(s, you, TIME.tap - 0.1)).toEqual(['tap']);
    expect(s.size).toBe(1);
    expect(upOf(s)).toBe(0);
    expect(petPosts(s, () => 0)).toEqual([]);
    expect(run(s, you, TIME.grow + 0.3)).toEqual(['ride']);
    expect(s.size).toBe(GREAT.size);
    expect(upOf(s)).toBe(1);
    const posts = petPosts(s, () => 2);
    expect(posts).toHaveLength(2);
    for (const p of posts) expect(p.top).toBeGreaterThan(5);
  });

  it('goes slowly round, paints eggs that stay in the sky, and ends on foot again', () => {
    const s = riding();
    const eggs = newEggs();
    const you = beside(s, 30);
    run(s, you, TIME.tap + TIME.grow + 0.2, flat, eggs);
    const far = s.far;
    run(s, you, TIME.ride / 2, flat, eggs);
    expect((s.far - far) / (TIME.ride / 2)).toBeLessThanOrEqual(GREAT.pace);
    expect(s.r).toBeCloseTo(GREAT.r);
    run(s, you, TIME.ride / 2, flat, eggs);
    expect(s.mode).toBe('down');
    expect(s.work).toBeNull();
    expect(eggs.sky.length).toBeGreaterThanOrEqual(4);
    for (const e of eggs.sky) expect(SKY_SLOTS.map((x) => x.pos)).toContain(e.pos);
    run(s, you, TIME.down + 0.2, flat, eggs);
    expect(s).toMatchObject({ mode: 'walk', size: 1 });
    expect(upOf(s)).toBe(0);
  });

  it('goes on when the sky is full', () => {
    const s = riding();
    const eggs = newEggs();
    eggs.sky = SKY_SLOTS.map((at, slot) => ({ ...at, id: slot, kind: 'egg', since: 0, slot }));
    run(s, beside(s, 30), TIME.tap + TIME.grow + 20, flat, eggs);
    expect(s).toMatchObject({ mode: 'ride', work: null });
  });
});
