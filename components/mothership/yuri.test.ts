import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Fitted, type RobotChoice, rebelRobot } from './rebel-robot';
import { goldChain, goldRings, type Stance, YURI, yuriStands } from './yuri';

const stand = (choice: RobotChoice, fine = false) => {
  const d = rebelRobot('plain', null, choice, fine);
  d.root.updateMatrixWorld(true);
  return d;
};
/** Him with only what `put` hangs on him, and the box of what that is. */
function only(put: (b: Fitted) => void, on: (b: Fitted) => THREE.Object3D) {
  const box = new THREE.Box3();
  stand({
    ...YURI,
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

describe('Yuri', () => {
  it('stands whole, and lighter on a phone', () => {
    const d = stand(YURI);
    const { min, max } = new THREE.Box3().setFromObject(d.root, true);
    expect([...min.toArray(), ...max.toArray()].every(Number.isFinite)).toBe(true);
    expect(max.y - min.y).toBeGreaterThan(1.7);
    expect(triangles(d.root)).toBeLessThan(triangles(stand(YURI, true).root) * 0.7);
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
      const { min, max } = only(
        (b) => goldRings(b, b.site.p),
        (b) => b.arms[i].tip,
      );
      expect(max.y).toBeLessThan(-0.11);
      expect(max.z - min.z).toBeGreaterThan(0.06);
    }
  });

  it('has no star on him', () => {
    expect(YURI.star).toBeUndefined();
  });

  /** Where the middle of each fist is in his chest's space, and whether the bat is out. */
  const standing = (stance: Stance) => {
    const d = stand(YURI);
    yuriStands(d, null, false).update(0, stance);
    d.root.updateMatrixWorld(true);
    const [left, right] = d.arms.map(({ tip }) =>
      d.chest.worldToLocal(tip.localToWorld(new THREE.Vector3(0, -0.12, 0))),
    );
    const bat = d.chest.children.find((o) => o.userData.part === 'bat') as THREE.Object3D;
    return { d, left, right, bat };
  };

  it('crosses his arms in front of his chest, with no bat', () => {
    const { left, right, bat } = standing('crossed');
    expect(left.x).toBeLessThan(-0.1);
    expect(right.x).toBeGreaterThan(0.1);
    expect(Math.min(left.z, right.z)).toBeGreaterThan(0.25);
    expect(bat.visible).toBe(false);
  });

  it('holds the bat in his fist, over his shoulder and clear of his head', () => {
    const { d, right, bat } = standing('bat');
    expect(bat.visible).toBe(true);
    expect(bat.position.distanceTo(right)).toBeLessThan(0.02);
    const end = new THREE.Vector3(0, 0, 0.75).applyQuaternion(bat.quaternion).add(bat.position);
    expect(end.y).toBeGreaterThan(0.8);
    expect(end.z).toBeLessThan(0);
    expect(new THREE.Box3().setFromObject(bat, true).max.x).toBeLessThan(
      new THREE.Box3().setFromObject(d.head, true).min.x,
    );
  });

  it('leaves the bat away when he only stands there', () => {
    expect(standing('easy').bat.visible).toBe(false);
  });

  it('has one set of rings when his hands are fists', () => {
    const { d } = standing('easy');
    for (const { tip } of d.arms)
      expect(tip.children.filter((o) => o.userData.part === 'rings')).toHaveLength(1);
  });
});
