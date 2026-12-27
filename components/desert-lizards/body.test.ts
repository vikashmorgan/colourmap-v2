import { afterAll, describe, expect, it } from 'vitest';
import { DESERT_LIZARDS } from '@/lib/art/desert-lizards';
import { ATTITUDES, PACE } from '@/lib/art/lizard-manner';
import { LizardBones, through } from './body';

const bones = new LizardBones(
  { kind: 'sneak', size: 1, low: 0.1, lean: 0.1, own: ATTITUDES.scarf },
  null,
);
const chief = new LizardBones(
  { kind: 'drifter', size: 1, low: 0, lean: 0, staff: true, own: ATTITUDES.chief },
  null,
);
afterAll(() => {
  bones.dispose();
  chief.dispose();
});
const settle = (b: LizardBones, ...p: [number, number | null, number?, (number | null)?]) => {
  for (let i = 0; i < 60; i++) b.pose(0.05, ...p);
};

describe('the desert lizards’ bones', () => {
  it('stand with both feet on the ground', () => {
    settle(bones, 0, null);
    for (const f of ['footL', 'footR'] as const) expect(bones.at[f].position.y).toBeCloseTo(0.07);
  });

  it('sets each foot down and leaves it there while he runs over it', () => {
    const b = new LizardBones(
      { kind: 'sneak', size: 1, low: 0.1, lean: 0.1, own: ATTITUDES.bare },
      null,
    );
    b.loose(0);
    for (const walk of [0.4, 1, 1.3]) {
      settle(b, walk, null);
      let held = 0;
      let was: number | null = null;
      for (let i = 0; i < 200; i++) {
        b.pose(1 / 120, walk, null);
        const at = b.at.footL.position;
        // Flat on the ground, it goes back exactly as fast as he goes forward.
        const flat = Math.abs(at.y - 0.07) < 1e-6;
        if (flat && was !== null) {
          held++;
          expect((was - at.z) * 120).toBeCloseTo(walk * PACE, 1);
        }
        was = flat ? at.z : null;
      }
      expect(held).toBeGreaterThan(10);
    }
    b.dispose();
  });

  it('gives each of them a stance of his own, his legs never pulled out', () => {
    const seen = DESERT_LIZARDS.map((who) => {
      const staff = who === 'cape' || who === 'chief';
      const b = new LizardBones(
        { kind: 'sneak', size: 1, low: 0.1, lean: 0.1, staff, own: ATTITUDES[who] },
        null,
      );
      b.loose(1);
      settle(b, 0, null);
      const at = [b.at.hips.position.y, b.at.chest.rotation.x, b.at.handR.position.y];
      for (const n of ['L', 'R'] as const) {
        const [knee, foot] = [b.at[`knee${n}`].position, b.at[`foot${n}`].position];
        expect(knee.distanceTo(foot)).toBeCloseTo(0.46, 2);
        expect(foot.y).toBeGreaterThan(0.06);
      }
      b.dispose();
      return at;
    });
    const [bare, , , , boss] = seen;
    // The hunter is folded low, their chief stands straight.
    expect(bare[0]).toBeLessThan(boss[0] - 0.12);
    expect(bare[1]).toBeGreaterThan(0.5);
    expect(boss[1]).toBeLessThan(0.05);
    expect(new Set(seen.map((s) => s.map((v) => v.toFixed(1)).join())).size).toBe(5);
  });

  it('lift one foot after the other to run, and never put one under the ground', () => {
    const [l, r] = [new Set<boolean>(), new Set<boolean>()];
    for (let i = 0; i < 60; i++) {
      bones.pose(0.03, 1, null);
      const [a, b] = [bones.at.footL.position, bones.at.footR.position];
      expect(Math.min(a.y, b.y)).toBeGreaterThan(0.065);
      l.add(a.y > 0.1);
      r.add(b.y > 0.1);
    }
    expect(l.size + r.size).toBe(4);
  });

  it('swing the blade up behind, then down ahead', () => {
    bones.pose(0, 0, 0.36);
    const up = bones.at.handR.position.clone();
    bones.pose(0, 0, 0.56);
    const hit = bones.at.handR.position.clone();
    expect(up.y).toBeGreaterThan(hit.y + 0.3);
    expect(hit.z).toBeGreaterThan(up.z + 0.4);
  });

  it('keep the lower arm between the elbow and the wrist in every pose', () => {
    const poses: [number, number | null, number?][] = [
      [0, null],
      [1, null],
      [0, 0.4],
      [0, 0.6],
      [0, null, 1],
    ];
    for (const p of poses) {
      settle(bones, ...p);
      const { elbowL, wristL, elbowR, wristR } = bones.at;
      expect(elbowL.position.distanceTo(wristL.position)).toBeCloseTo(0.32, 2);
      expect(elbowR.position.distanceTo(wristR.position)).toBeCloseTo(0.32, 2);
    }
  });

  it('turn an upper arm no further than it moves, so that a cloak on it stays put', () => {
    const b = new LizardBones(
      { kind: 'drifter', size: 1, low: 0, lean: 0, staff: true, own: ATTITUDES.chief },
      null,
    );
    const was = b.at.armL.quaternion.clone();
    const down = b.at.elbowL.position.clone().sub(b.at.armL.position).normalize();
    b.loose(0);
    settle(b, 0, null);
    const now = b.at.elbowL.position.clone().sub(b.at.armL.position).normalize();
    expect(b.at.armL.quaternion.angleTo(was)).toBeLessThan(down.angleTo(now) + 0.1);
    b.dispose();
  });

  it('go down when they fall', () => {
    settle(bones, 0, null, 1);
    expect(bones.at.hips.position.y).toBeLessThan(0.5);
    expect(bones.at.chest.rotation.x).toBeGreaterThan(0.7);
  });

  it('leave a staff standing while the chief points where he is asked', () => {
    settle(chief, 0, null);
    const staff = chief.at.handR.position.clone();
    settle(chief, 0, null, 0, 0.8);
    expect(chief.at.handR.position.distanceTo(staff)).toBeLessThan(0.02);
    const arm = chief.at.handL.position.clone().sub(chief.at.armL.position);
    expect(Math.atan2(arm.x, arm.z)).toBeCloseTo(0.8, 0);
    expect(chief.at.handL.position.y).toBeGreaterThan(1.3);
    settle(chief, 0, null, 0, null);
    expect(chief.at.handL.position.y).toBeLessThan(1.2);
  });

  it('read a line of poses between its points', () => {
    const line: [number, number[]][] = [
      [0, [0]],
      [0.5, [4]],
      [1, [2]],
    ];
    expect(through(line, 0)).toEqual([0]);
    expect(through(line, 0.25)).toEqual([2]);
    expect(through(line, 1)).toEqual([2]);
  });
});
