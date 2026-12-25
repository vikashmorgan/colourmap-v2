import { describe, expect, it } from 'vitest';
import { SHORE_STEPS } from '@/lib/art/mars-sulfur';
import { shoreGlsl } from './mars-land';

describe('the sand round the sulfur lakes', () => {
  it('melts through each step in turn, and the last one into bare sand', () => {
    const glsl = shoreGlsl();
    expect(glsl.match(/smoothstep\(/g)).toHaveLength(SHORE_STEPS.length);
    const at = SHORE_STEPS.map((s) => glsl.indexOf(`vec4(${s.colour[0].toFixed(3)}`));
    expect(at.every((k, i) => k >= 0 && (i === 0 || k > at[i - 1]))).toBe(true);
    expect(glsl).toMatch(/, 0\.000\), smoothstep/);
  });
});
