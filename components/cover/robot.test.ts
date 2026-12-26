import { describe, expect, it } from 'vitest';
import { BELL_MOVES, BOXER_MOVES } from '@/components/tower/gang';
import { newCoverFight, type Robot } from '@/lib/art/cover-fight';
import { floorAt } from '@/lib/art/cover-ground';
import { comesOff, fallen, mirrored, poseOf, RobotView } from './robot';

const one = (kind: Robot['kind'], how: Partial<Robot> = {}): Robot => {
  const r = newCoverFight(2).robots.find((o) => o.kind === kind);
  if (!r) throw new Error(`no ${kind}`);
  return { ...r, ...how };
};

describe('one of the gang in the fight', () => {
  it('hides low and shoots standing', () => {
    const low = poseOf(one('mask', { act: 'hide', out: 0 }));
    const up = poseOf(one('mask', { act: 'aim', out: 1 }));
    expect(low.hips.y).toBeLessThan(up.hips.y - 0.4);
  });

  it('turns its gun up and down after you', () => {
    const aim = (pitch: number) => poseOf(one('hat', { act: 'aim', out: 1, pitch })).hands[0];
    expect(aim(0.4).grip?.y).toBeGreaterThan((aim(-0.4).grip?.y ?? 9) + 0.5);
  });

  it('winds up, flies and strikes when it comes at you', () => {
    const at = (t: number) => poseOf(one('boxer', { act: 'leap', t }));
    expect(at(0.1)).toBe(BOXER_MOVES.wind);
    expect(at(0.8)).toBe(BOXER_MOVES.fly);
    expect(at(1.3)).toBe(BOXER_MOVES.strike);
    expect(poseOf(one('bell', { act: 'reel' }))).toBe(BELL_MOVES.hurt);
  });

  it('stands on the ground, falls over, and its lights go out', () => {
    const v = new RobotView('mask', null, 0.4);
    const r = one('mask', { act: 'aim', out: 1 });
    v.update(0, r, 1 / 30);
    expect(v.group.position.y).toBeCloseTo(floorAt(r.pos) + r.up, 5);
    expect(v.body.heart.value).toBeGreaterThan(0.9);
    v.update(3, { ...r, act: 'down', t: 3 }, 1 / 30);
    // On its back, along the slope.
    expect(v.group.rotation.x).toBeLessThan(-0.9);
    expect(v.body.heart.value).toBe(0);
    v.dispose();
  });

  it('loses an arm: it flies off, lands in the sand and stays there', () => {
    const v = new RobotView('mask', null, 0.4);
    const r = one('mask', { act: 'aim', out: 1 });
    v.update(0, r, 1 / 30);
    const hand = () => {
      v.group.updateMatrixWorld(true);
      return v.body.bones[7].getWorldPosition(v.group.position.clone());
    };
    const before = hand();
    r.hits.arm = 9;
    v.update(0.1, r, 1 / 30);
    expect(hand().distanceTo(before)).toBeLessThan(0.6);
    expect(v.stumps.length).toBeGreaterThan(0);
    for (let i = 0; i < 150; i++) v.update(i / 30, r, 1 / 30);
    const lies = hand();
    expect(lies.y - floorAt([lies.x, lies.z])).toBeLessThan(0.7);
    v.update(9, r, 1 / 30);
    expect(hand().distanceTo(lies)).toBeLessThan(0.01);
    // Somebody new has both his arms.
    v.again();
    r.hits.arm = 0;
    v.update(0, r, 1 / 30);
    expect(hand().distanceTo(before)).toBeLessThan(0.3);
    v.dispose();
  });

  it('is thrown about by a hit, and stands still again', () => {
    const v = new RobotView('mask', null, 0.4);
    const r = one('mask', { act: 'aim', out: 1 });
    const chest = () => v.body.bones[1].quaternion.clone();
    for (let i = 0; i < 30; i++) v.update(0, r, 1 / 30);
    const calm = chest();
    v.hit('heart', 1.5);
    for (let i = 0; i < 3; i++) v.update(0, r, 1 / 30);
    expect(chest().angleTo(calm)).toBeGreaterThan(0.12);
    for (let i = 0; i < 60; i++) v.update(0, r, 1 / 30);
    expect(chest().angleTo(calm)).toBeLessThan(0.02);
    v.dispose();
  });

  it('goes to its knees first when it is big, and headlong when it falls from a roof', () => {
    const fall = (how: 'knees' | 'off' | 'front', t: number) =>
      fallen(
        one('mask', { act: 'down', t, fall: { how, from: [0, 1, 0], to: [0, 0, 0], time: 1 } }),
      );
    expect(fall('knees', 0.5).turn[0]).toBeLessThan(0.2);
    expect(fall('knees', 1).turn[0]).toBeGreaterThan(1.4);
    expect(fall('off', 1).turn[0]).toBeGreaterThan(4);
    expect(fall('front', 1).turn[0]).toBeCloseTo(1.5, 5);
  });

  it('knows what comes off whom, and strikes with the other hand', () => {
    expect(comesOff('boxer', 'head')).toBeNull();
    expect(comesOff('bell', 'legs')).toBeNull();
    expect(comesOff('mask', 'heart')).toBeNull();
    expect(comesOff('hat', 'head')?.bones).toEqual([2]);
    const p = mirrored(BOXER_MOVES.strike);
    expect(p.hands[0].at.x).toBeCloseTo(-BOXER_MOVES.strike.hands[1].at.x, 9);
    const r = one('boxer', { act: 'leap', t: 1.3 });
    r.hits.arm = 9;
    expect(poseOf(r).hands[0].at.z).toBeGreaterThan(poseOf(r).hands[1].at.z);
  });
});
