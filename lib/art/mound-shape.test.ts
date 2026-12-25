import { describe, expect, it } from 'vitest';
import { keepInMound, ROOMS, TUNNELS } from './mound-hunt';
import {
  bulk,
  COLUMNS,
  HOLES,
  inside,
  join,
  outside,
  SHAFTS,
  SPIRES,
  slope,
  spireRadius,
  strikeAt,
  type Vec3,
} from './mound-shape';

const ball = (x: number, y: number, z: number) => Math.hypot(x, y, z) - 3;

describe('joining shapes', () => {
  it('fills the corner between two that touch and leaves far ones alone', () => {
    expect(join(0, 0, 2)).toBeLessThan(0);
    expect(join(1, 9, 2)).toBe(1);
  });

  it('knows the way out of a shape, and where a line meets it', () => {
    expect(slope(ball, [3, 0, 0])[0]).toBeCloseTo(1);
    const hit = strikeAt(ball, [0, 0, -9], [0, 0, 1]);
    expect(hit?.[2]).toBeCloseTo(-3, 1);
    expect(strikeAt(ball, [0, 9, 0], [0, 1, 0], 20)).toBeNull();
  });
});

describe('the mound from outside', () => {
  it('is spires with broad feet and blunt tips', () => {
    for (const s of SPIRES) {
      expect(spireRadius(s, 0, 1)).toBeGreaterThan(spireRadius(s, s.high * 0.6, 1));
      expect(spireRadius(s, s.high, 1)).toBe(0);
      expect(bulk(s.at[0], 1, s.at[1])).toBeLessThan(0);
      expect(bulk(s.at[0], s.high + 6, s.at[1])).toBeGreaterThan(0);
    }
  });

  it('has one way in, open at the height you walk', () => {
    for (const [x, z] of TUNNELS[0].slice(0, 3)) expect(outside(x, 1.2, z)).toBeGreaterThan(0);
    // Beside the door it is solid.
    expect(outside(8, 1.2, -24)).toBeLessThan(0);
  });

  it('leaves the ground you fight on clear', () => {
    for (let a = 0; a < 6.28; a += 0.3)
      expect(outside(Math.sin(a) * ROOMS[0].r, 1, Math.cos(a) * ROOMS[0].r)).toBeGreaterThan(0);
  });
});

describe('the hollow inside', () => {
  it('is open wherever you can stand', () => {
    for (let i = 1; i < ROOMS.length; i++) {
      const { at, r } = ROOMS[i];
      for (let a = 0; a < 6.28; a += 0.25)
        for (const k of [0, 0.5, 1]) {
          const p = keepInMound([at[0] + Math.sin(a) * r * k, at[1] + Math.cos(a) * r * k], 3, 0.6);
          expect(inside(p[0], 1.2, p[1])).toBeLessThan(0);
        }
    }
    for (const path of TUNNELS)
      for (const [x, z] of path) expect(inside(x, 1.5, z)).toBeLessThan(0);
  });

  it('has solid earth under the floor and between the rooms', () => {
    for (const { at } of ROOMS.slice(1)) expect(inside(at[0], -1.5, at[1])).toBeGreaterThan(0);
    expect(inside(22, 2, -60)).toBeGreaterThan(0);
  });

  it('stands on columns, breathes through shafts, and has holes to look out of', () => {
    for (const c of COLUMNS) expect(inside(c.at[0], 3, c.at[1])).toBeGreaterThan(0);
    for (const s of SHAFTS) expect(inside(s.at[0], s.top - 4, s.at[1])).toBeLessThan(0);
    for (const h of HOLES) expect(inside(...h.at)).toBeLessThan(0);
  });

  it('meets the outside at the doorway without a step', () => {
    const [x, z]: [number, number] = [-1.6, -18.5];
    for (const way of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
    ] as Vec3[]) {
      const a = strikeAt(inside, [x, 1.5, z], way, 12);
      const b = strikeAt(outside, [x, 1.5, z], way, 12);
      if (!a || !b) throw new Error('no wall');
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(0.15);
    }
  });
});
