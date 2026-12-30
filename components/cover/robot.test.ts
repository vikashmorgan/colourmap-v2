import { describe, expect, it } from 'vitest';
import { STANCES } from '@/components/mafia/made-men';
import { BELL_MOVES, BOXER_MOVES } from '@/components/tower/gang';
import { FLINCH } from '@/lib/art/combat';
import { COVER_STAGES, newCoverFight, partAt, type Robot, TALL } from '@/lib/art/cover-fight';
import { floorAt } from '@/lib/art/cover-ground';
import { comesOff, fallen, mirrored, poseOf, RobotView } from './robot';

const one = (kind: Robot['kind'], how: Partial<Robot> = {}): Robot => {
  const last = kind === 'boss' || kind === 'tommy';
  const r = newCoverFight(last ? COVER_STAGES.length - 1 : 2).robots.find((o) => o.kind === kind);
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
  });

  it('is thrown back by a hit, and stands as before a moment later', () => {
    const head = (kind: Robot['kind'], t: number) =>
      poseOf(one(kind, { act: 'reel', t, sting: 'head' }));
    expect(head('bell', FLINCH.back).hips.distanceTo(BELL_MOVES.hurt.hips)).toBeLessThan(0.01);
    for (const kind of ['mask', 'bell'] as const) {
      const [before, hit, after] = [0, FLINCH.back, FLINCH.straight + 0.05].map((t) =>
        head(kind, t),
      );
      expect(hit.hips.distanceTo(before.hips), kind).toBeGreaterThan(0.02);
      expect(after.hips.distanceTo(before.hips), kind).toBeLessThan(1e-6);
    }
  });

  it('takes a hit otherwise by where it lands, and stands as before when it is over', () => {
    const at = (sting: Robot['sting'], t: number) =>
      poseOf(one('mask', { act: 'reel', t, sting, hold: 0.95 }));
    const ready = at('legs', 0);
    // Down on a knee; doubled over; turned round.
    expect(at('legs', 0.4).hips.y).toBeLessThan(ready.hips.y - 0.35);
    expect(at('heart', 0.4).chest?.[0]).toBeGreaterThan((ready.chest?.[0] ?? 0) + 0.4);
    expect(at('arm', 0.4).turn?.[1]).toBeLessThan((ready.turn?.[1] ?? 0) - 0.4);
    for (const part of ['legs', 'heart', 'arm'] as const)
      expect(at(part, 0.95).hips.distanceTo(ready.hips)).toBeLessThan(1e-6);
  });

  it('crackles where it is hurt, and moves on without its head', () => {
    const v = new RobotView('mask', null, 0.4);
    const r = one('mask', { act: 'run', hits: { head: 0, heart: 0, arm: 1, legs: 1 } });
    v.update(0, r, 1 / 30);
    expect(v.crackles).toHaveLength(2);
    expect(v.stumps).toHaveLength(0);
    const poses = (['roams', 'stiff', 'whirls', 'feels'] as const).map((how) => {
      const fall = { how: 'front', from: [0, 0, 0], to: [0, 0, 0], time: 0.5 } as const;
      const lost = { ...fall, from: [...fall.from], to: [...fall.to], lost: { how, until: 2 } };
      return poseOf({ ...r, act: 'down', life: 0, t: 1, fall: lost as Robot['fall'] });
    });
    expect(new Set(poses.map((p) => p.hands[0].at.toArray().join())).size).toBe(4);
    // Both hands up at the neck, where it was.
    expect(poses[3].hands[0].at.y).toBeGreaterThan(poses[1].hands[0].at.y + 0.7);
    v.dispose();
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

  it('lets the Boss and his gunman hold their Tommy guns in both hands until they are hit', () => {
    for (const [kind, who] of [
      ['boss', 'boss'],
      ['tommy', 'gunman'],
    ] as const) {
      const r = one(kind);
      expect(poseOf(r)).toBe(STANCES[who].ready.pose);
      const v = new RobotView(kind, null, 0.4);
      const [left, right] = [v.body.bones[5], v.body.bones[8]];
      const settle = (how: Partial<Robot>) => {
        Object.assign(r, how);
        for (let i = 0; i < 40; i++) v.update(0, r, 1 / 30);
        // How far the left hand is from the line of the gun.
        const line = left.position
          .clone()
          .sub(right.position)
          .applyQuaternion(right.quaternion.clone().invert());
        return Math.hypot(line.x, line.y);
      };
      const held = settle({ act: 'aim', out: 1 });
      expect(held, kind).toBeLessThan(0.12);
      expect(settle({ act: 'hide', out: 0 }), kind).toBeCloseTo(held, 2);
      expect(settle({ act: 'reel', out: 1 }), kind).toBeGreaterThan(held + 0.1);
      v.dispose();
    }
  });

  it('has the Boss and his gunman where a shot looks for them', () => {
    for (const kind of ['boss', 'tommy'] as const) {
      const v = new RobotView(kind, null, 0.4);
      for (const [act, out] of [
        ['aim', 1],
        ['hide', 0],
      ] as const) {
        const r = one(kind, { act, out });
        for (let i = 0; i < 40; i++) v.update(0, r, 1 / 30);
        v.group.updateMatrixWorld(true);
        // The middle of the face is a hand over the neck.
        const face = v.body.bones[2].localToWorld(v.group.position.clone().set(0, 0.12, 0));
        const p = partAt(r, 'head');
        expect(face.distanceTo(face.clone().set(...p.at)), `${kind} ${act}`).toBeLessThan(
          p.r + 0.12 * TALL[kind],
        );
      }
      v.dispose();
    }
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
