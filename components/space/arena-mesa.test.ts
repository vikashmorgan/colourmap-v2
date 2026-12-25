import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARENAS, FORCE, wallSpot } from '@/lib/art/duel-arenas';
import { MARS_GROUND } from '@/lib/art/space';
import { ARCH, mesaArena } from './arena-mesa';

describe('the Lone Stone', () => {
  const view = mesaArena();

  it('stands on the desert floor, high enough to see the drop', () => {
    expect(ARENAS.mesa.at[1] - MARS_GROUND).toBeGreaterThan(100);
    const low = new THREE.Box3().setFromObject(view.group).min.y;
    expect(low).toBeLessThan(MARS_GROUND + 5);
  });

  it('has its arch out past the camera, over the rival’s side', () => {
    expect(ARCH.z).toBeLessThan(-22);
    expect(ARCH.half * 2).toBeGreaterThan(ARCH.high);
  });

  it('raises the wall of sand between the two, and lays it down again', () => {
    const walls = () => {
      const out: THREE.Object3D[] = [];
      view.stage.traverse((o) => {
        if (o instanceof THREE.Group && o !== view.stage && o.children.length === 3) out.push(o);
      });
      return out[0];
    };
    view.force([1, -4], FORCE.mesa.wind + 0.5, [0, 5]);
    const [x, z] = wallSpot([1, -4], [0, 5]);
    expect(walls().visible).toBe(true);
    expect([walls().position.x, walls().position.z]).toEqual([x, z]);
    view.force([1, -4], -1);
    expect(walls().visible).toBe(false);
  });
});
