import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { pauldron, type Weapon, weapon } from './scrap';

const box = (all: THREE.BufferGeometry[]) => {
  const b = new THREE.Box3();
  for (const g of all) {
    g.computeBoundingBox();
    b.union(g.boundingBox as THREE.Box3);
  }
  return b;
};

describe('what they made out of wrecks', () => {
  it.each<Weapon>([
    'cleaver',
    'hook',
    'spear',
    'mast',
  ])('%s runs through the fist, with something hot on it', (kind) => {
    const { metal, glow } = weapon(kind);
    const b = box(metal.map((p) => p.geo));
    expect(b.min.y).toBeLessThan(-0.1);
    expect(b.max.y).toBeGreaterThan(0.6);
    expect(glow).toHaveLength(1);
    expect(b.clone().expandByScalar(0.02).containsBox(box(glow))).toBe(true);
  });

  it('turns every edge forward', () => {
    for (const kind of ['cleaver', 'hook'] as const)
      expect(box(weapon(kind).glow).min.z).toBeGreaterThan(0);
  });

  it('hangs a plate on the side it is asked to', () => {
    const [left, right] = [1, -1].map((s) => box(pauldron(s, 0.1).map((p) => p.geo)));
    expect(left.max.x).toBeCloseTo(-right.min.x);
    expect(left.max.x).toBeGreaterThan(0.1);
  });
});
