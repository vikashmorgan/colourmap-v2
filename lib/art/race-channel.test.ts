import { describe, expect, it } from 'vitest';
import { LONG, MARKS, onLine, POND, START_S } from './gang-race';
import { CACTUS_KINDS } from './mars-cacti';
import {
  BED,
  CREST,
  channel,
  inChannel,
  passes,
  REACH,
  ROLLS,
  sideHigh,
  sideShape,
  TRACK_CACTI,
  walled,
} from './race-channel';

/** Long low swells over a flat floor. */
const sand = (x: number, z: number) => 3 + 2 * Math.sin(x / 90) * Math.cos(z / 110);
const c = channel(sand, () => 0);
const at = (s: number, off: number) => {
  const p = onLine(s, off).at;
  return c.high(...p, sand(...p));
};
const [station, camp, lake] = MARKS;

describe('the channel between the dunes', () => {
  it('has a flat bed, sides that curve up ever steeper, and a crest', () => {
    for (const s of [500, 1300, 2300, 3100, 4400])
      for (const side of [-1, 1]) {
        expect(Math.abs(at(s, side * (BED - 2)) - c.bed(s))).toBeLessThan(0.3);
        const [a, b, top] = [9, 13, 17].map((d) => at(s, side * d) - c.bed(s));
        expect(top).toBeGreaterThan(1.4);
        expect(top - b).toBeGreaterThan(b - a);
        expect(at(s, side * CREST) - c.bed(s)).toBeGreaterThan(4);
        expect(at(s, side * (CREST + 30))).toBeLessThan(at(s, side * CREST));
      }
    expect([0, BED, CREST, 90].map((d) => sideShape(d))).toEqual([0, 0, 1, 1]);
  });

  it('leaves the land as it was farther off', () => {
    const [x, z] = onLine(2300, REACH + 2).at;
    expect(c.high(x, z, 1.234)).toBe(1.234);
    expect(inChannel(x, z)).toBe(false);
    expect(c.bare(...onLine(2300, 20).at)).toBe(true);
  });

  it('is smooth to ride: no step anywhere, and no side too steep to come down again', () => {
    for (let s = START_S; s < LONG - 20; s += 14)
      for (let off = -REACH - 6; off < REACH + 6; off += 2) {
        const [x, z] = onLine(s, off).at;
        const h = (a: number, b: number) => c.high(a, b, sand(a, b));
        const steep = Math.hypot(h(x + 0.5, z) - h(x, z), h(x, z + 0.5) - h(x, z)) / 0.5;
        expect(steep, `${s} m along, ${off} m off`).toBeLessThan(1.7);
      }
  });

  it('lies open where somebody lives, at the town and by the water', () => {
    expect(walled(station.s, 1)).toBe(0);
    expect(walled(station.s, -1)).toBe(1);
    expect(walled(camp.s, -1)).toBe(0);
    expect(walled(lake.s + 200, -1)).toBe(0);
    expect(walled(START_S, 1)).toBe(0);
    expect(walled(LONG - 100, -1)).toBe(0);
    // The water is on that side.
    expect(passes(POND.x + POND.round - 10, POND.z).every((w) => w.side === -1)).toBe(true);
  });

  it('carries you round a bend on a higher side', () => {
    const bend = 1840;
    expect(onLine(bend).bend).toBeLessThan(0);
    expect(sideHigh(bend, 1)).toBeGreaterThan(sideHigh(bend, -1));
  });

  it('never cuts one part of the way off from another', () => {
    // Out of the loop round the lake the way goes on where the loop has its outer side.
    for (let s = lake.s - 200; s < LONG - 250; s += 4)
      expect(at(s, 0) - c.bed(s), `${s} m along`).toBeLessThan(1.2);
  });

  it('has rolls to fly off', () => {
    for (const [s, high] of ROLLS)
      expect(c.bed(s) - (c.bed(s - 40) + c.bed(s + 40)) / 2).toBeGreaterThan(high * 0.5);
  });

  it('knows where its crest stands, and keeps cactuses off the track', () => {
    const { at: p, y } = c.crest(2300, 1);
    expect(y).toBeCloseTo(c.high(...p, sand(...p)));
    expect(y).toBeGreaterThan(c.bed(2300) + 5);
    for (const { x, z, kind } of TRACK_CACTI) {
      expect(CACTUS_KINDS[kind]).toBeDefined();
      for (const { far } of passes(x, z)) expect(far).toBeGreaterThan(20);
    }
  });
});
