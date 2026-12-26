import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from './mars-city';
import { HALL, RAIL_STOPS, railAt } from './mars-rail';
import {
  bowAt,
  bowBoxes,
  CLIFF_BRIDGES,
  CLIFF_GAP,
  CLIFF_HOMES,
  CLIFF_SAUCERS,
  MARS_CLIFF,
  saucerOut,
} from './mars-towns';
import { MARS_GROUND } from './space';
import {
  EDGE,
  edgeAt,
  FLIGHT,
  HEARTH,
  HOME_UP,
  homesOn,
  LIFT,
  LIFT_ROUND,
  LIFT_STOPS,
  LOOKOUT,
  liftAt,
  onFace,
  SQUARES,
  STATION_WAY,
  STREETS,
  shelfOf,
  stationWayAt,
  TOP,
  VILLAGE_BRIDGES,
  VILLAGE_HOMES,
  VILLAGE_STAIRS,
  VILLAGE_STREETS,
  villageSolids,
  WALL_HALF,
} from './wall-village';

const G = MARS_GROUND;
const X = MARS_CLIFF.x;
/** The front streets at a height that pass a place along the wall. */
const passing = (y: number, z: number) =>
  VILLAGE_STREETS.filter((s) => s.face === 'front' && STREETS[s.level] === y && z > s.a && z < s.b);
/** Whether a square or a street lies under a place on the front at a height. */
const floorAt = (y: number, z: number) =>
  y === TOP ? Object.values(SQUARES).some((q) => z > q.a && z < q.b) : passing(y, z).length > 0;

describe('the wall village', () => {
  it('stands every home on a street, and none in another', () => {
    for (const h of VILLAGE_HOMES) {
      const s = VILLAGE_STREETS.find(
        (q) =>
          q.face === h.face &&
          q.level === h.level &&
          h.along - h.w / 2 > q.a &&
          h.along + h.w / 2 < q.b,
      );
      expect(s, `${h.face} ${h.level} ${h.along}`).toBeDefined();
      if (h.face !== 'front') continue;
      for (const o of CLIFF_HOMES)
        if (o.y - HOME_UP === STREETS[h.level])
          expect(Math.abs(o.z - h.along), `${h.level} ${h.along}`).toBeGreaterThan((o.w + h.w) / 2);
    }
  });

  it('joins most of the older homes near the canyon, with a balcony round each dome', () => {
    const joined = VILLAGE_STREETS.flatMap(homesOn);
    expect(joined.length).toBeGreaterThanOrEqual(16);
    for (const s of VILLAGE_STREETS)
      for (const h of homesOn(s)) {
        const shelf = shelfOf(h.i);
        if (shelf) expect(edgeAt(s, h.z)).toBeGreaterThan(shelf.out + shelf.r + 5);
        else expect(edgeAt(s, h.z)).toBeGreaterThanOrEqual(EDGE.front);
      }
  });

  it('starts and ends every stair on a street or a square, clear of the big domes', () => {
    for (const s of VILLAGE_STAIRS) {
      expect(floorAt(s.y0, s.z), `foot ${s.y0} ${s.z}`).toBe(true);
      expect(floorAt(s.y1, s.z), `head ${s.y1} ${s.z}`).toBe(true);
      const mid = [X + FLIGHT.out, (s.y0 + s.y1) / 2, s.z + s.way * FLIGHT.run] as const;
      for (const d of CLIFF_SAUCERS)
        expect(
          Math.hypot(mid[0] - X - saucerOut(d), mid[1] - d.y, mid[2] - d.z),
          `landing ${s.y0} ${s.z}`,
        ).toBeGreaterThan(d.r * 0.9);
    }
  });

  it('climbs on foot from the lowest street to the top on both walls', () => {
    for (const south of [true, false]) {
      const own = VILLAGE_STAIRS.filter((s) => s.z > CLIFF_GAP.z === south);
      expect(own.map((s) => s.y0)).toEqual([...STREETS]);
      expect(own.map((s) => s.y1)).toEqual([...STREETS.slice(1), TOP]);
    }
  });

  it('lands every bridge on a floor at both ends', () => {
    for (const b of VILLAGE_BRIDGES)
      if (b.y === TOP) {
        // From square to square, whose edges come out over the canyon.
        expect(SQUARES.south.a - CLIFF_GAP.z).toBeLessThan(WALL_HALF - EDGE.south - 2);
        expect(CLIFF_GAP.z - SQUARES.north.b).toBeLessThan(WALL_HALF - EDGE.north - 2);
        for (const q of Object.values(SQUARES)) {
          expect(b.out).toBeGreaterThan(q.back + 5);
          expect(b.out).toBeLessThan(q.edge - 5);
        }
      } else
        for (const face of ['south', 'north'] as const)
          expect(
            VILLAGE_STREETS.some(
              (s) =>
                s.face === face &&
                STREETS[s.level] === b.y &&
                X + b.out - 6 > s.a &&
                X + b.out + 6 < s.b,
            ),
          ).toBe(true);
    // The two that were there before lie level with a street that passes them.
    for (const b of CLIFF_BRIDGES) {
      const level = STREETS.findIndex((y) => Math.abs(y - b.y - 9.6) < 0.4);
      expect(level).toBeGreaterThanOrEqual(0);
      for (const face of ['south', 'north'] as const)
        expect(
          VILLAGE_STREETS.some(
            (s) => s.face === face && s.level === level && X - b.in > s.a && X - b.in < s.b,
          ),
        ).toBe(true);
    }
  });

  it('bows every bridge, from level ends to a crown in the middle', () => {
    for (const b of [...VILLAGE_BRIDGES, ...CLIFF_BRIDGES]) {
      expect(bowAt(b, CLIFF_GAP.z)).toBe(b.y + b.rise);
      expect(b.rise).toBeGreaterThan(b.span / 10);
      for (const way of [-1, 1]) {
        expect(bowAt(b, CLIFF_GAP.z + way * b.span)).toBeCloseTo(b.y);
        expect(bowAt(b, CLIFF_GAP.z + way * (b.span + 20))).toBe(b.y);
      }
      // Never steeper than one can walk.
      expect((2 * b.rise) / b.span).toBeLessThan(0.6);
      // Its solid goes up and over with it.
      for (const { y, z } of bowBoxes(b, 60, 5, 10))
        for (const at of z) {
          expect(bowAt(b, at)).toBeGreaterThanOrEqual(y[0]);
          expect(bowAt(b, at)).toBeLessThanOrEqual(y[1]);
        }
    }
    // The one between the squares only rises where there is no square under it.
    const sky = VILLAGE_BRIDGES[2];
    expect(sky.span).toBeLessThanOrEqual(SQUARES.south.a - CLIFF_GAP.z);
    expect(sky.span).toBeLessThanOrEqual(CLIFF_GAP.z - SQUARES.north.b);
  });

  it('walks in from the railway: from the hall’s edge to the third street', () => {
    const stop = RAIL_STOPS.find((s) => s.id === 'cliff');
    const [x, y, z] = railAt(stop?.s ?? 0);
    const [fx, fy, fz] = STATION_WAY.from;
    expect(Math.hypot(fx - x, fz - z)).toBeLessThan(HALL.half);
    expect(Math.abs(fx - x)).toBeLessThan(HALL.r + 4);
    expect(Math.abs(fy - y)).toBeLessThan(2);
    const [tx, ty, tz] = stationWayAt(1);
    expect(passing(ty, tz)).toHaveLength(1);
    expect(tx - X).toBeLessThan(EDGE.front);
  });

  it('runs the lift past every street to the square, one cabin up as the other comes down', () => {
    expect(LIFT_STOPS).toEqual(expect.arrayContaining([...STREETS, TOP]));
    for (const cabin of [0, 1] as const) {
      const seen = new Set<number>();
      let last = liftAt(0, cabin);
      for (let t = 0; t < LIFT_ROUND; t += 0.25) {
        const y = liftAt(t, cabin);
        // Never a jump.
        expect(Math.abs(y - last)).toBeLessThan(8);
        last = y;
        for (const s of LIFT_STOPS) if (Math.abs(y - s) < 0.01) seen.add(s);
      }
      expect(seen.size).toBe(LIFT_STOPS.length);
    }
    expect(liftAt(0, 0)).toBeCloseTo(LIFT_STOPS[0]);
    expect(liftAt(0, 1)).toBeCloseTo(TOP);
    // The lift stands clear of the street's edge.
    expect(LIFT.out - LIFT.r).toBeGreaterThan(EDGE.front);
  });

  it('keeps the hearth on the square and the lookout out over the drop', () => {
    const q = SQUARES.south;
    expect(HEARTH[2]).toBeGreaterThan(q.a + 20);
    expect(HEARTH[2]).toBeLessThan(q.b - 20);
    expect(LOOKOUT.out - LOOKOUT.r).toBeLessThan(q.edge);
    expect(LOOKOUT.out + LOOKOUT.r).toBeGreaterThan(q.edge + 40);
  });

  it('is solid, and still leaves the passage open to fly through', () => {
    const all = marsCitySolids(G);
    const own = villageSolids(G);
    for (const s of own) expect(all).toContainEqual(s);
    const hit = (x: number, y: number, z: number, pad = 0) =>
      all.some((s) => insideSolid(s, [x, G + y, z], pad));
    for (let x = X - MARS_CLIFF.deep - 20; x < X + 120; x += 8)
      for (const y of [186, 335]) expect(hit(x, y, CLIFF_GAP.z, 8), `${x} ${y}`).toBe(false);
    expect(hit(X + LIFT.out, 300, LIFT.z[0])).toBe(true);
    expect(hit(X + LOOKOUT.out, TOP - 2, LOOKOUT.z)).toBe(true);
    const [x, , z] = onFace('north', EDGE.north - 4, 0, X - 60);
    expect(hit(x, STREETS[1], z)).toBe(true);
  });
});
