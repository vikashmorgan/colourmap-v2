import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stuffs, type Wear } from '@/components/mothership/tailor';
import { robotHead } from './head';
import { robotHood } from './hood';
import { SKULL_KINDS } from './skulls';

const WEAR: Wear = { base: '#4a3021', worn: '#8d6545', deep: '#1c110a' };
const mats = stuffs(null);

describe('a hood', () => {
  it.each(SKULL_KINDS)('goes over the head "%s" and leaves its face free', (skull) => {
    const { group } = robotHead(
      { skull, face: 'neonBar', neck: 'bellows', tone: 'ochre' },
      null,
      false,
    );
    const bare = new THREE.Box3().setFromObject(group, true);
    robotHood(group, mats, WEAR);
    const box = new THREE.Box3().setFromObject(group, true);
    expect(box.max.y).toBeGreaterThan(bare.max.y);
    expect(box.max.x).toBeGreaterThan(bare.max.x);
    expect(box.min.z).toBeLessThan(bare.min.z);
    // Straight before the eyes there is no cloth.
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 0.03, 1), new THREE.Vector3(0, 0, -1));
    const [hit] = ray.intersectObject(group);
    let on: THREE.Object3D | null = hit.object;
    while (on && !on.userData.part) on = on.parent;
    expect(on?.userData.part ?? '').not.toContain('hood');
  });
});
