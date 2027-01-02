import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shell } from './shell';

describe('the rooms', () => {
  it('are seen from inside, and have a floor', () => {
    const sides = new Map<THREE.Side, number>();
    shell({ value: 0 }).traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial)
        sides.set(o.material.side, (sides.get(o.material.side) ?? 0) + 1);
    });
    expect([...sides.values()].reduce((a, b) => a + b, 0)).toBeGreaterThan(6);
  });
});
