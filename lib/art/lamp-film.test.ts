import { describe, expect, it } from 'vitest';
import { type Cast, lampShot, orbitShot, type Seen, talkShot } from './lamp-film';
import { LAMP_FILM_TIME, type LampFilm, onRoad } from './red-lamp';
import type { Vec3 } from './space-crabs';
import type { Shot } from './story-film';
import { TOLL_TALK } from './toll-talk';

const [x, z] = onRoad(449.65, 0.6);
const [hx, hz] = onRoad(452.15, -0.45);
const cast: Cast = {
  you: [x, 0, z],
  head: [x, 1.5, z],
  him: [hx, 0, hz],
  face: [hx, 2.4, hz],
  floor: () => 0,
};
const seen: Seen = { ...cast, yaw: 4.45, lamp: [x, 64, z], key: null, ahead: 600 };
const away = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How far a place is off the middle of the picture (radians). */
const off = (s: Shot, p: Vec3) => {
  const v = (q: Vec3) => q.map((c, i) => c - s.at[i]) as Vec3;
  const [a, b] = [v(s.look), v(p)];
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return Math.acos(Math.min(1, dot / (Math.hypot(...a) * Math.hypot(...b))));
};

describe('the camera of the toll road', () => {
  it('has the face of whoever speaks in every view of the talk, and is in nobody', () => {
    for (const b of TOLL_TALK) {
      if (b.shot === 'far') continue;
      const c = b.who === 'postman' ? { ...cast, face: [hx, 0.7, hz] as Vec3, low: true } : cast;
      for (const t of [0, 6]) {
        const s = talkShot(b.shot, t, c);
        // A wide screen shows more to the sides; an upright one is opened up by the scene.
        expect(off(s, c.face), `${b.id} ${b.shot}`).toBeLessThan(
          ((s.fov / 2) * 1.2 * Math.PI) / 180,
        );
        expect(away(s.at, c.face)).toBeGreaterThan(0.9);
        expect(away(s.at, c.head)).toBeGreaterThan(0.7);
        expect(s.at[1]).toBeGreaterThanOrEqual(0.3);
      }
    }
  });

  it('sees his gun at your head from far back on the road', () => {
    const s = talkShot('far', 1, cast);
    expect(away(s.at, cast.head)).toBeGreaterThan(8);
    expect(off(s, cast.head)).toBeLessThan(0.45);
  });

  it('comes a little closer while a line is said', () => {
    expect(talkShot('close', 5, cast).fov).toBeLessThan(talkShot('close', 0, cast).fov);
  });

  it('goes round you while a button waits, always as far away', () => {
    const middle = orbitShot('pulse', 0, cast).look;
    const far = [0, 1, 2, 4].map((a) => {
      const s = orbitShot('pulse', a, cast);
      return Math.hypot(s.at[0] - middle[0], s.at[2] - middle[2]);
    });
    for (const d of far) expect(d).toBeCloseTo(far[0]);
    const [p, q] = [orbitShot('kick', 0, cast), orbitShot('kick', 1.5, cast)];
    expect(away(p.at, q.at)).toBeGreaterThan(4);
  });

  it('has a picture for every second of every film, never under the sand', () => {
    for (const film of Object.keys(LAMP_FILM_TIME) as LampFilm[])
      for (let t = 0; t <= LAMP_FILM_TIME[film]; t += 0.25) {
        const s = lampShot(film, t, { ...seen, key: [hx, 1.6, hz] });
        for (const v of [...s.at, ...s.look, s.fov]) expect(Number.isFinite(v)).toBe(true);
        expect(s.at[1]).toBeGreaterThanOrEqual(0.3);
        expect(away(s.at, s.look)).toBeGreaterThan(0.2);
        expect(s.fov).toBeGreaterThan(8);
      }
  });
});
