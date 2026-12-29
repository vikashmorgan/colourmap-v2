import * as THREE from 'three';
import { expect, it } from 'vitest';
import { deadRadio, wreckRadio } from './dead-radio';

it('is a set as high as a chest with a tall aerial, and nothing on it glows', () => {
  const g = deadRadio();
  const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  expect(size.y).toBeGreaterThan(4);
  expect(size.x).toBeLessThan(3);
  g.traverse((o) => expect(o.userData.light).toBeFalsy());
});

it('lies low in the sand by the wreck, dark until its dial comes on', () => {
  const { group, dial } = wreckRadio();
  expect(dial.visible).toBe(false);
  const size = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
  expect(size.y).toBeLessThan(2);
});
