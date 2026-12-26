import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { DOWN, EMPEROR, THROWN } from '@/lib/art/tantrum-boss';
import { BEAT, bendAt, buildEmperor, type EmperorPose, moodOn, standOf } from './emperor';

const pose = (o: Partial<EmperorPose>): EmperorPose => ({
  mood: 'chase',
  since: 1,
  step: 0,
  pace: 0,
  ...o,
});

describe('how he holds himself', () => {
  it('walks with a foot down at every moment, and stamps in a rage', () => {
    for (let step = 0; step < 6.3; step += 0.2) {
      const { feet, hips } = standOf(pose({ step, pace: 1 }), 0);
      expect(Math.min(feet[0][1], feet[1][1])).toBeCloseTo(-0.87);
      expect(hips).toBeGreaterThan(0.8);
    }
    const high = [0, 0.1, 0.2, 0.3, 0.4].map((t) => standOf(pose({ mood: 'rage' }), t).feet);
    expect(new Set(high.map((f) => f[0][1] > f[1][1])).size).toBe(2);
  });

  it('brings the blade from behind him to in front as the swing lands', () => {
    const at = (since: number) => standOf(pose({ mood: 'swing', since }), 0).blade[2];
    expect(at(0.1)).toBeLessThan(0);
    expect(at(EMPEROR.lands * 1.1)).toBeGreaterThan(0.8);
  });

  it('gets back up at the end of his daze, but not once he is beaten', () => {
    expect(standOf(pose({ mood: 'dazed', since: 0.5 }), 0).hips).toBeLessThan(0.3);
    expect(standOf(pose({ mood: 'dazed', since: THROWN.dazed }), 0).hips).toBeGreaterThan(0.9);
    expect(standOf(pose({ mood: 'beaten', since: THROWN.dazed }), 0).hips).toBeLessThan(0.3);
  });

  it('dances with a fist up by turns, his feet hardly leaving the ground, and talks with his hands', () => {
    const at = (t: number, since = 1) => standOf(pose({ mood: 'dance', since }), t);
    const high = [0.25, 0.75].map((k) => at(BEAT * k).hands);
    expect(high[0][0][1]).toBeGreaterThan(high[0][1][1] + 0.2);
    expect(high[1][1][1]).toBeGreaterThan(high[1][0][1] + 0.2);
    for (let t = 0; t < 12; t += 0.1) {
      const { feet, hips, sway = 0 } = at(t, t);
      expect(hips).toBeGreaterThan(0.8);
      for (const f of feet) expect(f[1]).toBeLessThan(-0.8);
      // His feet stay put while his hips swing.
      expect(feet[0][0] + sway).toBeCloseTo(0.2);
    }
    // His hands apart and together, then one up beside his face.
    const gap = [0.25, 0.75].map((k) => at(BEAT * k, 7.5).hands[0][0]);
    expect(gap[0] - gap[1]).toBeGreaterThan(0.2);
    expect(at(0, 10).hands[1][1]).toBeGreaterThan(0.1);
    expect(moodOn('dance', 0)).toBe('dance');
  });

  it('takes one hand off the reins now and then', () => {
    const hand = Array.from(
      { length: 50 },
      (_, i) => standOf(pose({ mood: 'ride' }), i / 8).hands[0][1],
    );
    expect(Math.max(...hand)).toBeGreaterThan(0);
    expect(Math.min(...hand)).toBeLessThan(-0.3);
  });

  it('is up in the saddle for an attack, and thumps the reins when the lobster is spent', () => {
    expect(moodOn('roam', 0)).toBe('ride');
    expect(moodOn('charge', 0)).toBe('up');
    expect(moodOn('spent', 0)).toBe('ride');
    expect(moodOn('spent', 1)).toBe('spent');
    const [up, down] = [pose({ mood: 'up' }), pose({ mood: 'spent' })];
    expect(standOf(up, 0).hands[1][1]).toBeGreaterThan(standOf(down, 0).hands[1][1]);
  });
});

it('bends a limb to its lengths, and pulls in what is out of reach', () => {
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3(0, -0.6, 0)];
  const knee = bendAt(a, b, 0.4, 0.5, new THREE.Vector3(0, 0, 1));
  expect(knee.length()).toBeCloseTo(0.4);
  expect(knee.distanceTo(b)).toBeCloseTo(0.5);
  expect(knee.z).toBeGreaterThan(0);
  const far = new THREE.Vector3(0, -3, 0);
  bendAt(a, far, 0.4, 0.5, new THREE.Vector3(0, 0, 1));
  expect(far.length()).toBeCloseTo(0.9, 2);
});

describe('Emperor Tantrum, drawn', () => {
  const e = buildEmperor(null);
  afterAll(() => e.dispose());
  const draw = (o: Partial<EmperorPose>) => {
    e.update(0.3, pose(o));
    e.group.updateMatrixWorld(true);
  };

  it('stands on his feet, a man high', () => {
    draw({ mood: 'chase' });
    const head = e.head.getWorldPosition(new THREE.Vector3());
    expect(head.y).toBeGreaterThan(1.6);
    expect(new THREE.Box3().setFromObject(e.group).min.y).toBeGreaterThan(-0.12);
  });

  it('loses his hair when he is beaten, sinks away, and has it again next time', () => {
    draw({ mood: 'beaten', since: 0.7 });
    expect(e.wig.position.y).toBeGreaterThan(1);
    draw({ mood: 'beaten', since: 3 });
    expect(e.wig.parent).toBe(e.group);
    expect(e.wig.position.y).toBeLessThan(0.2);
    const y = e.head.getWorldPosition(new THREE.Vector3()).y;
    draw({ mood: 'beaten', since: DOWN });
    expect(e.head.getWorldPosition(new THREE.Vector3()).y).toBeLessThan(y - 1);
    draw({ mood: 'ride' });
    expect(e.wig.parent).toBe(e.head);
    expect(e.wig.visible).toBe(true);
  });
});
