import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { banded, chance, clothMaterial, drift, type Weft, weave } from './cloth';

/** A flat cloth a metre wide, hanging two metres down. */
const flat: Weft = (u, v) => ({ p: new THREE.Vector3(u, -2 * v, 0), free: v });
const lowest = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox?.min.y ?? 0;
};

describe('desert cloth', () => {
  it('measures itself in metres, so its threads are one size everywhere', () => {
    const uv = weave(flat, [10, 10], { base: '#400000', band: '#c0a060' }).attributes.uv;
    expect(uv.getX(uv.count - 1)).toBeCloseTo(1);
    expect(uv.getY(uv.count - 1)).toBeCloseTo(2);
  });

  it('is tied at the top and loose at the hem', () => {
    const free = weave(flat, [4, 4], { base: '#400000', band: '#c0a060' }).attributes.aFree;
    expect(free.getX(0)).toBe(0);
    expect(free.getX(free.count - 1)).toBe(1);
  });

  it('is torn shorter, never longer, and its threads hang below the tear', () => {
    const dye = { base: '#400000', band: '#c0a060', torn: 0.4, seed: 3 };
    const torn = weave(flat, [40, 10], dye);
    expect(lowest(torn)).toBeGreaterThan(-2);
    const at = torn.attributes.position;
    const hem = Array.from({ length: 41 }, (_, i) => at.getY(at.count - 41 + i));
    expect(Math.max(...hem) - Math.min(...hem)).toBeGreaterThan(0.1);
    expect(lowest(weave(flat, [40, 10], { ...dye, fringe: true }))).toBeLessThan(lowest(torn));
  });

  it('is dyed in bands', () => {
    expect(banded(0.7)).toBe(1);
    expect(banded(0.3)).toBe(0);
    const c = weave(flat, [2, 10], { base: '#000000', band: '#ffffff' }).attributes.color;
    expect(c.getX(7 * 3)).toBeGreaterThan(c.getX(3 * 3) + 0.5);
  });

  it('has the same chance every time', () => {
    expect(chance(4, 2)).toBe(chance(4, 2));
    expect(drift(2.5, 1)).toBeCloseTo((chance(2, 1) + chance(3, 1)) / 2);
  });

  it('blows with the time it is given and lets the sun through', () => {
    const wind = { value: 3 };
    const m = clothMaterial(null, wind);
    const s = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>',
      fragmentShader:
        '#include <common>\n#include <color_fragment>\n#include <lights_fragment_end>',
    };
    m.onBeforeCompile(s as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(s.uniforms.uWind).toBe(wind);
    expect(s.vertexShader).toContain('transformed += k *');
    expect(s.fragmentShader).toContain('directionalLights[ i ]');
  });
});
