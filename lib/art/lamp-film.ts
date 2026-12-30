/**
 * Where the camera stands in the Red Lamp Station (docs/specs/drive-story.md): each view of the talk on
 * the toll road, the slow turn round you while a button waits, and the films. Pure: no three.js.
 */

import { KICK, PULSE } from './lamp-poses';
import type { Vec2 } from './lizard-ride';
import { byStation, HIDES, type LampFilm, onRoad, type Prompt } from './red-lamp';
import type { Vec3 } from './space-crabs';
import type { Shot } from './story-film';
import type { View } from './toll-talk';

type Floor = (x: number, z: number) => number;
/** Whom the camera sees: your feet and head, and those of whoever speaks. */
export interface Cast {
  you: Vec3;
  head: Vec3;
  him: Vec3;
  face: Vec3;
  /** He lies on the sand. */
  low?: boolean;
  floor: Floor;
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => {
  const u = clamp(k);
  return u * u * (3 - 2 * u);
};
const mid = (a: Vec3, b: Vec3, k = 0.5): Vec3 => [
  mix(a[0], b[0], k),
  mix(a[1], b[1], k),
  mix(a[2], b[2], k),
];
/** Never under the sand. */
const over = (floor: Floor, [x, y, z]: Vec3, by = 0.3): Vec3 => [
  x,
  Math.max(y, floor(x, z) + by),
  z,
];

/** Places told from one point, `on` toward another and `right` of that way (m), `up` over the first. */
function along(from: Vec3, to: Vec3) {
  const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
  const l = Math.hypot(dx, dz) || 1;
  const [s, c] = [dx / l, dz / l];
  return (at: Vec3, on: number, right: number, up: number): Vec3 => [
    at[0] + s * on - c * right,
    at[1] + up,
    at[2] + c * on + s * right,
  ];
}

/** One view of the talk, `t` seconds into its line: it hardly moves, and always a little closer. */
export function talkShot(view: View, t: number, c: Cast): Shot {
  const go = along(c.you, c.him);
  const push = 1 - Math.exp(-t * 0.25);
  const shot = (at: Vec3, look: Vec3, fov: number): Shot => ({
    at: over(c.floor, at),
    look,
    fov: fov * (1 - 0.1 * push),
  });
  if (c.low && view !== 'far')
    // He lies there: down with him, or right by his face.
    return view === 'close'
      ? shot(go(c.face, -1.25, 0.5, 0.42), go(c.face, 0, 0, 0.02), 38)
      : shot(go(mid(c.you, c.him), -0.4, 3.1, 0.7), mid(c.head, c.face, 0.6), 44);
  switch (view) {
    case 'ground':
      return shot(go(c.you, 0.85, 1.05, 0.85), go(c.face, 0, 0, -0.18), 50);
    case 'shoulder':
      return shot(go(c.head, -1.75, 0.16, 0.72), go(c.face, 0, 0.1, -0.4), 44);
    case 'close':
      return shot(go(c.face, -1.55, -0.55, -0.12), go(c.face, 0, -0.08, -0.02), 34);
    case 'low':
      return shot(go(c.him, -1.9, -0.9, 0.45), go(c.face, 0, 0, -0.2), 54);
    case 'side':
      return shot(go(mid(c.you, c.him), 1.9, 3.7, 1.35), go(mid(c.head, c.face), 0, 0, -0.35), 42);
    case 'wide':
      return shot(go(c.you, -4.4, 2.8, 2.7), go(c.face, 0, 0, -0.5), 50);
    default:
      // From far back on the road, low: all of it is small, and the red lamp stands over it.
      return shot(
        [...at3(onRoad(442.4 + 0.12 * t, -8.6), c.floor, 1.15)],
        [...at3(onRoad(451.6, 0.6), c.floor, 2.2)],
        44,
      );
  }
}
const at3 = ([x, z]: Vec2, floor: Floor, up: number): Vec3 => [x, floor(x, z) + up, z];

/** While a button waits the camera goes round you, `turned` so far (radians): his gun, you, those who
 * hold you, and the lamp behind them all. */
export function orbitShot(id: Prompt, turned: number, c: Cast): Shot {
  const go = along(c.you, c.him);
  const a = (id === 'pulse' ? 2.05 : 1.9) - turned;
  const r = id === 'pulse' ? 5 : 5.3;
  const middle = mid(c.you, c.him, 0.35);
  return {
    at: over(
      c.floor,
      go(middle, -Math.cos(a) * r, Math.sin(a) * r, 1.9 + 0.9 * Math.sin(Math.min(1.5, turned))),
    ),
    look: go(middle, 0, 0, 1.25),
    fov: 46,
  };
}

/** Everything the films may look at. */
export interface Seen extends Cast {
  yaw: number;
  /** The lamp on the station's head, and the key once it is found. */
  lamp: Vec3;
  key: Vec3 | null;
  /** The two on their bikes: how far along the road. */
  ahead: number;
}

/** The camera of a film at second `t`. */
export function lampShot(film: LampFilm, t: number, c: Seen): Shot {
  const road = (ahead: number, left: number, up: number) => at3(onRoad(ahead, left), c.floor, up);
  const yard = (x: number, z: number, up: number) => at3(byStation(x, z), c.floor, up);
  /** Heights over the yard, for what is on the roof: there the floor is the roof's. */
  const high = (x: number, z: number, y: number): Vec3 => {
    const [px, pz] = byStation(x, z);
    return [px, c.lamp[1] - 64 + y, pz];
  };
  const shot = (at: Vec3, look: Vec3, fov: number): Shot => ({ at: over(c.floor, at), look, fov });
  /** Before you, and beside. */
  const before = (on: number, right: number, up: number): Vec3 => [
    c.you[0] + Math.sin(c.yaw) * on - Math.cos(c.yaw) * right,
    c.you[1] + up,
    c.you[2] + Math.cos(c.yaw) * on + Math.sin(c.yaw) * right,
  ];
  const go = along(c.you, c.him);
  switch (film) {
    case 'far':
      if (t < 4.6)
        return shot(
          road(mix(-7, -4, t / 4.6), -2.4, mix(1, 2.6, ease(t / 4.6))),
          road(60, 2, 4),
          50,
        );
      return shot(
        road(150, -9, 5),
        mid(c.lamp, road(556, 40, 24), 0.4),
        mix(24, 13, ease((t - 4.6) / 4.9)),
      );
    case 'look': {
      // The gunslinger's view, his eyes one way, then what they found, then all of it.
      if (t < 2.3) return shot(before(2.6, 1, 0.55), before(0, 0, 1.35 + 0.1 * t), 44);
      if (t < 5.8)
        return shot(
          before(1.9 - 0.08 * t, -0.35, 2.05),
          [c.head[0], c.head[1] - 0.03, c.head[2]],
          34,
        );
      if (t < 9.7)
        return shot(
          road(mix(441, 446, (t - 5.8) / 3.9), 3, 2),
          at3(onRoad(466, HIDES[0][1] + 2), c.floor, 3.2),
          40,
        );
      return shot(before(-5.2 + 0.25 * (t - 9.7), 1.6, 2.4), road(456, 1, 1.4), 44);
    }
    case 'pulse': {
      if (t < PULSE.dig + 0.1)
        return shot(go(c.you, 1.7, 1.0, 0.75), go(c.you, 0.1, 0.1, 0.85), 50);
      if (t < PULSE.blind + 0.35)
        return shot(
          go(mid(c.you, c.him), 1.5 + 0.2 * t, 3.5, 1.15),
          go(mid(c.you, c.him), 0, 0, 1.35),
          46,
        );
      return shot(go(c.face, -2.3, 1.1, -0.2), c.face, 42);
    }
    case 'kick': {
      if (t < KICK.land + 0.1) {
        // From the side, slow: he winds up, turns in the air, and it lands.
        const u = ease(t / KICK.land);
        return shot(
          go(mid(c.you, c.him), mix(1.3, 1.1, u), mix(4, 4.4, u), 1.0),
          go(mid(c.you, c.him), mix(-0.3, 0.35, u), 0, 1.5),
          46,
        );
      }
      return shot(before(4.4, 1.5, 0.9), before(1, 0, 1.25), 46);
    }
    case 'key': {
      if (t < 5.8) return shot(go(c.face, -1.9, 0.9, 0.35), go(c.face, 0, 0, -0.1), 38);
      if (t < 10.8 && c.key) {
        const k = c.key;
        return shot(go(k, -0.62 + 0.012 * (t - 5.8), 0.1, 0.05), k, 34);
      }
      return shot(before(-3.4 - 0.2 * (t - 10.8), 1.1, 2.2), mid(before(4, 0, 2), c.lamp, 0.3), 46);
    }
    case 'lit':
      if (t < 4.7) return shot(yard(17, 46, 1.6), high(5, -3, mix(16, 52, ease(t / 4.2))), 56);
      return shot(yard(-62, 92, mix(5, 9, ease((t - 4.7) / 4.3))), high(5, 0, 34), 46);
    case 'roof': {
      if (t < 3) {
        const a = 0.9 - 0.12 * t;
        return shot(high(5 + Math.sin(a) * 34, -3 + Math.cos(a) * 34, 55 - t), high(5, -3, 51), 42);
      }
      return shot(go(c.him, -3.4 + 0.2 * (t - 3), -1.1, 0.5), go(c.face, 0, 0, -0.35), 48);
    }
    case 'free':
      if (t < 5.7) return shot(go(c.face, -1.7, 0.7, 0.02), go(c.face, 0, 0.1, -0.06), 36);
      if (t < 9.9)
        return shot(go(mid(c.you, c.him), 0, 4.2, 1.7), go(mid(c.you, c.him), 0, 0, 1.5), 46);
      if (t < 18.2)
        return shot(yard(mix(5.2, 6.6, ease((t - 9.9) / 8)), 25.5, 1.9), yard(12.4, 18, 1.35), 46);
      return shot(go(c.face, -2.1 + 0.04 * (t - 18.2), 0.75, 0), go(c.face, 0, 0.2, -0.12), 38);
    case 'ride':
      if (t < 5.6) return shot(road(c.ahead + 9 - 0.6 * t, 3.4, 1.1), road(c.ahead, 0.4, 1.5), 48);
      return shot(
        road(mix(c.ahead - 9, 700, 0.35), -4.5, mix(1.5, 5, ease((t - 5.6) / 6))),
        road(c.ahead + 4, 0, 2),
        44,
      );
  }
}
