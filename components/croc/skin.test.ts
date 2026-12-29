import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { JACK, jackSkin } from './skin';

describe("Crocodile Jack's skin", () => {
  it('draws each hide, cloth and metal as a kind of its own', () => {
    const kinds = Object.values(JACK).map((c) => c.paint);
    expect(new Set(kinds).size).toBe(kinds.length);
  });

  it('finds every place it writes itself into', () => {
    const { vertexShader, fragmentShader } = THREE.ShaderLib.physical;
    const shader = { uniforms: {} as Record<string, unknown>, vertexShader, fragmentShader };
    const heart = { value: 1 };
    const mat = jackSkin(null, heart);
    mat.onBeforeCompile(shader as never, null as never);
    expect(shader.uniforms.uHeart).toBe(heart);
    for (const word of [
      'jBloom(',
      'jPrint(',
      'roughnessFactor = jRough',
      'metalnessFactor = jMetal',
      'jHigh != 0.0',
      'jLit * uHeart',
    ])
      expect(shader.fragmentShader, word).toContain(word);
    expect(shader.vertexShader).toContain('vLook = aLook');
  });
});
