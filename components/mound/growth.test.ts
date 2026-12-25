import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ROOMS } from '@/lib/art/mound-hunt';
import { inside } from '@/lib/art/mound-shape';
import { COMBS, EGGS, growth, lampsInside } from './growth';

describe('what grows in the mound', () => {
  it('keeps off the floor you fight on', () => {
    for (const s of [...COMBS, ...EGGS]) {
      if (s.at[1] > 0) continue;
      const off = Math.min(
        ...ROOMS.slice(1).map((r) => Math.hypot(s.at[0] - r.at[0], s.at[2] - r.at[1]) - r.r),
      );
      expect(off).toBeGreaterThan(0.9);
    }
  });

  it('is rooted: on the floor, or set into a wall', () => {
    for (const s of [...COMBS, ...EGGS])
      if (s.at[1] > 0) expect(inside(...s.at)).toBeGreaterThan(-0.1);
  });

  it('lights every room', () => {
    const lamps = lampsInside();
    for (const r of ROOMS.slice(1))
      expect(
        lamps.filter((l) => Math.hypot(l.at[0] - r.at[0], l.at[2] - r.at[1]) < r.r + 4).length,
      ).toBeGreaterThan(6);
  });

  it('is drawn in a few goes, whatever the count', () => {
    const { group } = growth();
    expect(group.children).toHaveLength(4);
    for (const c of group.children) {
      const m = c as THREE.InstancedMesh;
      expect(m).toBeInstanceOf(THREE.InstancedMesh);
      expect([...m.instanceMatrix.array].every(Number.isFinite)).toBe(true);
    }
  });
});
