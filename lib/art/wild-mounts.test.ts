import { describe, expect, it } from 'vitest';
import type { Land, Vec2 } from './lizard-ride';
import { HERD, newHerd, stepHerd, type Wild } from './wild-mounts';

const FLAT: Land = { floor: () => 0, hold: (p) => p };
const far = (w: Wild, at: Vec2) => Math.hypot(w.snail.pos[0] - at[0], w.snail.pos[1] - at[1]);
const HERE = { pos: [0, 0] as Vec2, yaw: 0 };
const run = (herd: Wild[], secs: number, you = HERE, on: number | null = null, land = FLAT) => {
  const seen: number[] = [];
  for (let t = 0; t < secs; t += 1 / 30)
    seen.push(...stepHerd(herd, you, on, land, () => 0.5, 1 / 30));
  return seen;
};
/** One snail, `d` metres ahead of you. */
const one = (d: number, more: Partial<Wild> = {}): Wild[] => {
  const [w] = newHerd(FLAT, HERE, () => 0.5);
  w.snail.pos = [0, d];
  return [Object.assign(w, { calm: 5 }, more)];
};

describe('the wild snails', () => {
  it('are three, ahead of you in the dunes, too far off to have seen you', () => {
    const herd = newHerd(FLAT, HERE, () => 0.5);
    expect(herd).toHaveLength(HERD.count);
    for (const w of herd) {
      expect(w.snail.pos[1]).toBeGreaterThan(0);
      expect(far(w, HERE.pos)).toBeGreaterThan(HERD.sees);
    }
  });

  it('wander about slowly while you are far off', () => {
    const herd = one(120);
    expect(run(herd, 5)).toEqual([]);
    const gone = Math.hypot(herd[0].snail.pos[0], herd[0].snail.pos[1] - 120);
    expect(gone).toBeGreaterThan(5);
    expect(gone).toBeLessThan(40);
    expect(herd[0].breath).toBe(HERD.breath);
  });

  it('roll away from you when you come near, and tell it once', () => {
    const herd = one(30);
    expect(run(herd, 2.5)).toEqual([herd[0].id]);
    expect(herd[0].snail.boosting).toBe(true);
    expect(herd[0].breath).toBe(HERD.breath - 1);
    expect(far(herd[0], HERE.pos)).toBeGreaterThan(60);
  });

  it('are out of breath after two rolls, and get it back when they no longer see you', () => {
    const herd = one(30);
    for (let t = 0; t < 14; t += 0.1) {
      const [x, z] = herd[0].snail.pos;
      run(herd, 0.1, { pos: [x, z - 20], yaw: 0 });
    }
    expect(herd[0].breath).toBe(0);
    expect(herd[0].snail.boosting).toBe(false);
    const [x, z] = herd[0].snail.pos;
    run(herd, HERD.easy + 1, { pos: [x, z - 200], yaw: 0 });
    expect(herd[0].breath).toBe(HERD.breath);
  });

  it('wait where you left them once you have ridden them, and do not move by themselves under you', () => {
    const tame = one(10, { tame: true });
    expect(run(tame, 4)).toEqual([]);
    expect(far(tame[0], [0, 10])).toBeLessThan(3);
    const under = one(0);
    run(under, 2, HERE, under[0].id);
    expect(under[0].snail.pos).toEqual([0, 0]);
  });

  it('turn up ahead of you again when you have left them far behind', () => {
    const herd = one(-HERD.lost - 5, { tame: true });
    run(herd, 0.03);
    expect(herd[0].snail.pos[1]).toBeGreaterThan(50);
    expect(herd[0].tame).toBe(false);
  });

  it('keep an eye on you while you are near, unless you have ridden them', () => {
    const herd = one(30);
    run(herd, 0.1);
    // It faces some way of its own; you are behind it, so it looks over a shoulder.
    const { snail } = herd[0];
    const toYou = Math.atan2(-snail.pos[0], -snail.pos[1]) - snail.yaw;
    expect(Math.sign(Math.sin(snail.look))).toBe(Math.sign(Math.sin(toYou)));
    const tame = one(30, { tame: true });
    run(tame, 0.1);
    expect(tame[0].snail.look).toBe(0);
  });

  it('go round what stands in their way', () => {
    const wall: Land = { floor: () => 0, hold: ([x, z]) => [x, Math.min(z, 60)] };
    const herd = one(40);
    run(herd, 6, HERE, null, wall);
    expect(herd[0].snail.pos[1]).toBeLessThanOrEqual(60);
    expect(Math.abs(herd[0].snail.pos[0])).toBeGreaterThan(10);
  });
});
