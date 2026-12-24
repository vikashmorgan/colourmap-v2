import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from './mars-city';
import { FALLEN_RING, inGap, onRing, RING_GAP, ringSolids } from './mars-ring';
import { ARENA } from './space';

describe('the fallen ring', () => {
  it('stands half sunk in the sand, inside the field', () => {
    const f = FALLEN_RING;
    expect(f.y - f.r).toBeLessThan(0);
    expect(f.y + f.r).toBeGreaterThan(700);
    expect(Math.hypot(f.x, f.z) + f.r).toBeLessThan(ARENA);
  });

  it('is solid along its band, open in the middle and where it broke', () => {
    const solids = ringSolids(0);
    const hit = (p: [number, number, number]) => solids.some((s) => insideSolid(s, p));
    expect(hit(onRing(Math.PI / 2))).toBe(true);
    expect(hit(onRing(Math.PI * 0.9))).toBe(true);
    expect(hit([FALLEN_RING.x, FALLEN_RING.y, FALLEN_RING.z])).toBe(false);
    expect(hit(onRing((RING_GAP[0] + RING_GAP[1]) / 2))).toBe(false);
    expect(inGap(RING_GAP[0] + 0.1 + Math.PI * 2)).toBe(true);
  });

  it('has the ground to itself', () => {
    const others = marsCitySolids(0).filter((s) => s.tag !== 'ring');
    for (const s of ringSolids(0)) {
      if (s.kind !== 'ball' || s.pos[1] < 0) continue;
      expect(others.some((o) => insideSolid(o, s.pos, s.r))).toBe(false);
    }
  });

  it('faces the middle of the fight, so the moon hangs in it from there', () => {
    const { x, z, yaw } = FALLEN_RING;
    const l = Math.hypot(x, z);
    // The band's own sideways direction is square to the way back to the middle.
    expect(Math.cos(yaw) * (x / l) - Math.sin(yaw) * (z / l)).toBeCloseTo(0, 2);
  });
});
