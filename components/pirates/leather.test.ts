import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hide, type Leather } from './leather';
import { paints } from './paint';

const parts = ['common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_maps'];
const compile = (m: THREE.MeshPhysicalMaterial) => {
  const s = { uniforms: {}, fragmentShader: parts.map((p) => `#include <${p}>`).join('\n') };
  m.onBeforeCompile(s as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return s as { uniforms: Record<string, { value: THREE.Color }>; fragmentShader: string };
};

describe('leather', () => {
  it.each<Leather>(['croc', 'lizard', 'worn'])('%s is drawn in its own colours', (kind) => {
    const m = hide(kind, paints(null, true), '#200000', '#800000', '#000010');
    expect(m.defines?.[kind.toUpperCase()]).toBe('');
    expect('USE_UV' in (m.defines ?? {})).toBe(true);
    const s = compile(m);
    expect(s.uniforms.hB.value.getHexString()).toBe('800000');
    expect(s.fragmentShader).toContain('leather(vUv,hH)');
    expect(s.fragmentShader).toContain('roughnessFactor=hR');
  });

  it('shines on crocodile, shimmers on lizard, and is dull when worn', () => {
    const p = paints(null, true);
    const [croc, lizard, worn] = (['croc', 'lizard', 'worn'] as const).map((k) =>
      hide(k, p, '#000000', '#ffffff', '#000000'),
    );
    expect(croc.clearcoat).toBeGreaterThan(worn.clearcoat);
    expect(lizard.iridescence).toBeGreaterThan(0);
    expect(croc.iridescence).toBe(0);
  });

  it('looks at fewer scales on a phone, as a program of its own', () => {
    const [a, b] = [true, false].map((f) => hide('croc', paints(null, f), '#1', '#2', '#3'));
    expect(Number(a.defines?.REACH)).toBeGreaterThan(Number(b.defines?.REACH));
    expect(a.customProgramCacheKey()).not.toBe(b.customProgramCacheKey());
  });
});
