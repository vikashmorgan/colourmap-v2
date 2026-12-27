import * as THREE from 'three';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { WATCHER } from '@/lib/art/canyon';
import { MARS_GROUND } from '@/lib/art/space';
import { Canyon } from './canyon';

const floor = () => MARS_GROUND;
let canyon: Canyon;
beforeAll(() => {
  canyon = new Canyon(floor);
});
afterAll(() => canyon.dispose());

it('is rock with hard edges, rooted in the sand, in three drawings', () => {
  const drawn: THREE.Mesh[] = [];
  canyon.group.traverse((o) => {
    if (o instanceof THREE.Mesh) drawn.push(o);
  });
  expect(drawn).toHaveLength(3);
  const crags = canyon.group.getObjectByName('crags') as THREE.Mesh;
  expect((crags.material as THREE.MeshStandardMaterial).flatShading).toBe(true);
  const box = new THREE.Box3().setFromObject(crags);
  expect(box.min.y).toBeLessThan(MARS_GROUND);
  expect(box.max.y - MARS_GROUND).toBeGreaterThan(40);
});

it('leaves the ridges to the outpost where the outpost itself stands', () => {
  const bare = new Canyon(floor, false);
  expect(bare.group.children).toHaveLength(canyon.group.children.length - 1);
  bare.dispose();
});

it('has him stand with both boots on the stone, turned to whoever looks, until he is gone', () => {
  const man = canyon.group.getObjectByName('watcher') as THREE.Object3D;
  expect(man.position.toArray()).toEqual(WATCHER);
  const eye = new THREE.Object3D();
  for (const [dx, dz] of [
    [30, 40],
    [-50, 10],
  ]) {
    eye.position.set(WATCHER[0] + dx, 0, WATCHER[2] + dz);
    canyon.update(eye);
    const front = new THREE.Vector3(0, 0, 1).applyEuler(man.rotation);
    expect(front.dot(new THREE.Vector3(dx, 0, dz).normalize())).toBeCloseTo(1);
  }
  expect(man.visible).toBe(true);
  canyon.update(eye, false);
  expect(man.visible).toBe(false);
});
