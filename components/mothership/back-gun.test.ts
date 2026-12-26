import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from './rebels';

const find = (g: THREE.Object3D, is: (o: THREE.Object3D) => boolean) => {
  const all: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (is(o)) all.push(o);
  });
  return all;
};

/** Where a point of the gun is, in the Hunter's own space. */
const at = (gun: THREE.Object3D, y: number) => gun.localToWorld(new THREE.Vector3(0, y, 0));

describe("the cowboy's laser machine gun", () => {
  const r = buildRebel('hunter');
  const [gun] = find(r.group, (o) => o.name === 'back gun');
  const [cloth] = find(r.group, (o) => o.userData.part === 'rag weave');

  it('lies across his back, its muzzle over his left shoulder, off the floor', () => {
    r.update(0, 0);
    r.group.updateMatrixWorld(true);
    const [muzzle, butt] = [at(gun, 0.75), at(gun, -0.36)];
    expect(muzzle.x).toBeGreaterThan(0.3);
    expect(butt.x).toBeLessThan(-0.15);
    for (const p of [muzzle, butt]) expect(p.z).toBeLessThan(-0.2);
    expect(new THREE.Box3().setFromObject(gun, true).min.y).toBeGreaterThan(0.6);
  });

  it('is what you see of him from behind, and leaves his mask clear from in front', () => {
    r.update(0, 0);
    r.group.updateMatrixWorld(true);
    const parts = new Set(find(gun, (o) => o instanceof THREE.Mesh));
    const middle = at(gun, 0.1);
    const behind = new THREE.Raycaster(
      new THREE.Vector3(middle.x, middle.y, -4),
      new THREE.Vector3(0, 0, 1),
    );
    expect(parts.has(behind.intersectObject(r.group, true)[0].object)).toBe(true);
    const box = new THREE.Box3().setFromObject(gun, true);
    expect(box.max.z).toBeLessThan(0);
  });

  it('rolls with his steps, and the cloth on it lifts in the wind of his walk', () => {
    const seen = (w: number) => {
      const [roll, lift]: number[][] = [[], []];
      for (let t = 0; t < 2; t += 0.1) {
        r.update(t, w);
        roll.push(gun.rotation.z);
        lift.push((cloth.parent as THREE.Object3D).rotation.x);
      }
      return {
        roll: Math.max(...roll) - Math.min(...roll),
        lift: lift.reduce((a, b) => a + b) / lift.length,
      };
    };
    const [still, walking] = [seen(0), seen(1)];
    expect(still.roll).toBeCloseTo(0, 6);
    expect(walking.roll).toBeGreaterThan(0.03);
    expect(walking.lift).toBeGreaterThan(still.lift + 0.3);
  });
});
