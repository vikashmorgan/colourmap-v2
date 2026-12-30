import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WORKS } from '@/lib/art/communist-insides';
import { lowest, racerParts } from './racer-parts';
import { roofAt } from './works';

describe('what the works make', () => {
  it('has parts small enough for the belt, each round its own middle', () => {
    for (const [name, part] of Object.entries(racerParts(null, false))) {
      const size = new THREE.Box3().setFromObject(part);
      const long = size.getSize(new THREE.Vector3());
      expect(Math.max(long.x, long.y, long.z), name).toBeLessThan(1.9);
      expect(Math.max(long.x, long.y, long.z), name).toBeGreaterThan(0.8);
      expect(lowest(part), name).toBeCloseTo(-size.min.y);
    }
  });

  it('has a round roof: highest in the middle, down to the walls', () => {
    expect(roofAt(0)).toBe(WORKS.high + WORKS.rise);
    expect(roofAt(WORKS.half)).toBe(WORKS.high);
    expect(roofAt(-4)).toBeCloseTo(roofAt(4));
  });
});
