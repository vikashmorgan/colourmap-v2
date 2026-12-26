import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GLOW, GLOW_ROUND, glowAt, neon } from './neon';
import { V } from './solids';

describe('neon', () => {
  it('is a thin bright core in a wider see-through glow', () => {
    const g = neon([V(0, 0, 0), V(0, 1, 0), V(0, 2, 0)], { r: 0.02 });
    const [core, , glow] = g.children as THREE.Mesh[];
    const wide = (m: THREE.Mesh) => new THREE.Box3().setFromObject(m).max.x;
    expect((core.material as THREE.Material).toneMapped).toBe(false);
    expect((glow.material as THREE.Material).transparent).toBe(true);
    expect(wide(glow)).toBeGreaterThan(5 * wide(core));
  });

  it('goes slowly from pink to yellow and back, every tube at once', () => {
    const tubes = [1, 2].map((x) => neon([V(0, 0, 0), V(x, 1, 0), V(0, 2, 0)], { r: 0.02 }));
    const lights = tubes.flatMap((g) =>
      (g.children as THREE.Mesh[]).map((o) => (o.material as THREE.ShaderMaterial).uniforms.uGlow),
    );
    const seen = (t: number) => {
      glowAt(t);
      expect(new Set(lights.map((l) => l.value.getHexString())).size).toBe(1);
      return lights[0].value.clone() as THREE.Color;
    };
    const pink = seen(0);
    expect(pink.b).toBeGreaterThan(pink.g);
    const yellow = seen(GLOW_ROUND / 2);
    expect(yellow.g).toBeGreaterThan(5 * yellow.b);
    expect(seen(GLOW_ROUND).equals(pink)).toBe(true);
    // Never a jump.
    for (let t = 0; t < GLOW_ROUND; t++) {
      const now = seen(t);
      const next = seen(t + 1);
      expect(Math.abs(next.g - now.g)).toBeLessThan(0.05);
    }
    glowAt(0);
    expect(lights[0]).toBe(GLOW);
  });

  it('has fewer sides on a phone', () => {
    const line = [V(0, 0, 0), V(0, 1, 0), V(1, 2, 0)];
    const count = (fine: boolean) =>
      (neon(line, { r: 0.02 }, fine).children as THREE.Mesh[]).reduce(
        (n, m) => n + m.geometry.attributes.position.count,
        0,
      );
    expect(count(false)).toBeLessThan(count(true));
  });
});
