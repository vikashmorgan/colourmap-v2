import { describe, expect, it } from 'vitest';
import { bump, ease, robotSkin } from './smith';

describe('the smith', () => {
  it('eases between two edges and bumps at its middle', () => {
    expect([ease(0, 1, -1), ease(0, 1, 0.5), ease(0, 1, 2)]).toEqual([0, 0.5, 1]);
    expect(bump(0, 1)).toBe(1);
    expect(bump(3, 1)).toBeLessThan(0.01);
  });

  it('gives a skin one program, whichever robot wears it, and its own heart', () => {
    const [a, b] = [{ value: 1 }, { value: 0 }].map((h) => robotSkin(null, h));
    expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey());
    const shader = {
      uniforms: {} as Record<string, { value: number }>,
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>',
    };
    b.onBeforeCompile(shader as never, null as never);
    expect(shader.uniforms.uHeart.value).toBe(0);
    expect(shader.fragmentShader).toContain('uHeart');
  });
});
