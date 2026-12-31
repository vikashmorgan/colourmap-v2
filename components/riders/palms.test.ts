import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Dressed } from '@/components/mothership/cowboy';
import { palmsDown } from './palms';

const joint = () => new THREE.Group();
const limb = (parent: THREE.Object3D) => {
  const [group, low, tip] = [joint(), joint(), joint()];
  parent.add(group.add(low.add(tip)));
  return { group, low, tip };
};

describe('palmsDown', () => {
  it('turns both palms down, the forearm and what draped before left alone', () => {
    const [root, hips, chest] = [joint(), joint(), joint()];
    root.add(hips.add(chest));
    const arms = [limb(chest), limb(chest)];
    const drape = vi.fn();
    const d = palmsDown({ root, hips, chest, arms, drape } as unknown as Dressed);
    chest.rotation.x = 0.3;
    arms.forEach((a, i) => {
      a.group.rotation.set(-1.1, 0.2, i ? -0.4 : 0.4);
      a.low.rotation.x = -0.6;
    });
    d.drape?.();
    expect(drape).toHaveBeenCalledOnce();
    root.updateMatrixWorld(true);
    arms.forEach((a, i) => {
      const [x, y, along] = [0, 1, 1].map((n) => new THREE.Vector3().setComponent(n, 1));
      const turn = a.tip.getWorldQuaternion(new THREE.Quaternion());
      // The left palm looks along -x, the right one along +x.
      const palm = x.applyQuaternion(turn).multiplyScalar(i ? 1 : -1);
      expect(palm.y).toBeLessThan(-0.5);
      along.applyQuaternion(a.low.getWorldQuaternion(new THREE.Quaternion()));
      expect(y.applyQuaternion(turn).dot(along)).toBeCloseTo(1);
    });
  });
});
