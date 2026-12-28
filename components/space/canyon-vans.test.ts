import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHOPS } from '@/lib/art/space-canyon-start';
import { CampForge, settleCamp } from './canyon-camp';
import { shellOver, VANS, wagon } from './canyon-vans';
import { COPPER } from './copper';

const made = (build: (f: CampForge) => void) => {
  const f = new CampForge(COPPER);
  build(f);
  const group = new THREE.Group();
  const lamps = settleCamp(group, f, 'made');
  return { lamps, box: new THREE.Box3().setFromObject(group) };
};

describe('the old vans and trucks', () => {
  it.each(VANS)('a %s is as big as one, with a light in it', (kind) => {
    const { lamps, box } = made((f) => wagon(f, kind, 4));
    const size = box.getSize(new THREE.Vector3());
    expect(size.y).toBeGreaterThan(5);
    expect(size.y).toBeLessThan(15);
    expect(size.z).toBeLessThan(18);
    expect(lamps.length).toBeGreaterThan(0);
  });

  it('stand on a deck when they are shops, short of the way', () => {
    for (const p of SHOPS) {
      if (p.kind !== 'van' && p.kind !== 'truck') continue;
      const kind = p.kind;
      const { box } = made((f) => wagon(f, kind, p.seed, p.sign));
      expect(-box.min.x).toBeLessThan(p.out);
      expect(box.min.y).toBeLessThan(-6);
    }
  });

  it('draws a body between two heights only', () => {
    const g = shellOver(
      [
        [-2, 1, 0, 3],
        [2, 1, 0, 3],
      ],
      1,
      2,
    );
    const box = new THREE.Box3().setFromBufferAttribute(
      g.attributes.position as THREE.BufferAttribute,
    );
    expect([box.min.y, box.max.y]).toEqual([1, 2]);
    expect([box.min.z, box.max.z]).toEqual([-2, 2]);
  });
});
