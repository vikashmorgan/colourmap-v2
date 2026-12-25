import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from '@/lib/art/mars-city';
import { DEVILS, dustDevils, lampField, searchlights, trafficLanes } from './mars-life';

describe('life over Mars', () => {
  it('draws all lamps as one piece', () => {
    const m = lampField([
      { at: [0, 1, 2], colour: '#ff0000', size: 5 },
      { at: [3, 4, 5], colour: '#ffffff', size: 9, blink: 2 },
    ]);
    expect(m.userData.lamps).toBe(2);
    const at = m.geometry.getAttribute('aAt');
    expect([at.getX(1), at.getY(1), at.getZ(1)]).toEqual([3, 4, 5]);
  });

  it('keeps the street lanes clear of every building', () => {
    const solids = marsCitySolids(0);
    for (const l of trafficLanes().filter((x) => x.from[1] === 62)) {
      for (let u = 0; u <= 1; u += 0.01) {
        const p: [number, number, number] = [
          l.from[0] + (l.to[0] - l.from[0]) * u,
          62,
          l.from[2] + (l.to[2] - l.from[2]) * u,
        ];
        expect(solids.some((s) => insideSolid(s, p, 12))).toBe(false);
      }
    }
  });

  it('sweeps the searchlights and walks the dust devils', () => {
    for (const mesh of [searchlights(), dustDevils()]) {
      const a = new THREE.Matrix4();
      const b = new THREE.Matrix4();
      (mesh.userData.tick as (t: number) => void)(1);
      mesh.getMatrixAt(0, a);
      (mesh.userData.tick as (t: number) => void)(20);
      mesh.getMatrixAt(0, b);
      expect(a.equals(b)).toBe(false);
    }
  });

  it('keeps the dust devils out on the plain, off the city and the railway', () => {
    const solids = marsCitySolids(0);
    // the whole walk, close enough together that a pier cannot slip between two steps
    const steps = Array.from({ length: 9 }, (_, i) => i / 4 - 1);
    for (const d of DEVILS)
      for (const x of steps)
        for (const z of steps)
          expect(
            solids.some((s) => insideSolid(s, [d.x + x * d.stray, 40, d.z + z * d.stray], 40)),
          ).toBe(false);
  });
});
