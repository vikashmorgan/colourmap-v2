import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Dressed } from '@/components/mothership/cowboy';
import { LONG, MOVE_KINDS, type MoveKind, nextMove, strike, TAKEN } from './moves';

type Bones = Pick<Dressed, 'arms' | 'legs' | 'chest' | 'head'>;
/** Somebody made of joints only, standing at ease. */
const stand = () => {
  const limb = () => ({
    group: new THREE.Group(),
    low: new THREE.Group(),
    tip: new THREE.Group(),
  });
  const d = {
    arms: [limb(), limb()],
    legs: [limb(), limb()],
    chest: new THREE.Group(),
    head: new THREE.Group(),
  };
  for (const [i, arm] of d.arms.entries()) arm.group.rotation.set(0.1, 0, i ? -0.1 : 0.1);
  return d as unknown as Bones;
};
const turns = (d: Bones) =>
  [d.chest, d.head, ...[...d.arms, ...d.legs].flatMap((l) => [l.group, l.low])].flatMap((o) => [
    // No difference between 0 and -0.
    o.rotation.x + 0,
    o.rotation.y + 0,
    o.rotation.z + 0,
  ]);
const during = (kind: MoveKind, at: number) => {
  const d = stand();
  strike(d, { kind, at });
  return d;
};

describe('what the robot does by himself', () => {
  it.each(MOVE_KINDS)('%s begins and ends at ease, without a jump', (kind) => {
    const ease = turns(stand());
    for (const at of [0, LONG[kind], LONG[kind] + 1]) expect(turns(during(kind, at))).toEqual(ease);
    let last = ease;
    for (let t = 0; t < LONG[kind]; t += 1 / 60) {
      const now = turns(during(kind, t));
      expect(Math.max(...now.map((x, i) => Math.abs(x - last[i])))).toBeLessThan(0.45);
      last = now;
    }
  });

  it('kicks high with a straight leg, standing on the other one', () => {
    const { legs } = during('kick', 0.86);
    expect(legs[1].group.rotation.x).toBeLessThan(-1.5);
    expect(legs[1].low.rotation.x).toBeLessThan(0.2);
    expect(legs[0].group.rotation.x).toBe(0);
  });

  it('punches with one hand, then with the other', () => {
    const bent = (at: number) => during('punches', at).arms.map((a) => a.low.rotation.x < -1);
    expect(bent(0.55)).toEqual([true, false]);
    expect(bent(0.97)).toEqual([false, true]);
  });

  it('puts one fist up, or both arms out with the muscles shown', () => {
    const fist = during('fist', 1.3).arms;
    expect(fist[1].group.rotation.x).toBeLessThan(-2.5);
    expect(fist[0].group.rotation.x).toBeCloseTo(0.1);
    const strong = during('muscles', 2.2).arms;
    expect(strong[0].group.rotation.z).toBeCloseTo(-strong[1].group.rotation.z);
    for (const a of strong) expect(a.low.rotation.x).toBeLessThan(-2);
  });

  it('shows each of them in turn, and picks the machine up only at the start', () => {
    const shown = Array.from({ length: 8 }, (_, i) => nextMove(i));
    expect(new Set(shown)).toEqual(new Set(MOVE_KINDS.filter((k) => k !== 'take')));
    expect(shown.slice(0, 4)).toEqual(shown.slice(4));
    expect(TAKEN.from).toBeLessThan(TAKEN.shown);
    expect(TAKEN.shown).toBeLessThan(LONG.take);
  });

  it('leaves him alone when he does nothing', () => {
    const d = stand();
    strike(d, null);
    expect(turns(d)).toEqual(turns(stand()));
  });
});
