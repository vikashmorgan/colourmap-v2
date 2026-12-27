import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { scaleSkin, TONES } from './scale-skin';

const lightness = (c: string) => new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }).l;

describe('scales', () => {
  it('are earth colours: a pale belly, a darker back, never black', () => {
    for (const t of Object.values(TONES)) {
      expect(lightness(t.belly)).toBeGreaterThan(lightness(t.back));
      expect(lightness(t.back)).toBeGreaterThan(lightness(t.dark));
      expect(lightness(t.dark)).toBeGreaterThan(0.02);
    }
    expect(TONES.stalker.bands).toBeGreaterThan(TONES.hunter.bands);
  });

  it('are drawn by the material itself, in the colours of its kind', () => {
    const mat = scaleSkin('stalker', null);
    // A cut leaves this material its own way of drawing.
    expect(mat.userData.living).toBe(true);
    const { vertexShader, fragmentShader } = THREE.ShaderLib.standard;
    const shader = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader, fragmentShader };
    mat.onBeforeCompile(shader as never, null as never);
    expect(shader.vertexShader).toContain('aSkin');
    expect(shader.fragmentShader).toContain('scales(');
    expect(shader.uniforms.uBack.value).toEqual(new THREE.Color(TONES.stalker.back));
    expect(shader.uniforms.uBands.value).toBe(TONES.stalker.bands);
  });
});
