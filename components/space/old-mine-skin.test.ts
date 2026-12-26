import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { inside, iron, MINE_AIR, motes, stone, timber, withRun } from './old-mine-skin';

/** What the graphics card would be given for a material. */
const painted = (m: THREE.Material) => {
  const lib = THREE.ShaderLib.standard;
  const s = {
    uniforms: {} as Record<string, unknown>,
    vertexShader: lib.vertexShader,
    fragmentShader: lib.fragmentShader,
  };
  m.onBeforeCompile(s as never, null as never);
  return s;
};

describe('what the old mine is made of', () => {
  it('gives rock, timber and iron each a look of its own', () => {
    const keys = [stone(), timber(), iron()].map((m) => m.customProgramCacheKey());
    expect(new Set(keys).size).toBe(3);
  });

  it('puts every surface in the same dusty air, and only once', () => {
    const m = inside(new THREE.MeshStandardMaterial());
    const key = m.customProgramCacheKey();
    expect(painted(m).uniforms).toMatchObject(MINE_AIR);
    expect(inside(m).customProgramCacheKey()).toBe(key);
  });

  it('hands the run of the grain to timber', () => {
    expect(painted(withRun(new THREE.MeshStandardMaterial())).vertexShader).toContain('vRun = uv;');
  });

  it('fills the air with as many motes as asked', () => {
    expect(motes(50).geometry.attributes.position.count).toBe(50);
  });
});
