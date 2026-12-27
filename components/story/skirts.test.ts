import * as THREE from 'three';
import { expect, it } from 'vitest';
import { withSkirts } from './skirts';

/** A rock with one flat side, `y` high, lying over x 0 to 20 and z 0 to 20. */
const rock = (y: number) => {
  const lod = new THREE.LOD();
  const g = new THREE.PlaneGeometry(20, 20, 2, 2).rotateX(-Math.PI / 2);
  lod.addLevel(new THREE.Mesh(g, new THREE.MeshBasicMaterial()), 0);
  lod.position.set(10, y, 10);
  return new THREE.Group().add(lod);
};
const patch = { x: -30, z: -30, wide: 80, long: 80, cell: 2 };
const floor = (x: number) => x * 0.01;

it('raises the ground to a thin skirt, and leaves the rest as it was', () => {
  const on = withSkirts(floor, rock(1.2), patch);
  expect(on(10, 10)).toBeCloseTo(1.2);
  expect(on(11.3, 7.7)).toBeCloseTo(1.2);
  expect(on(-10, 10)).toBe(floor(-10));
  // Beyond the land it was read for.
  expect(on(500, 0)).toBe(floor(500));
});

it('takes neither what is buried nor what is rock for a skirt', () => {
  expect(withSkirts(floor, rock(-1), patch)(10, 10)).toBe(floor(10));
  expect(withSkirts(floor, rock(9), patch)(10, 10)).toBe(floor(10));
  expect(withSkirts(floor, new THREE.Group(), patch)(10, 10)).toBe(floor(10));
});
