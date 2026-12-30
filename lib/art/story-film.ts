/**
 * The films of the story (docs/specs/drive-story.md): how the ship comes down, and where the camera
 * stands in every shot. Pure: no three.js.
 */

import { SEEN_FROM, WATCHER } from './canyon';
import type { Vec2 } from './lizard-ride';
import { DUNE_CACTI } from './mars-cacti';
import { FALLEN_RING } from './mars-ring';
import type { Vec3 } from './space-crabs';
import { CAMP, type Film, GAP, PEAK, RADIO, WRECK } from './story';

export interface Shot {
  at: Vec3;
  look: Vec3;
  /** The picture's height as an angle (degrees), for a wide screen. */
  fov: number;
}
export interface ShipPose {
  pos: Vec3;
  yaw: number;
  /** + nose up. */
  pitch: number;
  roll: number;
  /** It ploughs through the sand, this fast (m/s). */
  slide: number;
}
type Floor = (x: number, z: number) => number;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => {
  const u = clamp(k);
  return u * u * (3 - 2 * u);
};
/** A place `ahead` and `left` of another, for something that faces `yaw`. */
export const from = (at: Vec2, yaw: number, ahead: number, left = 0): Vec2 => [
  at[0] + Math.sin(yaw) * ahead + Math.cos(yaw) * left,
  at[1] + Math.cos(yaw) * ahead - Math.sin(yaw) * left,
];

/* ── The ship ──────────────────────────────────────────────── */

/** When each shot of the crash begins, and when the ship meets the sand (s). */
export const CRASH = { behind: 5, ground: 8.6, along: 11, still: 14.2, hit: 9.5 };
/** How far back it first touches, and where the slide is when the camera runs along with it (m). */
const TOUCH = 112;
const SLIDE_FROM = 62;
/** How high its middle lies over the sand once it rests, and how it lies: its nose dug in, on its
 * side, slewed out of its own furrow. */
const REST = { up: 1.9, pitch: -0.34, roll: 0.5, slew: 0.5 };
/** Every blow it takes on the way down (s): the rock, the sand twice, and its nose digging in. */
export const HITS = [7, CRASH.hit, 10.35, 12.1];

/** The dune the first shot is filmed from: the moon stands inside the fallen ring from there. */
const DUNE: Vec2 = [-513, 1934];
/** It comes round the great rock behind the wreck, on its right (m). */
const roundRock = (ahead: number) => -90 * (1 - ease((ahead + 260) / 150));

/** The ship at a moment of the crash. Between shots it may jump: the cut hides it. */
export function shipAt(t: number, floor: Floor): ShipPose {
  const { at, yaw } = WRECK;
  const place = (ahead: number, up: number, rest: Partial<ShipPose>): ShipPose => {
    const [x, z] = from(at, yaw, ahead);
    const base = { pitch: 0, roll: 0, slide: 0, ...rest };
    return { pos: [x, floor(x, z) + up, z], yaw, ...base };
  };
  const wing = Math.sin(t * 7) * 0.12;
  if (t < CRASH.behind) {
    const u = t / CRASH.behind;
    // Over the first camera's shoulder, and down beside the moon.
    const [x, z] = from(DUNE, -0.34, mix(-110, 470, u), mix(-34, -8, u));
    const y = floor(...DUNE) + mix(96, 26, u ** 1.2);
    return { pos: [x, y, z], yaw: -0.4, pitch: -0.24, roll: 0.35 + t * 0.9, slide: 0 };
  }
  if (t < CRASH.ground) {
    const u = (t - CRASH.behind) / (CRASH.ground - CRASH.behind);
    const ahead = mix(-640, -190, u);
    const [x, z] = from(at, yaw, ahead, roundRock(ahead));
    const low = floor(...from(at, yaw, -TOUCH));
    const y = Math.max(floor(x, z) + 9, low + mix(120, 24, ease(u)));
    // It leans into the turn, clips the rock, and is thrown right over by it.
    const since = Math.max(0, t - HITS[0]);
    const roll = 0.35 + wing * 2 + 0.6 * ease(u * 1.6) - Math.PI * 2 * ease(since / 1.5);
    const kick = Math.sin(Math.min(1, since / 0.9) * Math.PI);
    return {
      pos: [x, y + kick * 5, z],
      yaw: yaw + 0.3 * u + kick * 0.45,
      pitch: mix(-0.22, -0.06, u) + kick * 0.3,
      roll,
      slide: 0,
    };
  }
  if (t < CRASH.hit) {
    // Down out of the sky, nose first.
    const u = (t - CRASH.ground) / (CRASH.hit - CRASH.ground);
    const ahead = mix(-176, -TOUCH, u);
    const [x, z] = from(at, yaw, ahead, roundRock(ahead));
    const p = place(ahead, 0, { pitch: mix(-0.12, -0.42, u), roll: 0.55 + wing * 2 });
    return {
      ...p,
      pos: [x, floor(x, z) + mix(30, 1.2, u ** 1.3), z],
      yaw: yaw + 0.3 * (1 - u),
    };
  }
  if (t < CRASH.along) {
    // It is thrown up again, turning over, and comes down a second time.
    const s = t - CRASH.hit;
    const air = HITS[2] - CRASH.hit;
    const k = Math.min(1, s / air);
    const hop = Math.sin(k * Math.PI) * 7;
    const after = Math.max(0, s - air);
    return place(-TOUCH + 40 * s, 1.3 + hop, {
      yaw: yaw + 0.35 * k,
      pitch: after > 0 ? -0.18 + 0.1 * Math.sin(after * 17) : mix(0.35, -0.38, k),
      roll: mix(-0.5, 0.75, ease(k)) - after * 0.5 + (after > 0 ? Math.sin(after * 21) * 0.14 : 0),
      slide: hop > 0.6 ? 0 : 40,
    });
  }
  const u = clamp((t - CRASH.along) / 2.9);
  const go = 1 - (1 - u) ** 2;
  const slide = u < 1 ? ((2 * (1 - u)) / 2.9) * SLIDE_FROM : 0;
  // Sideways through the sand, until its nose digs in and its tail goes up.
  const dug = t - HITS[3];
  const tail = dug > 0 ? Math.sin(Math.min(1, dug / 1.5) * Math.PI) : 0;
  return place(mix(-SLIDE_FROM, 0, go), REST.up + tail * 1.6, {
    yaw: yaw + mix(0.35, REST.slew, go) + Math.sin(u * Math.PI) * 0.55,
    pitch: mix(-0.1, REST.pitch, go) - tail * 0.3 + Math.sin(t * 29) * 0.03 * (1 - u),
    roll: mix(0.28, REST.roll, go) + Math.sin(t * 23) * 0.1 * (1 - u),
    slide,
  });
}

/** Where it lies for good. */
export const wreckAt = (floor: Floor): ShipPose => shipAt(CRASH.still, floor);

/* ── The camera ────────────────────────────────────────────── */

export interface Seen {
  /** Your feet, and the way you face. */
  you: Vec3;
  yaw: number;
  /** The chief's feet, once he is there. */
  chief: Vec3 | null;
  floor: Floor;
}
/** Nothing films from lower than this over the sand (m). */
const LOWEST = 0.7;

const RING: Vec3 = [FALLEN_RING.x, 0, FALLEN_RING.z];

function crash(t: number, floor: Floor): Shot {
  const { at, yaw } = WRECK;
  const ship = shipAt(t, floor);
  const on = (ahead: number, left: number, up: number): Vec3 => {
    const [x, z] = from(at, yaw, ahead, left);
    return [x, floor(x, z) + up, z];
  };
  const [x, y, z] = ship.pos;
  if (t < CRASH.behind) {
    // From a dune far back: it goes over your head, toward the ring and the moon.
    const eye: Vec3 = [DUNE[0], floor(...DUNE) + 3, DUNE[1]];
    const [lx, lz] = from(DUNE, -0.4, 400);
    return { at: eye, look: [lx, eye[1] + mix(150, 88, ease(t / 3)), lz], fov: 52 };
  }
  if (t < CRASH.ground) {
    // Right behind it, close enough to be thrown about too.
    const shake = Math.sin(t * 53) * 0.25;
    const [ex, ez] = from([x, z], yaw, -21, -5);
    const [lx, lz] = from([x, z], yaw, 24);
    return { at: [ex + shake, y + 4.5, ez], look: [lx, y - 4 + shake, lz], fov: 62 };
  }
  // It comes down before you, and over you.
  if (t < CRASH.along) return { at: on(-66, 15, 1.5), look: [x, y + 1.5, z], fov: 56 };
  if (t < CRASH.still) {
    // Before it: it comes at you, a wave of sand at its nose.
    const u = (t - CRASH.along) / (CRASH.still - CRASH.along);
    const eye = on(mix(-14, 15, ease(u)), 19, mix(3.2, 2.4, u));
    const [lx, lz] = from([x, z], yaw, 2);
    return { at: eye, look: [lx, y + 1.5, lz], fov: 46 };
  }
  const u = (t - CRASH.still) / 2.3;
  return { at: on(17 - 1.5 * u, -13, 1.6), look: [x, y + 2.5, z], fov: 44 };
}

/** The camera `t` seconds into a film. */
export function shotOf(film: Film, t: number, see: Seen): Shot {
  const shot = film === 'crash' ? crash(t, see.floor) : staged(film, t, see);
  const [x, y, z] = shot.at;
  return { ...shot, at: [x, Math.max(y, see.floor(x, z) + LOWEST), z] };
}

/** The ambush is seen from this far off (m), the camera going round this fast (radians a second). */
const RISE = { back: 19, turn: 0.09 };
/** How far to turn from `a` so that no cactus stands right before the camera on its way round. */
export function clearOf(me: Vec2, a: number): number {
  const free = (at: number) =>
    [0, 1, 2, 3, 4].every((t) =>
      [RISE.back, RISE.back - 4, RISE.back - 8].every((back) => {
        const [x, z] = from(me, at + t * RISE.turn, back);
        return DUNE_CACTI.every((c) => Math.hypot(c.x - x, c.z - z) > 3);
      }),
    );
  return [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9].find((by) => free(a + by)) ?? 0;
}

function staged(film: Exclude<Film, 'crash'>, t: number, see: Seen): Shot {
  const { you, yaw, floor } = see;
  const me: Vec2 = [you[0], you[2]];
  const over = (p: Vec2, up: number): Vec3 => [p[0], floor(...p) + up, p[1]];
  const blend = (a: Vec3, b: Vec3, k: number) => a.map((v, i) => mix(v, b[i], k)) as Vec3;
  const toRing = Math.atan2(RING[0] - you[0], RING[2] - you[2]);
  const chief = see.chief ?? over(from(me, yaw, 5), 0);
  const him: Vec2 = [chief[0], chief[2]];
  const toHim = Math.atan2(him[0] - me[0], him[1] - me[1]);
  switch (film) {
    case 'wake': {
      // From his shoulder back and up, until the wreck, the smoke and the sky are all in it.
      const k = ease((t - 1.5) / 8.5);
      const near = over(from(me, WRECK.yaw, -5.2, -2.6), 1.7);
      const far = over(from(WRECK.at, WRECK.yaw, -19, -23), 6.5);
      const face: Vec3 = [you[0], you[1] + 0.9, you[2]];
      const [lx, lz] = from(WRECK.at, toRing + 0.16, 90);
      return {
        at: blend(near, far, k),
        look: blend(face, [lx, you[1] + 11, lz], k),
        fov: mix(42, 52, k),
      };
    }
    case 'radio': {
      // Past his shoulder, down at the dial, and slowly back until the smoke stands over both.
      const k = ease(t / 13);
      const way = Math.atan2(RADIO[0] - me[0], RADIO[1] - me[1]);
      return {
        at: over(from(me, way, mix(0.4, -4.6, k), mix(1.5, 2.6, k)), mix(1.5, 2.1, k)),
        look: over(RADIO, mix(0.6, 1.9, k)),
        fov: mix(36, 46, k),
      };
    }
    case 'vista': {
      const k = ease(t / 11);
      const eye = over(from(me, toRing, mix(-6, -15, k), mix(1.8, 4.5, k)), mix(1.2, 2.6, k));
      const [lx, lz] = from(me, toRing - 0.05, 300);
      return { at: eye, look: [lx, you[1] + mix(34, 48, k), lz], fov: mix(46, 54, k) };
    }
    case 'rise': {
      const a = yaw + 0.5 + clearOf(me, yaw + 0.5) + t * RISE.turn;
      const eye = over(from(me, a, RISE.back), 1.3);
      return { at: eye, look: [you[0], you[1] + 1.8, you[2]], fov: 50 };
    }
    case 'chief': {
      if (t < 3) {
        // From low between the two of you, up at him as his cloth goes.
        const eye = over(from(him, toHim, mix(-6.4, -5.2, ease(t / 3)), 1.2), 0.8);
        return {
          at: eye,
          look: [chief[0], chief[1] + mix(1.1, 1.9, ease(t / 2.2)), chief[2]],
          fov: 46,
        };
      }
      // Past your shoulder: he comes, through your shots.
      const eye = over(from(me, toHim, -4.2, -2.7), 1.5);
      return { at: eye, look: over(from(me, toHim, 2.6), 1.6), fov: 52 };
    }
    case 'talk': {
      const eye = over(from(me, toHim, -5.4, -2.3), 1.15);
      return {
        at: eye,
        look: [chief[0], chief[1] + mix(1.4, 1.9, ease(t / 6)), chief[2]],
        fov: 40,
      };
    }
    case 'camp': {
      // From behind you as you come out of the dark: the fire, the cloth, the rock over them.
      const k = ease(t / 9);
      const toFire = Math.atan2(CAMP[0] - me[0], CAMP[1] - me[1]);
      const eye = over(from(me, toFire, mix(-9.5, -7.4, k), mix(3.6, 2.6, k)), mix(3.6, 1.5, k));
      return { at: eye, look: over(CAMP, mix(5, 6.5, k)), fov: mix(50, 33, k) };
    }
    case 'lights': {
      if (t < 5) {
        // Across the fire: him before the wing, you beside him.
        const toFire = Math.atan2(CAMP[0] - him[0], CAMP[1] - him[1]);
        const eye = over(from(CAMP, toFire, 7.4, -5.4 - t * 0.3), 1.7);
        return { at: eye, look: over(him, 2.1), fov: 48 };
      }
      // Over his shoulder, and out to the mountain.
      const k = ease((t - 5) / 8);
      const way = Math.atan2(PEAK[0] - him[0], PEAK[1] - him[1]);
      const eye = over(from(him, way, mix(-4.6, -3.6, k), 1.9), 2.7);
      const [lx, lz] = from([eye[0], eye[2]], way, 100);
      return { at: eye, look: [lx, eye[1] + 9, lz], fov: mix(46, 32, k) };
    }
    case 'gap': {
      const toGap = Math.atan2(GAP[0] - him[0], GAP[1] - him[1]);
      const k = ease((t - 2) / 6);
      const eye = over(from(him, toGap, mix(-4.4, 6, k), mix(2, 4.5, k)), mix(2.9, 6, k));
      return {
        at: eye,
        look: over([GAP[0] - 74 * k, GAP[1] + 10], mix(9, 24, k)),
        fov: mix(50, 32, k),
      };
    }
    case 'arrive': {
      if (t >= 3.4) {
        // Up at the one on the rock, small before the moon.
        const k = ease((t - 3.4) / 6);
        const [x, y, z] = WATCHER;
        const [lx, lz] = from([x, z], 1, 1.5 - 1.5 * k);
        return { at: over(SEEN_FROM, 1.4), look: [lx, y + 1.2, lz], fov: mix(24, 17, k) };
      }
      const toGap = Math.atan2(GAP[0] - 60 - me[0], GAP[1] + 6 - me[1]);
      const eye = over(from(me, toGap, mix(-9, -13, ease(t / 7)), 2), 1.6);
      const [lx, lz] = from(me, toGap, 40);
      return { at: eye, look: [lx, you[1] + 8, lz], fov: 50 };
    }
  }
}
