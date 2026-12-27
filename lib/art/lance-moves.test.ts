import { describe, expect, it } from 'vitest';
import type { MoveId, Pose } from './blade-moves';
import { LANCE_MOVES, LANCE_READY } from './lance-keys';
import {
  LANCE_CHAIN,
  LANCE_POSES,
  LANCE_ROUND,
  LANCER,
  lanceFlourish,
  lanceFlung,
  lanceGuard,
  lanceLock,
  lancePower,
  lanceReady,
  lanceRebound,
  lanceReel,
  lanceWalk,
} from './lance-moves';

const long = (p: Pose) => Math.hypot(...p.blade);
const apart = (a: Pose, b: Pose) => Math.hypot(...a.hilt.map((n, i) => n - b.hilt[i]));

describe('how a lance is held', () => {
  it('stands off farther than your blade reaches, and thrusts from there', () => {
    expect(LANCER.far).toBeGreaterThan(LANCER.near);
    expect(LANCER.strikes).toBeGreaterThan(LANCER.far);
    expect(LANCER.leap[1]).toBeGreaterThan(LANCER.strikes);
    expect(LANCE_CHAIN.at(-1)).toBe('scythe');
    expect(LANCE_CHAIN.every((id) => LANCE_MOVES[id])).toBe(true);
  });

  it('keeps the point on you while it waits, never quite still', () => {
    for (let t = 0; t < 5; t += 0.1) {
      const p = lanceReady(t);
      expect(p.blade[2]).toBeGreaterThan(0.9);
      expect(long(p)).toBeCloseTo(1);
    }
    expect(lanceReady(0.4)).not.toEqual(lanceReady(0.9));
  });

  it('puts the shaft across the way your blade comes', () => {
    const at = (id: MoveId | null) => lanceGuard(id);
    expect(Math.abs(at('cut1').blade[0])).toBeGreaterThan(0.9);
    expect(at('cut3').blade[1]).toBeGreaterThan(0.9);
    expect(at('rise').hilt[1]).toBeLessThan(at('cut1').hilt[1] - 0.3);
    expect(Math.abs(at(null).blade[0])).toBeGreaterThan(0.5);
    expect(at(null).blade[1]).toBeGreaterThan(0.5);
  });

  it('holds a blade off with the shaft level, and gives way as it loses', () => {
    for (const press of [-1, 0, 1]) expect(lanceLock(press, 0.7).blade[0]).toBeLessThan(-0.9);
    expect(lanceLock(1, 0).lean).toBeGreaterThan(lanceLock(-1, 0).lean);
    expect(lanceLock(4, 0)).toEqual(lanceLock(1, 0));
  });

  it('is beaten aside and up by a blade', () => {
    const [before, after] = [lanceRebound('jab', 0), lanceRebound('jab', 0.4)];
    expect(after.blade[0]).toBeGreaterThan(before.blade[0] + 0.3);
    expect(after.blade[1]).toBeGreaterThan(before.blade[1]);
    expect(after.hilt[2]).toBeLessThan(before.hilt[2]);
    expect(lanceReel().lean).toBeLessThan(0);
    expect(lanceFlung().lean).toBeLessThan(lanceReel().lean);
  });

  it('goes round over its head now and then, without a jump on the way', () => {
    let was = lanceFlourish(0);
    let top = 0;
    let back = 1;
    for (let t = 0.01; t < LANCE_ROUND * 2; t += 0.01) {
      const p = lanceFlourish(t);
      expect(apart(p, was)).toBeLessThan(0.06);
      expect(long(p)).toBeCloseTo(1);
      top = Math.max(top, p.hilt[1]);
      back = Math.min(back, p.blade[2]);
      was = p;
    }
    expect(top).toBeGreaterThan(0.85);
    expect(back).toBeLessThan(-0.9);
  });

  it('has poses of its own that breathe, and take turns', () => {
    const all = Array.from({ length: LANCE_POSES }, (_, n) => lancePower(n, 1));
    expect(new Set(all.map((p) => p.hilt.join())).size).toBe(LANCE_POSES);
    expect(lancePower(LANCE_POSES, 1)).toEqual(all[0]);
    expect(lancePower(0, 1).drop).toBeGreaterThan(lancePower(0, 0).drop);
  });

  it('walks with it over the shoulder, or low, and otherwise level', () => {
    expect(lanceWalk('cowboy').blade[2]).toBeLessThan(-0.5);
    expect(lanceWalk('prowl').blade[2]).toBeGreaterThan(0.9);
    expect(lanceWalk(null).palm).not.toBeNull();
    expect(LANCE_READY.palm).toBeNull();
  });
});
