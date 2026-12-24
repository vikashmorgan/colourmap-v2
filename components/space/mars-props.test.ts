import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { STORM_EVERY, STORM_LAST } from '@/lib/art/mars-light';
import { MARS_GROUND, marsDishSpots } from '@/lib/art/space';
import { AIR } from './mars-air';
import { marsGate, marsWorld, warpTunnel } from './mars-props';

describe('the Mars props', () => {
  // The whole of Mars takes seconds to build with coverage on, so the tests share one.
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
    expect((moon as THREE.Object3D | null)?.position.y).toBeGreaterThan(1000);
    // Nothing on the desert floor rises above where you may fly.
    const top = new THREE.Box3().setFromObject(desert as unknown as THREE.Object3D).max.y;
    expect(top).toBeLessThanOrEqual(MARS_GROUND);
    w.update(1);
  });

  it('puts everything in the one Mars air: a sky, mesas, a far city, rocks and dust devils', () => {
    const seen = new Set<string>();
    w.group.traverse((o) => {
      for (const k of ['sky', 'mesas', 'farCity', 'boulders', 'devils'])
        if (o.userData[k]) seen.add(k);
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      // Nothing solid is left in the scene's plain fog, or its edge would show against the sky.
      if (m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshStandardMaterial)
        expect(m.userData.air).toBe(true);
    });
    expect(seen.size).toBe(5);
  });

  it('thickens the air when the storm comes', () => {
    w.update(1);
    expect(AIR.uStorm.value).toBe(0);
    w.update(STORM_EVERY - STORM_LAST / 2);
    expect(AIR.uStorm.value).toBeCloseTo(1);
    expect(AIR.uAirT.value).toBe(STORM_EVERY - STORM_LAST / 2);
  });

  it('opens the tunnel wide round you and narrows to the ring far ahead', () => {
    const t = warpTunnel();
    t.update(1, 1);
    t.group.updateMatrixWorld(true);
    let wall: THREE.Mesh | null = null;
    let halo: THREE.Object3D | null = null;
    t.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.CylinderGeometry) wall = o;
      if (o.userData.halo) halo = o;
    });
    expect(wall).not.toBeNull();
    const tube = wall as unknown as THREE.Mesh;
    const pos = tube.geometry.getAttribute('position');
    const v = new THREE.Vector3();
    let near = { z: -Infinity, r: 0 };
    let far = { z: Infinity, r: 0 };
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(tube.matrixWorld);
      const r = Math.hypot(v.x, v.y);
      if (v.z > near.z) near = { z: v.z, r };
      if (v.z < far.z) far = { z: v.z, r };
    }
    expect(near.r).toBeGreaterThan(far.r * 2);
    expect((halo as unknown as THREE.Object3D).position.z).toBeLessThan(far.z + 40);
    expect(t.group.visible).toBe(true);
  });
});
