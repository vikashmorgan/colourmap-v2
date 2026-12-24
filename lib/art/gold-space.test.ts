import { describe, expect, it } from 'vitest';
import {
  CLEAR,
  CLEAR_DOWN,
  CLEAR_UP,
  clearOfRoads,
  FLOOR_LIP,
  floorReach,
  hidesSaturn,
  isThrough,
  runsThrough,
  SPACE_SIZE,
  type Station,
  stationsNear,
  stationsOf,
} from './gold-space';
import { DECK, frameAt, GOLDEN, heightAt, makeTrack, pointAt, twistPose } from './track';

const LAP = GOLDEN.lap as number;
const track = makeTrack(GOLDEN);
const LAPS = [0, 1, 2];

/** The road's middle every few metres round a station's place, as it is ridden. */
function road(from: number, to: number) {
  const out: { s: number; x: number; y: number; z: number }[] = [];
  for (let s = Math.max(0, from); s < to; s += 9) out.push({ s, ...twistPose(track, s, 0, 0) });
  return out;
}

describe('the stations round the Golden Track', () => {
  it('fills every lap with all seven kinds, the same every time', () => {
    for (const lap of LAPS) {
      const list = stationsOf(track, lap);
      expect(list.length).toBeGreaterThan(30);
      expect(new Set(list.map((o) => o.id)).size).toBe(list.length);
      expect(stationsOf(makeTrack(GOLDEN), lap)).toEqual(list);
      for (const o of list) expect(Math.floor(o.s / LAP)).toBe(lap);
    }
    const kinds = new Set(stationsOf(track, 0).map((o) => o.kind));
    expect([...kinds].sort()).toEqual(Object.keys(SPACE_SIZE).sort());
  });

  it('floats both above and below the road', () => {
    const lift = stationsOf(track, 0).map((o) => o.z - frameAt(track, o.s).e);
    expect(lift.some((h) => h > 30)).toBe(true);
    expect(lift.some((h) => h < -30)).toBe(true);
    // And one far under each of the lap's two long jumps.
    expect(lift.filter((h) => h < -150)).toHaveLength(2);
  });

  it('never stands in any road, nor in the air a racer flies through', () => {
    for (const lap of LAPS) {
      const all = road(lap * LAP - 1500, (lap + 1) * LAP + 1500);
      for (const o of stationsOf(track, lap)) {
        if (isThrough(o.kind)) continue;
        const { r, up, down } = SPACE_SIZE[o.kind];
        for (const p of all) {
          const beside = Math.hypot(p.x - o.x, p.y - o.y) >= r * o.scale + CLEAR - 2;
          const over = o.z - down * o.scale >= p.z + CLEAR_UP - 2;
          const under = o.z + up * o.scale <= p.z - CLEAR_DOWN + 2;
          expect(beside || over || under, `${o.id} ${o.kind} at ${p.s}`).toBe(true);
        }
      }
    }
  });

  it('lets the road run through the middle of every hoop and dome', () => {
    for (const lap of LAPS)
      for (const o of stationsOf(track, lap).filter((q) => isThrough(q.kind))) {
        const { r } = SPACE_SIZE[o.kind];
        for (let s = o.s - r; s <= o.s + r; s += 5) {
          const p = twistPose(track, s, 0, 0);
          const off = -Math.sin(o.turn) * (p.x - o.x) + Math.cos(o.turn) * (p.y - o.y);
          expect(Math.abs(off)).toBeLessThan(8);
          expect(Math.abs(p.z - o.z)).toBeLessThan(8);
          expect(GOLDEN.gap?.(s) ?? false).toBe(false);
          expect(GOLDEN.twist?.(s) ?? 0).toBe(0);
        }
      }
  });

  it('keeps the stations apart', () => {
    const list = stationsOf(track, 0);
    for (const a of list)
      for (const b of list) {
        if (a === b) continue;
        const A = SPACE_SIZE[a.kind];
        const B = SPACE_SIZE[b.kind];
        const flat = Math.hypot(a.x - b.x, a.y - b.y) >= A.r * a.scale + B.r * b.scale;
        const high =
          a.z - A.down * a.scale > b.z + B.up * b.scale ||
          b.z - B.down * b.scale > a.z + A.up * a.scale;
        expect(flat || high, `${a.id} ${b.id}`).toBe(true);
      }
  });

  it('leaves Saturn in plain sight from the grid', () => {
    const early = stationsOf(track, 0).filter((o) => !isThrough(o.kind) && o.s < 1300);
    expect(early.length).toBeGreaterThan(0);
    for (const o of early) expect(hidesSaturn(track, o)).toBe(false);
    // What stands on Saturn's bearing, high enough, does hide it.
    const f = frameAt(track, 0);
    const inWay: Station = {
      ...early[0],
      kind: 'spire',
      x: f.x + Math.cos(0.35) * 400,
      y: f.y + Math.sin(0.35) * 400,
      z: f.e,
    };
    expect(hidesSaturn(track, inWay)).toBe(true);
    expect(hidesSaturn(track, { ...inWay, z: f.e - 400 })).toBe(false);
  });

  it('finds the ones near a place, across the end of a lap', () => {
    const f = frameAt(track, LAP);
    const near = stationsNear(track, LAP, f, 1500);
    expect(near.some((o) => o.id.startsWith('0'))).toBe(true);
    expect(near.some((o) => o.id.startsWith('1'))).toBe(true);
    for (const o of near) expect(Math.hypot(o.x - f.x, o.y - f.y)).toBeLessThanOrEqual(1500);
  });
});

describe('what fits where', () => {
  const at = (s: number, u: number, z = 0): Station => ({
    id: 'x',
    kind: 'isle',
    s,
    ...pointAt(track, s, u),
    z: frameAt(track, s).e + z,
    turn: 0,
    scale: 1,
  });
  it('refuses a station on the road, takes it beside, far over or far under', () => {
    const all = road(0, 1000);
    expect(clearOfRoads(at(400, 0), all)).toBe(false);
    expect(clearOfRoads(at(400, 0, -140), all)).toBe(true);
    expect(clearOfRoads(at(400, 0, 140), all)).toBe(true);
  });
  it('refuses a dome over a loop, a jump, a deck or the lap’s portal', () => {
    for (const s of [1300, 1970, 2850, 4300, LAP - 20, LAP + 20])
      expect(runsThrough(track, s, SPACE_SIZE.dome.r, road(s - 1000, s + 1000)), `${s}`).toBe(
        false,
      );
  });
});

describe('the floor of a road in space', () => {
  it('ends just past the edge where the road runs level', () => {
    for (const side of [1, -1] as const)
      expect(floorReach(track, 60, side)).toBeCloseTo(frameAt(track, 60).half + FLOOR_LIP);
  });
  it('is gone over a jump and under a loop', () => {
    for (const s of [1970, 2850, 4300]) {
      expect(floorReach(track, s, 1)).toBe(0);
      expect(floorReach(track, s, -1)).toBe(0);
    }
  });
  it('carries the high deck, on its own side only', () => {
    const { half } = frameAt(track, 1250);
    expect(floorReach(track, 1250, 1)).toBeCloseTo(half + DECK.OUT + 0.3);
    expect(floorReach(track, 1250, -1)).toBeLessThan(half + DECK.OUT);
  });
  it('reaches the lane that leaves for a loop', () => {
    const s = 2600;
    const lane = GOLDEN.bypass?.(s) as number;
    expect(lane).toBeLessThan(0);
    expect(floorReach(track, s, -1)).toBeGreaterThan(Math.abs(lane) + 9);
  });
  it('goes out to a kicker’s lip on a banked bend, and not over it', () => {
    let seen = 0;
    for (let s = 0; s < LAP; s += 10) {
      if (GOLDEN.deck?.(s) || GOLDEN.bypass?.(s) || GOLDEN.bridge?.(s)) continue;
      const f = frameAt(track, s);
      if (Math.abs(f.bank) < 0.35) continue;
      const side = f.bank > 0 ? -1 : 1;
      const reach = floorReach(track, s, side);
      if (!reach) continue;
      seen++;
      expect(reach).toBeGreaterThan(f.half + FLOOR_LIP);
      const rise = heightAt(track, s, side * reach, true) - heightAt(track, s, side * f.half, true);
      expect(rise).toBeGreaterThan(1.5);
      expect(rise).toBeLessThan(4.1);
    }
    expect(seen).toBeGreaterThan(20);
  });
});
