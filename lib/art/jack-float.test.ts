import { describe, expect, it } from 'vitest';
import {
  FLOAT_CASH,
  FLOATER,
  floatLook,
  JUICE_CART,
  PIER,
  PLANKS,
  RAFTS,
  type Raft,
  WATCH,
  WOMEN,
} from './jack-float';
import { eyeOf } from './jack-yoga';

/** Stands on it, `edge` away from where the planks end. */
const on = (r: Raft, x: number, z: number, edge: number) => {
  const [dx, dz] = [x - r.x, z - r.z];
  const [c, s] = [Math.cos(r.yaw), Math.sin(r.yaw)];
  return (
    Math.abs(dx * c - dz * s) < r.wide / 2 - edge && Math.abs(dx * s + dz * c) < r.long / 2 - edge
  );
};
const under = (p: { x: number; z: number }, edge = 0.5) =>
  RAFTS.findIndex((r) => on(r, p.x, p.z, edge));

describe("Jack's yoga on the water", () => {
  it('has everybody on the planks, each woman on a platform of her own', () => {
    for (const p of [FLOATER, JUICE_CART, FLOAT_CASH]) expect(under(p)).toBe(0);
    for (const p of WATCH) expect(under(p)).toBeGreaterThanOrEqual(0);
    const hers = WOMEN.map((w) => under(w, 1));
    expect(hers.every((i) => i > 0)).toBe(true);
    expect(new Set(hers).size).toBe(WOMEN.length);
  });

  it('keeps water between the platforms, and brings the jetty to his', () => {
    RAFTS.forEach((r, i) => {
      for (const o of RAFTS.slice(i + 1))
        for (const [a, b] of [
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ]) {
          const [x, z] = [(a * r.wide) / 2, (b * r.long) / 2];
          const [c, s] = [Math.cos(r.yaw), Math.sin(r.yaw)];
          expect(on(o, r.x + x * c + z * s, r.z - x * s + z * c, 0)).toBe(false);
        }
    });
    expect(on(RAFTS[0], PIER.x, PIER.from, 0)).toBe(true);
  });

  it('has three men on watch, who look away from him and leave the way to him free', () => {
    expect(WATCH.map((w) => w.who)).toEqual(['suitcase', 'crocodile', 'tommy']);
    for (const w of WATCH) {
      expect(Math.cos(w.yaw)).toBeGreaterThan(0.5);
      expect(Math.abs(w.x - PIER.x)).toBeGreaterThan(PIER.wide / 2 + 0.8);
    }
  });

  it('is looked at from over the jetty, from further off on a tall screen', () => {
    for (const aspect of [0.5, 1.7]) {
      const [x, y, z] = eyeOf(floatLook(aspect));
      expect(Math.abs(x)).toBeLessThan(3);
      expect(y).toBeGreaterThan(PLANKS + 3);
      expect(z).toBeGreaterThan(8);
    }
    expect(floatLook(0.5).far).toBeGreaterThan(floatLook(1.7).far);
    expect(floatLook(0.46).far).toBeGreaterThan(floatLook(0.56).far + 3);
  });
});
