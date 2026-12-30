import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from '@/components/mothership/cowboy';
import { gesture } from '@/lib/art/race-party';
import { hold, stand } from './party-body';

const body = (z = 0, turn = 0) => {
  const b = bones();
  b.head.position.set(0, 0.8, 0.018);
  b.root.position.z = z;
  b.root.rotation.y = turn;
  return b;
};
/** Where the palm is, in the world. */
const palm = (b: ReturnType<typeof body>, i: 0 | 1) => {
  const a = b.arms[i];
  const wrist = a.tip.getWorldPosition(new THREE.Vector3());
  const elbow = a.low.getWorldPosition(new THREE.Vector3());
  return wrist.clone().add(wrist.clone().sub(elbow).setLength(0.09));
};

describe('hands that touch somebody', () => {
  it('meet in the high five', () => {
    const [a, b] = [body(), body(0.92, Math.PI)];
    const g = gesture('five', 0.55);
    for (const x of [a, b]) stand(x, g.pose);
    hold(a, b, g.hands);
    hold(b, a, g.hands);
    expect(palm(a, 1).distanceTo(palm(b, 1))).toBeLessThan(0.08);
  });

  it('go round the other’s back in a hug', () => {
    const [a, b] = [body(), body(0.4, Math.PI)];
    stand(a, gesture('hug', 1).pose);
    stand(b, gesture('hugged', 1).pose);
    hold(a, b, gesture('hug', 1).hands);
    for (const i of [0, 1] as const) expect(palm(a, i).z).toBeGreaterThan(0.4);
  });

  it('stay where the pose has them with nobody there, or nothing of the hold yet', () => {
    const [a, b] = [body(), body(0.4, Math.PI)];
    const g = gesture('hug', 1);
    stand(a, g.pose);
    const was = palm(a, 0);
    hold(a, null, g.hands);
    hold(a, b, g.hands, 0);
    expect(palm(a, 0).distanceTo(was)).toBeLessThan(1e-6);
    hold(a, b, g.hands, 0.5);
    expect(palm(a, 0).distanceTo(was)).toBeGreaterThan(0.02);
  });
});
