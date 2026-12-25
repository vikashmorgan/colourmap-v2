import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from './mars-city';
import {
  ARCH_HOLE,
  FORMATIONS,
  type FormationKind,
  formationSolids,
  mossAt,
  onPlain,
  PILLARS,
  reachOf,
  STYLES,
} from './mars-formations';
import { cityFeet, levelAt } from './mars-light';
import { SULFUR } from './mars-sulfur';
import { ARENA, MARS_GROUND, marsDishSpots, newBattle } from './space';
import { CRYSTAL_ZONES, zoneCrystals } from './space-crystals';

const G = MARS_GROUND;
const rocks = formationSolids(G);
const kinds = Object.keys(STYLES) as FormationKind[];

describe('the rock formations of Mars', () => {
  it('shows all seven styles, each more than once', () => {
    expect(kinds).toHaveLength(7);
    for (const k of kinds)
      expect(FORMATIONS.filter((f) => f.kind === k).length, k).toBeGreaterThan(1);
  });

  it('stands them in open desert, clear of towns, lakes, dishes and each other', () => {
    // The railway goes by close to some; that it touches none is checked in mars-rail.test.ts.
    const built = marsCitySolids(G).filter(
      (s) => s.tag !== 'formation' && s.tag !== 'skyway' && !s.tag.startsWith('rail'),
    );
    FORMATIONS.forEach((f, i) => {
      const reach = reachOf(f);
      expect(Math.hypot(f.x, f.z) + reach).toBeLessThan(ARENA);
      for (const y of [10, 60, 150])
        expect(built.find((s) => insideSolid(s, [f.x, G + y, f.z], reach * 0.8))).toBeUndefined();
      for (const l of SULFUR)
        expect(Math.hypot(f.x - l.x, f.z - l.z)).toBeGreaterThan(l.r + reach * 0.8);
      for (const d of marsDishSpots())
        expect(Math.hypot(f.x - d[0], f.z - d[2])).toBeGreaterThan(reach * 0.8);
      for (const o of FORMATIONS.slice(i + 1))
        expect(Math.hypot(f.x - o.x, f.z - o.z)).toBeGreaterThan((reach + reachOf(o)) * 0.75);
    });
  });

  it('keeps the oasis, the race ground, the crystal field and the gate row free', () => {
    for (const f of FORMATIONS) {
      const r = reachOf(f) * 0.8;
      expect(Math.hypot(f.x - 2400, f.z - 2400)).toBeGreaterThan(800 + r);
      expect(Math.hypot(f.x + 3400, f.z - 700)).toBeGreaterThan(600 + r);
      expect(f.x > -2230 - r && f.x < 1240 + r && f.z < -1220 + r).toBe(false);
      expect(f.x > -1700 - r && f.x < -1400 + r && f.z > -1400 - r && f.z < 700 + r).toBe(false);
    }
  });

  it('leaves the copper crystals room, and the race ground its clean sand', () => {
    for (const c of CRYSTAL_ZONES.flatMap(zoneCrystals))
      for (const f of FORMATIONS)
        expect(Math.hypot(f.x - c.at[0], f.z - c.at[2])).toBeGreaterThan(reachOf(f) + c.size / 2);
    for (let x = -2230; x <= 1240; x += 70)
      for (let z = -4060; z <= -1220; z += 71) expect(mossAt(x, z)).toBe(0);
    expect(mossAt(-800, -850)).toBeGreaterThan(0.5);
  });

  it('is solid only where there is rock, and part of what you bump into', () => {
    const all = marsCitySolids(G);
    for (const s of rocks) expect(all).toContainEqual(s);
    for (const k of kinds.filter((q) => q !== 'columns'))
      for (const { at, h } of STYLES[k].solid)
        expect(STYLES[k].field(at[0], h ? h * 0.6 : at[1], at[2]), k).toBeLessThan(1);
    // The basalt stair is never solid above its own pillars.
    const top = Math.max(...PILLARS.map((p) => p.h));
    for (const { h } of STYLES.columns.solid) expect(h ?? 0).toBeLessThan(top);
    const b = newBattle(11, { place: 'mars' });
    for (const c of b.crafts) expect(rocks.some((s) => insideSolid(s, c.pos, 20))).toBe(false);
  });

  it('leaves the way through each arch open, and stops you either side and above', () => {
    const { y, half } = ARCH_HOLE;
    for (const f of FORMATIONS.filter((q) => q.kind === 'arch')) {
      const hit = (x: number, h: number, z: number) => {
        const p = onPlain(f, [x, h, z]);
        return rocks.some((s) => insideSolid(s, [p[0], G + p[1], p[2]], 3));
      };
      for (let z = -120; z <= 120; z += 8) {
        expect(STYLES.arch.field(6, y, z)).toBeGreaterThan(5);
        for (const x of [-25, 6, 35]) expect(hit(x, y + 10, z)).toBe(false);
      }
      expect(hit(-half - 36, y, 0)).toBe(true);
      expect(hit(half + 40, y, 0)).toBe(true);
      expect(hit(0, 118, 0)).toBe(true);
    }
  });

  it('runs every shape down under the sand by the edge of its box', () => {
    for (const k of kinds) {
      const { half, high, field } = STYLES[k];
      for (let a = 0; a < 6.28; a += 0.2) {
        const [x, z] = [Math.cos(a) * half[0], Math.sin(a) * half[1]];
        for (let y = 1; y < high; y += 6)
          expect(field(x, y, z), `${k} ${a} ${y}`).toBeGreaterThan(0);
      }
      for (let x = -half[0]; x < half[0]; x += 12)
        for (let z = -half[1]; z < half[1]; z += 12)
          expect(field(x, high, z), `${k} top`).toBeGreaterThan(0);
    }
  });

  it('levels the sand under them, and grows moss thick near them and none far out', () => {
    const feet = cityFeet();
    for (const f of FORMATIONS) {
      expect(levelAt(f.x + reachOf(f) * 0.95, f.z, feet)).toBe(1);
      // The basalt pillars stay clean of it (asked 2026-12-24), and the sand at their foot too.
      expect(mossAt(f.x, f.z)).toBe(f.kind === 'columns' ? 0 : 1);
      if (f.kind === 'columns') expect(mossAt(f.x + reachOf(f) * 0.95, f.z)).toBe(0);
    }
    expect(mossAt(-3900, -3900)).toBe(0);
  });
});
