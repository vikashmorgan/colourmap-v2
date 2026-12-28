import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CYBORGS, cyborgShape } from './cyborgs';

const box = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox as THREE.Box3;
};

describe('the women from human to robot', () => {
  it('go from more human to more robotic, the last with robotic heads', () => {
    const steps = CYBORGS.map((c) => c.robot);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(new Set(steps).size).toBe(5);
    for (const c of CYBORGS) {
      expect(Boolean(c.face)).toBe(c.robot < 5);
      expect(Boolean(c.mask)).toBe(c.robot === 5);
    }
    expect(CYBORGS[0].arms).toBe('own');
    expect(CYBORGS.slice(1).every((c) => c.arms !== 'own')).toBe(true);
  });

  it('stand on the floor at a grown height on five bones, light enough for a phone', () => {
    for (const c of CYBORGS) {
      const g = cyborgShape(c, 'drink', false);
      const b = box(g);
      expect(Math.abs(b.min.y)).toBeLessThan(0.03);
      expect(b.max.y).toBeGreaterThan(1.7);
      expect(b.max.y).toBeLessThan(2.05);
      expect((g.index?.count ?? 0) / 3).toBeLessThan(45_000);
      const bone = g.getAttribute('skinIndex');
      const used = new Set(Array.from({ length: bone.count }, (_, i) => bone.getX(i)));
      expect(used.size).toBe(5);
      const p = g.getAttribute('position').array;
      expect(p.every(Number.isFinite)).toBe(true);
    }
  }, 60_000);

  it('hold every pose of the party', () => {
    const high = (['cheer', 'dance', 'talk', 'lean'] as const).map(
      (d) => box(cyborgShape(CYBORGS[4], d, false)).max.y,
    );
    expect(high[0]).toBeGreaterThan(high[2]);
    expect(high[1]).toBeGreaterThan(high[2]);
    expect(high[3]).toBeGreaterThan(1.6);
  }, 60_000);
});
