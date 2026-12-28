import * as THREE from 'three';
import { expect, it } from 'vitest';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { boarded } from './boarded';
import { copperSkin, Forge } from './copper';
import { chance } from './mars-land';

it('covers a round window with planks or scrap, flat against it', () => {
  for (const how of ['planks', 'scrap'] as const) {
    const f = new Forge();
    boarded(f, 3, 0, chance(7), how);
    const g = f.finish(new THREE.Vector3(...MARS_LIGHT), [], [], copperSkin());
    const { min, max } = new THREE.Box3().setFromObject(g);
    // From rim to rim, and a little over it.
    for (const k of ['x', 'z'] as const) {
      expect(min[k]).toBeLessThan(-2.6);
      expect(max[k]).toBeGreaterThan(2.6);
      expect(max[k] - min[k]).toBeLessThan(11);
    }
    expect(max.y - min.y).toBeLessThan(1.5);
  }
});
