import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { newSwarm } from '@/lib/art/space-swarm';
import { swarmView } from './swarm';

describe('the swarm picture', () => {
  it('draws the ball at the core, a ring per drone, threads while calm, red when hostile', () => {
    const v = swarmView();
    const s = newSwarm();
    v.update(s, 1);
    const ball = v.group.children.find((c) => c.userData.ball) as THREE.Mesh;
    expect(ball.position.toArray()).toEqual(s.core);
    const drones = v.group.children.find((c) => c.userData.drones) as THREE.InstancedMesh;
    expect(drones.count).toBe(s.drones.length);
    const threads = v.group.children.find(
      (c) => c instanceof THREE.LineSegments,
    ) as THREE.LineSegments;
    expect(threads.visible).toBe(true);
    const calm = (drones.material as THREE.MeshBasicMaterial).color.g;
    s.mood = 'hostile';
    v.update(s, 2);
    expect((drones.material as THREE.MeshBasicMaterial).color.g).toBeLessThan(calm);
    expect(threads.visible).toBe(false);
    // A downed drone shrinks away.
    s.drones[0].alive = false;
    v.update(s, 3);
    const m = new THREE.Matrix4();
    drones.getMatrixAt(0, m);
    expect(new THREE.Vector3().setFromMatrixScale(m).x).toBe(0);
    v.dispose();
  });
});
