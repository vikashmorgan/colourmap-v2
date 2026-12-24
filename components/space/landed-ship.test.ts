import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_SHIPS, SHIP, SHIP_RING } from '@/lib/art/mars-ships';
import { landedShip } from './landed-ship';

describe('a landed mothership', () => {
  const plan = MARS_SHIPS[0];
  const group = landedShip(plan);
  const works = group.children.find((c) => c instanceof THREE.LOD) as THREE.LOD;

  it('lies where the plan says, aground on glowing rock, the pulse running into it', () => {
    expect([group.position.x, group.position.z]).toEqual([plan.x, plan.z]);
    expect(group.rotation.y).toBe(plan.yaw);
    expect(group.userData.landed).toBe(plan.id);
    let pulse = 0;
    let ore = 0;
    group.traverse((o) => {
      if (o.userData.pulse) pulse++;
      if (!(o instanceof THREE.Mesh) || !o.userData.rock) return;
      const b = o.geometry.attributes.aBake;
      for (let i = 0; i < b.count; i++) if (b.getW(i) > 0.6) ore++;
    });
    expect(pulse).toBeGreaterThan(0);
    expect(ore).toBeGreaterThan(50);
  });

  it('leaves its ring engine open, big enough to fly through', () => {
    let inside = 0;
    works.levels[0].object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++)
        if (
          Math.abs(p.getZ(i) - SHIP_RING.z) < SHIP_RING.thick &&
          Math.hypot(p.getX(i), p.getY(i) - SHIP_RING.y) < SHIP_RING.r * 0.75 &&
          p.getY(i) > SHIP.deck
        )
          inside++;
    });
    expect(inside).toBe(0);
  });
});
