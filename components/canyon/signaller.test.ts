import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from '@/components/mothership/rebels';
import { blink, pose, semaphore } from './signaller';

describe('Semaphore', () => {
  it('blinks: his shutters open all the way, shut, and never jump', () => {
    const seen = Array.from({ length: 1000 }, (_, i) => blink(i * 0.01));
    expect(Math.max(...seen)).toBeCloseTo(1);
    expect(Math.min(...seen)).toBeCloseTo(0);
    seen.slice(1).forEach((v, i) => {
      expect(Math.abs(v - seen[i])).toBeLessThan(0.3);
    });
    expect(blink(-3)).toBeGreaterThanOrEqual(0);
  });

  it('moves his flags from pose to pose without a jump, round and round', () => {
    for (let t = -5; t < 30; t += 0.02) {
      const [a, b] = [pose(t), pose(t + 0.02)];
      expect(Math.abs(a[0] - b[0])).toBeLessThan(0.15);
      expect(Math.abs(a[1] - b[1])).toBeLessThan(0.15);
    }
  });

  it('holds a red flag in his left hand and a chequered one in his right', () => {
    const v = buildRebel('robot-plain', null, semaphore, false);
    v.update(1, 0);
    v.group.updateMatrixWorld(true);
    const at = (name: string) => {
      const box = new THREE.Box3();
      v.group.traverse((o) => {
        if (o.userData.part === name) box.setFromObject(o, true);
      });
      return box.getCenter(new THREE.Vector3());
    };
    expect(at('red flag').x).toBeGreaterThan(0.3);
    expect(at('chequered flag').x).toBeLessThan(-0.1);
    v.dispose();
  });
});
