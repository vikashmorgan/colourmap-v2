import { describe, expect, it } from 'vitest';
import { contour, HOLO_R, holoTags, holoView, onHolo, tagFont } from './mars-holo';
import { MARS_PLACES } from './mars-places';

const SCREENS: [string, number, number][] = [
  ['phone', 390, 844],
  ['small phone', 360, 640],
  ['phone on its side', 844, 390],
  ['tablet', 768, 1024],
  ['computer', 1400, 900],
];

describe('the hologram on a screen', () => {
  it.each(SCREENS)('keeps the whole disc on a %s, over the rings that light it', (_, w, h) => {
    const v = holoView(w, h);
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const [x, y] = onHolo(v, Math.cos(a) * HOLO_R, Math.sin(a) * HOLO_R);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(w);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(v.base);
    }
    expect(v.base).toBeLessThan(h);
  });

  it('shows Mars from above and not mirrored: the moon is up, the low sun is left', () => {
    const v = holoView(1400, 900);
    const mid = onHolo(v, 0, 0);
    expect(onHolo(v, 0, 3000)[1]).toBeLessThan(mid[1]);
    expect(onHolo(v, 3000, 0)[0]).toBeLessThan(mid[0]);
    // What is tall stands up, and the far side is smaller.
    expect(onHolo(v, 0, 0, 500)[1]).toBeLessThan(mid[1]);
    expect(onHolo(v, 0, 3000)[2]).toBeLessThan(onHolo(v, 0, -3000)[2]);
  });

  it('looks more from above on a tall phone', () => {
    expect(holoView(390, 844).flat).toBeGreaterThan(holoView(844, 390).flat);
  });
});

describe('the names', () => {
  const you = { x: -640, z: 2590 };

  it.each(SCREENS)('never cover each other or leave a %s', (_, w, h) => {
    const v = holoView(w, h);
    const tags = holoTags(v, MARS_PLACES, you);
    expect(tags).toHaveLength(MARS_PLACES.length);
    const named = tags.filter((t) => t.named);
    expect(named.length).toBeGreaterThan(MARS_PLACES.length / 2);
    const half = (name: string) => (name.length * tagFont(v) * 0.6) / 2;
    for (const [i, a] of named.entries()) {
      expect(a.at[0] - half(a.place.name)).toBeGreaterThan(0);
      expect(a.at[0] + half(a.place.name)).toBeLessThan(w);
      for (const b of named.slice(i + 1)) {
        const apart =
          Math.abs(a.at[0] - b.at[0]) >= half(a.place.name) + half(b.place.name) ||
          Math.abs(a.at[1] - b.at[1]) >= 20;
        expect(apart, `${a.place.name} / ${b.place.name}`).toBe(true);
      }
    }
  });

  it('leaves only a light where a name has no room', () => {
    const [p] = MARS_PLACES;
    const crowd = Array.from({ length: 30 }, (_, i) => ({ ...p, id: `${i}` }));
    const lost = holoTags(holoView(360, 640), crowd).filter((t) => !t.named);
    expect(lost.length).toBeGreaterThan(0);
    for (const t of lost) expect(t.at).toEqual(t.foot);
  });
});

describe('contour lines', () => {
  it('draws a round hill as a ring at its height', () => {
    const [ring, none] = contour((x, z) => 100 - Math.hypot(x, z), 200, 10, [50, 500]);
    expect(ring.length).toBeGreaterThan(20);
    for (const [ax, az, bx, bz] of ring) {
      expect(Math.abs(Math.hypot(ax, az) - 50)).toBeLessThan(2);
      expect(Math.abs(Math.hypot(bx, bz) - 50)).toBeLessThan(2);
    }
    expect(none).toEqual([]);
  });
});
