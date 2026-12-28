import { describe, expect, it } from 'vitest';
import { FOLK_POSES } from '@/components/canyon/folk-pack';
import { PARTIES } from '@/lib/art/space-canyon-sights';
import { type Walkers, walkers } from './canyon-walkers';

const walk = (v: Walkers, secs: number, you: [number, number, number] | null) => {
  for (let t = 0; t < secs; t += 0.05) v.update(0.05, you);
};
const apart = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

describe('the travellers in the scene', () => {
  it('are all there, in looks that can walk', () => {
    const { people } = walkers();
    expect(people).toHaveLength(PARTIES.reduce((n, p) => n + p.many, 0));
    for (const p of people) expect(FOLK_POSES[p.name].map((q) => q.mood)).toContain('walk');
  });

  it('walk while nobody comes', () => {
    const v = walkers();
    walk(v, 0.1, null);
    const was = v.people[0].at;
    walk(v, 3, null);
    const gone = apart(v.people[0].at, was);
    expect(gone).toBeGreaterThan(3);
    expect(gone).toBeLessThan(12);
    expect(v.people[0].lively).toBeCloseTo(-1);
  });

  it('stop and turn to you when you pass, then walk on', () => {
    const v = walkers();
    walk(v, 0.1, null);
    const [x, y, z] = v.people[0].at;
    const you: [number, number, number] = [x + 40, y, z + 12];
    walk(v, 2, you);
    const { at, yaw, lively } = v.people[0];
    const to = Math.atan2(you[0] - at[0], you[2] - at[2]);
    expect(Math.cos(yaw - to)).toBeGreaterThan(0.98);
    expect(lively).toBeGreaterThan(-0.05);
    walk(v, 1, you);
    expect(apart(v.people[0].at, at)).toBeLessThan(0.1);
    walk(v, 4, null);
    expect(apart(v.people[0].at, at)).toBeGreaterThan(3);
  });
});
