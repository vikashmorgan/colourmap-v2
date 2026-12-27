import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { V } from '@/components/dali/solids';
import { EAR_KINDS } from './ears';
import { putEar } from './head';
import { shop } from './kit';
import { TONES } from './tones';

const p = shop(null, false);
const boxOf = (kind: (typeof EAR_KINDS)[number], side: number) => {
  const g = new THREE.Group();
  putEar({ p, g, t: TONES.rebel }, kind, side, V(side * 0.09, 0, 0));
  return new THREE.Box3().setFromObject(g, true);
};

describe('the ears', () => {
  it.each(EAR_KINDS)('%s is big, and stands out from the side of the head', (kind) => {
    const box = boxOf(kind, 1);
    const size = box.getSize(new THREE.Vector3());
    expect(Math.max(size.y, size.z)).toBeGreaterThan(0.08);
    expect(box.max.x).toBeGreaterThan(0.115);
    expect(box.min.x).toBeGreaterThan(0.05);
  });

  it.each(EAR_KINDS)('%s is as far out and as far back on both sides', (kind) => {
    const [r, l] = [boxOf(kind, 1), boxOf(kind, -1)];
    expect(-l.min.x).toBeCloseTo(r.max.x, 1);
    expect(l.min.z).toBeCloseTo(r.min.z, 1);
  });

  it("rounds the rebels' ears on the outside, with an antenna that stands well above them", () => {
    for (const kind of ['dome', 'shell', 'pebble', 'cushion'] as const)
      for (const side of [-1, 1]) {
        const box = boxOf(kind, side);
        expect(box.max.y).toBeGreaterThan(0.12);
        expect(box.max.y).toBeGreaterThan(-box.min.y * 1.8);
        expect(-box.min.z).toBeGreaterThan(box.max.z);
      }
  });

  it('sweeps horns, feathers and pipes to the back', () => {
    for (const kind of ['horn', 'wings', 'exhaust'] as const)
      for (const side of [-1, 1]) {
        const box = boxOf(kind, side);
        expect(-box.min.z).toBeGreaterThan(box.max.z);
      }
  });
});
