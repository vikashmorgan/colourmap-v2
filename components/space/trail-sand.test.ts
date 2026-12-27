import type * as THREE from 'three';
import { expect, it } from 'vitest';
import { swing, TRAIL } from '@/lib/art/rebel-trail';
import { ShadeMap } from '@/lib/art/shade-map';
import { trailBed } from './trail-sand';

it('lies on the sand along the whole road, each point at its own place in the shadows', () => {
  const floor = (x: number) => x / 100;
  const strip = { from: TRAIL.from - 60, to: TRAIL.gate + 6, half: 44, middle: swing };
  const shade = new ShadeMap(strip, 64, 16, floor);
  const { mesh, real } = trailBed(floor, () => 3, shade);
  const { position: p, aShade, aSink } = mesh.geometry.attributes;
  let far = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < p.count; i += 7) {
    expect(p.getY(i) - floor(p.getX(i))).toBeCloseTo(0.1, 3);
    expect(aShade.getX(i)).toBeGreaterThanOrEqual(0);
    expect(aShade.getX(i)).toBeLessThanOrEqual(1);
    expect(aSink.getZ(i)).toBe(3);
    far = Math.max(far, p.getX(i));
  }
  expect(far).toBeGreaterThan(TRAIL.gate - 6);
  expect((mesh.material as THREE.ShaderMaterial).uniforms.uReal).toBe(real);
});
