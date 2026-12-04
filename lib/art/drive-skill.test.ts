import { describe, expect, it } from 'vitest';

import { autopilotControls } from './autopilot';
import { DEFAULT_DESIGN, parseDesign } from './drive-design';
import {
  CRASH,
  clearLane,
  crashOver,
  crashTimeRate,
  hitReach,
  nudgeClear,
  type Obstacle,
  obstacleProblems,
  passObstacle,
  passObstacles,
  respawnFrom,
  streakAfter,
} from './drive-skill';
import { RIVALS } from './rivals';
import { frameAt, heightAt, makeTrackWorld, NEON_TRACK, project } from './track';
import { obstaclesBetween, type TrackData, validateTrackData } from './track-data';
import neon from './tracks/neon.json';
import { newVehicle, speedOf, stepVehicle } from './vehicle';

const pylon = (s: number, u: number): Obstacle => ({ s, u, r: 1.3, h: 4 });

describe('passing an obstacle', () => {
  const o = pylon(100, 0);
  const reach = hitReach(o);

  it('decides at the crossing: head-on at speed is a crash, slow is a bump', () => {
    expect(passObstacle(o, 99, 0, 101, 0, 0, 60)?.kind).toBe('crash');
    expect(passObstacle(o, 99, 0, 101, 0, 0, 10)?.kind).toBe('bump');
    // A step that does not cross its s does nothing, however close.
    expect(passObstacle(o, 98, 0, 99.5, 0, 0, 60)).toBeNull();
  });

  it('hits smaller than drawn, grazes off centre, and counts a near miss', () => {
    expect(reach).toBeLessThan(o.r + CRASH.BODY);
    expect(passObstacle(o, 99, reach * 0.8, 101, reach * 0.8, 0, 60)?.kind).toBe('graze');
    expect(passObstacle(o, 99, -(reach + 0.5), 101, -(reach + 0.5), 0, 60)?.kind).toBe('near');
    expect(passObstacle(o, 99, reach + CRASH.NEAR + 0.1, 101, 9, 0, 60)).toBeNull();
  });

  it('interpolates where you crossed it: a fast diagonal step cannot jump through', () => {
    // From 6 m left to 6 m right in one step: through its middle.
    expect(passObstacle(o, 90, 6, 110, -6, 0, 90)?.kind).toBe('crash');
  });

  it('flying over it is clear', () => {
    expect(passObstacle(o, 99, 0, 101, 0, 5, 80)?.kind).toBe('over');
  });

  it('a step reports its worst contact, and no near miss beside a crash', () => {
    const row = [pylon(100, 0), pylon(100, reach + 1)];
    const hit = passObstacles(row, 99, 0, 101, 0, 0, 60);
    expect(hit.worst?.kind).toBe('crash');
    expect(hit.near).toBe(0);
    const close = passObstacles([pylon(100, 0)], 99, reach + 0.4, 101, reach + 0.4, 0, 60);
    expect(close).toEqual({ worst: expect.objectContaining({ kind: 'near' }), near: 1 });
  });

  it('a graze puts you just clear on the side you passed', () => {
    const c = passObstacle(o, 99, -reach * 0.8, 101, -reach * 0.8, 0, 60);
    expect(c && nudgeClear(c)).toBeLessThan(-reach);
  });
});

describe('the streak and the crash', () => {
  it('near misses and flights over add up; a crash or a bump wipes it', () => {
    const o = pylon(0, 0);
    expect(streakAfter(2, null, 1)).toBe(3);
    expect(streakAfter(2, { kind: 'over', o, du: 0 }, 0)).toBe(3);
    expect(streakAfter(5, { kind: 'graze', o, du: 1 }, 0)).toBe(5);
    expect(streakAfter(5, { kind: 'crash', o, du: 0 }, 0)).toBe(0);
    expect(streakAfter(5, { kind: 'bump', o, du: 0 }, 0)).toBe(0);
  });

  it('time slows for a breath, then eases back; about two seconds lost, never the race', () => {
    const c = { t0: 10, s: 500, speed: 80 };
    expect(crashTimeRate(null, 10)).toBe(1);
    expect(crashTimeRate(c, 10.05)).toBe(CRASH.SLOW_RATE);
    const easing = crashTimeRate(c, 10 + CRASH.SLOW * 1.5);
    expect(easing).toBeGreaterThan(CRASH.SLOW_RATE);
    expect(easing).toBeLessThan(1);
    expect(crashTimeRate(c, 11)).toBe(1);
    expect(crashOver(c, 10 + CRASH.RESPAWN - 0.01)).toBe(false);
    expect(crashOver(c, 10 + CRASH.RESPAWN)).toBe(true);
    // Watched in real time: the slow part stretched, the rest as it is.
    const real = CRASH.SLOW / CRASH.SLOW_RATE + (CRASH.RESPAWN - CRASH.SLOW);
    expect(real).toBeGreaterThan(1.4);
    expect(real).toBeLessThan(2.2);
  });

  it('comes back a little behind, slower, never stopped and never before the start', () => {
    expect(respawnFrom({ t0: 0, s: 500, speed: 80 })).toEqual({ s: 460, speed: 48 });
    expect(respawnFrom({ t0: 0, s: 20, speed: 30 })).toEqual({ s: 0, speed: CRASH.MIN });
  });
});

describe('racers picking their way', () => {
  it('keeps its own line when free, else the nearest free line', () => {
    expect(clearLane([pylon(50, 8)], 0, 100, 0, 16)).toBe(0);
    const u = clearLane([pylon(50, 0)], 0, 100, 0, 16);
    expect(Math.abs(u)).toBeGreaterThanOrEqual(1.3 + 2.6);
    expect(clearLane([pylon(150, 0)], 0, 100, 0, 16)).toBe(0);
  });

  it('through staggered rows, it takes the side of this opening nearest the next one', () => {
    const rows = [-11, -3, 9]
      .map((u) => pylon(40, u))
      .concat([-9, 3, 8, 13].map((u) => pylon(100, u)));
    const u = clearLane(rows, 0, 120, 2, 16);
    // No one line clears both. The first row's opening runs from about 1 to 5 m; the next row's
    // only opening is to the right (about -5 to -1 m), so it takes the right side of the first.
    expect(u).toBeGreaterThan(0.5);
    expect(u).toBeLessThan(2);
  });
});

describe('fair placement', () => {
  const flat = { elev: () => 0, half: () => 16, gap: () => false };

  it('a flat road with a lone pylon is fair', () => {
    expect(obstacleProblems(flat, [pylon(500, 4)], [])).toEqual([]);
  });

  it('refuses one off the road, in a jump’s take-off or landing, or a row with no lane', () => {
    expect(obstacleProblems(flat, [pylon(500, 15.5)], [])[0]).toMatch(/off the road/);
    const jumps = [{ at: 1000, length: 100, every: 3600 }];
    expect(obstacleProblems(flat, [pylon(980, 0)], jumps)[0]).toMatch(/take-off or landing/);
    expect(obstacleProblems(flat, [pylon(3600 + 1200, 0)], jumps)[0]).toMatch(/landing/);
    expect(obstacleProblems(flat, [pylon(1300, 0)], jumps)).toEqual([]);
    const wall = [-12, -6, 0, 6, 12].map((u) => pylon(500, u));
    expect(obstacleProblems(flat, wall, [])).toContain(
      'the obstacle at 500 m leaves no lane 6 m wide',
    );
  });

  it('refuses one hidden just past a crest, and takes it once far enough down the other side', () => {
    const crest = {
      ...flat,
      // A 6 m crest centred at 400 m, 60 m either side.
      elev: (s: number) =>
        Math.abs(s - 400) < 60 ? 3 * (1 + Math.cos((Math.PI * (s - 400)) / 60)) : 0,
    };
    expect(obstacleProblems(crest, [pylon(475, 0)], [])[0]).toMatch(/hidden behind a crest/);
    expect(obstacleProblems(crest, [pylon(700, 0)], [])).toEqual([]);
  });
});

describe('the Neon District’s gauntlet', () => {
  it('is fair by the rules: the track document validates', () => {
    expect(validateTrackData(neon, 7200)).toEqual([]);
  });

  it('stands on the main road every 3.6 km, between the under-city’s mouth and the big jump', () => {
    const all = NEON_TRACK.obstacles?.(0, 3600) ?? [];
    expect(all.length).toBeGreaterThan(15);
    for (const o of all) {
      expect(o.s).toBeGreaterThan(1300);
      expect(o.s).toBeLessThan(2500);
    }
    expect(NEON_TRACK.obstacles?.(3600, 7200).length).toBe(all.length);
  });

  it('every racer’s line (the autopilot’s and the five rivals’) runs it clean, car and ship', () => {
    for (const kind of ['ship', 'car'] as const)
      for (const lane of [0, ...RIVALS.map((r) => r.lane * 16 * 0.8)]) {
        const w = makeTrackWorld(NEON_TRACK);
        const tr = w.track;
        const s0 = 1250;
        const f = frameAt(tr, s0);
        const v = newVehicle(kind, f.x, f.y, f.h, heightAt(tr, s0, 0));
        v.vx = Math.cos(f.h) * 80;
        v.vy = Math.sin(f.h) * 80;
        let s = s0;
        let u = 0;
        const hits: string[] = [];
        for (let i = 0; i < 60 * 30 && s < 2500; i++) {
          tr.hint = s;
          const pick = { bypass: false, balcony: false, side: false };
          stepVehicle(v, autopilotControls(v, tr, s, i / 60, false, lane, pick), 1 / 60, w, i / 60);
          const q = project(tr, v.x, v.y, s);
          const clear = v.z - heightAt(tr, q.s, q.u);
          const list = NEON_TRACK.obstacles?.(s - 1, q.s + 1) ?? [];
          const { worst } = passObstacles(list, s, u, q.s, q.u, clear, speedOf(v));
          if (worst && worst.kind !== 'near' && worst.kind !== 'over')
            hits.push(`${kind} lane ${lane.toFixed(1)}: ${worst.kind} at ${worst.o.s}`);
          s = q.s;
          u = q.u;
        }
        expect(s).toBeGreaterThan(2490);
        expect(hits).toEqual([]);
      }
  }, 60_000);
});

describe('obstacle rows as track data', () => {
  it('repeat every `every` m from `at`, one per u, nearest first', () => {
    const rows = [{ kind: 'obstacle' as const, at: 100, u: [-3, 3], every: 1000, r: 2 }];
    expect(obstaclesBetween(rows, 0, 2500).map((o) => [o.s, o.u, o.r, o.h])).toEqual([
      [100, -3, 2, 4],
      [100, 3, 2, 4],
      [1100, -3, 2, 4],
      [1100, 3, 2, 4],
      [2100, -3, 2, 4],
      [2100, 3, 2, 4],
    ]);
    expect(obstaclesBetween([{ kind: 'obstacle', at: 100, u: [0] }], 200, 900)).toEqual([]);
  });

  it('a malformed row, or an unfair one, is refused in plain words', () => {
    const base = neon as TrackData;
    const bad = { ...base, features: [{ kind: 'obstacle', at: 500, u: [] }] };
    expect(validateTrackData(bad)[0]).toMatch(/obstacle row needs/);
    const unfair = {
      ...base,
      features: [...(base.features ?? []), { kind: 'obstacle', at: 1050, u: [0] }],
    };
    expect(validateTrackData(unfair, 3600).join(' ')).toMatch(/take-off or landing/);
  });
});

describe('the Crashes setting', () => {
  it('defaults to crash and go, and keeps a valid choice', () => {
    expect(DEFAULT_DESIGN.crashes).toBe('respawn');
    expect(parseDesign(JSON.stringify({ crashes: 'out' }), []).crashes).toBe('out');
    expect(parseDesign(JSON.stringify({ crashes: 'off' }), []).crashes).toBe('off');
    expect(parseDesign(JSON.stringify({ crashes: 'boom' }), []).crashes).toBe('respawn');
  });
});
