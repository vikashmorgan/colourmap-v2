import { describe, expect, it } from 'vitest';
import {
  LEDGE,
  lean,
  PATH,
  PEAK,
  pathAt,
  peakFloor,
  peakHeight,
  reachAt,
  TOWER,
  towerWide,
} from './radio-tower';
import { MARS_GROUND } from './space';

describe('the radio mountain', () => {
  it('is flat on top and goes under the sand at its foot', () => {
    expect(peakHeight(0, 0).y).toBeGreaterThan(PEAK.high - 0.5);
    expect(peakHeight(0, 0).flat).toBe(1);
    for (let a = -3; a < 3; a += 0.5) {
      const r = reachAt(a) + 50;
      expect(peakHeight(Math.cos(a) * r, Math.sin(a) * r).y).toBeLessThan(0);
    }
    expect(peakFloor(PEAK.x, PEAK.z)).toBeGreaterThan(MARS_GROUND + 290);
    expect(peakFloor(0, 0)).toBe(Number.NEGATIVE_INFINITY);
  });

  it('has a path you can walk from the foot to the gate, never steep and never a step', () => {
    // Lower down it comes out of the dunes.
    let last = { ...pathAt(0.12), y: peakHeight(pathAt(0.12).x, pathAt(0.12).z).y };
    for (let u = 0.125; u <= 1; u += 0.005) {
      const p = pathAt(u);
      const h = peakHeight(p.x, p.z);
      expect(h.on).toBeGreaterThan(0.9);
      expect(Math.abs(h.y - p.y)).toBeLessThan(5);
      const way = Math.hypot(p.x - last.x, p.z - last.z);
      expect((h.y - last.y) / way).toBeLessThan(0.92);
      last = { ...p, y: h.y };
    }
    expect(pathAt(1).a).toBeCloseTo(PATH.from + PATH.turns * Math.PI * 2);
  });

  it('widens to a ledge for the climbers', () => {
    const p = pathAt(LEDGE.u);
    for (const [x, z] of [
      [0, 0],
      [5, 0],
      [0, 5],
      [-5, 0],
      [0, -5],
    ])
      expect(Math.abs(peakHeight(p.x + x, p.z + z).y - p.y)).toBeLessThan(1.9);
  });

  it('carries a tower wide at the foot, narrow at the waist, leaning more the higher up', () => {
    expect(towerWide(0)).toBeGreaterThan(towerWide(TOWER.high * 0.6));
    expect(lean(0).map(Math.abs)).toEqual([0, 0]);
    expect(Math.hypot(...lean(79))).toBeGreaterThan(Math.hypot(...lean(30)));
  });
});
