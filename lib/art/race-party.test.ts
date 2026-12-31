import { describe, expect, it } from 'vitest';
import { type Act, BEAT, FIVE_MEETS, gesture } from './race-party';

const ACTS: Act[] = [
  'stand',
  'run',
  'clap',
  'clapHigh',
  'jump',
  'pump',
  'groove',
  'twist',
  'stomp',
  'knee',
  'hug',
  'hugged',
  'huddle',
  'five',
  'cup',
  'cupKiss',
  'offer',
  'take',
  'wave',
];
const times = Array.from({ length: 200 }, (_, i) => i / 50);

describe('the gestures of the party', () => {
  it.each(ACTS)('%s moves smoothly and never sinks into the ground', (act) => {
    let was = gesture(act, 0, 0.3).pose;
    for (const t of times) {
      const { pose } = gesture(act, t, 0.3);
      const all = [
        ...pose.hips,
        ...pose.chest,
        ...pose.head,
        ...pose.legs.flat(),
        ...pose.arms.flat(),
      ];
      const old = [...was.hips, ...was.chest, ...was.head, ...was.legs.flat(), ...was.arms.flat()];
      expect(all.every(Number.isFinite)).toBe(true);
      expect(Math.max(...all.map((a, i) => Math.abs(a - old[i])))).toBeLessThan(0.55);
      expect(pose.up).toBeGreaterThanOrEqual(0);
      was = pose;
    }
  });

  it('claps once every beat', () => {
    for (const act of ['clap', 'clapHigh'] as const) {
      const gap = (t: number) => {
        const [l, r] = gesture(act, t).hands;
        return (l?.at[0] ?? 0) - (r?.at[0] ?? 0);
      };
      expect(gap(BEAT)).toBeLessThan(0.08);
      expect(gap(BEAT * 1.5)).toBeGreaterThan(0.3);
    }
  });

  it('strikes hands when it says, and not before or after', () => {
    expect(gesture('five', 0.05).hands[1]).toBeNull();
    expect(gesture('five', FIVE_MEETS).hands[1]).toMatchObject({ on: 'between' });
    expect(gesture('five', 2).hands[1]).toBeNull();
  });

  it('puts both arms round the other in a hug', () => {
    for (const act of ['hug', 'hugged'] as const)
      for (const h of gesture(act, 1).hands) expect(h?.on).toBe('them');
  });

  it('lifts the cup over the head', () => {
    const high = (t: number) => gesture('cup', t).hands[0]?.at[1] ?? 0;
    expect(high(0)).toBeLessThan(0.35);
    expect(high(2)).toBeGreaterThan(0.9);
  });
});
