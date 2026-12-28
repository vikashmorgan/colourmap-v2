import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from '@/components/mothership/rebels';
import { MINERS } from './miners';
import { LONG } from './pickaxe';

const picked = (name: keyof typeof MINERS, walk: number) => {
  const v = buildRebel('robot-plain', null, MINERS[name], false);
  v.update(0.4, walk);
  v.group.updateMatrixWorld(true);
  let pick: THREE.Object3D | undefined;
  v.group.traverse((o) => {
    if (o.userData.part === 'pickaxe') pick = o;
  });
  if (!pick) throw new Error('no pickaxe');
  const [foot, head] = [0, LONG].map((z) =>
    (pick as THREE.Object3D).localToWorld(new THREE.Vector3(0, 0, z)),
  );
  v.dispose();
  return { foot, head };
};

describe('how the miners carry a pickaxe', () => {
  it('stands it on the floor like a stick', () => {
    const { foot, head } = picked('bucket', 0);
    expect(Math.abs(foot.y)).toBeLessThan(0.1);
    expect(head.y).toBeGreaterThan(0.8);
  });

  it('lays it over the right shoulder, the head behind', () => {
    for (const walk of [0, 1]) {
      const { foot, head } = picked('hardhat', walk);
      expect(head.z).toBeLessThan(foot.z - 0.3);
      expect(head.y).toBeGreaterThan(1.4);
      expect(head.x).toBeLessThan(0);
    }
  });

  it('lets it hang low without dragging', () => {
    const { foot, head } = picked('canary', 0);
    expect(head.y).toBeLessThan(foot.y);
    expect(head.y).toBeGreaterThan(0.35);
  });
});
