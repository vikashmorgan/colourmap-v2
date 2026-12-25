import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LEVELS } from '@/lib/art/jungle-land';
import { BELL, STAIR } from '@/lib/art/jungle-temple';
import { Yard } from './jungle-stone';
import { greatTemple } from './jungle-temple';

describe('the great temple, built', () => {
  const y = new Yard();
  const temple = greatTemple(y);
  const stone = y.finish().group;
  stone.updateMatrixWorld(true);
  const waters: THREE.Box3[] = [];
  temple.group.traverse((o) => {
    if (o instanceof THREE.Mesh && o.userData.river) waters.push(new THREE.Box3().setFromObject(o));
  });

  it('carries the river and a stream down each side, inside its own banks', () => {
    expect(waters).toHaveLength(3);
    const [mid, left, right] = waters;
    expect(mid.max.x).toBeLessThan(STAIR.x - STAIR.half);
    expect(left.max.x).toBeLessThan(-150);
    expect(right.min.x).toBeCloseTo(-left.max.x);
  });

  it('puts steps under a walker from the lake to the court', () => {
    const ray = new THREE.Raycaster();
    const top = (z: number) => {
      ray.set(new THREE.Vector3(STAIR.x, 900, z), new THREE.Vector3(0, -1, 0));
      return ray.intersectObject(stone, true)[0]?.point.y ?? -1;
    };
    for (const l of LEVELS) {
      expect(top(l.front + STAIR.run - 2)).toBeLessThan(l.y - 15);
      expect(top(l.front + 3)).toBeCloseTo(l.y, -1);
    }
  });

  it('hangs a golden bell that sways, and turns the wheels of the ring temples', () => {
    const state = () => {
      const out: number[] = [];
      temple.group.traverse((o) => out.push(...o.quaternion.toArray()));
      return out;
    };
    temple.update(0);
    const a = state();
    temple.update(1.5);
    expect(state()).not.toEqual(a);
    let bell = new THREE.Box3();
    for (const o of temple.group.children)
      if (o.position.y === BELL.y) bell = new THREE.Box3().setFromObject(o);
    expect(bell.max.x - bell.min.x).toBeGreaterThan(BELL.r * 1.9);
    expect(bell.min.y).toBeGreaterThan(LEVELS[4].y + 10);
  });
});
