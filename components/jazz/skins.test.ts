import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { beam, brick, haze, riveted, roomLight, tiles, velvet } from './skins';

describe('what the bars are made of', () => {
  it('draws brick, tiles, velvet and copper in the shader, each its own', () => {
    const all = [brick(), tiles(), velvet(), riveted()];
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

  it('hangs light and smoke in the air: they add to the picture and hide nothing', () => {
    const clock = { value: 0 };
    const spots = [{ at: [1, 2, 3] as [number, number, number], wide: 4, high: 2, k: 0.1 }];
    const smoke = haze(spots, '#ffffff', clock, 2);
    const at = new THREE.Matrix4();
    smoke.getMatrixAt(0, at);
    // The sheets grow with the room; where they hang is the room's own business.
    expect([at.elements[0], at.elements[5], at.elements[12]]).toEqual([8, 4, 1]);
    for (const m of [smoke, beam(0.1, 1, 5, '#ffffff', 0.1, clock)]) {
      const mat = m.material as THREE.ShaderMaterial;
      expect(mat.depthWrite).toBe(false);
      expect(mat.blending).toBe(THREE.AdditiveBlending);
      expect(mat.uniforms.uT).toBe(clock);
    }
  });

  it('takes the light of a room without changing how the screen is drawn', () => {
    const light = new THREE.Texture();
    vi.spyOn(THREE.CubeCamera.prototype, 'update').mockImplementation(() => {});
    vi.spyOn(THREE.PMREMGenerator.prototype, 'fromCubemap').mockReturnValue({
      texture: light,
    } as never);
    const r = { toneMapping: THREE.ACESFilmicToneMapping, autoClear: true };
    const out = roomLight(r as never, new THREE.Scene(), new THREE.Vector3());
    expect(out).toBe(light);
    expect(r.toneMapping).toBe(THREE.ACESFilmicToneMapping);
    vi.restoreAllMocks();
  });
});
