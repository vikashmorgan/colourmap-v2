import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildCyclist, flowers } from './cyclist';
import { v3 } from './parts';

describe('the funny rider', () => {
  it('wears a shirt of more than one flower colour', () => {
    const data = flowers(64);
    const seen = new Set<string>();
    for (let i = 0; i < data.length; i += 4)
      seen.add([data[i] >> 5, data[i + 1] >> 5, data[i + 2] >> 5].join());
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });

  it('puts his hands and feet where the bicycle is, and sits on its seat', () => {
    const him = buildCyclist(null);
    const pose = {
      seat: v3(0, 0.95, -0.26),
      hands: [v3(0.31, 1.1, 0.15), v3(-0.31, 1.1, 0.15)] as [THREE.Vector3, THREE.Vector3],
      feet: [v3(0.17, 0.3, 0), v3(-0.17, 0.5, 0)] as [THREE.Vector3, THREE.Vector3],
      toes: [0, 0] as [number, number],
      lean: 0.2,
      bank: 0,
      look: [0, 0] as [number, number],
      out: 0.7,
    };
    him.pose(pose);
    him.group.updateMatrixWorld(true);
    const ends: THREE.Vector3[] = [];
    him.group.traverse((o) => ends.push(o.getWorldPosition(new THREE.Vector3())));
    for (const want of [...pose.hands, ...pose.feet])
      expect(Math.min(...ends.map((e) => e.distanceTo(want)))).toBeLessThan(0.12);
    const box = new THREE.Box3().setFromObject(him.group);
    expect(box.max.y).toBeGreaterThan(1.9);
    expect(box.max.y).toBeLessThan(2.6);
  });
});
