import { describe, expect, it } from 'vitest';
import {
  BUTTES,
  GATE_FOOT,
  GATES,
  gateFeet,
  hotAt,
  LAKE,
  lakeAt,
  nearCourse,
  onCourse,
  rallyFloor,
  WAY_HALF,
} from './space-rally-land';
import {
  beside,
  EAST_END,
  FACTORIES,
  JOIN,
  LINES,
  nod,
  openSand,
  PIPE,
  PUMPS,
  PYLONS,
  worksSolids,
} from './space-rally-works';

const clearOfRock = (x: number, z: number, room: number) =>
  BUTTES.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + room);

describe('the pipeline', () => {
  it('runs without a break from the lake to the east end', () => {
    for (const line of LINES)
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1].pts.at(-1) as number[];
        const b = line[i].pts[0];
        expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(1);
      }
    const [x, , z] = LINES[0][0].pts[0];
    expect(Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz)).toBeLessThan(1.3);
    const end = LINES[0].at(-1)?.pts.at(-1) as number[];
    expect(end[0]).toBeCloseTo(EAST_END[0]);
    expect(end[2]).toBeCloseTo(EAST_END[2]);
  });

  it('keeps off the track, except where it passes high over it', () => {
    for (const leg of LINES.flat()) {
      if (leg.kind === 'along') {
        for (const [x, , z] of leg.pts) expect(nearCourse(x, z).off).toBeGreaterThan(80);
      } else {
        const [x, y, z] = leg.pts[(leg.pts.length - 1) / 2];
        expect(nearCourse(x, z).off).toBeLessThan(6);
        expect(Math.abs(y - rallyFloor(x, z) - PIPE.over)).toBeLessThan(2);
        // High enough to jump under, over the whole width of the track.
        for (const [px, py, pz] of leg.pts)
          if (nearCourse(px, pz).off < WAY_HALF)
            expect(py - rallyFloor(px, pz)).toBeGreaterThan(40);
      }
    }
    expect(LINES.flat().filter((l) => l.kind === 'over')).toHaveLength(3);
  });

  it('is never level over the track: it bows from foot to foot, at a slant', () => {
    for (const leg of LINES.flat()) {
      if (leg.kind !== 'over') continue;
      const ys = leg.pts.map((p) => p[1]);
      const top = ys.indexOf(Math.max(...ys));
      for (let i = 1; i < ys.length; i++)
        if (i <= top) expect(ys[i]).toBeGreaterThan(ys[i - 1]);
        else expect(ys[i]).toBeLessThan(ys[i - 1]);
      const [a, b] = leg.feet.map(([x, , z]) => onCourse(x, z));
      expect(Math.sign(a.off)).toBe(-Math.sign(b.off));
      expect(Math.abs(a.s - b.s)).toBeGreaterThan(60);
      // Both ends stand on the sand.
      leg.feet.forEach(([x, y, z]) => {
        expect(y).toBeCloseTo(rallyFloor(x, z));
      });
    }
  });

  it('hands over 14 m up at the edge of the plain', () => {
    expect(JOIN.at[1] - rallyFloor(JOIN.at[0], JOIN.at[2])).toBeCloseTo(14);
  });
});

describe('what stands beside it', () => {
  it('leaves the magma and the feet of the gates free', () => {
    for (const p of [...PUMPS, ...PYLONS, ...FACTORIES]) {
      const c = onCourse(p.x, p.z);
      expect(hotAt(c.s, c.off)).toBeGreaterThan(4);
    }
    // The pipe too, except where it is high over your head.
    for (const [x, y, z] of LINES.flat().flatMap((l) => l.pts)) {
      const c = onCourse(x, z);
      if (y - rallyFloor(x, z) < PIPE.over / 2) expect(hotAt(c.s, c.off)).toBeGreaterThan(0);
      for (const g of GATES.slice(1))
        for (const [fx, , fz] of gateFeet(g))
          expect(Math.hypot(x - fx, z - fz)).toBeGreaterThan(GATE_FOOT.r + PIPE.r);
    }
  });

  it('is in open sand: no rock, no water, not on the track', () => {
    for (const f of FACTORIES) {
      expect(clearOfRock(f.x, f.z, 40)).toBe(true);
      expect(nearCourse(f.x, f.z).off).toBeGreaterThan(140);
      expect(lakeAt(f.x, f.z)).toBe(0);
    }
    for (const p of PUMPS) {
      expect(clearOfRock(p.x, p.z, 10)).toBe(true);
      expect(nearCourse(p.x, p.z).off).toBeGreaterThan(80);
    }
    expect(PYLONS.length).toBeGreaterThan(3);
    for (const p of PYLONS) expect(nearCourse(p.x, p.z).off).toBeGreaterThan(80);
  });

  it('turns the shore pumps to the lake and the factories to the track', () => {
    for (const p of PUMPS.slice(0, 3)) {
      const to = [p.x + Math.cos(p.turn) * 60, p.z - Math.sin(p.turn) * 60];
      expect(Math.hypot(to[0] - LAKE.x, to[1] - LAKE.z)).toBeLessThan(
        Math.hypot(p.x - LAKE.x, p.z - LAKE.z),
      );
    }
    for (const f of FACTORIES) {
      const off = nearCourse(f.x + Math.cos(f.turn) * 40, f.z - Math.sin(f.turn) * 40).off;
      expect(off).toBeLessThan(nearCourse(f.x, f.z).off);
    }
  });

  it('nods up and down once a beat', () => {
    const p = { ...PUMPS[0], phase: 0 };
    const all = Array.from({ length: 100 }, (_, i) => nod(p, (i / 100) * p.beat));
    expect(Math.max(...all)).toBeCloseTo(1, 1);
    expect(Math.min(...all)).toBeCloseTo(-1, 1);
    expect(nod(p, 1)).toBeCloseTo(nod(p, 1 + p.beat));
  });

  it('is solid, and leaves the track free down low', () => {
    const solids = worksSolids(0);
    for (const tag of ['rally-pipe', 'rally-factory', 'rally-pump', 'rally-pylon'])
      expect(solids.some((s) => 'tag' in s && s.tag === tag)).toBe(true);
    for (const s of solids) {
      const [x, z] =
        s.kind === 'column' ? [s.x, s.z] : s.kind === 'ball' ? [s.pos[0], s.pos[2]] : [0, 0];
      // The arches are over your head by the time they come in over the track.
      if (s.kind === 'ball' && s.pos[1] - rallyFloor(x, z) > 20) continue;
      expect(nearCourse(x, z).off).toBeGreaterThan(75);
    }
  });

  it('knows open sand from rock, water, track and yards', () => {
    expect(openSand(BUTTES[0].x, BUTTES[0].z, 5)).toBe(false);
    expect(openSand(LAKE.x, LAKE.z, 5)).toBe(false);
    expect(openSand(FACTORIES[0].x, FACTORIES[0].z, 5)).toBe(false);
    const on = beside(2000, 0);
    expect(openSand(on.x, on.z, 5)).toBe(false);
    const free = beside(6450, 250);
    expect(openSand(free.x, free.z, 20)).toBe(true);
  });
});
