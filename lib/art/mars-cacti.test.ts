import { describe, expect, it } from 'vitest';
import { SAND_SLOTS, SKY_SLOTS } from './dali-eggs';
import { GREAT, ROUND } from './dali-stroll';
import { DUNES, START } from './lizard-land';
import { CACTUS_KINDS, cactusPosts, DUNE_CACTI, MARS_CACTI, RACE_CACTI } from './mars-cacti';
import { insideSolid } from './mars-city';
import { newBattle } from './space';
import { nearCourse, rallyFloor, WAY_HALF } from './space-rally-land';

describe('the cactuses of Mars', () => {
  it('grow from the ground to their full height, every arm from the trunk and upward', () => {
    for (const [kind, limbs] of Object.entries(CACTUS_KINDS)) {
      expect(limbs[0].path[0][1]).toBeLessThan(0);
      expect(limbs[0].path.at(-1)?.[1]).toBe(1);
      if (kind === 'barrels') continue;
      for (const { path } of limbs.slice(1)) {
        const [foot, top] = [path[0], path[path.length - 1]];
        expect(Math.hypot(foot[0], foot[2])).toBeLessThan(limbs[0].r);
        expect(top[1]).toBeGreaterThan(foot[1] + 0.15);
      }
    }
  });

  it('are a few: every kind, on the dunes you ride, clear of your start and of Dalí', () => {
    expect(DUNE_CACTI.length).toBeLessThan(30);
    expect(new Set(DUNE_CACTI.map((c) => c.kind)).size).toBe(Object.keys(CACTUS_KINDS).length);
    for (const { x, z } of DUNE_CACTI) {
      expect(Math.hypot(x - DUNES.x, z - DUNES.z)).toBeLessThan(DUNES.r);
      expect(Math.hypot(x - START.at[0], z - START.at[1])).toBeGreaterThan(60);
      expect(Math.hypot(x - ROUND.at[0], z - ROUND.at[1])).toBeGreaterThan(ROUND.r + 40);
    }
  });

  it('leave room for his eggs, on the sand and over it, and for his ride', () => {
    for (const { x, z, high } of DUNE_CACTI) {
      expect(Math.hypot(x - ROUND.at[0], z - ROUND.at[1])).toBeGreaterThan(GREAT.r + 15);
      for (const s of SAND_SLOTS)
        expect(Math.hypot(x - s.pos[0], z - s.pos[1])).toBeGreaterThan(s.half + 10);
      for (const s of SKY_SLOTS)
        expect(
          Math.hypot(x - s.pos[0], z - s.pos[1]) > s.half + 4 || s.high - s.half > high + 2,
        ).toBe(true);
    }
  });

  it('stand in nothing else, and well off the race', () => {
    const { city } = newBattle(1, { place: 'mars' });
    for (const { x, z, high } of MARS_CACTI) {
      const y = -320 + rallyFloor(x, z) + high / 2;
      expect(city.filter((s) => insideSolid(s, [x, y, z], high / 2)).map((s) => s.tag)).toEqual([]);
    }
    for (const { x, z } of RACE_CACTI) {
      expect(nearCourse(x, z).off).toBeGreaterThan(WAY_HALF + 50);
      expect(rallyFloor(x, z)).toBeGreaterThan(4);
    }
  });

  it('bar a rider at the trunk, not under the arms, and not from above', () => {
    const posts = cactusPosts(() => 5);
    expect(posts).toHaveLength(DUNE_CACTI.length);
    DUNE_CACTI.forEach(({ kind, high }, i) => {
      expect(posts[i].top).toBe(5 + high);
      const [trunk, limb] = CACTUS_KINDS[kind];
      expect(posts[i].r).toBeGreaterThan(trunk.r * high);
      if (kind !== 'barrels' && limb) {
        const [x, , z] = limb.path[limb.path.length - 1];
        expect(posts[i].r).toBeLessThan(Math.hypot(x, z) * high);
      }
    });
  });
});
