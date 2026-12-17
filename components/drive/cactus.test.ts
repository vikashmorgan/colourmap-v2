import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { CACTI } from '@/lib/art/cacti';

import { buildCactus } from './cactus';

describe('buildCactus', () => {
  it.each(CACTI.map((c) => [c.id, c] as const))('builds %s standing on the ground', (_, spec) => {
    const c = buildCactus(spec);
    c.update(0, 0, 0);
    c.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c.group);
    expect(box.min.y).toBeGreaterThan(-0.1);
    expect(box.max.y).toBeGreaterThan(spec.height * 0.85);
    expect(c.group.name).toBe(`cactus-${spec.id}`);
    c.dispose();
  });

  it('holds both fists up in a guard and drives the right one out on a punch', () => {
    const c = buildCactus(CACTI[0]);
    c.update(0, 0, 0);
    const guard = c.joints.elbowR.rotation.x;
    expect(c.joints.elbowL.rotation.x).toBeLessThan(-1.5);
    c.update(0, 0, 0.7);
    expect(c.joints.elbowR.rotation.x).toBeGreaterThan(guard + 1);
    expect(c.joints.elbowL.rotation.x).toBeCloseTo(-1.9);
    c.dispose();
  });

  it('throws the jab with the left and keeps the right up', () => {
    const c = buildCactus(CACTI[0]);
    c.update(0, 0, 0.7, { hand: 'left', hook: false });
    expect(c.joints.elbowL.rotation.x).toBeGreaterThan(-1);
    expect(c.joints.elbowR.rotation.x).toBeCloseTo(-1.9);
    c.dispose();
  });

  it('swings a hook round from the side with the elbow still bent', () => {
    const c = buildCactus(CACTI[1]);
    c.update(0, 0, 0, { hand: 'right', hook: true });
    const rest = c.joints.shoulderR.rotation.y;
    c.update(0, 0, 0.7, { hand: 'right', hook: true });
    expect(c.joints.shoulderR.rotation.y).toBeGreaterThan(rest + 0.5);
    expect(c.joints.elbowR.rotation.x).toBeLessThan(-1);
    c.dispose();
  });

  it('bounces and shuffles on its feet while it waits', () => {
    const c = buildCactus(CACTI[2]);
    c.update(0, 0, 0);
    const a = c.joints.hips.position.x;
    c.update(0.6, 0, 0);
    expect(c.joints.hips.position.x).not.toBeCloseTo(a);
    c.dispose();
  });

  it('walks its legs', () => {
    const c = buildCactus(CACTI[1]);
    c.update(0.3, 0, 0);
    const stand = c.joints.hipL.rotation.x;
    c.update(0.3, 1, 0);
    expect(c.joints.hipL.rotation.x).not.toBeCloseTo(stand);
    c.dispose();
  });
});
