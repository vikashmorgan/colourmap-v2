import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { lizardSkin, warmLight } from './skin';

describe('what the lizard is made of', () => {
  it('is worn metal that stands in the Mars air', () => {
    const env = new THREE.Texture();
    const m = lizardSkin(env);
    expect(m.metalness).toBeGreaterThan(0.4);
    expect(m.roughness).toBeGreaterThan(0.25);
    expect(m.envMap ?? env).toBe(env);
  });

  it('glows warm, brighter when asked', () => {
    const [a, b] = [warmLight('#ffb040', 1), warmLight('#ffb040', 2)];
    expect(b.color.r).toBeGreaterThan(a.color.r);
    expect(a.color.r).toBeGreaterThan(a.color.b);
  });
});
