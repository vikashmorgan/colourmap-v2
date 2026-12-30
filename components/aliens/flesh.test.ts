import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { egg, V } from '@/components/dali/solids';
import { alienSkin, Clay, curve, F, FLESH_GLSL, ink, mirrored } from './flesh';

const SHADER = {
  uniforms: {},
  vertexShader: '#include <common>\n#include <begin_vertex>',
  fragmentShader:
    '#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <normal_fragment_maps>\n#include <emissivemap_fragment>',
};

describe('what an alien is made of', () => {
  it('puts every piece in one shape, each point with its colour and what it is', () => {
    const c = new Clay(0.3);
    c.ball(V(0, 0, 0), 0.01, '#ff0000', F.lamp);
    c.limb(curve([V(0, 0, 0), V(0, 0.1, 0)]), [0.01, 0.002], ['#000000', '#ffffff']);
    c.ring(V(0.1, 0, 0), 0.02, 0.5);
    c.leaf(curve([V(0, 0, 0), V(0, 0.1, 0.02)]), 0.02, V(0, 0, 1), [
      '#112244',
      '#8866cc',
      '#ccbbff',
    ]);
    c.sail(
      [
        [
          [0, 0, 0],
          [0.05, 0, 0],
          [0.1, 0.01, 0],
        ],
        [
          [0, 0.05, 0],
          [0.05, 0.05, 0],
          [0.1, 0.07, 0],
        ],
      ],
      ['#112244', '#8866cc', '#ccbbff'],
    );
    const g = c.done();
    const { position, normal, color, aLook } = g.attributes;
    for (const a of [normal, color, aLook]) expect(a.count).toBe(position.count);
    const kinds = new Set(Array.from({ length: aLook.count }, (_, i) => aLook.getX(i)));
    expect(kinds).toEqual(new Set([F.skin, F.lamp, F.gold, F.thin]));
    for (const x of position.array) expect(Number.isFinite(x)).toBe(true);
  });

  it('darkens the folds of a skin and leaves the rest its colour', () => {
    const c = new Clay();
    const pit = egg([0, 0, 0], [0.05, 0.05, 0.05]);
    const lobe = egg([0.08, 0, 0], [0.05, 0.05, 0.05]);
    c.hide(
      (x, y, z) => Math.min(pit(x, y, z), lobe(x, y, z)),
      [-0.07, -0.07, -0.07],
      [0.15, 0.07, 0.07],
      0.006,
      () => ink('#ffffff'),
      () => [0.5, 0.25],
    );
    const { position: p, color, aLook } = c.done().attributes;
    const lit: number[] = [];
    const deep: number[] = [];
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) < -0.03) lit.push(color.getX(i));
      if (Math.abs(p.getX(i) - 0.04) < 0.004) deep.push(color.getX(i));
    }
    expect(Math.min(...lit)).toBeGreaterThan(0.95);
    expect(Math.min(...deep)).toBeLessThan(0.8);
    expect([aLook.getY(0), aLook.getZ(0)]).toEqual([0.5, 0.25]);
  });

  it('mirrors a fin to the other side', () => {
    expect(
      mirrored([
        [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
      ]),
    ).toEqual([
      [
        [-1, 2, 3],
        [-4, 5, 6],
        [-7, 8, 9],
      ],
    ]);
  });

  it('has one skin that draws them all', () => {
    const m = alienSkin(null);
    const s = { ...SHADER } as unknown as THREE.WebGLProgramParametersWithUniforms;
    m.onBeforeCompile(s, null as unknown as THREE.WebGLRenderer);
    expect(s.vertexShader).toContain('vFlesh = aLook');
    expect(s.fragmentShader).toContain(FLESH_GLSL);
    expect(s.fragmentShader).toContain('float roughnessFactor = fRough');
    expect(m.customProgramCacheKey()).toBe('alien-flesh');
  });
});
