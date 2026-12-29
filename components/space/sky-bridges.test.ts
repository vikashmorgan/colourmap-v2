import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { eyeMiddle, MARS_BRIDGES, onBridge } from '@/lib/art/mars-bridges';
import { skyBridges } from './sky-bridges';

describe('the sky bridges', () => {
  const group = skyBridges();
  group.updateMatrixWorld(true);
  const near = (i: number) => (group.children[i].children[0] as THREE.LOD).levels[0].object;

  it('draws every bridge of the plan, near and far', () => {
    for (const [i, b] of MARS_BRIDGES.entries()) {
      expect(group.children[i].userData.bridge).toBe(b.kind);
      expect((group.children[i].children[0] as THREE.LOD).levels).toHaveLength(2);
      const box = new THREE.Box3().setFromObject(near(i));
      for (const [x, z] of [b.from, b.to]) {
        expect(x).toBeGreaterThan(box.min.x - 20);
        expect(x).toBeLessThan(box.max.x + 20);
        expect(z).toBeGreaterThan(box.min.z - 20);
        expect(z).toBeLessThan(box.max.z + 20);
      }
      expect(b.y).toBeGreaterThan(box.min.y);
      expect(b.y).toBeLessThan(box.max.y);
    }
  });

  it('leaves the eye open to fly through', () => {
    const i = MARS_BRIDGES.findIndex((b) => b.kind === 'eye');
    const b = MARS_BRIDGES[i];
    const mid = eyeMiddle(b);
    const [from, to] = [onBridge(b, mid, 5, -80), onBridge(b, mid, 5, 80)].map(
      (p) => new THREE.Vector3(...p),
    );
    const ray = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 160);
    expect(ray.intersectObject(near(i), true)).toHaveLength(0);
  });
});
