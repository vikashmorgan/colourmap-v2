import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Coat, furMaterial, furOn, hairTriangles } from './fur';
import { V } from './solids';

const skin = new THREE.SphereGeometry(1, 24, 16);
const coat = (o: Partial<Coat> = {}): Coat => ({
  count: 400,
  long: () => 0.1,
  tint: (_p, u) => new THREE.Color(u, 0, 0),
  lay: () => V(0, -1, 0),
  wide: 0.01,
  lift: 0.5,
  seed: 3,
  ...o,
});
const triangles = (g: THREE.BufferGeometry) => (g.index?.count ?? 0) / 3;

describe('fur', () => {
  it('grows out of the skin, no longer than asked, darker at the root', () => {
    const g = furOn(skin, coat());
    expect(triangles(g)).toBe(hairTriangles(400, true));
    const p = g.attributes.position;
    let top = 0;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getY(i), p.getZ(i));
      expect(r).toBeGreaterThan(0.94);
      top = Math.max(top, r);
    }
    expect(top).toBeGreaterThan(1.03);
    expect(top).toBeLessThan(1.12);
    expect(g.attributes.color.getX(0)).toBe(0);
  });

  it('is far lighter on a phone', () => {
    const phone = triangles(furOn(skin, coat(), false));
    expect(phone).toBe(hairTriangles(400, false));
    expect(phone).toBeLessThan(hairTriangles(400, true) / 10);
  });

  it('leaves bare what has no hair', () => {
    const g = furOn(skin, coat({ long: (p) => (p.y > 0 ? 0.1 : 0) }));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) expect(p.getY(i)).toBeGreaterThan(-0.12);
  });

  it('is the same every time, and lit from both sides alike', () => {
    const at = () => Array.from(furOn(skin, coat({ count: 5 })).attributes.position.array);
    expect(at()).toEqual(at());
    const m = furMaterial(null);
    const s = { fragmentShader: '#include <normal_fragment_begin>' };
    m.onBeforeCompile(s as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(s.fragmentShader).toContain('faceDirection = 1.0');
  });
});
