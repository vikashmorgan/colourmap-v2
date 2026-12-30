import * as THREE from 'three';
import { expect, it } from 'vitest';
import { Kit, place } from '@/components/lake/kit';
import { DRUM } from '@/lib/art/stance';
import { drinks, oilDrum, shotGlass } from './drum';

const sizeOf = (make: (k: Kit) => void) => {
  const k = new Kit(false);
  make(k);
  const g = k.done();
  g.computeBoundingBox();
  return g.boundingBox as THREE.Box3;
};

it('the drum is as high and as wide as those who lean on it think', () => {
  const b = sizeOf((k) => oilDrum(k, place(0, 0, 0)));
  expect(b.min.y).toBeCloseTo(0);
  // The candles stand a little higher.
  expect(b.max.y).toBeLessThan(DRUM.high + 0.12);
  expect(b.max.x).toBeCloseTo(DRUM.r, 1);
});
it('a glass fits a hand, and a full one has more in it', () => {
  const [full, empty] = (['oil', null] as const).map((of) => {
    const k = new Kit(false);
    shotGlass(k, new THREE.Matrix4(), of);
    return k.done().attributes.position.count;
  });
  expect(full).toBeGreaterThan(empty);
  const b = sizeOf((k) => shotGlass(k, new THREE.Matrix4(), 'gasoline'));
  expect(b.max.y - b.min.y).toBeLessThan(0.12);
});
it('the drinks stand on what they are put on', () => {
  expect(sizeOf((k) => drinks(k, place(0, 1.09, 0))).min.y).toBeCloseTo(1.09, 2);
});
