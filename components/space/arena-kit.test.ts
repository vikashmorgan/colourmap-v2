import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  BIG,
  blows,
  deckSkin,
  dissolveNear,
  floorMesh,
  floorSkin,
  floorState,
  freeAll,
  heldFor,
  NEAR,
  NOISE_ONLY,
  shaftOfLight,
  shrunk,
  specks,
  V,
} from './arena-kit';

const compiled = (mat: THREE.Material) => {
  const s = {
    uniforms: {},
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  } as unknown as THREE.WebGLProgramParametersWithUniforms;
  mat.onBeforeCompile(s, null as unknown as THREE.WebGLRenderer);
  return s;
};

describe('what the arenas share', () => {
  it('remembers the last four blows and lets them grow old', () => {
    const state = floorState();
    const step = blows(state);
    step(10, [{ at: [1, 2], power: 0.5 }]);
    expect(state.uHits.value[0].toArray()).toEqual([1, 2, 0, 0.5]);
    step(10.5);
    expect(state.uHits.value[0].z).toBeCloseTo(0.5);
    step(
      11,
      [3, 4, 5, 6].map((x) => ({ at: [x, 0] as [number, number], power: 1 })),
    );
    expect(state.uHits.value.map((h) => h.x).sort()).toEqual([3, 4, 5, 6]);
  });

  it('holds the Force up between its warning and its end', () => {
    expect([-1, 0, 1, 2, 3, 4].map((age) => heldFor(age, 1, 2, 3))).toEqual([0, 0, 1, 1, 0, 0]);
  });

  it('paints a floor with its own look, and holds its shine down', () => {
    const state = floorState();
    const s = compiled(floorSkin('dome', state, 'fGlow = vec3(0.123);', 'uniform float uMine;'));
    expect(s.fragmentShader).toContain('fGlow = vec3(0.123);');
    expect(s.fragmentShader).toContain('uniform float uMine;');
    expect(s.fragmentShader).toContain('reflectedLight.directSpecular /=');
    expect(s.uniforms.uHits).toBe(state.uHits);
    const deck = deckSkin();
    expect(compiled(deck).fragmentShader).toContain('reflectedLight.directSpecular /=');
    expect(deck.customProgramCacheKey()).toMatch(/-deck$/);
  });

  it('gives vertex shaders a noise that asks nothing of the screen', () => {
    expect(NOISE_ONLY).toContain('cNoise');
    expect(NOISE_ONLY).not.toContain('dFdx');
  });

  it('shrinks, scatters, shines and cleans up', () => {
    const g = shrunk(new THREE.Group());
    expect(g.scale.x).toBeCloseTo(1 / BIG);
    const dust = specks(50, { r: 5, high: 3 });
    dust.geometry.computeBoundingBox();
    expect(dust.geometry.boundingBox?.max.y).toBeLessThanOrEqual(3);
    const shaft = shaftOfLight(V(0, 10, 0), V(0, 0, 0), 1, 2, '#ffffff');
    expect(shaft.position.y).toBe(5);
    const floor = floorMesh(new THREE.MeshBasicMaterial());
    g.add(dust, shaft, floor);
    const gone = vi.fn();
    for (const o of [dust, shaft, floor]) o.geometry.addEventListener('dispose', gone);
    freeAll(g);
    expect(gone).toHaveBeenCalledTimes(3);
  });
});

describe('what comes between the camera and you', () => {
  it('dissolves, once, and keeps the skin it had', () => {
    const skin = new THREE.MeshStandardMaterial();
    skin.onBeforeCompile = (s) => {
      s.uniforms.uOwn = { value: 1 };
    };
    const both = new THREE.Group();
    both.add(new THREE.Mesh(undefined, skin), new THREE.Mesh(undefined, skin));
    dissolveNear(both);
    const s = { uniforms: {}, vertexShader: '', fragmentShader: 'void main() {\n}' } as never as {
      uniforms: Record<string, unknown>;
      fragmentShader: string;
    };
    skin.onBeforeCompile(s as never, null as never);
    expect(s.uniforms.uOwn).toBeDefined();
    expect(s.uniforms.uNear).toBe(NEAR);
    expect(s.fragmentShader.match(/discard/g)).toHaveLength(1);
    expect(skin.customProgramCacheKey()).toMatch(/\|near$/);
  });
});
