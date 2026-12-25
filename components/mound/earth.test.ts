import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Vec3 } from '@/lib/art/mound-shape';
import { bakeEarth, innerEarth, innerMound, outerEarth, outerMound, sunOn } from './earth';
import { skin } from './nets';

const ball = (x: number, y: number, z: number) => Math.hypot(x, y, z) - 3;
const up: Vec3 = [0, 1, 0];

/** Runs a material's own shader changes over three's shader. */
function built(m: THREE.MeshStandardMaterial) {
  const s = {
    uniforms: {} as Record<string, THREE.IUniform>,
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  };
  m.onBeforeCompile(s as never, null as never);
  return s;
}

describe('light worked out ahead', () => {
  it('lights the side the sun is on and shades what stands behind', () => {
    const lit = sunOn(ball, up);
    expect(lit([0, 3, 0], up)).toBeGreaterThan(0.9);
    expect(lit([0, -8, 0], up)).toBe(0);
  });

  it('gives each spot its way out, its openness and what the lamps throw on it', () => {
    const lamp = { at: [5, 0, 0] as Vec3, colour: new THREE.Color(1, 0.5, 0.1), k: 4 };
    const g = bakeEarth(skin(ball, [-5, -5, -5], [5, 5, 5], 1), ball, 1, () => 1, [lamp]);
    const [p, n, glow, open] = ['position', 'normal', 'aGlow', 'aOpen'].map((k) =>
      g.getAttribute(k),
    );
    let [near, far] = [0, 0];
    for (let i = 0; i < p.count; i++) {
      expect(p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i)).toBeGreaterThanOrEqual(-0.01);
      expect(open.getX(i)).toBeGreaterThan(0.9);
      if (p.getX(i) > 2.6) near = Math.max(near, glow.getX(i));
      if (p.getX(i) < -2.6) far = Math.max(far, glow.getX(i));
    }
    expect(near).toBeGreaterThan(far * 5);
  });
});

describe('the two skins of the mound', () => {
  it('stand on the ground outside, and end at the doorway inside', () => {
    const out = outerMound([0.5, 0.5, 0.7], 3);
    out.computeBoundingBox();
    expect(out.boundingBox?.max.y).toBeGreaterThan(55);
    const hollow = innerMound([], 1.6);
    const [p, index] = [hollow.attributes.position, hollow.index?.array ?? []];
    expect(index.length).toBeGreaterThan(3000);
    for (const i of index) expect(p.getZ(i)).toBeLessThan(-16);
  });

  it('are painted by their own shaders, sharing how deep you are', () => {
    for (const m of [outerEarth(), innerEarth()]) {
      const s = built(m);
      expect(s.uniforms.uDeep).toBeDefined();
      expect(s.vertexShader).toContain('vOpen = aOpen');
      expect(s.fragmentShader).toContain('vGlow * diffuseColor.rgb');
    }
  });
});
