import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHEST, HEAD, HIPS, LIMBS } from '@/components/tower/robots';
import { CREWMEN } from './miami';
import { ACTS, CrewGuest, crewPose } from './miami-moves';

describe('how the crew stands about', () => {
  const pair = [
    new CrewGuest('flamingo', 'cool', null, 0.3),
    new CrewGuest('mint', 'drink', null, 0.3),
  ];

  it('keeps both feet at the floor and every hand within reach, whatever they do', () => {
    for (const man of pair)
      for (const act of ACTS)
        for (let t = 0; t < 12; t += 0.7) {
          const pose = crewPose(man.who, act, t);
          man.robot.pose(pose);
          pose.hands.forEach((h, i) => {
            const at = man.robot.bones[LIMBS + i * 3 + 2].position;
            expect(at.distanceTo(h.at), `${man.who} ${act} ${i}`).toBeLessThan(0.16);
          });
          for (const f of pose.feet) {
            expect(f.at.y).toBeGreaterThanOrEqual(0.05);
            expect(f.at.y).toBeLessThan(0.12);
          }
        }
  });

  it('never stands quite still, and dances most', () => {
    const moved = (act: (typeof ACTS)[number]) => {
      const [a, b] = [crewPose('palm', act, 1), crewPose('palm', act, 1.3)];
      return a.hands[1].at.distanceTo(b.hands[1].at) + a.hips.distanceTo(b.hips);
    };
    for (const act of ACTS) expect(moved(act), act).toBeGreaterThan(0);
    expect(moved('dance')).toBeGreaterThan(5 * moved('cool'));
  });

  it('holds the glass upright', () => {
    for (const who of CREWMEN)
      for (const act of ['drink', 'groove'] as const) {
        const { up } = crewPose(who, act, 2).hands[1];
        expect(up?.angleTo(new THREE.Vector3(0, 1, 0))).toBeLessThan(0.01);
      }
  });

  it('turns the head to you when you are near, not further than a neck goes', () => {
    const [man] = pair;
    const yaw = () => {
      const { bones } = man.robot;
      return new THREE.Euler().setFromQuaternion(
        bones[CHEST].quaternion.clone().invert().multiply(bones[HEAD].quaternion),
        'YXZ',
      ).y;
    };
    for (let i = 0; i < 60; i++) man.update(i / 30, 3, 1 / 15);
    expect(yaw()).toBeGreaterThan(0.8);
    expect(yaw()).toBeLessThan(1.1);
    for (let i = 0; i < 90; i++) man.update(2 + i / 30, null, 1 / 15);
    expect(Math.abs(yaw())).toBeLessThan(0.6);
    expect(man.robot.bones[HIPS].position.y).toBeGreaterThan(0.9);
  });

  it('dances slowly, when that is what he is there for', () => {
    const man = new CrewGuest('palm', 'flow', null, 0.3);
    const hand = () => man.robot.bones[LIMBS + 2].position.clone();
    const was = hand();
    man.update(0.1);
    expect(hand().distanceTo(was)).toBeLessThan(0.1);
    man.update(2);
    expect(hand().distanceTo(was)).toBeGreaterThan(0.15);
    man.dispose();
  });

  it('lets go of what it drew', () => {
    for (const man of pair) expect(() => man.dispose()).not.toThrow();
  });
});
