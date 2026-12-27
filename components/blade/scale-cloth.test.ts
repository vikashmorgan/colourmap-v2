import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { skinAt } from '@/lib/art/flesh';
import { dressed, Loin } from './scale-cloth';
import { musclesOf } from './scale-man';

describe('what the living ones wear', () => {
  it.each([
    'hunter',
    'stalker',
  ] as const)('%s: lies on the skin, cloth and copper, on its bones', (kind) => {
    const { trunk, all } = musclesOf(kind);
    const worn = dressed(kind, trunk, all, null);
    expect(worn).toHaveLength(2);
    for (const { geo } of worn) {
      const p = geo.attributes.position;
      expect(geo.attributes.skinIndex.count).toBe(p.count);
      let far = 0;
      for (let i = 0; i < p.count; i += 5) {
        const d = skinAt(all, p.getX(i), p.getY(i), p.getZ(i));
        far = Math.max(far, d);
      }
      expect(far).toBeLessThan(0.3);
    }
  });

  it('swings the cloth out of the way of a knee', () => {
    const l = new Loin('hunter', null);
    const front = l.group.getObjectByName('front cloth') as THREE.Mesh;
    const reach = () => {
      front.geometry.computeBoundingBox();
      return front.geometry.boundingBox?.max.z ?? 0;
    };
    const down = [new THREE.Vector3(0.1, -0.45, 0), new THREE.Vector3(-0.1, -0.45, 0)];
    for (let i = 0; i < 60; i++) l.step(1 / 60, down);
    const still = reach();
    const up = [new THREE.Vector3(0.1, -0.1, 0.42), down[1]];
    for (let i = 0; i < 60; i++) l.step(1 / 60, up);
    expect(reach()).toBeGreaterThan(still + 0.15);
  });
});
