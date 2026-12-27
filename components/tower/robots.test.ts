import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { KEYS } from './moves';
import { TowerRobot, type TowerRobotKind } from './robots';

const KINDS: TowerRobotKind[] = ['lookout', 'climber', 'furnace', 'operator'];

describe('the tower’s robots', () => {
  it.each(KINDS)('%s is one skinned body, about as heavy as the others in the fights', (kind) => {
    const r = new TowerRobot(kind);
    const bodies: THREE.SkinnedMesh[] = [];
    r.group.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) bodies.push(o);
    });
    expect(bodies).toHaveLength(1);
    expect(r.triangles).toBeLessThan(140_000);
    const { position, normal } = bodies[0].geometry.attributes;
    for (const v of [...position.array, ...normal.array])
      if (!Number.isFinite(v)) throw new Error('NaN');
    r.dispose();
  });

  it.each(KINDS)('%s takes up every pose with all its bones in place', (kind) => {
    const r = new TowerRobot(kind);
    for (const p of Object.values(KEYS[kind])) {
      r.pose(p);
      r.group.updateMatrixWorld(true);
      r.group.traverse((o) => {
        for (const v of o.matrixWorld.elements) expect(Number.isFinite(v)).toBe(true);
      });
    }
  });
});
