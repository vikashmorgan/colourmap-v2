import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHIELD_RADIUS } from '@/lib/art/space-mission';
import { coreGlow, shieldBeam, shieldBubble, turretGun } from './mission-props';

const size = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());

describe('the mission props', () => {
  it('wraps the pirate mothership in a faint shield of the rule radius, with a web', () => {
    const s = shieldBubble();
    expect(size(s).x).toBeCloseTo(SHIELD_RADIUS * 2, -1);
    let skin = 0;
    let web = 0;
    s.traverse((o) => {
      if (o.userData.skin) skin++;
      if (o.userData.web) web++;
    });
    expect(skin).toBe(1);
    expect(web).toBe(1);
  });

  it('draws a beam one unit long along +z, to be stretched between ships', () => {
    const b = shieldBeam();
    const box = new THREE.Box3().setFromObject(b);
    expect(box.max.z - box.min.z).toBeCloseTo(1);
    expect(box.min.z).toBeCloseTo(0);
  });

  it('builds a turret with a head that can turn', () => {
    const t = turretGun(null);
    let head: THREE.Object3D | undefined;
    t.traverse((o) => {
      if (o.userData.head) head = o;
    });
    expect(head).toBeDefined();
    head?.lookAt(10, 0, 0);
  });

  it('builds the core with a halo', () => {
    const c = coreGlow();
    let halo = 0;
    c.traverse((o) => {
      if (o.userData.halo) halo++;
    });
    expect(halo).toBe(1);
  });
});
