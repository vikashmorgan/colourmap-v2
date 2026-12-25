import * as THREE from 'three';
import { expect, it, vi } from 'vitest';

let painted = 0;
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakePmrem {
    fromScene() {
      painted++;
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, PMREMGenerator: FakePmrem };
});

import { MIRRORS, Mirrors } from './place-light';

it('paints the reflections of each place once, each its own', () => {
  const m = new Mirrors({} as THREE.WebGLRenderer);
  const all = [m.of('space'), m.of('mars'), m.of('jungle')];
  expect(new Set(all).size).toBe(3);
  expect(m.of('mars')).toBe(all[1]);
  expect(painted).toBe(3);
  m.dispose();
});

it('mirrors a sky that is brighter toward the sun than away from it', () => {
  const light = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l;
  for (const p of Object.values(MIRRORS)) {
    expect(light(p.low)).toBeGreaterThan(light(p.away));
    expect(light(p.away)).toBeGreaterThan(light(p.top));
    expect(light(p.lit)).toBeGreaterThan(light(p.shade));
    expect(Math.hypot(...p.sun)).toBeCloseTo(1);
  }
});
