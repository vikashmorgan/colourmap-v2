import { describe, expect, it } from 'vitest';
import { CANYON_TRACK } from './race-track';
import { besideCanyon } from './space-canyon-land';
import { CANYON_FIRES, CANYON_MOUTHS } from './space-canyon-pipes';
import { newRally, type Racer, yourRacer } from './space-rally';
import {
  AGAIN,
  AVENUES,
  BEATS,
  heatOf,
  LEAD,
  lightFires,
  MOUTH_OFF,
  MOUTHS,
  newFires,
  PAIRS,
  type RallyFires,
  ROW,
  WALL,
} from './space-rally-fire';
import {
  BUTTES,
  COURSE_LENGTH,
  courseAt,
  GATE_FOOT,
  GATES,
  gateFeet,
  hotAt,
  lakeAt,
  nearCourse,
  onCourse,
  WAY_HALF,
} from './space-rally-land';
import { RALLY_PACE } from './space-rally-ship';
import { LINES, PIPE } from './space-rally-works';

/** You on the middle of the track `s` metres along it, at a speed. */
function youAt(s: number, speed: number): Racer {
  const you = yourRacer(newRally());
  const c = courseAt(s);
  you.pos = [c.x, you.pos[1], c.z];
  you.speed = speed;
  you.next = Math.max(
    0,
    GATES.findIndex((g) => g.s > s),
  );
  return you;
}

/** Races you from `s` for `secs` at one speed and gathers what you hear. */
function race(f: RallyFires, s: number, speed: number, secs: number) {
  const heard: string[] = [];
  const walls: NonNullable<RallyFires['wall']>[] = [];
  for (let t = 0; t < secs; t += 1 / 30) {
    heard.push(...lightFires(f, [youAt(s + speed * t, speed)], t));
    if (f.wall) walls.push({ ...f.wall });
  }
  return { heard, walls };
}

describe('where the fire mouths stand', () => {
  it('is on both edges of the track, clear of the way itself', () => {
    expect(MOUTHS.length).toBeGreaterThan(50);
    for (const m of MOUTHS) {
      const c = onCourse(m.x, m.z);
      expect(Math.abs(c.off)).toBeGreaterThan(WAY_HALF + 4);
      expect(Math.abs(c.off)).toBeLessThan(PIPE.off - 20);
      expect(Math.sign(c.off)).toBe(m.side);
      expect(Math.abs(nearCourse(m.x, m.z).off - MOUTH_OFF)).toBeLessThan(3);
    }
  });

  it('is out of the lake, the magma, the rock and the feet of gates and bridges', () => {
    const feet = [
      ...GATES.slice(1).flatMap((g) => gateFeet(g).map(([x, , z]) => [x, z, GATE_FOOT.r])),
      ...LINES.flat().flatMap((l) =>
        l.kind === 'over' ? l.feet.map(([x, , z]) => [x, z, 10]) : [],
      ),
    ];
    for (const m of MOUTHS) {
      expect(lakeAt(m.x, m.z)).toBe(0);
      const c = onCourse(m.x, m.z);
      expect(hotAt(c.s, c.off)).toBeGreaterThan(3);
      for (const b of BUTTES) expect(Math.hypot(b.x - m.x, b.z - m.z)).toBeGreaterThan(b.r + 3);
      for (const [x, z, r] of feet) expect(Math.hypot(x - m.x, z - m.z)).toBeGreaterThan(r + 4);
    }
  });

  it('stands in tight rows of small ones before three gates, big and far apart before the others', () => {
    for (const k of AVENUES) {
      const run = MOUTHS.filter((m) => {
        const back = (GATES[k].s - m.s + COURSE_LENGTH) % COURSE_LENGTH;
        return m.side === 1 && back > 0 && back < 260;
      });
      const row = BEATS.includes(k);
      expect(run.every((m) => (m.row !== undefined) === row)).toBe(true);
      if (row) expect(run).toHaveLength(ROW.pairs);
      else expect(run.length).toBeLessThanOrEqual(PAIRS.length);
    }
  });

  it('leaves whole stretches of the loop without fire', () => {
    const at = MOUTHS.map((m) => m.s).sort((a, b) => a - b);
    const gaps = at.map((s, i) => (at[i + 1] ?? at[0] + COURSE_LENGTH) - s);
    expect(gaps.filter((g) => g > 400).length).toBeGreaterThanOrEqual(5);
  });
});

describe('the blasts', () => {
  it('are bigger the faster you go', () => {
    const at = [40, 80, 118, 140, 160].map(heatOf);
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeGreaterThanOrEqual(at[i - 1]);
    expect(at[0]).toBeLessThan(0.2);
    expect(at[4]).toBeCloseTo(1);
  });

  it('run ahead of you, one pair after another', () => {
    const f = newFires();
    race(f, GATES[1].s - 520, 150, 4);
    const run = MOUTHS.map((m, i) => ({ s: m.s, at: f.mouths[i].at })).filter(
      (m) => m.s > GATES[1].s - 300 && m.s < GATES[1].s,
    );
    for (const m of run) {
      const here = (m.s - (GATES[1].s - 520)) / 150;
      // Lit well before you are beside it, never behind you.
      expect(here - m.at).toBeGreaterThan(LEAD - 0.1);
      expect(here - m.at).toBeLessThan(LEAD + 0.1);
    }
    const order = [...run].sort((a, b) => a.s - b.s).map((m) => m.at);
    expect(new Set(order.map((a) => a.toFixed(2))).size).toBeGreaterThan(4);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('do not go off for a ship that stands or is far off the track', () => {
    const f = newFires();
    const still = youAt(MOUTHS[0].s - 10, 0);
    expect(lightFires(f, [still], 0)).toEqual([]);
    const lost = youAt(MOUTHS[0].s - 60, 150);
    lost.pos = [lost.pos[0] + 600, lost.pos[1], lost.pos[2] + 600];
    lightFires(f, [lost], 0);
    expect(f.mouths[0].strong).toBe(0);
  });

  it('are smaller and silent for a rival, and come again for you', () => {
    const f = newFires();
    const rival: Racer = { ...youAt(MOUTHS[0].s - 50, 150), id: 'rust' };
    expect(lightFires(f, [rival], 0)).toEqual([]);
    const small = f.mouths[0].strong;
    expect(small).toBeGreaterThan(0);
    expect(lightFires(f, [youAt(MOUTHS[0].s - 50, 150)], 0.6)).toEqual(['beat']);
    expect(f.mouths[0].strong).toBeGreaterThan(small);
    // Not again at once.
    expect(lightFires(f, [youAt(MOUTHS[0].s - 50, 150)], 0.6 + AGAIN / 2)).toEqual([]);
  });
});

describe('the wall of fire', () => {
  const from = GATES[2].s - 400;

  it('bursts open ahead of you at top speed, once, and is gone behind you', () => {
    const f = newFires();
    const { heard, walls } = race(f, from, 160, 5);
    expect(heard.filter((h) => h === 'wall')).toHaveLength(1);
    expect(walls[0].gate).toBe(2);
    expect(walls[0].left).toBeGreaterThan(0.8);
    expect(walls[0].left).toBeLessThanOrEqual(WALL.lead);
    expect(walls.at(-1)?.left).toBeLessThan(-1);
    expect(f.wall).toBeNull();
  });

  it('stays out below top speed, and over the start, which has no arch of fire', () => {
    expect(race(newFires(), from, WALL.speed * RALLY_PACE - 5, 5).heard).not.toContain('wall');
    expect(race(newFires(), COURSE_LENGTH - 300, 160, 3).heard).not.toContain('wall');
  });

  it('opens where you are on the track', () => {
    const f = newFires();
    const you = youAt(GATES[2].s - 120, 160);
    const c = courseAt(GATES[2].s - 120);
    you.pos = [c.x + Math.cos(c.yaw) * 30, you.pos[1], c.z - Math.sin(c.yaw) * 30];
    lightFires(f, [you], 0);
    expect(f.wall?.off).toBeGreaterThan(24);
    expect(f.wall?.off).toBeLessThan(36);
  });
});

it('runs the fires of another course just the same, with no arch to burst', () => {
  const f = newFires(CANYON_FIRES);
  expect(f.mouths).toHaveLength(CANYON_MOUTHS.length);
  const you = yourRacer(newRally(CANYON_TRACK));
  you.speed = 150;
  const heard: string[] = [];
  const first = CANYON_MOUTHS[0].s;
  for (let t = 0; t < 4; t += 1 / 30) {
    const [x, z] = besideCanyon(first - 300 + 150 * t, 0);
    you.pos = [x, you.pos[1], z];
    heard.push(...lightFires(f, [you], t, CANYON_FIRES));
  }
  // Its first run is one of the tight rows: they crack, the whole ones after them boom.
  expect(heard[0]).toBe('beat');
  expect(new Set(heard)).toEqual(new Set(['beat', 'blast']));
  expect(f.wall).toBeNull();
});
