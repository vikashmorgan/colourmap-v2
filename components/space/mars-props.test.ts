import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND, marsDishSpots } from '@/lib/art/space';
import { marsGate, marsWorld } from './mars-props';

describe('the Mars props', () => {
  it('shows the other place inside the gate', () => {
    for (const to of ['mars', 'space'] as const) {
      const g = marsGate(to);
      expect(g.userData.gateTo).toBe(to);
      let window: string | null = null;
      g.traverse((o) => {
        if (o.userData.window) window = o.userData.window;
      });
      expect(window).toBe(to);
      (g.userData.tick as (t: number) => void)(1);
    }
  });

  it('lays the desert at the floor, every dish of the fields, and a moon in the sky', () => {
    const w = marsWorld();
    let desert: THREE.Object3D | null = null;
    let dishes = 0;
    let moon: THREE.Object3D | null = null;
    w.group.traverse((o) => {
      if (o.userData.desert) desert = o;
      if (o instanceof THREE.InstancedMesh && o.userData.dishes) dishes = o.count;
      if (o.userData.moon) moon = o;
    });
    expect((desert as THREE.Object3D | null)?.position.y).toBe(MARS_GROUND);
    expect(dishes).toBe(marsDishSpots().length);
    expect((moon as THREE.Object3D | null)?.position.y).toBeGreaterThan(1000);
    // Nothing on the desert floor rises above where you may fly.
    const top = new THREE.Box3().setFromObject(desert as unknown as THREE.Object3D).max.y;
    expect(top).toBeLessThanOrEqual(MARS_GROUND);
    w.update(1);
  });
});
