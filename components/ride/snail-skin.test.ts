import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bodyShade, bodySkin, cometFire, flexUniforms, shellSkin, trailSkin } from './snail-skin';

type Shader = THREE.WebGLProgramParametersWithUniforms;
/** What a patched material hands the graphics chip. */
const compiled = (m: THREE.Material, lib: THREE.ShaderLibShader) => {
  const s = { ...lib, uniforms: { ...lib.uniforms } } as unknown as Shader;
  m.onBeforeCompile(s, null as unknown as THREE.WebGLRenderer);
  return s;
};

describe('what the snail is made of', () => {
  it('bends its body and its shadow by the same numbers', () => {
    const flex = flexUniforms();
    const skin = compiled(bodySkin(null, flex), THREE.ShaderLib.physical);
    const shade = compiled(bodyShade(flex), THREE.ShaderLib.depth);
    for (const s of [skin, shade]) {
      expect(s.uniforms.uTuck).toBe(flex.uTuck);
      expect(s.vertexShader).toContain('flexed(position)');
      expect(s.vertexShader).not.toContain('#include <begin_vertex>');
    }
  });

  it('has a copper shell that glows with its own heat', () => {
    const heat = { value: 0 };
    const s = compiled(shellSkin(null, heat), THREE.ShaderLib.physical);
    heat.value = 0.7;
    expect(s.uniforms.uHeat.value).toBe(0.7);
    expect(s.fragmentShader).toContain('uHeat *');
  });

  it('burns only while it is a comet', () => {
    const fire = cometFire();
    fire.set(3, 0);
    expect(fire.group.visible).toBe(false);
    fire.set(3, 1);
    expect(fire.group.visible).toBe(true);
    expect(fire.group.children).toHaveLength(2);
    fire.dispose();
  });

  it('lays its trail over the sand without hiding it', () => {
    const m = trailSkin();
    expect(m.transparent).toBe(true);
    expect(m.depthWrite).toBe(false);
  });
});
