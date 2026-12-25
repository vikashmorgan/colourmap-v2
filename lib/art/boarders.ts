/**
 * The aliens of the mounds on your ship (docs/specs/drive-mounds.md, "On your ship"; asked
 * 2026-12-25: "That can land on my ship and try to break it / When I fly").
 *
 * A few fling themselves at you as you fly. Those that land crawl over the hull to a part and gnaw
 * at it until it breaks. A roll throws them off, and one begun while they are still in the air makes
 * them miss; with your wings broken, hard turns on boost shake them loose; a Shockwave takes them
 * all. Plain numbers only: components/space/boarders.ts draws it. Run after the battle's own step.
 */

import { MOUND_FIELD } from './mound-hunt';
import {
  add,
  type Battle,
  BOOST,
  broken,
  damage,
  dist,
  forwardOf,
  PARTS,
  type Pad,
  type PartId,
  playerOf,
  ROLL_TIME,
  rightOf,
  rng,
  scale,
  traitsOf,
  type Vec3,
} from './space';

export type BoarderKind = 'mason' | 'warden';

export interface Boarder {
  id: number;
  kind: BoarderKind;
  phase: 'leap' | 'crawl' | 'gnaw' | 'thrown';
  /** Seconds into this phase. */
  t: number;
  /** Where it leapt from, or was thrown from, in the world; and how fast it flies off. */
  from: Vec3;
  vel: Vec3;
  /** The part it is after, where on the hull it stands and where it crawls from (across, along; m). */
  part: PartId;
  at: [number, number];
  start: [number, number];
  /** Rolls it can still hold on through. */
  grip: number;
  /** Seconds to its next bite. */
  bite: number;
}

export interface Boarding {
  list: Boarder[];
  /** Seconds to the next lot, and how many lots have come. */
  next: number;
  waves: number;
  /** Your roll as it stood a step ago. */
  spin: number;
  rand: () => number;
  ids: number;
}

/* ── Numbers ───────────────────────────────────────────────── */

export const FIRST_WAVE = 28;
/** Seconds of peace after the last one is off: at least, and how much more at most. */
export const REST = [32, 16] as const;
/** Flying low by their mounds they come this soon. */
export const HOME_RANGE = 700;
export const HOME_WAIT = 4;
export const MOST = 4;
export const LEAP_TIME = 1.5;
export const CRAWL_TIME = 1.3;
export const THROWN_TIME = 1.8;
export const BITE_EVERY = 0.9;
/** What a bite takes off the part, and off the hull. */
export const BITE_PART = 4;
export const BITE_HULL = 2;
/** Grip lost a second in a hard turn at boost. */
export const SHAKE_RATE = 0.4;
export const GRIP: Record<BoarderKind, number> = { mason: 1, warden: 2 };
/** Where each part sits on the hull (across, along; the nose is +). */
export const SEATS: Record<PartId, [number, number]> = {
  engine: [0.9, -2],
  wings: [2.7, -0.4],
  guns: [0.8, 1.9],
};

export function newBoarding(seed = 5): Boarding {
  return { list: [], next: FIRST_WAVE, waves: 0, spin: 0, rand: rng(seed), ids: 0 };
}

/** Those standing on your hull. */
export const onHull = (s: Boarding) =>
  s.list.filter((a) => a.phase === 'crawl' || a.phase === 'gnaw');

/** How many come in a lot, and whether a warden is among them. */
export function lotOf(wave: number): BoarderKind[] {
  const n = Math.min(MOST, 2 + Math.floor(wave / 2));
  return Array.from({ length: n }, (_, i) => (wave % 3 === 2 && i === 0 ? 'warden' : 'mason'));
}

function leave(s: Boarding) {
  s.next = REST[0] + REST[1] * s.rand();
}

/** Where one leaps from: a rock or the sand near where you are about to be, else out of the dark. */
function perch(b: Battle, s: Boarding): Vec3 {
  const you = playerOf(b);
  const ahead = add(
    you.pos,
    scale(forwardOf(you.yaw, you.pitch), you.speed * LEAP_TIME + 25 + 20 * s.rand()),
  );
  const rock = b.rocks
    .filter((r) => dist(r.pos, ahead) - r.r < 90)
    .sort((x, y) => dist(x.pos, ahead) - dist(y.pos, ahead))[0];
  if (rock) return add(rock.pos, [0, rock.r, 0]);
  const side = scale(rightOf(you.yaw), (s.rand() - 0.5) * 70);
  if (b.place !== 'space' && ahead[1] - MOUND_FIELD.y < 160)
    return [ahead[0] + side[0], MOUND_FIELD.y, ahead[2] + side[2]];
  return add(add(ahead, side), [0, 22 + 18 * s.rand(), 0]);
}

/** Parts still working come first, each taken by as few of them as can be. */
function pickPart(b: Battle, s: Boarding): PartId {
  const busy = (p: PartId) =>
    s.list.filter((a) => a.part === p && a.phase !== 'thrown').length + (broken(b, p) ? 10 : 0);
  return [...PARTS].sort((x, y) => busy(x) - busy(y))[0];
}

/** Its place at a part: they take turns, left and right. */
function seat(id: number, part: PartId): [number, number] {
  const [x, z] = SEATS[part];
  return [id % 2 ? -x : x, z];
}

function send(b: Battle, s: Boarding) {
  const lot = lotOf(s.waves++);
  for (const kind of lot) {
    const part = pickPart(b, s);
    const at = seat(s.ids, part);
    s.list.push({
      id: s.ids++,
      kind,
      phase: 'leap',
      // One after another.
      t: -0.28 * s.list.length,
      from: perch(b, s),
      vel: [0, 0, 0],
      part,
      at,
      start: [at[0] * 0.3, at[1] * 0.3 - 0.3],
      grip: GRIP[kind],
      bite: BITE_EVERY,
    });
  }
  b.events.push({ type: 'boarders', what: 'leap', count: lot.length, roll: !broken(b, 'wings') });
}

function throwOff(b: Battle, a: Boarder, s: Boarding) {
  const you = playerOf(b);
  const out = scale(rightOf(you.yaw), (s.rand() < 0.5 ? -1 : 1) * (12 + 10 * s.rand()));
  // One that had not leapt yet simply stays behind.
  a.t = a.phase === 'leap' && a.t < 0 ? THROWN_TIME : 0;
  a.phase = 'thrown';
  a.from = [...you.pos];
  a.vel = add(add(scale(forwardOf(you.yaw, you.pitch), you.speed * 0.62), out), [
    0,
    8 + 12 * s.rand(),
    0,
  ]);
}

export function stepBoarding(b: Battle, s: Boarding, pad: Pad, dt: number) {
  const you = playerOf(b);
  for (const a of s.list) a.t += dt;
  s.list = s.list.filter((a) => a.phase !== 'thrown' || a.t < THROWN_TIME);

  const rolled = s.spin > ROLL_TIME / 2 && b.spin <= ROLL_TIME / 2;
  s.spin = b.spin;
  const before = s.list.filter((a) => a.phase !== 'thrown').length;

  // Down, docked or on the travel drive, they let go.
  if (!you.alive || b.phase !== 'fight' || b.docked || b.drive) {
    for (const a of s.list) if (a.phase !== 'thrown') throwOff(b, a, s);
    if (before) leave(s);
    return;
  }

  if (before === 0) {
    const home =
      b.place === 'mars' &&
      Math.hypot(you.pos[0] - MOUND_FIELD.x, you.pos[2] - MOUND_FIELD.z) < HOME_RANGE;
    if (home) s.next = Math.min(s.next, HOME_WAIT);
    s.next -= dt;
    if (s.next <= 0) send(b, s);
    return;
  }

  const waved = b.events.some((e) => e.type === 'shockwave');
  const hard =
    you.speed > BOOST * traitsOf(you.kind).speed * 0.85 &&
    Math.max(Math.abs(pad.turn), Math.abs(pad.climb)) > 0.6;
  let landed = 0;
  for (const a of s.list) {
    if (a.phase === 'thrown') continue;
    if (waved) {
      throwOff(b, a, s);
      continue;
    }
    if (a.phase === 'leap') {
      if (a.t < LEAP_TIME) continue;
      // Nothing to hold on to while you spin.
      if (b.spin > 0) throwOff(b, a, s);
      else {
        a.phase = 'crawl';
        a.t = 0;
        landed++;
      }
      continue;
    }
    if (rolled) a.grip -= 1;
    if (hard) a.grip -= SHAKE_RATE * dt;
    if (a.grip <= 0.001) {
      throwOff(b, a, s);
      continue;
    }
    if (a.phase === 'crawl') {
      if (a.t < CRAWL_TIME) continue;
      a.phase = 'gnaw';
      a.t = 0;
      a.bite = BITE_EVERY;
      continue;
    }
    a.bite -= dt;
    if (a.bite > 0) continue;
    a.bite += BITE_EVERY;
    const was = b.parts[a.part];
    b.parts[a.part] = Math.max(0, was - BITE_PART);
    b.events.push({ type: 'bite', id: a.id, part: a.part });
    if (was > 0 && b.parts[a.part] === 0) b.events.push({ type: 'part', part: a.part });
    damage(b, you, BITE_HULL);
    if (!broken(b, a.part)) continue;
    // Done here: on to the next one that still works.
    const next = pickPart(b, s);
    if (broken(b, next)) continue;
    a.start = a.at;
    a.at = seat(a.id, next);
    a.part = next;
    a.phase = 'crawl';
    a.t = 0;
  }
  if (landed)
    b.events.push({
      type: 'boarders',
      what: 'on',
      count: onHull(s).length,
      roll: !broken(b, 'wings'),
    });
  if (!s.list.some((a) => a.phase !== 'thrown')) {
    leave(s);
    b.events.push({ type: 'boarders', what: 'off', count: before, roll: true });
  }
}
