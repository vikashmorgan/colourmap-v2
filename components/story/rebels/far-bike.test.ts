import * as THREE from 'three';
import { expect, it } from 'vitest';
import { PARKED } from '@/components/ride/bike-kit';
import { buildHoverBike } from '@/components/ride/hover-bike';
import { fromFar } from './far-bike';

const cost = (g: THREE.Object3D) => {
  let [pieces, points] = [0, 0];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    pieces++;
    points += o.geometry.index?.count ?? o.geometry.attributes.position.count;
  });
  return { pieces, points };
};

it('from afar a bike is the same size, in far fewer pieces', () => {
  const near = buildHoverBike(new THREE.Texture(), false, 'chopper');
  near.update(PARKED);
  const was = cost(near.group);
  const far = fromFar(near.group);
  expect(cost(near.group)).toEqual(was);
  const now = cost(far);
  expect(now.pieces).toBeLessThan(was.pieces / 2);
  expect(now.points).toBeLessThan(was.points);
  const size = (g: THREE.Object3D) =>
    new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  expect(size(far).z).toBeGreaterThan(size(near.group).z * 0.6);
});
