import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bakeStill } from './bake';

const meshes = (g: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o);
  });
  return out;
};

describe('merging still pieces', () => {
  it('draws many pieces of one material as one, in the same places', () => {
    const g = new THREE.Group();
    g.position.set(5, 0, 0);
    const mat = new THREE.MeshLambertMaterial();
    for (const x of [0, 10, 20]) {
      const arm = new THREE.Group();
      arm.position.x = x;
      const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), mat);
      m.position.y = 3;
      m.userData.tag = x + 1;
      arm.add(m);
      g.add(arm);
    }
    const before = new THREE.Box3().setFromObject(g);
    bakeStill(g);
    expect(meshes(g)).toHaveLength(1);
    const after = new THREE.Box3().setFromObject(g);
    expect(after.min.distanceTo(before.min)).toBeLessThan(1e-4);
    expect(after.max.distanceTo(before.max)).toBeLessThan(1e-4);
    // What stood there can still be asked.
    let tags = 0;
    g.traverse((o) => {
      if (o.userData.tag) tags++;
    });
    expect(tags).toBe(3);
  });

  it('leaves alone what moves, what is hidden and what you see through', () => {
    const g = new THREE.Group();
    const solid = new THREE.MeshLambertMaterial();
    const glass = new THREE.MeshLambertMaterial({ transparent: true });
    const box = () => new THREE.BoxGeometry(1, 1, 1);
    const mover = new THREE.Group();
    mover.userData.moving = true;
    mover.add(new THREE.Mesh(box(), solid));
    const off = new THREE.Mesh(box(), solid);
    off.visible = false;
    g.add(mover, off, new THREE.Mesh(box(), glass), new THREE.Mesh(box(), glass));
    bakeStill(g);
    expect(meshes(g)).toHaveLength(4);
  });
});
