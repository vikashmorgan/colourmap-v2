import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type SunHole, shaftGrains, sunShafts, WAKE } from './sun-shafts';

const hole = (x: number): SunHole => ({
  at: new THREE.Vector3(x, 20, 0),
  across: new THREE.Vector3(1, 0, 0),
  up: new THREE.Vector3(0, 0, 1),
  r: 3,
  far: 25,
});

describe('the sun standing in the dust', () => {
  it('is one shaft from each window to where its light lands', () => {
    const m = sunShafts([hole(0), hole(40)]);
    const box = new THREE.Box3().setFromBufferAttribute(
      m.geometry.attributes.position as THREE.BufferAttribute,
    );
    expect(box.max.y).toBeCloseTo(20);
    expect(box.min.y).toBeLessThan(20);
    expect(box.max.x - box.min.x).toBeGreaterThan(40);
    expect(m.geometry.attributes.position.count).toBe(
      2 * sunShafts([hole(0)]).geometry.attributes.position.count,
    );
  });

  it('has as many grains in each as it is asked for', () => {
    const p = shaftGrains([hole(0), hole(40)], 10);
    expect(p.userData.grains).toBe(20);
    expect(p.geometry.attributes.position.count).toBe(20);
  });

  it('feels no bike until one goes by', () => {
    expect(WAKE.uWake.value.w).toBe(0);
  });
});
