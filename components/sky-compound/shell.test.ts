import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ROOMS, STARTERS } from '@/lib/art/sky-company';
import { hungIn } from '@/lib/art/sky-compound';
import { shell } from './shell';

describe('the domes', () => {
  it('have one light on the roof for each card, and lose it with the card', () => {
    const s = shell({ value: 0 });
    const walls = ROOMS.map((_, i) => hungIn(i, STARTERS).map((h) => h.card));
    s.seeds(walls);
    const lights = s.lights as THREE.InstancedMesh;
    expect(lights.count).toBe(walls.flat().length);
    s.seeds(walls.map((w) => w.slice(0, 1)));
    expect(lights.count).toBe(ROOMS.length);
  });
  it('can be seen from inside and from outside', () => {
    const sides = new Map<THREE.Side, number>();
    shell({ value: 0 }).group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial)
        sides.set(o.material.side, (sides.get(o.material.side) ?? 0) + 1);
    });
    expect(sides.get(THREE.BackSide)).toBe(16);
    // And the floor.
    expect(sides.get(THREE.FrontSide)).toBe(17);
  });
});
