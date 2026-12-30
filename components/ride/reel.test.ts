import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLINCH } from '@/lib/art/combat';
import { reelOf, tip, upright } from './reel';

const hit = (struck?: number) => ({ struck, sent: 0, yaw: 0, state: 'run' as const });

describe('how they take a hit', () => {
  it('bends them the way the shot went, and lets them stand again', () => {
    expect(reelOf(hit())).toEqual([0, 0]);
    expect(reelOf(hit(FLINCH.back))[0]).toBeCloseTo(1);
    // From the side they bend sideways.
    expect(Math.abs(reelOf({ ...hit(FLINCH.back), sent: Math.PI / 2 })[1])).toBeCloseTo(1);
    expect(reelOf(hit(FLINCH.straight))[0]).toBeCloseTo(0);
  });

  it('tips the whole body over, and never adds one hit to the next', () => {
    const g = new THREE.Group();
    g.rotation.y = 0.7;
    const was = g.quaternion.clone();
    for (let i = 0; i < 3; i++) {
      upright(g);
      tip(g, { ...hit(FLINCH.back), kind: 'scorpion' });
    }
    expect(g.quaternion.angleTo(was)).toBeCloseTo(0.16);
    upright(g);
    expect(g.quaternion.angleTo(was)).toBeLessThan(1e-6);
    tip(g, { ...hit(FLINCH.straight), kind: 'scorpion' });
    expect(g.quaternion.angleTo(was)).toBeLessThan(1e-6);
  });
});
