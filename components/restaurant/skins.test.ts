import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { linen, marble, plaster, tin } from './skins';

describe('what the restaurant is made of', () => {
  it('draws plaster, tin, marble and linen in the shader, each its own', () => {
    const all = [plaster(), tin(), marble(), linen()];
    expect(new Set(all.map((m) => m.customProgramCacheKey())).size).toBe(4);
    for (const m of all) {
      const shader = {
        uniforms: {},
        vertexShader: THREE.ShaderLib.standard.vertexShader,
        fragmentShader: THREE.ShaderLib.standard.fragmentShader,
      };
      const before = shader.fragmentShader;
      m.onBeforeCompile(shader as never, null as never);
      expect(shader.fragmentShader).not.toBe(before);
    }
  });
});
