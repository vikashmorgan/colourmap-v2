import { describe, expect, it } from 'vitest';
import { CRYSTAL_LOOKS } from './crystals';
import { RALLY_CRYSTALS, RALLY_LOOK, rallyCrystalSolids } from './space-rally-crystals';
import {
  BUTTES,
  CAMPS,
  GATES,
  gateFeet,
  hotAt,
  LAKE,
  lakeAt,
  nearCourse,
  onCourse,
  rallyFloor,
} from './space-rally-land';
import { FACTORIES, LINES, PUMPS, PYLONS } from './space-rally-works';

describe('the crystals along the track', () => {
  it('leave the magma and the feet of the gates free', () => {
    for (const s of rallyCrystalSolids(0)) {
      if (!('pos' in s)) continue;
      const c = onCourse(s.pos[0], s.pos[2]);
      expect(hotAt(c.s, c.off)).toBeGreaterThan(0);
      for (const g of GATES.slice(1))
        for (const [x, , z] of gateFeet(g))
          expect(Math.hypot(s.pos[0] - x, s.pos[2] - z)).toBeGreaterThan(8);
    }
  });

  it('are all the one copper look', () => {
    expect(CRYSTAL_LOOKS.some((l) => l.id === RALLY_LOOK)).toBe(true);
    for (const { spots } of RALLY_CRYSTALS) for (const s of spots) expect(s.look).toBe(RALLY_LOOK);
  });

  it('stand on dry sand, off the track and clear of rock and of everything built', () => {
    const pipes = LINES.flat().flatMap((l) => l.pts);
    for (const { colony: c, spots } of RALLY_CRYSTALS) {
      const far = (x: number, z: number) => Math.hypot(c.x - x, c.z - z) - c.spread;
      for (const b of BUTTES) expect(far(b.x, b.z)).toBeGreaterThan(b.r - 4);
      for (const [x, , z] of pipes) expect(far(x, z)).toBeGreaterThan(8);
      for (const p of [...PUMPS, ...PYLONS]) expect(far(p.x, p.z)).toBeGreaterThan(8);
      for (const f of FACTORIES) expect(far(f.x, f.z)).toBeGreaterThan(60);
      for (const k of CAMPS) expect(far(k.x, k.z)).toBeGreaterThan(40);
      for (const s of spots) {
        expect(nearCourse(s.at[0], s.at[2]).off).toBeGreaterThan(75);
        expect(lakeAt(s.at[0], s.at[2])).toBe(0);
        expect(Math.abs(s.at[1] - rallyFloor(s.at[0], s.at[2]))).toBeLessThan(4);
      }
    }
  });

  it('has its greatest by the lake', () => {
    const top = [...RALLY_CRYSTALS].sort((a, b) => b.colony.size - a.colony.size)[0].colony;
    expect(Math.hypot(top.x - LAKE.x, top.z - LAKE.z)).toBeLessThan(LAKE.rx * 1.8);
  });

  it('stops a ship at the great ones, never on the track', () => {
    const solids = rallyCrystalSolids(0);
    expect(solids.length).toBeGreaterThanOrEqual(RALLY_CRYSTALS.length);
    for (const s of solids)
      if (s.kind === 'ball') expect(nearCourse(s.pos[0], s.pos[2]).off - s.r).toBeGreaterThan(70);
  });
});
