import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { BALL_ROBOTS } from '@/lib/art/ball-robots';

import { buildBallRobot } from './ball-robot';

describe('buildBallRobot', () => {
  it.each(
    BALL_ROBOTS.map((s) => [s.id, s] as const),
  )('stands %s on the ground with its hands above the ball', (_, s) => {
    const v = buildBallRobot(s);
    v.group.updateMatrixWorld(true);
    const all = new THREE.Box3().setFromObject(v.group);
    expect(all.min.y).toBeGreaterThan(-0.01);
    expect(all.min.y).toBeLessThan(0.05);
    expect(all.max.y).toBeGreaterThan(v.body.position.y + s.ball * 1.2);
    v.dispose();
  });

  it('moves its legs when it walks and keeps its feet still when it stands', () => {
    const v = buildBallRobot(BALL_ROBOTS[0]);
    // The feet are the lowest groups standing straight on the ground.
    const feet = v.group.children.filter((o) => o instanceof THREE.Group && o !== v.body);
    const at = (t: number, walk: number) => {
      v.update(t, walk);
      return feet.map((f) => f.position.z);
    };
    expect(feet).toHaveLength(2);
    expect(at(0.7, 0)).toEqual(at(0.2, 0));
    const [left, right] = at(0.2, 1);
    expect(Math.abs(left - right)).toBeGreaterThan(0.1);
    v.dispose();
  });

  it('faces every hose outward, so no tube looks hollow', () => {
    const v = buildBallRobot(BALL_ROBOTS[0]);
    const hoses: THREE.Mesh[] = [];
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.frustumCulled) hoses.push(o);
    });
    expect(hoses).toHaveLength(4);
    for (const { geometry: g } of hoses) {
      const [a, b, c] = [0, 1, 2].map((i) =>
        new THREE.Vector3().fromBufferAttribute(g.attributes.position, g.index?.getX(i) ?? 0),
      );
      const face = b.clone().sub(a).cross(c.clone().sub(a));
      const out = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, 0);
      expect(face.dot(out)).toBeGreaterThan(0);
    }
    v.dispose();
  });
});
