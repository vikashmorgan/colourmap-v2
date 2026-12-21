import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND, marsDishSpots } from '@/lib/art/space';
import { marsGate, marsWorld, warpTunnel } from './mars-props';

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
    const w = wall as unknown as THREE.Mesh;
    const pos = w.geometry.getAttribute('position');
    const v = new THREE.Vector3();
    let near = { z: -Infinity, r: 0 };
    let far = { z: Infinity, r: 0 };
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(w.matrixWorld);
      const r = Math.hypot(v.x, v.y);
      if (v.z > near.z) near = { z: v.z, r };
      if (v.z < far.z) far = { z: v.z, r };
    }
    expect(near.r).toBeGreaterThan(far.r * 2);
    expect((halo as unknown as THREE.Object3D).position.z).toBeLessThan(far.z + 40);
    expect(t.group.visible).toBe(true);
  });
});
