import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHIP_COLOURS } from '@/lib/art/space-paint';
import { ballScene, SHEET } from './metal-balls';
import { shipHull } from './ship-paint';

const balls = (wear: 'clean' | 'worn' | 'damaged') => {
  const out: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>[] = [];
  ballScene(wear, null).traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o as (typeof out)[number]);
  });
  return out;
};

describe('the metal balls', () => {
  it('makes one ball for each ship metal, in its own material and grid place', () => {
    const all = balls('clean');
    expect(all).toHaveLength(SHIP_COLOURS.length);
    expect(SHEET.cols * SHEET.rows).toBeGreaterThanOrEqual(all.length);
    all.forEach((b, i) => {
      expect(b.material.metalness).toBe(shipHull(SHIP_COLOURS[i].id).metalness);
      expect(Math.floor(b.parent?.position.x ?? -1)).toBe(i % SHEET.cols);
      expect(Math.floor(-(b.parent?.position.y ?? 1))).toBe(Math.floor(i / SHEET.cols));
    });
  });

  it('wears the chosen finish, like the ship', () => {
    for (const b of balls('worn')) {
      expect(b.material.userData.skin.cast).toBe(true);
      expect(b.material.userData.wear.value.x).toBe(0);
    }
    for (const b of balls('damaged')) {
      expect(b.material.userData.skin.cast).toBe(false);
      expect(b.material.userData.wear.value.x).toBe(1);
    }
  });
});
