import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type MushroomLook, mushroomShape } from './street-mushroom';

const look: MushroomLook = {
  foot: [0, 0, 0],
  top: [0.6, 4, 0.3],
  wide: 1,
  thick: 0.15,
  crown: '#8e1408',
  rim: '#d8481a',
  seed: 2,
};
const box = (g: THREE.BufferGeometry) =>
  new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute);
/** How far the farthest and the nearest point of a slice is from its middle. */
const slice = (g: THREE.BufferGeometry, from: number, to: number) => {
  const p = g.attributes.position;
  const all = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]).filter(
    ([, y]) => y >= from && y <= to,
  );
  const mid = [0, 2].map((k) => all.reduce((s, v) => s + v[k], 0) / all.length);
  return Math.max(...all.map(([x, , z]) => Math.hypot(x - mid[0], z - mid[1])));
};

describe('a mushroom of the kitchens', () => {
  it('stands on its foot and carries its cap where it was asked to', () => {
    const { flesh, gills } = mushroomShape(look);
    expect(box(flesh).min.y).toBeCloseTo(0, 1);
    expect(box(flesh).max.y).toBeGreaterThan(4.4);
    const mid = box(gills).getCenter(new THREE.Vector3());
    expect(mid.distanceTo(new THREE.Vector3(...look.top))).toBeLessThan(0.2);
    for (const g of [flesh, gills])
      for (const x of g.attributes.position.array) expect(Number.isFinite(x)).toBe(true);
  });

  it('keeps its warts on the cap, whichever one it is', () => {
    for (const small of [true, false])
      for (let seed = 0; seed < 12; seed++) {
        const { flesh } = mushroomShape({ ...look, warts: true, small, seed });
        expect(flesh.attributes.position.array.every(Number.isFinite)).toBe(true);
        expect(box(flesh).max.x).toBeLessThan(look.top[0] + 1.25 * look.wide);
      }
  });

  it('swells at its foot, like something that grew', () => {
    const { flesh } = mushroomShape(look);
    expect(slice(flesh, -0.1, 0.05)).toBeGreaterThan(1.5 * slice(flesh, 1.6, 2));
  });

  it('is never the same twice, and has fewer corners when small', () => {
    const [a, b] = [mushroomShape(look), mushroomShape({ ...look, seed: 3 })];
    expect([...a.flesh.attributes.position.array]).not.toEqual([
      ...b.flesh.attributes.position.array,
    ]);
    const small = mushroomShape({ ...look, small: true }).flesh.index as THREE.BufferAttribute;
    expect(small.count).toBeLessThan((a.flesh.index as THREE.BufferAttribute).count / 1.5);
  });
});
