import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cloth, soft, strand } from './race-cloth';

const woven = (m: THREE.MeshStandardMaterial) => {
  const s = {
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  } as THREE.WebGLProgramParametersWithUniforms;
  m.onBeforeCompile(s, undefined as unknown as THREE.WebGLRenderer);
  return s;
};

describe('the racers’ cloth', () => {
  it('has threads, and stripes only where they are asked for', () => {
    const plain = cloth('#445566', 900);
    const striped = cloth('#445566', 900, { colour: '#ffffff', lines: 20, squash: 1.4 });
    expect(woven(plain).fragmentShader).toContain('cQ');
    expect(woven(plain).fragmentShader).not.toContain('cGap');
    expect(woven(striped).fragmentShader).toContain('cGap');
    expect(woven(striped).vertexShader).toContain('vCloth = position');
    expect(plain.customProgramCacheKey()).not.toBe(striped.customProgramCacheKey());
  });

  it('a strand is as thick as asked at each end', () => {
    const bar = strand(
      [
        [0, 0, 0],
        [1, 0, 0],
      ],
      [0.1, 0.3],
    );
    expect(bar(0, 0.1, 0)).toBeCloseTo(0, 2);
    expect(bar(1, 0.3, 0)).toBeCloseTo(0, 2);
    expect(bar(0.5, 0, 0)).toBeLessThan(0);
    expect(bar(0.5, 1, 0)).toBeGreaterThan(0.5);
  });

  it('old dye stays between 0 and 1 and is never the same all over', () => {
    const all = Array.from({ length: 200 }, (_, i) => soft(i * 0.37, i * 0.11, -i * 0.2));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...all)).toBeLessThanOrEqual(1);
    expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(0.3);
  });
});
