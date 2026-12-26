import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Dye } from './cloth';
import { frill, kilt, RIBS, rib, scarf, thrown, wound } from './garments';

const dye: Dye = { base: '#401010', band: '#a08040', seed: 2 };
const box = (all: THREE.BufferGeometry[]) => {
  const b = new THREE.Box3();
  for (const g of all) {
    g.computeBoundingBox();
    b.union(g.boundingBox as THREE.Box3);
  }
  return b;
};
/** How far round from the back (radians) the nearest point under a height is. */
const slit = (all: THREE.BufferGeometry[], below: number) => {
  let near = Math.PI;
  for (const g of all) {
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++)
      if (at.getY(i) < below)
        near = Math.min(near, Math.PI - Math.abs(Math.atan2(at.getX(i), at.getZ(i))));
  }
  return near;
};

describe('what the desert lizards wear', () => {
  it('streams a scarf out behind, one end longer', () => {
    const b = box(scarf([8, 10], dye, 1.2));
    expect(b.min.z).toBeLessThan(-1);
    expect(b.max.z).toBeLessThan(0.3);
  });

  it('leaves a kilt open behind for the tail', () => {
    expect(slit(kilt(0.5, [12, 8], dye, dye), -0.1)).toBeGreaterThan(0.35);
    expect(box(kilt(0.5, [12, 8], dye, dye)).min.y).toBeCloseTo(-0.455, 1);
  });

  it('slits a cloak from the waist down, and not over it', () => {
    const line: [number, number][] = [
      [0.13, 0.7],
      [0.45, 0.4],
      [0.55, -0.8],
    ];
    const halves = [
      [0.6, 3.14],
      [-3.14, -0.6],
    ].map(([from, to]) => thrown({ line, from, to, vent: 0.4 }, [40, 40], dye));
    expect(slit(halves, -0.75)).toBeGreaterThan(0.25);
    expect(slit(halves, 1)).toBeLessThan(0.05);
  });

  it('winds strips close to a limb', () => {
    const b = box(wound(-0.1, 0.1, 0.05, 0.06, [16, 1], dye, false));
    expect(b.max.x).toBeLessThan(0.08);
    expect(b.max.y).toBeCloseTo(0.1);
    expect(wound(-0.1, 0.1, 0.05, 0.06, [16, 1], dye)).toHaveLength(2);
  });

  it('opens the crest behind the head, its cloth inside its ribs', () => {
    const top = rib((RIBS - 1) / 2, 1);
    expect(top.y).toBeGreaterThan(0.7);
    expect(top.z).toBeLessThan(0);
    const b = box([frill([44, 8], dye)]);
    expect(b.max.y).toBeLessThan(top.y);
    expect(b.max.x).toBeCloseTo(-b.min.x, 1);
  });
});
