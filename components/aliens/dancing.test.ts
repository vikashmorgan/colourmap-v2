import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from '@/components/mothership/cowboy';
import { SOLE } from '@/components/mothership/lantern-suit';
import { ALIEN_DANCES, alienDance, DANCES, TURNS } from '@/lib/art/alien-dance';
import { armTurns, danceOn } from './dancing';

const body = () => {
  const b = bones();
  b.head.position.set(0, 0.62, 0.018);
  return b;
};
const V = () => new THREE.Vector3();

describe('a slow dance on the bones of an alien', () => {
  it('points each part of the arm where the dance has it, palm and all', () => {
    for (const name of ALIEN_DANCES)
      DANCES[name](2.3).arms.forEach((arm, i) => {
        const turns = armTurns(arm, i);
        [arm.upper, arm.fore, arm.hand].forEach((to, j) => {
          const down = V().set(0, -1, 0).applyQuaternion(turns[j]);
          expect(down.distanceTo(V().set(...to)), name).toBeLessThan(1e-4);
        });
        const palm = V()
          .set(i ? 1 : -1, 0, 0)
          .applyQuaternion(turns[2]);
        expect(palm.distanceTo(V().set(...arm.palm)), name).toBeLessThan(1e-4);
      });
  });

  it('has the thumb ahead when an arm is held out with its palm down', () => {
    for (const i of [0, 1]) {
      const s = i ? -1 : 1;
      const turns = armTurns(
        { upper: [s, 0, 0], fore: [s, 0, 0], hand: [s, 0, 0], palm: [0, -1, 0] },
        i,
      );
      for (const q of turns) expect(V().set(0, 0, 1).applyQuaternion(q).z).toBeCloseTo(1, 5);
    }
  });

  it('keeps both feet where they stand, and no hand or elbow goes through him', () => {
    const b = body();
    for (let t = 0; t < TURNS.each * ALIEN_DANCES.length; t += 0.2) {
      const flow = alienDance(t);
      danceOn(b, flow);
      b.root.updateMatrixWorld(true);
      b.legs.forEach((leg, i) => {
        const at = leg.tip.getWorldPosition(V());
        const [x, y, z] = flow.feet[i];
        expect(at.distanceTo(V().set(x, SOLE + y, z)), `foot at ${t}`).toBeLessThan(0.03);
      });
      b.arms.forEach((arm, i) => {
        const points = [0, 0.09, 0.16].map((d) => arm.tip.localToWorld(V().set(0, -d, 0)));
        for (const [j, p] of points.entries()) {
          const c = b.chest.worldToLocal(p.clone());
          const inside = Math.hypot(c.x / 0.2, (c.y - 0.28) / 0.34, c.z / 0.15);
          expect(inside, `chest, hand ${i} point ${j} at ${t}`).toBeGreaterThan(1);
          const h = b.head.worldToLocal(p.clone());
          expect(
            Math.hypot(h.x / 0.13, (h.y - 0.15) / 0.18, h.z / 0.15),
            `head, hand ${i} point ${j} at ${t}`,
          ).toBeGreaterThan(1);
        }
      });
    }
  });

  it('comes over how he stood a little at a time, and turns his head to you', () => {
    const [b, whole] = [body(), body()];
    const flow = DANCES.tide(1.6);
    danceOn(whole, flow, 0.5);
    danceOn(b, flow, 0, 0);
    expect(b.arms[0].group.quaternion.angleTo(new THREE.Quaternion())).toBeCloseTo(0, 5);
    danceOn(b, flow, 0, 0.5);
    const half = b.arms[0].group.quaternion.angleTo(whole.arms[0].group.quaternion);
    expect(half).toBeGreaterThan(0.1);
    expect(whole.head.rotation.y).toBeCloseTo(flow.head[1] + 0.5);
  });
});
