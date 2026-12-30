import { describe, expect, it } from 'vitest';
import {
  BIRDS,
  LONE,
  LONE_IDS,
  letterBirds,
  loneSolids,
  onLone,
  SCRAP_GATE,
} from './lone-buildings';
import { insideSolid, type MarsSolid, marsCitySolids } from './mars-city';
import { Bars, barsOf, ownFloor, ROAM } from './roam-land';
import { MARS_GROUND } from './space';

const middle = (s: MarsSolid): [number, number, number] =>
  s.kind === 'ball'
    ? [s.pos[0], s.pos[2], s.r]
    : s.kind === 'column'
      ? [s.x, s.z, s.r]
      : [
          (s.min[0] + s.max[0]) / 2,
          (s.min[2] + s.max[2]) / 2,
          Math.hypot(s.max[0] - s.min[0], s.max[2] - s.min[2]) / 2,
        ];

describe('the three lone buildings', () => {
  it('stand alone: nothing else within 300 m, on open desert you can ride to', () => {
    const others = marsCitySolids(0).filter((s) => !s.tag.startsWith('lone'));
    for (const id of LONE_IDS) {
      const { x, z } = LONE[id];
      expect(Math.hypot(x - ROAM.x, z - ROAM.z)).toBeLessThan(ROAM.r - 300);
      expect(ownFloor(x, z)).toBeNull();
      for (const s of others) {
        const [sx, sz, r] = middle(s);
        expect(Math.hypot(sx - x, sz - z) - r, `${id} and ${s.tag}`).toBeGreaterThan(300);
      }
    }
  });

  it('are part of the land, and turned as they are drawn', () => {
    const all = marsCitySolids(MARS_GROUND);
    for (const s of loneSolids(MARS_GROUND)) expect(all).toContainEqual(s);
    const b = { ...LONE.post, x: 100, z: 50 };
    // A quarter turn brings the front (+z) round to +x.
    const [x, z] = onLone({ ...b, quarter: 1 }, 0, 10);
    expect([x, z]).toEqual([110, 50]);
    expect(onLone({ ...b, quarter: 0 }, 3, 10)).toEqual([103, 60]);
  });

  it('stop a ship in the lofts, but leave the ways beneath open', () => {
    const solids = loneSolids(0);
    const hit = (id: keyof typeof LONE, x: number, y: number, z: number) => {
      const [wx, wz] = onLone(LONE[id], x, z);
      return solids.some((s) => insideSolid(s, [wx, y, wz]));
    };
    expect(hit('post', 0, 52, 0)).toBe(true);
    expect(hit('station', 5, 30, -3)).toBe(true);
    expect(hit('scrap', 0, 60, 0)).toBe(true);
    const bars = new Bars(barsOf(solids));
    const free = (id: keyof typeof LONE, x: number, z: number, r: number) => {
      const at = onLone(LONE[id], x, z);
      const [hx, hz] = bars.hold(at, r);
      return Math.hypot(hx - at[0], hz - at[1]) < 0.001;
    };
    expect(free('post', 0, 0, 1.2)).toBe(true);
    for (let z = -30; z <= 30; z += 2)
      expect(free('scrap', (SCRAP_GATE.x0 + SCRAP_GATE.x1) / 2, z, 4)).toBe(true);
    expect(free('scrap', 0, 0, 2)).toBe(false);
  });
});

describe('the letter birds', () => {
  it('circle the lofts, never far off, and move smoothly the way they look', () => {
    for (let t = 0; t < 300; t += 1.7) {
      const now = letterBirds(t);
      const next = letterBirds(t + 0.1);
      expect(now).toHaveLength(BIRDS);
      now.forEach((b, i) => {
        expect(Math.hypot(b.x, b.z)).toBeGreaterThan(11);
        expect(Math.hypot(b.x, b.z)).toBeLessThan(60);
        expect(b.y).toBeGreaterThan(30);
        expect(b.y).toBeLessThan(66);
        expect(Math.abs(b.wing)).toBeLessThanOrEqual(1);
        const [dx, dz] = [next[i].x - b.x, next[i].z - b.z];
        expect(Math.hypot(dx, dz)).toBeLessThan(2.5);
        expect(dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw)).toBeGreaterThan(0);
      });
    }
  });
});
