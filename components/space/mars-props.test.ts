import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { STORM_EVERY, STORM_LAST } from '@/lib/art/mars-light';
import { MARS_MOON } from '@/lib/art/mars-ring';
import { MARS_GROUND, marsDishSpots } from '@/lib/art/space';
import { AIR } from './mars-air';
import { marsGate, marsWorld } from './mars-props';

describe('the Mars props', () => {
  // The whole of Mars takes seconds to build, so every test looks at the same one.
  let w: ReturnType<typeof marsWorld>;
  beforeAll(() => {
    w = marsWorld();
  }, 60_000);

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
    expect((moon as THREE.Object3D | null)?.position.toArray()).toEqual(MARS_MOON.at);
    // Nothing on the desert floor rises above where you may fly.
    const top = new THREE.Box3().setFromObject(desert as unknown as THREE.Object3D).max.y;
    expect(top).toBeLessThanOrEqual(MARS_GROUND);
    w.update(1);
  });

  it('puts everything in the one Mars air: a sky, mesas, a far town, rocks and dust devils', () => {
    const seen = new Set<string>();
    w.group.traverse((o) => {
      for (const k of ['sky', 'mesas', 'farTown', 'boulders', 'devils'])
        if (o.userData[k]) seen.add(k);
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      // Nothing solid is left in the scene's plain fog, or its edge would show against the sky.
      if (m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshStandardMaterial)
        expect(m.userData.air).toBe(true);
    });
    expect(seen.size).toBe(5);
  });

  it('has the mounds standing in the desert', () => {
    expect(w.group.getObjectByName('mounds')).toBeDefined();
  });

  it('thickens the air when the storm comes', () => {
    w.update(1);
    expect(AIR.uStorm.value).toBe(0);
    w.update(STORM_EVERY - STORM_LAST / 2);
    expect(AIR.uStorm.value).toBeCloseTo(1);
    expect(AIR.uAirT.value).toBe(STORM_EVERY - STORM_LAST / 2);
  });
});
