import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { goldChain, goldRings, ZLATOV } from './oligarch';
import { type Fitted, type RobotChoice, rebelRobot } from './rebel-robot';

const stand = (choice: RobotChoice, fine = false) => {
  const d = rebelRobot('plain', null, choice, fine);
  d.root.updateMatrixWorld(true);
  return d;
};
/** Him with only what `put` hangs on him, and the box of what that is. */
function only(put: (b: Fitted) => void, on: (b: Fitted) => THREE.Object3D) {
  const box = new THREE.Box3();
  stand({
    ...ZLATOV,
    extra: (b) => {
      const before = new Set(on(b).children);
      put(b);
      const [more] = on(b).children.filter((o) => !before.has(o));
      box.setFromObject(more, true);
      box.applyMatrix4(on(b).matrixWorld.clone().invert());
      return () => {};
    },
  });
  return box;
}
function triangles(root: THREE.Object3D) {
  let n = 0;
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  return n;
}

describe('Arkady Zlatov', () => {
  it('stands whole, and lighter on a phone', () => {
    const d = stand(ZLATOV);
    const { min, max } = new THREE.Box3().setFromObject(d.root, true);
    expect([...min.toArray(), ...max.toArray()].every(Number.isFinite)).toBe(true);
    expect(max.y - min.y).toBeGreaterThan(1.7);
    expect(triangles(d.root)).toBeLessThan(triangles(stand(ZLATOV, true).root) * 0.7);
    expect(() => d.sway(1, 1)).not.toThrow();
  });

  it('wears his chain in front of his chest, on both sides alike', () => {
    const { min, max } = only(goldChain, (b) => b.chest);
    expect(max.z).toBeGreaterThan(0.15);
    expect(min.y).toBeGreaterThan(0.25);
    expect(min.y).toBeLessThan(0.33);
    expect(max.x + min.x).toBeCloseTo(0, 1);
  });

  it('has rings on the fingers of both hands', () => {
    for (const i of [0, 1]) {
      const { min, max } = only(goldRings, (b) => b.arms[i].tip);
      expect(max.y).toBeLessThan(-0.11);
      expect(max.z - min.z).toBeGreaterThan(0.06);
    }
  });

  it('has no star on him', () => {
    expect(ZLATOV.star).toBeUndefined();
  });
});
