import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { AMBER, amberField, amberGlass, spaceWindow } from './amber';

describe('his amber', () => {
  it('runs from a deep amber middle to a yellower edge', () => {
    const deep = new THREE.Color(AMBER.deep);
    const edge = new THREE.Color(AMBER.edge);
    expect(edge.g / edge.r).toBeGreaterThan(deep.g / deep.r);
    expect(edge.b).toBeLessThan(edge.g);
  });

  it('makes a flat field round a centre, brighter when it glows', () => {
    const m = amberField(5, [1, 2], 1.5);
    expect(m.uniforms.uR.value).toBe(5);
    expect(m.uniforms.uC.value.toArray()).toEqual([1, 2]);
    expect(m.uniforms.uEdge.value.x).toBeCloseTo((0xf2 / 255) * 1.5, 2);
    expect(m.userData.amber).toBe('field');
  });

  it('makes matte glass with no light in it (so no white highlight)', () => {
    const g = amberGlass();
    expect(g.userData.amber).toBe('glass');
    expect(g.lights).toBe(false);
    expect(g.fragmentShader).not.toMatch(/specular/);
  });

  it('makes a window onto space that twinkles with time', () => {
    const w = spaceWindow(7, 3);
    expect(w.uniforms.uR.value).toBe(7);
    expect(w.uniforms.uSeed.value).toBe(3);
    expect(w.userData.amber).toBe('space');
  });
});
