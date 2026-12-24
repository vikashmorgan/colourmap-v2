import { describe, expect, it } from 'vitest';
import { HARVEST, MINE, mineAt, POOL } from './deep-mine';
import {
  along,
  byRim,
  CHIMNEYS,
  CRACK,
  carAt,
  DRILL,
  deepMineFloor,
  deepMineSolids,
  drawDome,
  GOLDEN,
  headAt,
  LINES,
  lagAt,
  lineAt,
  RIDE,
  RIM_RAMS,
  RING_FIRES,
  SPAN,
  spanEnds,
  spanHigh,
  stepAt,
  WHEEL,
  waterWheels,
  wheelAt,
  widest,
} from './deep-mine-town';
import { insideSolid, marsCitySolids } from './mars-city';
import { MARS_GROUND, marsFloor } from './space';
import { rallyFloor } from './space-rally-land';

const TAU = Math.PI * 2;
const solids = deepMineSolids(0);
const hit = (x: number, y: number, z: number, pad = 0) =>
  solids.filter((s) => insideSolid(s, [x, y, z], pad)).map((s) => s.tag);
const inMine = (a: number, r: number) =>
  deepMineFloor(MINE.x + Math.cos(a) * r, MINE.z + Math.sin(a) * r) as number;

describe('the ground in the mine and on the terraces', () => {
  it('lets you down to the pool, and no further', () => {
    expect(deepMineFloor(MINE.x, MINE.z)).toBeCloseTo(POOL.y, 3);
    expect(inMine(1, 100)).toBeCloseTo(POOL.y, 3);
  });

  it('is never far under the wall you see, and never above the rim', () => {
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      for (let q = 0.4; q < 5.8; q += 0.23) {
        const { p } = mineAt(a, q);
        const floor = inMine(a, Math.hypot(p[0], p[2]));
        expect(floor).toBeGreaterThan(p[1] - 14);
        expect(floor).toBeLessThan(40);
      }
    }
  });

  it('meets the desert at both edges, and is not there beyond them', () => {
    for (let i = 0; i < 12; i++) {
      // On the terraces' side the hill runs out over the mine's edge.
      if (Math.sin(i / 2) > -0.6) expect(Math.abs(inMine(i / 2, MINE.out - 3))).toBeLessThan(2);
      expect(deepMineFloor(MINE.x + MINE.out + 5, MINE.z)).toBeNull();
      const [x, z] = [Math.cos(i / 2) * (HARVEST.out - 5), Math.sin(i / 2) * (HARVEST.out - 5)];
      // Toward the mine the hill runs out onto the mine's own sand instead.
      if (Math.hypot(HARVEST.x + x - MINE.x, HARVEST.z + z - MINE.z) < MINE.out) continue;
      expect(Math.abs(deepMineFloor(HARVEST.x + x, HARVEST.z + z) ?? 0)).toBeLessThan(2);
    }
  });

  it('climbs the hill of the terraces', () => {
    expect(deepMineFloor(HARVEST.x, HARVEST.z)).toBeCloseTo(HARVEST.high, 3);
    const { p } = stepAt(0.5, 9);
    const y = deepMineFloor(HARVEST.x + p[0], HARVEST.z + p[2]) as number;
    expect(Math.abs(y - p[1])).toBeLessThan(12);
  });

  it('is what ships fly over', () => {
    expect(marsFloor([MINE.x, 0, MINE.z])).toBeCloseTo(MARS_GROUND + POOL.y, 3);
    expect(marsFloor([0, 0, -2600])).toBe(MARS_GROUND + rallyFloor(0, -2600));
  });
});

describe('what you bump into there', () => {
  it('has the great wheel, the drill and the golden dome', () => {
    const { hub } = wheelAt();
    expect(hit(MINE.x + hub[0], hub[1], MINE.z + hub[2])).toContain('mine-wheel');
    expect(hit(MINE.x + hub[0], hub[1] + WHEEL.r * 0.95, MINE.z + hub[2])).toContain('mine-wheel');
    expect(hit(MINE.x, -200, MINE.z)).toContain('mine-drill');
    expect(hit(MINE.x, DRILL.y, MINE.z)).toContain('mine-house');
    const [gx, gz] = [Math.cos(GOLDEN.a) * GOLDEN.out, Math.sin(GOLDEN.a) * GOLDEN.out];
    expect(hit(MINE.x + gx, 20, MINE.z + gz)).toContain('mine-gold');
    const [hx, , hz] = headAt(2.86);
    expect(hit(MINE.x + hx, 60, MINE.z + hz)).toContain('mine-head');
  });

  it('leaves room to fly: under the bridge, and all the way down beside the drill', () => {
    const [e] = spanEnds();
    const u = 0.5;
    const at = [MINE.x + e[0] * (1 - u), MINE.z + e[2] * (1 - u)] as const;
    expect(hit(at[0], spanHigh(u), at[1])).toContain('mine-bridge');
    expect(hit(at[0], spanHigh(u) - 60, at[1], 8)).toEqual([]);
    for (let y = 150; y > POOL.y + 10; y -= 10)
      expect(hit(MINE.x + 105, y, MINE.z + 95, 8).filter((t) => t !== 'mine-bridge')).toEqual([]);
  });

  it('turns water wheels on the widest steps, and stands domes at the foot', () => {
    for (const { at } of waterWheels())
      expect(hit(HARVEST.x + at[0], at[1], HARVEST.z + at[2])).toContain('harvest-wheel');
    expect(stepAt(0.5, widest(0.5, 10, 14)).wide).toBeGreaterThanOrEqual(stepAt(0.5, 10).wide);
    const d = drawDome(1);
    expect(hit(HARVEST.x + d.at[0], 5, HARVEST.z + d.at[2])).toContain('harvest-dome');
  });

  it('stands clear of everything else on Mars', () => {
    for (const s of marsCitySolids(0)) {
      const p =
        s.kind === 'ball'
          ? s.pos
          : s.kind === 'column'
            ? [s.x, s.y0 + 2, s.z]
            : [(s.min[0] + s.max[0]) / 2, s.min[1], (s.min[2] + s.max[2]) / 2];
      const gap = Math.hypot(p[0] - MINE.x, p[2] - MINE.z);
      // The crater's own crystals may grow on the sandy edge, and the high railway crosses it to meet
      // the funicular's dock; nothing stands nearer the pit.
      const edge = s.tag === 'crystal' ? 130 : s.tag.startsWith('rail') ? 160 : 0;
      expect(gap, s.tag).toBeGreaterThan(MINE.out - edge);
      expect(hit(p[0], p[1], p[2], 10), s.tag).toEqual([]);
    }
  });
});

describe('fire, springs and funiculars', () => {
  const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  it('rings the mine with fire, clear of the bridge and the lines', () => {
    expect(RING_FIRES.length).toBeGreaterThan(15);
    for (const [a] of RING_FIRES)
      for (const b of [SPAN, SPAN + Math.PI, ...LINES.map((l) => l.a)])
        expect(apart(a, b)).toBeGreaterThan(0.06);
  });

  it('stands the fires, chimneys and rams on the open ground, never over the pit', () => {
    const spots: [number, number][] = [
      ...RING_FIRES.map(([a]): [number, number] => [a, CRACK]),
      ...CHIMNEYS.map(([a, d]): [number, number] => [a, d]),
      ...RIM_RAMS.map(([a]): [number, number] => [a, 72]),
    ];
    for (const [a, d] of spots) {
      const [x, y, z] = byRim(a, d);
      const floor = deepMineFloor(MINE.x + x, MINE.z + z);
      // The floor you fly over rounds off the lip, so it may lie a little under the ground you see.
      expect(Math.abs(y - (floor ?? 0))).toBeLessThan(18);
    }
  });

  it('keeps chimneys and rams from standing in one another', () => {
    const spots = [
      ...CHIMNEYS.map(([a, d, r]) => ({ p: byRim(a, d), r: r * 1.25 })),
      ...RIM_RAMS.map(([a, s]) => ({ p: byRim(a, 72), r: 22 * s })),
    ];
    spots.forEach((u, i) => {
      for (const v of spots.slice(i + 1))
        expect(Math.hypot(u.p[0] - v.p[0], u.p[2] - v.p[2])).toBeGreaterThan(u.r + v.r);
    });
  });

  it('stops you at a chimney and at a funicular', () => {
    const [a, d, , h] = CHIMNEYS[0];
    const [x, y, z] = byRim(a, d);
    expect(hit(MINE.x + x, y + h / 2, MINE.z + z)).toContain('mine-chimney');
    const [u, v, w] = along(lineAt(LINES[0].a), 0.5);
    expect(hit(MINE.x + u, v, MINE.z + w)).toContain('mine-line');
  });

  it('runs its lines clear above the ground, from the lake to the dock', () => {
    for (const { a } of LINES) {
      const line = Array.from({ length: 401 }, (_, i) => along(lineAt(a), i / 400));
      const far = (p: number[]) => Math.hypot(p[0], p[2]);
      for (let q = 0.06; q < 5.9; q += 0.02) {
        const wall = mineAt(a, q).p;
        const over = line.find((p) => Math.abs(far(p) - far(wall)) < 2);
        // The rails hang 15 m under the cars' path at most.
        if (over && far(over) > 300) expect(over[1]).toBeGreaterThan(wall[1] + 15);
      }
    }
  });

  it('hands its ore over where the high railway stops', () => {
    const [x, , z] = lineAt(LINES[0].a)[2];
    expect(Math.hypot(MINE.x + x + 2330, MINE.z + z - 2050)).toBeLessThan(12);
  });

  it('rides up, rests, and rides down again without a jump', () => {
    expect(carAt(0)).toBe(0);
    expect(carAt(RIDE + 1)).toBe(1);
    for (let t = 0; t < 130; t += 0.25)
      expect(Math.abs(carAt(t + 0.25) - carAt(t))).toBeLessThan(0.02);
  });

  it('breathes later the higher it stands', () => {
    expect(lagAt(POOL.y)).toBe(0);
    expect(lagAt(0)).toBeGreaterThan(lagAt(-200));
  });
});
