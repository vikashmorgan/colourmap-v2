import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TILES, tile } from '@/lib/art/sky-lab-shapes';
import { labLight } from './colour';
import { Tiles } from './tiles';

const placeOf = (x: Tiles, i: number) => {
  const m = new THREE.Matrix4();
  x.mesh.getMatrixAt(i, m);
  return new THREE.Vector3().setFromMatrixPosition(m).toArray();
};
const go = (x: Tiles, secs: number, hand: [number, number, number] | null = null) => {
  for (let t = 0; t < secs; t += 1 / 30) x.update(0, 1 / 30, 1, hand);
};

describe('tiles that float', () => {
  it('fly from one idea to the next, and arrive', () => {
    const x = new Tiles('boxes', labLight());
    x.update(0, 0, 1, null);
    const from = placeOf(x, 0);
    x.way = 1;
    x.update(0, 1 / 30, 1, null);
    const to = tile('boxes', 1, 0, 1, 0, 0).at;
    const half = placeOf(x, 0);
    expect(half).not.toEqual(from);
    expect(Math.abs(half[0] - to[0]) + Math.abs(half[1] - to[1])).toBeGreaterThan(0.05);
    go(x, 3);
    placeOf(x, 0).forEach((v, k) => {
      expect(v).toBeCloseTo(to[k], 2);
    });
  });
  it('hide the tiles an idea does not need', () => {
    const x = new Tiles('cards', labLight());
    go(x, 1);
    const size = x.mesh.geometry.attributes.aSize;
    expect(
      Array.from({ length: TILES }, (_, i) => size.getX(i)).filter((v) => v > 0.01),
    ).toHaveLength(8);
  });
  it('warm up and come closer under your hand, and stay warm a little while', () => {
    const x = new Tiles('boxes', labLight());
    go(x, 1);
    expect(x.chosen).toBe(0);
    const at = tile('boxes', 0, 7, 1, 0, 0).at;
    go(x, 0.2, [at[0], at[1], 0.35]);
    expect(x.chosen).toBeGreaterThan(0);
    expect(placeOf(x, 7)[2]).toBeGreaterThan(at[2] + 0.1);
    go(x, 1);
    expect(x.chosen).toBeGreaterThan(0);
    go(x, 12);
    expect(x.chosen).toBe(0);
  });
});
