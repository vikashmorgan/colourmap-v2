import { describe, expect, it } from 'vitest';
import { landColour } from '@/components/drive/fiji-view';
import {
  CAVERN,
  caveColour,
  coneColour,
  coneSolid,
  insideCone,
  volcanoLap,
} from '@/components/drive/fiji-volcano-view';
import {
  BOMBS,
  bombApex,
  bombAt,
  coneRadius,
  ISLAND,
  islandFade,
  islandGround,
  LAP,
  VOLCANO,
  volcanoCentre,
} from '@/lib/art/fiji-volcano';
import { FIJI, FIJI_SEA, heightAt, makeTrackWorld, pointAt } from '@/lib/art/track';
import { spiralRadius } from '@/lib/art/track-data';
import fiji from '@/lib/art/tracks/fiji.json';

const track = makeTrackWorld(FIJI).track;
const c = volcanoCentre(track, 0);
const dist = (s: number) => {
  const p = pointAt(track, s, 0);
  return Math.hypot(p.x - c.x, p.y - c.y);
};

describe('Fiji’s volcano (docs/specs/drive-fiji.md, step 4)', () => {
  it('stands round the spiral that fiji.json lays, its middle the spiral’s', () => {
    const sp = fiji.features.find((f) => f.kind === 'spiral');
    expect(sp).toMatchObject(VOLCANO.SPIRAL);
    const R = spiralRadius(VOLCANO.SPIRAL);
    for (
      let s = VOLCANO.SPIRAL.at + 100;
      s < VOLCANO.SPIRAL.at + VOLCANO.SPIRAL.length - 100;
      s += 20
    )
      expect(Math.abs(dist(s) - R)).toBeLessThan(3);
  });

  it('keeps its wall well clear of the spiral, and the rest of the lap outside it', () => {
    for (let s = VOLCANO.SPIRAL.at; s < VOLCANO.SPIRAL.at + VOLCANO.SPIRAL.length; s += 10) {
      const h = heightAt(track, s, 0) - FIJI_SEA;
      expect(dist(s) + FIJI.half(s) + 20).toBeLessThan(coneRadius(h + 10));
    }
    for (let s = 0; s < ISLAND.TO - 60; s += 10) expect(dist(s)).toBeGreaterThan(VOLCANO.BASE + 20);
  });

  it('opens its wall where the road runs in and out, and only there', () => {
    const end = VOLCANO.SPIRAL.at + VOLCANO.SPIRAL.length;
    const road = [VOLCANO.SPIRAL.at - 180, VOLCANO.SPIRAL.at - 120, end + 110, end + 160].map(
      (s) => {
        const p = pointAt(track, s, 0);
        return { x: p.x, y: p.y, h: heightAt(track, s, 0) - FIJI_SEA };
      },
    );
    for (const p of road) expect(coneSolid(road, p.x, p.y, p.h + 5)).toBe(false);
    // Far round the cone from the road, it stands.
    expect(coneSolid(road, c.x - VOLCANO.BASE, c.y, 20)).toBe(true);
    // Under the road it stands too.
    expect(coneSolid(road, road[0].x, road[0].y, road[0].h - 10)).toBe(true);
  });

  it('narrows from its foot in the sea to the crater', () => {
    expect(coneRadius(0)).toBe(VOLCANO.BASE);
    expect(coneRadius(VOLCANO.HIGH)).toBe(VOLCANO.TOP);
    expect(coneRadius(VOLCANO.HIGH / 2)).toBeLessThan(VOLCANO.BASE);
  });

  it('erupts: bombs fly from the crater and come down in the sea, again and again', () => {
    for (let i = 0; i < BOMBS.N; i++)
      for (let t = 0; t < 40; t += 0.37) {
        const b = bombAt(i, t);
        expect(b.z).toBeGreaterThan(-0.5);
        expect(b.z).toBeLessThanOrEqual(bombApex() + 1e-6);
        const r = Math.hypot(b.x, b.y);
        expect(r).toBeLessThanOrEqual(BOMBS.LAND_MAX + 1e-6);
      }
    expect(bombApex()).toBeGreaterThan(VOLCANO.HIGH);
    expect(bombApex()).toBeLessThan(VOLCANO.HIGH + 120);
  });

  it('is drawn from the island on, and just past the start line', () => {
    expect(volcanoLap(100)).toBeNull();
    expect(volcanoLap(6000)).toBe(0);
    expect(volcanoLap(LAP + 200)).toBe(0);
    expect(volcanoLap(LAP + 3000)).toBeNull();
    expect(volcanoLap(LAP + 7000)).toBe(1);
  });

  it('wears jungle low, rock and ash above, its rim aglow', () => {
    const low = coneColour(10, 0.5);
    const rim = coneColour(VOLCANO.HIGH, 0.5);
    expect(low[1]).toBeGreaterThan(low[0]);
    expect(rim[0]).toBeGreaterThan(rim[2] + 0.3);
  });
});

describe('Fiji’s jungle island (step 4)', () => {
  it('runs from the tunnel’s mouth to the lava jump, easing in and out', () => {
    expect(islandFade(ISLAND.FROM - 1)).toBe(0);
    expect(islandFade(ISLAND.TO + 1)).toBe(0);
    expect(islandFade((ISLAND.FROM + ISLAND.TO) / 2)).toBe(1);
    expect(islandFade(LAP + (ISLAND.FROM + ISLAND.TO) / 2)).toBe(1);
    expect(islandFade(ISLAND.FROM + 20)).toBeGreaterThan(0);
    expect(islandFade(ISLAND.FROM + 20)).toBeLessThan(1);
  });

  it('lies just under the road’s edge and falls away to the beach and the sea', () => {
    expect(islandGround(30, 0)).toBeCloseTo(29.2, 9);
    let last = Number.POSITIVE_INFINITY;
    for (let out = 0; out < 400; out += 5) {
      const h = islandGround(30, out);
      expect(h).toBeLessThanOrEqual(last + 1e-9);
      expect(h).toBeGreaterThanOrEqual(-1.5);
      last = h;
    }
    expect(islandGround(30, 400)).toBeLessThan(0.5);
    expect(islandGround(30, 0, 0)).toBe(-1.5);
  });

  it('is sand at the water, jungle above it', () => {
    expect(landColour(1, 0.5)).not.toEqual(landColour(10, 0.5));
    expect(landColour(10, 0.5)[1]).toBeGreaterThan(landColour(10, 0.5)[0]);
  });
});

describe('Fiji’s lava cavern (step 5)', () => {
  it('glows red low down, dark basalt high up', () => {
    const low = caveColour(0, 0.5);
    const high = caveColour(150, 0.5);
    expect(low[0]).toBeGreaterThan(low[2] + 0.5);
    expect(high[0]).toBeLessThan(0.1);
  });

  it('knows when you are inside the cone: deep in, at the wall, outside, over the crater', () => {
    expect(insideCone(0, 20)).toBe(1);
    expect(insideCone(coneRadius(20) + 5, 20)).toBe(0);
    expect(insideCone(coneRadius(20) - 20, 20)).toBeGreaterThan(0);
    expect(insideCone(coneRadius(20) - 20, 20)).toBeLessThan(1);
    expect(insideCone(0, VOLCANO.HIGH + 1)).toBe(0);
  });

  it('puts the spiral well inside, so the haze is full all round it', () => {
    for (
      let s = VOLCANO.SPIRAL.at + 80;
      s < VOLCANO.SPIRAL.at + VOLCANO.SPIRAL.length - 80;
      s += 20
    )
      expect(insideCone(dist(s), heightAt(track, s, 0) - FIJI_SEA)).toBe(1);
  });

  it('lays the lava pool under the lava jump, clear of the road either side', () => {
    expect(track.def.gap?.(CAVERN.POOL_AT)).toBeTruthy();
    expect(heightAt(track, CAVERN.POOL_AT - 200, 0) - FIJI_SEA).toBeGreaterThan(10);
  });

  it('shoots its fire column out over the crater, narrower than it', () => {
    expect(CAVERN.FIRE_OVER).toBeGreaterThan(0);
    expect(CAVERN.FIRE_R).toBeLessThan(VOLCANO.TOP);
    expect(CAVERN.FIRE_R).toBeLessThan(spiralRadius(VOLCANO.SPIRAL) - FIJI.half(8400) - 40);
  });
});
