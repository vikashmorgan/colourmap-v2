import { describe, expect, it } from 'vitest';
import { kneeDance } from './knee-dance';
import { TRACKS } from './race-track';
import {
  ASIDE,
  attention,
  BLOCK,
  type Drill,
  drillAt,
  drillFor,
  EDGE,
  GAITS,
  LEG_LONG,
  marching,
  retreat,
  soldiers,
} from './space-race-drill';
import { lengthOf, shotsFor } from './space-race-opening';

const full = shotsFor('canyon', false);
const short = shotsFor('canyon', true);
const whole = drillFor(full);
const armyAt = lengthOf(
  full.slice(
    0,
    full.findIndex((s) => s.id === 'army'),
  ),
);
/** How far before the hips a straight or bent leg puts its ankle, and how far under them. */
const foot = ([hip, knee]: readonly number[]) => {
  const half = LEG_LONG / 2;
  return {
    ahead: -Math.sin(hip) * half - Math.sin(hip + knee) * half,
    under: Math.cos(hip) * half + Math.cos(hip + knee) * half,
  };
};

describe('the parade step', () => {
  it('kicks a straight leg up near the belt, and lands on the other foot in turn', () => {
    const up = marching('parade', 0.62);
    expect(foot(up.legs[1]).ahead).toBeGreaterThan(1.2);
    expect(up.legs[1][1]).toBeLessThan(0.05);
    expect(foot(marching('parade', 1.62).legs[0]).ahead).toBeGreaterThan(1.2);
  });

  it('never slides: the foot on the ground stays where it came down', () => {
    for (const kind of ['parade', 'quick', 'double'] as const)
      for (let u = 0; u < 1; u += 0.1) {
        const p = marching(kind, u);
        const f = foot(p.legs[0]);
        expect(u * GAITS[kind].step + f.ahead).toBeCloseTo(GAITS[kind].step / 2, 3);
        expect(f.under).toBeCloseTo(LEG_LONG * (1 - p.low), 3);
      }
  });

  it('never puts the other foot through the ground', () => {
    for (const kind of ['parade', 'quick', 'double'] as const)
      for (let u = 0; u < 1; u += 0.05) {
        const p = marching(kind, u);
        expect(foot(p.legs[1]).under).toBeLessThan(LEG_LONG * (1 - p.low) + 0.03);
      }
  });

  it('swings the arm of the other side across the chest', () => {
    const p = marching('parade', 0);
    // The left foot is in front: so is the right arm, bent.
    expect(p.arms[1][0]).toBeLessThan(-0.5);
    expect(p.arms[1][2]).toBeLessThan(-1.2);
    expect(p.arms[0][0]).toBeGreaterThan(0.4);
  });
});

describe('the drill before the race', () => {
  const at = (t: number, cut: number | null = null) => drillAt(whole, t, cut);

  it('marches, halts and salutes while the drone looks at it', () => {
    expect(at(armyAt + 0.5).ahead).toBeGreaterThan(3);
    expect(at(armyAt + 0.5).pose.salute).toBe(0);
    const end = at(armyAt + 4.5);
    expect(end.ahead).toBeCloseTo(0, 5);
    expect(end.pose.salute).toBe(1);
    expect(end.pose.legs).toEqual(attention().legs);
  });

  it('dances on its knees in its own shot, turned once to show its backs, and only there', () => {
    const [from, to] = whole.dance ?? [0, 0];
    expect(from).toBeCloseTo(armyAt + 4.6);
    expect(to - from).toBe(4);
    expect(at(from + 0.02).pose.knee?.k).toBe(1);
    // The officer in his long coat stays on his feet.
    expect(at(from + 1).officer.knee?.t).toBeLessThan(0);
    const round = (t: number) => Math.cos(kneeDance(at(t).pose.knee?.t ?? 0).pose.hips[1]);
    expect(round(from + 1)).toBeGreaterThan(0.9);
    expect(round(from + 2.8)).toBeCloseTo(-1);
    expect(round(to - 0.1)).toBeCloseTo(1);
    expect(at(to + 0.29).pose.knee?.k ?? 0).toBeLessThan(0.01);
    expect(at(to + 0.5).pose.knee).toBeUndefined();
    // A pair of boots on every beat.
    expect(at(from + 1.6).boots - at(from + 0.1).boots).toBe(3);
    expect(drillFor(short).dance).toBeNull();
    // Cut short in the middle of it, they get up as they run off.
    expect(at(from + 1.1, from + 1).pose.knee?.k).toBeLessThan(1);
    expect(at(from + 1.3, from + 1).pose.knee).toBeUndefined();
  });

  it('waits up the way until it is time, however long the film is', () => {
    const early = at(2);
    expect(early.pose.legs).toEqual(attention().legs);
    expect(early.ahead).toBe(at(9).ahead);
    expect(early.ahead).toBeLessThan(32);
    expect(at(armyAt - 2).ahead).toBeLessThan(early.ahead);
  });

  it('has its officer salute first', () => {
    const t = whole.salute[0];
    expect(at(t).officer.salute).toBe(1);
    expect(at(t).pose.salute).toBe(0);
  });

  it('is off the way before the go, facing it, and salutes', () => {
    const go = lengthOf(full) + 3;
    expect(BLOCK.first + at(go).out).toBeCloseTo(EDGE, 1);
    // Past the whole pack; and past every lane when they step back.
    expect(EDGE).toBeGreaterThan(Math.max(...TRACKS.canyon.grid.map(([, r]) => Math.abs(r))) + 8);
    expect(ASIDE).toBeGreaterThan(28);
    expect(at(go + 1.5).turn).toBeCloseTo(-1, 5);
    expect(at(go + 1.5).pose.salute).toBe(1);
  });

  it('moves without a jump from the first step to the last', () => {
    const smooth = (d: Drill, from: number, cut: number | null) => {
      let was = drillAt(d, from, cut);
      for (let t = from; t < d.there + 3; t += 1 / 60) {
        const now = drillAt(d, t, cut);
        expect(Math.hypot(now.ahead - was.ahead, now.out - was.out), `${t}`).toBeLessThan(0.25);
        expect(Math.abs(now.turn - was.turn), `${t}`).toBeLessThan(0.16);
        for (const side of [0, 1] as const)
          for (const k of [0, 1])
            expect(
              Math.abs(now.pose.legs[side][k] - was.pose.legs[side][k]),
              `${t} leg ${side} ${k}`,
              // At the double the knees go faster.
            ).toBeLessThan(cut === null ? 0.42 : 0.6);
        was = now;
      }
    };
    smooth(whole, 0, null);
    smooth(drillFor(short), 0, null);
    for (const cut of [1, armyAt + 3, 17]) smooth(whole, cut, cut);
  });

  it('runs when the film is cut short, and is there for the go all the same', () => {
    for (const cut of [0.5, 8, armyAt + 3.5, 18]) {
      const m = at(cut + 3, cut);
      expect(BLOCK.first + m.out, `${cut}`).toBeGreaterThan(EDGE - 0.1);
      expect(m.ahead).toBeCloseTo(0, 5);
    }
  });

  it('has a short one for a film already seen: a salute, then off', () => {
    const d = drillFor(short);
    expect(drillAt(d, 0.1).pose.salute).toBe(1);
    expect(drillAt(d, 0.1).out).toBeGreaterThan(0);
    expect(BLOCK.first + drillAt(d, lengthOf(short) + 3).out).toBeCloseTo(EDGE, 1);
  });

  it('comes down on every beat: one more pair of boots with each step', () => {
    const t = whole.halt - 2;
    expect(at(t + 0.51).boots - at(t + 0.01).boots).toBe(1);
  });

  it('goes back to the edges once the riders are gone', () => {
    const out = at(whole.there).out;
    expect(retreat(40, 0).out).toBeCloseTo(out, 5);
    expect(retreat(40, 60).out).toBeCloseTo(out + 40, 5);
    expect(retreat(40, 60).pose.salute).toBe(0);
  });
});

describe('who marches', () => {
  it('is an officer before an even block, half for each side', () => {
    const men = soldiers();
    expect(men.filter((m) => m.officer)).toHaveLength(1);
    expect(men).toHaveLength(25);
    expect(men.filter((m) => m.side > 0)).toHaveLength(12);
    expect(soldiers(true).length).toBeLessThan(15);
    // Before the first rider, who waits 26 m behind the line.
    for (const m of men) expect(m.at[0]).toBeGreaterThan(-20);
  });

  it('leaves room for a high kick between them', () => {
    const men = soldiers();
    for (const a of men)
      for (const b of men)
        if (a !== b) expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])).toBeGreaterThan(2);
  });
});

describe('the generals', () => {
  it.each([false, true])('stand behind the first rank, two on each side (phone: %s)', (phone) => {
    const all = soldiers(phone);
    const generals = all.filter((m) => m.general);
    const first = Math.min(...all.filter((m) => !m.officer).map((m) => m.at[0]));
    expect(generals.map((m) => m.side).sort()).toEqual([-1, -1, 1, 1]);
    for (const m of generals) expect(m.at[0]).toBeCloseTo(first + BLOCK.deep, 5);
  });
});
