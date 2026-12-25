import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORCE, waveAt } from '@/lib/art/duel-arenas';
import { DOME, domeArena } from './arena-dome';

describe('the Golden Dome', () => {
  const view = domeArena();
  view.group.updateMatrixWorld(true);

  it('is closed behind you and open on the planet', () => {
    const at = view.stage.localToWorld(new THREE.Vector3(0, 6, 0));
    const walls: THREE.Object3D[] = [];
    view.stage.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent) walls.push(o);
    });
    const hit = (z: number) => {
      const to = view.stage
        .localToWorld(new THREE.Vector3(1.5, 6, z))
        .sub(at)
        .normalize();
      return new THREE.Raycaster(at, to, 0, DOME.r + 3).intersectObjects(walls, false).length;
    };
    expect(hit(10)).toBeGreaterThan(0);
    expect(hit(-10)).toBe(0);
  });

  it('has nothing across its window: every look out through it is clear', () => {
    const eye = view.stage.localToWorld(new THREE.Vector3(0, 6, 0));
    const walls: THREE.Object3D[] = [];
    view.stage.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent) walls.push(o);
    });
    let met = 0;
    for (let a = -0.42 * DOME.open; a <= 0.42 * DOME.open; a += 0.004) {
      const to = view.stage.localToWorld(new THREE.Vector3(Math.sin(a) * 20, 9, -Math.cos(a) * 20));
      met += new THREE.Raycaster(eye, to.sub(eye).normalize(), 0, DOME.r + 3).intersectObjects(
        walls,
        false,
      ).length;
    }
    expect(met).toBe(0);
  }, 30_000);

  it('swings its bell and sends the wave out as wide as the rules say', () => {
    const age = FORCE.dome.wind + 0.6;
    view.force([1, 2], age);
    const wide: number[] = [];
    let swung = 0;
    view.stage.traverse((o) => {
      if (Math.abs(o.scale.x - waveAt(age)) < 1e-6) wide.push(o.position.x, o.position.z);
      if (o instanceof THREE.Group) swung = Math.max(swung, Math.abs(o.rotation.x));
    });
    expect(wide).toEqual([1, 2]);
    expect(swung).toBeGreaterThan(0.01);
  });
});
