import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SMALL } from '@/lib/art/small-robots';
import { oneSkin } from './one-skin';
import { smallRobot } from './robot';

const still = { phase: 0, speed: 0, go: 0, t: 0 };
const boxOf = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(o, true);
};

describe('a small robot as one drawing', () => {
  it('is one mesh as tall as the robot it was made of', () => {
    const tall = boxOf(smallRobot(DEFAULT_SMALL, null, false).group);
    const r = oneSkin(smallRobot(DEFAULT_SMALL, null, false));
    r.show(still);
    const meshes: THREE.Mesh[] = [];
    r.group.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes.push(o);
    });
    expect(meshes).toHaveLength(1);
    expect(boxOf(r.group).max.y).toBeCloseTo(tall.max.y, 1);
  });

  it('is never measured by its corners, which the page lets go of on Mars (spare.ts)', () => {
    const { group } = oneSkin(smallRobot(DEFAULT_SMALL, null, false));
    const skin = group.getObjectByName('one skin') as THREE.SkinnedMesh;
    expect(skin.boundingSphere?.radius).toBeGreaterThan(0.5);
  });

  it('is bent by its arms: with its hands up it reaches higher', () => {
    const r = oneSkin(smallRobot({ ...DEFAULT_SMALL, hat: 'none' }, null, false));
    const skin = r.group.getObjectByName('one skin') as THREE.SkinnedMesh;
    const hand = (up: number) => {
      r.show(still, undefined, [
        [0.1, up, 0.1],
        [-0.1, up, 0.1],
      ]);
      r.group.updateMatrixWorld(true);
      const [ix, p] = [skin.geometry.attributes.skinIndex, new THREE.Vector3()];
      let top = -9;
      for (let i = 0; i < ix.count; i++)
        if (ix.getX(i) === 4) top = Math.max(top, skin.getVertexPosition(i, p).y);
      return top;
    };
    expect(hand(0.8)).toBeGreaterThan(hand(0.4) + 0.2);
  });
});
