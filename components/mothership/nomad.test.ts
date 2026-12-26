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
  it('has one face of black glass that fills the hood up to the cloth, and no goggles', () => {
    const r = buildRebel('nomad');
    r.group.updateMatrixWorld(true);
    const part = (name: string) => find(r.group, (o) => o.userData.part === name) as THREE.Mesh[];
    expect(find(r.group, (o) => o.userData.lens || o.userData.goggles)).toHaveLength(0);
    const [face] = part('face glass');
    const head = face.parent as THREE.Object3D;
    const at = new THREE.Box3().setFromObject(face);
    const [mid, size] = [at.getCenter(new THREE.Vector3()), at.getSize(new THREE.Vector3())];
    // From the middle out to the rim, up and to both sides: glass, then cloth, never a gap between.
    for (const a of [0, 0.4, 0.8, 1.2, 1.57, 1.9]) {
      for (const side of [-1, 1]) {
        const met: string[] = [];
        for (let k = 0; k <= 1.12; k += 0.02) {
          const from = new THREE.Vector3(
            mid.x + (side * Math.sin(a) * k * size.x) / 2,
            mid.y + (Math.cos(a) * k * size.y) / 2,
            3,
          );
          const h = hit(new THREE.Raycaster(from, new THREE.Vector3(0, 0, -1)), head);
          const name = h?.object.userData.part ?? 'nothing';
          if (name !== met.at(-1)) met.push(name);
        }
        expect(met.slice(0, 2)).toEqual(['face glass', 'hood soft']);
      }
    }
    // From behind there is only cloth: the hood has no hole in it.
    for (const x of [-0.08, 0, 0.08]) {
      const behind = new THREE.Raycaster(
        new THREE.Vector3(x, mid.y, -3),
        new THREE.Vector3(0, 0, 1),
      );
      expect(hit(behind, r.group).object.userData.part).toBe('hood weave');
    }
    r.dispose();
  });

  it('holds his lance straight up in his fist, its foot on the floor, however he moves', () => {
    const r = buildRebel('nomad');
    const [lance] = find(r.group, (o) => o.userData.lance);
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

  it('brings the fork down at whoever he strikes, still in his fist, and stands it up again', () => {
    const r = buildRebel('nomad');
    const [lance] = find(r.group, (o) => o.userData.lance);
    const [fork] = find(r.group, (o) => o.userData.fork);
    const [burn] = find(r.group, (o) => o.userData.burn);
    const forearm = find(r.group, (o) => o.userData.part === 'bracer metal')[1];
    const foe = new THREE.Vector3(0.3, 1.2, 3.2);
    const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
    r.strike(foe, 0.5);
    r.update(1, 0);
    expect(burn.visible).toBe(false);
    r.strike(foe);
    r.update(1.1, 0);
    r.group.updateMatrixWorld(true);
    expect(burn.visible).toBe(true);
    expect(at(burn).distanceTo(foe)).toBeLessThan(0.05);
    const way = at(fork).sub(at(lance)).normalize();
    expect(way.dot(foe.clone().sub(at(lance)).normalize())).toBeGreaterThan(0.999);
    const wrist = (forearm.parent as THREE.Object3D).localToWorld(new THREE.Vector3(0, -0.32, 0));
    expect(wrist.distanceTo(at(lance))).toBeLessThan(0.12);
    r.strike(null);
    r.update(1.2, 0);
    r.group.updateMatrixWorld(true);
    expect(at(fork).x).toBeCloseTo(at(lance).x, 3);
    expect(burn.visible).toBe(false);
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
