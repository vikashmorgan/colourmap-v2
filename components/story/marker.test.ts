import * as THREE from 'three';
import { expect, it } from 'vitest';
import { Marker } from './marker';

const slope = (x: number, z: number) => x * 0.2 - z * 0.1;
const eye = new THREE.Object3D();
const parts = (m: Marker) =>
  m.group.children as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];

it('is not there while there is nowhere you have to go', () => {
  const m = new Marker();
  expect(m.group.visible).toBe(false);
  m.show([3, 4], slope);
  expect(m.group.visible).toBe(true);
  m.show(null, slope);
  expect(m.group.visible).toBe(false);
});

it('lies on the ground as the ground lies there, also at the next place', () => {
  const m = new Marker();
  const [ring] = parts(m);
  for (const at of [
    [10, 20],
    [-40, 5],
  ] as const) {
    m.show(at, slope);
    const { position } = ring.geometry.attributes;
    for (let i = 0; i < position.count; i += 7) {
      const [x, z] = [at[0] + position.getX(i), at[1] + position.getZ(i)];
      const over = m.group.position.y + position.getY(i) - slope(x, z);
      expect(over).toBeGreaterThan(0);
      expect(over).toBeLessThan(0.2);
    }
  }
});

it('is seen from far off, and does not hide what stands in it close by', () => {
  const m = new Marker();
  const veil = parts(m)[1];
  m.show([0, 0], () => 0);
  const from = (far: number) => {
    eye.position.set(far, 0, 0);
    m.update(eye);
    return { high: veil.scale.y, full: veil.material.uniforms.uFull.value as number };
  };
  const [near, far] = [from(8), from(150)];
  expect(far.high).toBeGreaterThan(near.high);
  expect(near.full).toBeLessThan(far.full / 3);
});

it('is let go', () => {
  expect(() => new Marker().dispose()).not.toThrow();
});
