import { describe, expect, it } from 'vitest';

import {
  hopTime,
  moveFor,
  moveReady,
  PUSH,
  pushHits,
  ROLL,
  rollAngle,
  rolling,
  SLAM,
  shoved,
  slamSpeed,
  startMove,
  stepMoves,
  TAKEDOWN,
} from '@/lib/art/drive-moves';
import {
  CANYON,
  CHINATOWN,
  COAST,
  frameAt,
  GOLDEN,
  heightAt,
  makeTrackWorld,
  NEON_TRACK,
  NIGHT,
  pointAt,
  project,
  SYMPHONY,
} from '@/lib/art/track';
import { newVehicle, stepVehicle } from '@/lib/art/vehicle';

describe('the moves (2026-12-05: "barrel rolls … side push … for all maps")', () => {
  it('a tap pushes; the same side again in time, or a tap in the air, rolls', () => {
    expect(moveFor(null, 1, 5, false)).toBe('push');
    expect(moveFor({ side: 1, t: 4.8 }, 1, 5, false)).toBe('roll');
    expect(moveFor({ side: -1, t: 4.8 }, 1, 5, false)).toBe('push');
    expect(moveFor({ side: 1, t: 5 - ROLL.TAP - 0.05 }, 1, 5, false)).toBe('push');
    expect(moveFor(null, -1, 5, true)).toBe('roll');
  });

  it('waits between moves, and never starts one mid-roll', () => {
    expect(moveReady('push', 1, -99, -99)).toBe(true);
    expect(moveReady('push', 1, 1 - PUSH.COOL / 2, -99)).toBe(false);
    // The second tap of a double tap rolls straight out of the push.
    expect(moveReady('roll', 1, 0.9, -99)).toBe(true);
    expect(moveReady('push', 1, -99, 1 - ROLL.TIME / 2)).toBe(false);
    expect(moveReady('roll', 1, -99, 1 - (ROLL.TIME + ROLL.COOL) / 2)).toBe(false);
  });

  it('a push bursts across and fades in about a quarter of a second', () => {
    const v = newVehicle('car', 0, 0, 0);
    startMove(v, 'push', 1);
    expect(v.push).toBe(PUSH.SPEED);
    for (let i = 0; i < 30; i++) stepMoves(v, 1 / 120);
    expect(v.push).toBeLessThan(PUSH.SPEED / 2);
    for (let i = 0; i < 240; i++) stepMoves(v, 1 / 120);
    expect(v.push).toBe(0);
  });

  it('a roll hops, turns once round in its time, and ends level', () => {
    const v = newVehicle('car', 0, 0, 0);
    startMove(v, 'roll', -1);
    expect(v.air).toBe(true);
    expect(v.vz).toBe(ROLL.HOP);
    expect(rolling(v)).toBe(true);
    let most = 0;
    for (let i = 0; i < ROLL.TIME * 120 + 2; i++) {
      stepMoves(v, 1 / 120);
      most = Math.min(most, rollAngle(v));
    }
    expect(most).toBeLessThan(-Math.PI * 1.9);
    expect(rolling(v)).toBe(false);
    expect(rollAngle(v)).toBe(0);
    // The hop keeps the car up about as long as the turn takes.
    expect(Math.abs(hopTime() - ROLL.TIME)).toBeLessThan(0.1);
  });

  it('a push meets only a racer close beside you on the side you push', () => {
    expect(pushHits(PUSH.SPEED, 0, 3, false)).toBeCloseTo(PUSH.SPEED * PUSH.GIVE);
    expect(pushHits(PUSH.SPEED, 0, 3, true)).toBeCloseTo(PUSH.SPEED * ROLL.GIVE);
    expect(pushHits(-PUSH.SPEED, 2, -3, false)).toBeCloseTo(-PUSH.SPEED * PUSH.GIVE);
    expect(pushHits(PUSH.SPEED, 0, -3, false)).toBeNull();
    expect(pushHits(PUSH.SPEED, 9, 3, false)).toBeNull();
    expect(pushHits(PUSH.SPEED, 0, 9, false)).toBeNull();
    expect(pushHits(4, 0, 3, false)).toBeNull();
  });

  it('counts the push in how hard a wall is met', () => {
    // A wall on the left (its normal points right, -y), the push to the left (+y).
    expect(slamSpeed({ vx: 50, vy: 0, push: 20 }, 0, -1, 0, 1)).toBe(20);
    expect(slamSpeed({ vx: 50, vy: 3, push: 20 }, 0, -1, 0, 1)).toBe(23);
    expect(slamSpeed({ vx: 50, vy: 0, push: -20 }, 0, -1, 0, 1)).toBe(0);
  });
});

/** Where a track's left wall stands (u, m) at s, or null. */
function leftWall(def: typeof COAST, s: number): number | null {
  return def.walls(s).left?.u ?? null;
}

describe('pushing into walls', () => {
  // On the Coast Road: the car at speed, its wall `gap` metres to the left of it, pushed left.
  function pushAt(gap: number) {
    const world = makeTrackWorld(COAST);
    let s = 300;
    while (leftWall(COAST, s) === null) s += 10;
    const wall = leftWall(COAST, s) as number;
    const u = wall - gap - 1.1;
    const p = pointAt(world.track, s, u);
    const f = frameAt(world.track, s);
    const v = newVehicle('car', p.x, p.y, f.h, heightAt(world.track, s, u));
    v.vx = Math.cos(f.h) * 70;
    v.vy = Math.sin(f.h) * 70;
    world.track.hint = s;
    startMove(v, 'push', 1);
    let slam = 0;
    for (let i = 0; i < 60; i++) {
      const ev = stepVehicle(v, { throttle: 1, steer: 0, boost: 0 }, 1 / 60, world, i / 60);
      slam = Math.max(slam, ev.slam ?? 0);
    }
    return { slam, u: project(world.track, v.x, v.y, s).u, wall };
  }

  it('a push right beside a wall blows you up', () => {
    expect(pushAt(0.5).slam).toBeGreaterThanOrEqual(SLAM.CRASH);
  });

  it('a push from well clear of it only reaches it gently, or not at all', () => {
    expect(pushAt(6).slam).toBeLessThan(SLAM.CRASH);
  });

  it('the push lets the edge hold go, then it takes you back in', () => {
    const r = pushAt(12);
    expect(r.u).toBeLessThan(r.wall);
  });
});

describe('no wall ever blows you up by driving alone', () => {
  // Measured 2026-12-05: the hardest a wall was met in a minute flat out, hands off or slammed
  // left and right, boost or not, car or ship, was 7.3 m/s (Golden, ship), under half SLAM.CRASH.
  for (const def of [COAST, CANYON, NIGHT, CHINATOWN, NEON_TRACK, GOLDEN, SYMPHONY]) {
    for (const kind of ['car', 'ship'] as const) {
      it(`${def.id}, ${kind}`, () => {
        const world = makeTrackWorld(def);
        const f = frameAt(world.track, 5);
        const v = newVehicle(kind, f.x, f.y, f.h, f.e);
        let worst = 0;
        for (let i = 0; i < 60 * 30; i++) {
          const t = i / 60;
          const steer = Math.floor(t / 0.25) % 2 ? 1 : -1;
          const ev = stepVehicle(v, { throttle: 1, steer, boost: 2 }, 1 / 60, world, t);
          worst = Math.max(worst, ev.slam ?? 0);
        }
        expect(worst).toBeLessThan(SLAM.CRASH * 0.6);
      });
    }
  }
});

describe('takedowns', () => {
  it('a racer is yours to blow up for two seconds after your shove, and only then', () => {
    expect(shoved(undefined, 5)).toBe(false);
    expect(shoved(4, 5)).toBe(true);
    expect(shoved(5 - TAKEDOWN - 0.01, 5)).toBe(false);
    expect(shoved(6, 5)).toBe(false);
  });
});
