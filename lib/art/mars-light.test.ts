import { describe, expect, it } from 'vitest';
import { MARS_DOMES, type MarsSolid } from './mars-city';
import {
  cityFeet,
  levelAt,
  MARS_LIGHT,
  MARS_MAP,
  MARS_SUN,
  marsGroundMap,
  marsStorm,
  rayHits,
  STORM_EVERY,
  STORM_LAST,
} from './mars-light';
import { SHORE_REACH, SULFUR, sulfurAt } from './mars-sulfur';

describe('the light over Mars', () => {
  it('hangs the sun low, behind the towers', () => {
    expect(MARS_SUN[0]).toBeGreaterThan(0.8);
    expect(MARS_SUN[1]).toBeLessThan(0.35);
    expect(Math.hypot(...MARS_LIGHT)).toBeCloseTo(1);
  });

  it('sees a box, a column and a ball in the way of the light, and nothing behind it', () => {
    const solids: MarsSolid[] = [
      { kind: 'box', min: [100, 0, -20], max: [140, 200, 20], tag: 'b' },
      { kind: 'column', x: 120, z: 0, r: 20, y0: 0, y1: 200, tag: 'c' },
      { kind: 'ball', pos: [120, 60, 0], r: 50, tag: 'o' },
    ];
    const d: [number, number, number] = [0.9, 0.43, 0.02];
    for (const s of solids) {
      expect(rayHits(s, [0, 0, 0], d)).toBe(true);
      expect(rayHits(s, [300, 0, 0], d)).toBe(false);
      expect(rayHits(s, [0, 0, 300], d)).toBe(false);
    }
    // Far enough out, the light passes over the top.
    expect(rayHits(solids[1], [-900, 0, 0], d)).toBe(false);
  });

  it('paints shade away from the sun, and light on the sand by the domes', () => {
    const map = marsGroundMap();
    const { x0, x1, z0, z1, w, h } = MARS_MAP;
    expect(map.length).toBe(w * h * 4);
    const at = (x: number, z: number) => {
      const i = Math.floor(((x - x0) / (x1 - x0)) * w);
      const j = Math.floor(((z - z0) / (z1 - z0)) * h);
      return { shade: map[(j * w + i) * 4], glow: map[(j * w + i) * 4 + 1] };
    };
    // Just past the foundry on the side away from the sun; and open desert, on the
    // sunny side of the high railway.
    expect(at(850, 140).shade).toBeGreaterThan(200);
    expect(at(2850, -1000).shade).toBe(0);
    const d = MARS_DOMES[0];
    expect(at(d.x, d.z - d.r - 10).glow).toBeGreaterThan(150);
    // The golden domes are solid, so their shade is as deep as a wall's.
    expect(at(d.x - d.r * 1.3, d.z + d.r * 0.27).shade).toBeGreaterThan(200);
    expect(at(-700, -900).glow).toBe(0);
  });

  it('marks how near the water of a lake the sand lies, and none far from one', () => {
    const map = marsGroundMap();
    const { x0, x1, z0, z1, w, h } = MARS_MAP;
    const near = (x: number, z: number) => {
      const i = Math.floor(((x - x0) / (x1 - x0)) * w);
      const j = Math.floor(((z - z0) / (z1 - z0)) * h);
      return map[(j * w + i) * 4 + 2];
    };
    for (const f of SULFUR) {
      let water: [number, number] | null = null;
      // Walk in from the south until the water starts.
      for (let z = f.r; z > 0 && !water; z -= 2)
        if (sulfurAt(f, 0, z).shore < -0.03) water = [f.x, f.z + z];
      if (!water) continue;
      expect(near(...water), f.id).toBeGreaterThan(235);
      expect(near(f.x, f.z + f.r + SHORE_REACH + 20), f.id).toBe(0);
    }
    // It falls away evenly with the distance.
    const row = [0, 40, 80, 120, 160].map((d) => near(-650, 1140 + 460 + d));
    for (let i = 1; i < row.length; i++) expect(row[i]).toBeLessThanOrEqual(row[i - 1]);
    expect(near(-700, -900)).toBe(0);
  });

  it('levels the sand where the city stands and lets the dunes go beyond it', () => {
    const feet = cityFeet();
    for (const d of MARS_DOMES) expect(levelAt(d.x, d.z, feet)).toBe(1);
    expect(levelAt(-3000, -3000, feet)).toBe(0);
    const edge = levelAt(200, 0, [[0, 0, 0]]);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(1);
  });

  it('forgets no foot by looking only at the near ones', () => {
    const feet = cityFeet();
    for (let i = 0; i < 1500; i++) {
      const [x, z] = [((i * 733) % 9000) - 4500, ((i * 1181) % 9000) - 4500];
      const gap = Math.min(350, ...feet.map(([a, b, r]) => Math.hypot(x - a, z - b) - r));
      const u = Math.max(0, Math.min(1, (gap - 90) / 260));
      expect(levelAt(x, z, feet)).toBeCloseTo(1 - u * u * (3 - 2 * u), 6);
    }
  });

  it('rolls a storm through now and then, and starts clear', () => {
    expect(marsStorm(0)).toBe(0);
    expect(marsStorm(STORM_EVERY - STORM_LAST - 1)).toBe(0);
    expect(marsStorm(STORM_EVERY - STORM_LAST / 2)).toBeCloseTo(1);
    expect(marsStorm(STORM_EVERY + 1)).toBe(0);
  });
});
