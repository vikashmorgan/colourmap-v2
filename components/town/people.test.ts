import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Crowd, figure } from './people';

describe('one of the crowd', () => {
  it.each([
    'rebel',
    'pirate',
  ] as const)('makes a %s of about 3 m, standing on the ground', (side) => {
    const g = figure(side);
    g.computeBoundingBox();
    const b = g.boundingBox as THREE.Box3;
    expect(b.min.y).toBeCloseTo(0, 1);
    expect(b.max.y).toBeGreaterThan(2.9);
    expect(b.max.y).toBeLessThan(3.3);
    expect(g.attributes.position.count / 3).toBeLessThan(3000);
  });

  it('leaves the Rebels’ legs to be seen under short cloth: no robes', () => {
    const g = figure('rebel');
    const [p, what] = [g.attributes.position, g.attributes.aWhat];
    for (let i = 0; i < p.count; i++)
      if (what.getX(i) === 1 || what.getX(i) === 2) expect(p.getY(i)).toBeGreaterThan(0.9);
  });
});

describe('the crowd', () => {
  it('is one drawing, each in their own cloth and place', () => {
    const c = new Crowd('rebel', [0, 0.5, 1]);
    expect(c.mesh.count).toBe(3);
    c.put(1, [4, 2, 6], 0, 1.1, 0, 0);
    c.put(2, [0, 0, 0], 0, 0, 0, 0);
    c.done();
    const m = new THREE.Matrix4();
    c.mesh.getMatrixAt(1, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).toArray()).toEqual([4, 2, 6]);
    expect(m.getMaxScaleOnAxis()).toBeCloseTo(1.1);
    // Somebody drawn in full, or in front of the camera, is not drawn here.
    c.mesh.getMatrixAt(2, m);
    expect(m.getMaxScaleOnAxis()).toBe(0);
    const one = c.mesh.geometry.attributes.aOne as THREE.BufferAttribute;
    expect(one.getX(0)).not.toBe(one.getX(2));
  });
});
