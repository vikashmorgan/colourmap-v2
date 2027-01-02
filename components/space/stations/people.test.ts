import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ALIENS_HERE } from './aliens';
import { dances, idle, robot, STAND } from './people';

describe('somebody at a station', () => {
  const size = (o: THREE.Object3D) => {
    o.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
  };
  const soft = (o: THREE.Object3D) => {
    let n = 0;
    o.traverse((q) => {
      if (q instanceof THREE.SkinnedMesh) n++;
    });
    return n;
  };

  it('who dances opens his arms, and has trousers that bend with his knees', () => {
    const it = robot(ALIENS_HERE.quiff, dances(0))(null, false);
    const wide: number[] = [];
    for (let t = 0; t < 12; t += 1) {
      it.update(t, null, 0.03);
      wide.push(size(it.group).x);
    }
    expect(Math.max(...wide)).toBeGreaterThan(1.4);
    expect(Math.max(...wide) - Math.min(...wide)).toBeGreaterThan(0.1);
    expect(soft(it.group)).toBeGreaterThan(0);
  });

  it('who only stands is made in few pieces, arms at his sides', () => {
    const it = robot(ALIENS_HERE.quiff, { pose: idle(STAND) })(null, false);
    it.update(3, 0.4, 0.03);
    expect(soft(it.group)).toBe(0);
    expect(size(it.group).x).toBeLessThan(1);
  });
});
