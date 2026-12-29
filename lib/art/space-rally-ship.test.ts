import { describe, expect, it } from 'vitest';
import { deckHalf, deckOff, deckTop, RALLY_DECKS } from './race-decks';
import { HULL, hullAt, hullMiddle } from './space-canyon-ship';
import { newRally, stepRally, yourRacer } from './space-rally';
import { MOUTHS } from './space-rally-fire';
import {
  COURSE_LENGTH,
  GATES,
  hotAt,
  JUMPS,
  lakeAt,
  leanAt,
  onCourse,
  rallyFloor,
  WAY_HALF,
} from './space-rally-land';
import {
  RALLY_HULLS,
  RALLY_LAMP,
  RALLY_LAND,
  RALLY_LIGHTS,
  RALLY_ROWS,
  wreckHold,
  wreckLine,
} from './space-rally-ship';
import { LINES } from './space-rally-works';

describe('the two wrecks of the Mars Rally', () => {
  it('lie long on the outside of a bend, between two gates and off the dunes you jump', () => {
    expect(RALLY_HULLS).toHaveLength(2);
    for (const h of RALLY_HULLS) {
      expect(h.long).toBeGreaterThan(220);
      expect(Math.sign(leanAt(h.from + h.long / 2))).toBe(h.deck.wall);
      expect(Math.sign(deckOff(h.deck, h.from))).toBe(h.deck.wall);
      for (const g of GATES)
        expect(g.s < h.deck.from - 40 || g.s > h.from + h.long + 40).toBe(true);
      for (const j of JUMPS) {
        const { s } = onCourse(j.x, j.z);
        expect(s < h.deck.from - 60 || s > h.from + h.long + 125).toBe(true);
      }
    }
  });

  it('leave a wide lane on the sand beside them', () => {
    for (const h of RALLY_HULLS)
      for (let way = 0; way < h.long; way += 20)
        expect(deckOff(h.deck, h.from + way) - HULL.r + WAY_HALF).toBeGreaterThan(30);
  });

  it('touch no pipe that goes over the way', () => {
    for (const h of RALLY_HULLS)
      for (let way = 0; way <= h.long; way += 4) {
        const { at } = hullMiddle(h, way);
        for (const leg of LINES.flat())
          if (leg.kind === 'over')
            for (const p of leg.pts)
              expect(Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2])).toBeGreaterThan(
                HULL.r + 3,
              );
      }
  });

  it('are solid from outside, hold you softly inside, and send the others past', () => {
    for (const h of RALLY_HULLS) {
      const inside = hullAt(h, h.long / 2, 0, 2 - HULL.lift);
      expect(wreckHold(inside[0], inside[2], 3, inside[1])).toBeNull();
      const high = hullAt(h, h.long / 2, -(HULL.free + 2), 8 - HULL.lift);
      expect(wreckHold(high[0], high[2], 3, high[1])?.soft).toBe(true);
      const out = hullAt(h, h.long / 2, -(HULL.r + 1), 0);
      expect(wreckHold(out[0], out[2], 3, rallyFloor(out[0], out[2]))).not.toBeNull();
      for (const lane of [-30, 0, 30]) {
        const off = wreckLine(h.from + h.long / 2, lane);
        expect(off).toBeLessThan(deckOff(h.deck, h.from + h.long / 2) - HULL.r - 8);
        expect(off).toBeGreaterThanOrEqual(-WAY_HALF);
      }
    }
    expect(wreckLine(1500, 20)).toBe(20);
  });

  it('can be ridden from the ramp to the far end', () => {
    for (const h of RALLY_HULLS) {
      const r = newRally();
      while (r.phase !== 'race')
        stepRally(r, { turn: 0, climb: 0, fire: false, boost: false }, 1 / 60);
      const you = yourRacer(r);
      const start = h.deck.from + 10;
      const [x, y, z] = deckTop(RALLY_LAND, h.deck, start);
      you.pos = [x, y - 320 + 1, z];
      you.yaw = you.heading = RALLY_LAND.at(start).yaw;
      you.speed = 90;
      you.next = GATES.findIndex((g) => g.s > start);
      let on = 0;
      let furthest = 0;
      for (let i = 0; i < 60 * 6; i++) {
        const { s, off } = onCourse(you.pos[0], you.pos[2]);
        if (s > h.deck.to) break;
        const to = RALLY_LAND.at(s + 35);
        const mid = deckOff(h.deck, Math.min(h.deck.to, s + 35));
        const want = Math.atan2(
          to.x + Math.cos(to.yaw) * mid - you.pos[0],
          to.z - Math.sin(to.yaw) * mid - you.pos[2],
        );
        const a = Math.atan2(Math.sin(want - you.yaw), Math.cos(want - you.yaw));
        const turn = Math.max(-1, Math.min(1, -a * 3));
        stepRally(r, { turn, climb: 0, fire: false, boost: false }, 1 / 60);
        if (you.deck) on++;
        const away = off - deckOff(h.deck, Math.max(h.deck.from, s));
        expect(Math.abs(away)).toBeLessThan(deckHalf(h.deck, away) + 4);
        furthest = s;
      }
      expect(furthest).toBeGreaterThan(h.deck.to - 12);
      expect(on).toBeGreaterThan(120);
    }
  });
});

describe('the orange lamps of the Mars Rally', () => {
  it('stand in three even rows on both edges, on dry cold sand, clear of the fires and the roads', () => {
    expect(RALLY_ROWS).toHaveLength(3);
    for (const l of RALLY_LIGHTS) {
      const [x, y, z] = l.at;
      expect(y).toBeCloseTo(rallyFloor(x, z));
      expect(lakeAt(x, z)).toBe(0);
      expect(l.s).toBeLessThan(COURSE_LENGTH);
      expect(hotAt(l.s, l.side * RALLY_LAMP.off)).toBeGreaterThan(5);
      for (const m of MOUTHS) expect(Math.hypot(m.x - x, m.z - z)).toBeGreaterThan(4.5);
      for (const d of RALLY_DECKS)
        if (l.s > d.from && l.s < d.to)
          expect(Math.abs(deckOff(d, l.s) - l.side * RALLY_LAMP.off)).toBeGreaterThan(8);
    }
    expect(RALLY_LIGHTS.filter((l) => l.side === 1).length * 2).toBe(RALLY_LIGHTS.length);
  });
});
