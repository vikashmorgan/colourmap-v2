import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fires } from './mars-fire';

describe('fires', () => {
  it('burn at the size of the drawing they stand in, so a small copy gets small flames', () => {
    const m = fires([{ at: [1, 2, 3], r: 4, high: 9 }]);
    const { vertexShader } = m.material as THREE.ShaderMaterial;
    expect(vertexShader).toContain('float big = length(modelMatrix[0].xyz);');
    // Every width and height goes through that size.
    expect(vertexShader.match(/aLook\.[xy]/g)).toHaveLength(2);
  });
});
