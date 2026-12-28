import { describe, expect, it } from 'vitest';
import { blackAt } from './space-canyon-dark';
import {
  besideCanyon,
  canyonHalf,
  canyonProfile,
  HALL,
  inCave,
  onCanyon,
  PORTALS,
  POSTS,
} from './space-canyon-land';
import { atWork, BLOW, MINERS, minerAt, NEAR, pickAt, stepMiner } from './space-canyon-miners';

describe('the miners', () => {
  it('work in the lit mine, clear of the crew, the yellow hall and the side tunnels', () => {
    expect(MINERS.length).toBeGreaterThan(14);
    for (const m of MINERS) {
      expect(inCave(m.s)).toBeGreaterThan(0);
      expect(blackAt(m.s)).toBe(0);
      expect(m.s < HALL.from || m.s > HALL.to).toBe(true);
      const [x, , z] = minerAt(m, atWork());
      for (const p of POSTS) expect(Math.hypot(p.at[0] - x, p.at[2] - z)).toBeGreaterThan(5);
      for (const p of PORTALS)
        if (p.side === m.side) expect(Math.abs(p.s - m.s)).toBeGreaterThan(8);
    }
  });

  it('jump out of the way before you are there, and come back after you', () => {
    const [m, now] = [MINERS[0], atWork()];
    for (let ahead = 300; ahead > NEAR.before; ahead -= 3) stepMiner(now, ahead, 0.03);
    expect(now.aside).toBe(0);
    let high = 0;
    for (let ahead = NEAR.before - 1; ahead > 0; ahead -= 3) {
      stepMiner(now, ahead, 0.03);
      const [x, y, z] = minerAt(m, now);
      high = Math.max(high, y - canyonProfile(m.s, onCanyon(x, z).off));
    }
    expect(now.aside).toBe(1);
    expect(high).toBeGreaterThan(1);
    const [x, , z] = minerAt(m, now);
    expect(Math.abs(onCanyon(x, z).off)).toBeGreaterThan(canyonHalf(m.s));
    for (let t = 0; t < 4; t += 0.03) stepMiner(now, -200, 0.03);
    expect(now.aside).toBe(0);
  });

  it('stay at work when nobody races by', () => {
    const now = atWork();
    stepMiner(now, null, 1);
    expect(now).toEqual(atWork());
    const m = MINERS[3];
    const [x, , z] = minerAt(m, now);
    const [cx, cz] = besideCanyon(m.s, 0);
    expect(Math.hypot(x - cx, z - cz)).toBeLessThan(canyonHalf(m.s));
  });

  it('strike hard: the pick is down when the blow lands', () => {
    expect(pickAt(0, 0).since).toBeCloseTo(0);
    expect(pickAt(BLOW * 0.999, 0).swing).toBeLessThan(0.05);
    expect(pickAt(BLOW * 0.7, 0).swing).toBeGreaterThan(1.8);
    expect(pickAt(BLOW * 0.5, 0.25).since).toBeCloseTo(BLOW * 0.75);
  });
});
