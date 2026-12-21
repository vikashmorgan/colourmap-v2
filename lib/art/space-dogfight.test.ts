import { describe, expect, it } from 'vitest';
import type { Vec3 } from './space';
import { easeTurn, MOVE_KINDS, MOVE_TIME, moveGoal, pickMove } from './space-dogfight';

const O: Vec3 = [0, 0, 0];

describe('dogfight manoeuvres', () => {
  it('mixes the four manoeuvres across the pack and over time', () => {
    const seen = new Set<string>();
    for (let id = 0; id < 8; id++) for (let t = 0; t < 10; t += 1.5) seen.add(pickMove(id, t).kind);
    expect(seen.size).toBe(MOVE_KINDS.length);
    const m = pickMove(3, 2);
    expect(m.t).toBe(0);
    expect([1, -1]).toContain(m.dir);
  });

  it('breaks hard to its side, loops up then back, dives on a split-S', () => {
    const br = moveGoal(O, 0, { kind: 'break', t: 0.5, dir: 1 }, 0);
    expect(br[0]).toBeGreaterThan(80);
    expect(br[1]).toBeLessThan(0);
    const up = moveGoal(O, 0, { kind: 'loop', t: 0.5, dir: 1 }, 0);
    expect(up[1]).toBeGreaterThan(80);
    const over = moveGoal(O, 0, { kind: 'loop', t: MOVE_TIME.loop * 0.8, dir: 1 }, 0);
    expect(over[2]).toBeLessThan(-80);
    const down = moveGoal(O, 0, { kind: 'split', t: 0.4, dir: -1 }, 0);
    expect(down[1]).toBeLessThan(-80);
    const out = moveGoal(O, 0, { kind: 'split', t: MOVE_TIME.split * 0.9, dir: -1 }, 0);
    expect(out[2]).toBeLessThan(-80);
  });

  it('crosses one way and the other in the scissors', () => {
    const xs = [0.2, 0.6, 1.2, 1.6].map(
      (t) => moveGoal(O, 0, { kind: 'scissors', t, dir: 1 }, 0)[0],
    );
    expect(xs.some((x) => x > 20)).toBe(true);
    expect(xs.some((x) => x < -20)).toBe(true);
  });

  it('eases into a turn instead of snapping, and holds the cap', () => {
    const first = easeTurn(0, 2, 1.1, 1 / 30);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(0.5);
    let r = 0;
    for (let i = 0; i < 120; i++) r = easeTurn(r, 2, 1.1, 1 / 30);
    expect(r).toBeCloseTo(1.1, 2);
    // Near its aim it rolls out.
    expect(Math.abs(easeTurn(r, 0.01, 1.1, 1))).toBeLessThan(0.1);
  });
});
