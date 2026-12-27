import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bent } from './bend';

describe('one piece that bends', () => {
  const made = () => {
    const [root, arm] = [new THREE.Group(), new THREE.Group()];
    arm.position.y = 1;
    root.add(arm);
    const g = new THREE.PlaneGeometry(1, 2, 1, 2).translate(0, 1, 0);
    const mat = new THREE.MeshStandardMaterial();
    const m = bent(
      root,
      g,
      mat,
      [root, arm],
      ({ y }) => [
        [0, y > 1 ? 0 : 1],
        [1, y > 1 ? 1 : 0],
      ],
      'sleeve weave',
    );
    return { root, arm, m, mat };
  };

  it('stays as it was sewn until a bone turns, and then follows only that one', () => {
    const { root, arm, m } = made();
    const at = (i: number) => m.getVertexPosition(i, new THREE.Vector3());
    const [top, foot] = [at(0), at(4)];
    expect(top.y).toBeCloseTo(2);
    arm.rotation.x = Math.PI / 2;
    root.updateMatrixWorld(true);
    expect(at(0).z).toBeCloseTo(1);
    expect(at(0).y).toBeCloseTo(1);
    expect(at(4).distanceTo(foot)).toBeCloseTo(0);
  });

  it('has a name and a material of its own, and knows its size beforehand', () => {
    const { m, mat } = made();
    expect(m.userData.part).toBe('sleeve weave');
    expect(m.material).not.toBe(mat);
    expect(m.boundingSphere?.radius).toBeGreaterThan(1);
    expect(m.boundingBox?.isEmpty()).toBe(false);
  });
});
