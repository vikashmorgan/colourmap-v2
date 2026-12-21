import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { AMBER, amberField, amberGlass, RING_RED, ringLight, spaceWindow } from './amber';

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

  it('draws its stars without the sine hash that streaked on phones', () => {
    const w = spaceWindow(7, 3);
    expect(w.fragmentShader).toMatch(/precision highp float/);
    expect(w.fragmentShader).not.toMatch(/43758/);
  });
});

describe('the red-orange ring light', () => {
  it('runs from a deep red edge to a hot yellow heart', () => {
    const deep = new THREE.Color(RING_RED.deep);
    const hot = new THREE.Color(RING_RED.hot);
    expect(deep.r).toBeGreaterThan(deep.g * 3);
    expect(hot.g / hot.r).toBeGreaterThan(deep.g / deep.r);
  });

  it('makes a glowing ring of the asked size, whole by default', () => {
    const l = ringLight(10);
    const box = new THREE.Box3().setFromObject(l.mesh).getSize(new THREE.Vector3());
    expect(box.x).toBeGreaterThan(20);
    expect(l.material.uniforms.uArc.value).toBe(1);
    expect(l.material.blending).toBe(THREE.AdditiveBlending);
    expect(l.material.depthWrite).toBe(false);
  });

  it('can be a half ring behind slats, and breathes with time', () => {
    const l = ringLight(4, { arc: 0.5, slats: 18, facing: Math.PI });
    expect(l.material.uniforms.uArc.value).toBe(0.5);
    expect(l.material.uniforms.uSlats.value).toBe(18);
    l.update(3);
    expect(l.material.uniforms.uTime.value).toBe(3);
    expect(ringLight(4, { arc: 7 }).material.uniforms.uArc.value).toBe(1);
  });
});
