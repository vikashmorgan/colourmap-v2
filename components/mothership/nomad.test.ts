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

/** The first thing a ray meets; the glow of the lance needs a camera to be asked. */
const hit = (ray: THREE.Raycaster, g: THREE.Object3D) => {
  ray.camera = new THREE.PerspectiveCamera();
  return ray.intersectObject(g, true)[0];
};

describe('the Nomad', () => {
  it('wears a hood round a dark globe, with one amber lens facing forward', () => {
    const r = buildRebel('nomad');
    r.group.updateMatrixWorld(true);
    const lens = find(r.group, (o) => o.userData.lens) as THREE.Mesh[];
    expect(lens).toHaveLength(1);
    expect((lens[0].material as THREE.Material).userData.amber).toBe('glass');
    const at = new THREE.Box3().setFromObject(lens[0]);
    expect(Math.abs(at.max.x + at.min.x)).toBeLessThan(0.05);
    const ahead = new THREE.Raycaster(
      new THREE.Vector3(0.03, (at.min.y + at.max.y) / 2, 3),
      new THREE.Vector3(0, 0, -1),
    );
    expect(hit(ahead, r.group).object).toBe(lens[0]);
    // From behind there is only cloth: the hood has no hole in it.
    for (const x of [-0.08, 0, 0.08]) {
      const behind = new THREE.Raycaster(
        new THREE.Vector3(x, (at.min.y + at.max.y) / 2, -3),
        new THREE.Vector3(0, 0, 1),
      );
      expect(hit(behind, r.group).object.userData.part).toBe('hood weave');
    }
    r.dispose();
  });

  it('holds his lance straight up in his fist, its foot on the floor, however he moves', () => {
    const r = buildRebel('nomad');
    const [spark] = find(r.group, (o) => o.userData.spark);
    const lance = spark.parent as THREE.Object3D;
    const forearm = find(r.group, (o) => o.userData.part === 'bracer metal')[1];
    for (const [t, w] of [
      [0, 0],
      [1.3, 0],
      [0.4, 1],
    ]) {
      r.update(t, w);
      r.group.updateMatrixWorld(true);
      const up = new THREE.Vector3(0, 1, 0).transformDirection(lance.matrixWorld);
      expect(up.y).toBeCloseTo(1, 4);
      expect(Math.abs(new THREE.Box3().setFromObject(lance).min.y)).toBeLessThan(0.1);
      // The wrist is right behind the fist on the shaft.
      const wrist = (forearm.parent as THREE.Object3D).localToWorld(new THREE.Vector3(0, -0.32, 0));
      expect(wrist.distanceTo(lance.getWorldPosition(new THREE.Vector3()))).toBeLessThan(0.1);
    }
    r.dispose();
  });

  it('keeps his free hand under the cloak as he walks', () => {
    const r = buildRebel('nomad');
    const hand = find(r.group, (o) => o.userData.part === 'bracer metal')[0];
    for (let t = 0; t < 1; t += 0.12) {
      r.update(t, 1);
      r.group.updateMatrixWorld(true);
      const wrist = (hand.parent as THREE.Object3D).localToWorld(new THREE.Vector3(0, -0.3, 0));
      const ahead = new THREE.Raycaster(wrist.clone().setZ(3), new THREE.Vector3(0, 0, -1));
      expect(hit(ahead, r.group).object.userData.part).toBe('cloak weave');
    }
    r.dispose();
  });
});
