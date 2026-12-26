/**
 * What crabs do with themselves (docs/specs/drive-mothership.md, "Golden crabs" and "The brute's
 * moves"): the golden crab's gestures and its lunge, and the big crab's three attacks. Poses only,
 * no three.js: angles in radians, lengths in metres.
 *
 * Asked 2026-12-26: "a few more gestures to those crabs. They still look a bit rigid … the big ones
 * still look a bit rigid. Also how they attack. We can improve that a little bit."
 */

import { type Crab, SNAP_AT, SNAP_TIME } from './space-crabs';

/* ── The golden crab ───────────────────────────────────────── */

/** An arm: how far out and up it is held, and how it folds. Negative lifts raise it. */
export interface Limb {
  out: number;
  lift: number;
  roll: number;
  elbow: number;
  elbowLift: number;
  wrist: number;
  wristLift: number;
  twist: number;
  /** How wide the claw is open. */
  open: number;
}

export interface CrabPose {
  /** The body over its feet. */
  up: number;
  ahead: number;
  pitch: number;
  roll: number;
  yaw: number;
  left: Limb;
  right: Limb;
  /** Each eye: 0 up, 1 folded down into its notch. */
  eyeL: number;
  eyeR: number;
  look: number;
  chew: number;
  /** How fast it gets into this pose (per second). */
  quick: number;
}

const FOLDED: Limb = {
  out: 0.95,
  lift: 0.12,
  roll: 0,
  elbow: -1.25,
  elbowLift: 0,
  wrist: -0.75,
  wristLift: 0.1,
  twist: 0,
  open: 0.14,
};
const limb = (o: Partial<Limb>): Limb => ({ ...FOLDED, ...o });

export type Gesture = 'rest' | 'wave' | 'eat' | 'wipe' | 'press' | 'clack';
const GESTURES: Gesture[] = ['wave', 'eat', 'press', 'wipe', 'clack', 'rest'];
/** Seconds one gesture lasts. */
export const GESTURE = 1.9;

/** What it does while it stands, one thing after another, each crab in its own order. */
export function gestureAt(t: number, id: number): { what: Gesture; u: number } {
  const n = Math.floor(t / GESTURE + id * 0.43);
  const u = t / GESTURE + id * 0.43 - n;
  return { what: GESTURES[(((n * 5 + id * 3) % 6) + 6) % 6], u };
}

const swell = (u: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, u))) ** 0.6;

/** The golden crab's pose now. `speed` is how fast it goes, `across` how much of that is to its
 * left. */
export function poseOf(
  t: number,
  c: Pick<Crab, 'id' | 'state' | 'since' | 'hurt'>,
  speed: number,
  across: number,
): CrabPose {
  const breath = Math.sin(t * 2.1 + c.id);
  const calm: CrabPose = {
    up: 0.012 * breath,
    ahead: 0,
    pitch: -0.04,
    roll: 0,
    yaw: 0,
    left: limb({ open: 0.14 + 0.07 * Math.sin(t * 2.7 + c.id) }),
    right: limb({ open: 0.12 + 0.06 * Math.sin(t * 2.2 + c.id + 2) }),
    eyeL: 0,
    eyeR: 0,
    look: Math.sin(t * 0.9 + c.id * 2) * 0.5,
    chew: 0.3 + 0.3 * Math.sin(t * 6),
    quick: 9,
  };
  const flinch = c.hurt > 0.05;
  if (flinch) {
    // Hit, it hunkers down behind its claws with its eyes in.
    const guard = limb({ out: 0.55, lift: -0.35, elbow: -1.35, wrist: -0.6, open: 0.05 });
    return { ...calm, up: -0.2, left: guard, right: guard, eyeL: 0.9, eyeR: 0.9, quick: 30 };
  }
  if (c.state === 'snap') return lunge(calm, c.since / SNAP_TIME);
  if (c.state === 'drop') {
    const flung = limb({ out: 1.2, lift: -0.5 + 0.2 * Math.sin(t * 11), elbow: -0.6, open: 0.6 });
    return { ...calm, left: flung, right: flung, pitch: 0.1, quick: 14 };
  }
  if (c.state === 'back') {
    // Backing off it keeps its claws up between you and it.
    const guard = limb({ out: 1.0, lift: -0.45, elbow: -0.95, wrist: -0.4, open: 0.5 });
    return { ...calm, up: 0.06, pitch: -0.14, left: guard, right: guard };
  }
  if (speed > 0.8) {
    // On the run it is low and flat, arms tucked in, tipped a little into the way it goes.
    const lean = Math.max(-1, Math.min(1, across / 6));
    const jog = Math.sin(t * 13 + c.id) * 0.05;
    return {
      ...calm,
      up: -0.06,
      roll: -lean * 0.09,
      pitch: 0.02,
      left: limb({ out: 0.85 + jog, elbow: -1.4, wrist: -0.85 }),
      right: limb({ out: 0.85 - jog, elbow: -1.4, wrist: -0.85 }),
      look: lean,
      quick: 12,
    };
  }
  const { what, u } = gestureAt(t, c.id);
  const k = swell(u);
  switch (what) {
    case 'wave': {
      // The big claw goes out, up and over, and in again, twice: this beach is mine.
      const w = u * Math.PI * 4;
      return {
        ...calm,
        up: 0.1 * k,
        pitch: -0.12 * k,
        right: limb({
          out: 0.95 + 0.45 * k * Math.sin(w),
          lift: 0.12 - k * (0.75 - 0.45 * Math.cos(w)),
          elbow: -1.25 + 0.75 * k,
          wrist: -0.75 + 0.5 * k,
          open: 0.14 + 0.35 * k,
        }),
      };
    }
    case 'eat': {
      // The small claw picks at the sand and carries it to the mouth.
      const w = (1 - Math.cos(u * Math.PI * 6)) / 2;
      return {
        ...calm,
        pitch: 0.06,
        chew: 1,
        left: limb({
          out: 0.95 - 0.25 * w,
          lift: 0.5 - 0.42 * w,
          elbow: -1.1 - 0.75 * w,
          wrist: -0.5 - 0.7 * w,
          open: 0.35 * (1 - w),
        }),
      };
    }
    case 'wipe':
      // One eye folds away and comes up clean, then the other.
      return { ...calm, eyeL: swell(u * 2), eyeR: swell(u * 2 - 1), chew: 0.8 };
    case 'press':
      // Up on its toes and down again, three times.
      return {
        ...calm,
        up: 0.2 * k * (0.5 - 0.5 * Math.cos(u * Math.PI * 6)),
        look: 0,
        quick: 14,
      };
    case 'clack': {
      const w = Math.max(0, Math.sin(u * Math.PI * 8));
      const up = { lift: 0.12 - 0.5 * k, elbow: -1.25 + 0.35 * k };
      return {
        ...calm,
        left: limb({ ...up, open: 0.55 * k * w }),
        right: limb({ ...up, open: 0.55 * k * (1 - w) }),
        quick: 18,
      };
    }
    default:
      return calm;
  }
}

/** Its attack, `u` through: up tall with both claws spread, a held beat, then in and shut. */
function lunge(calm: CrabPose, u: number): CrabPose {
  if (u < SNAP_AT - 0.16) {
    const spread = limb({
      out: 1.3,
      lift: -0.85,
      elbow: -0.35,
      elbowLift: -0.25,
      wrist: -0.15,
      open: 0.85,
    });
    return {
      ...calm,
      up: 0.2,
      ahead: -0.22,
      pitch: -0.36,
      left: spread,
      right: spread,
      look: 0,
      quick: 16,
    };
  }
  if (u < SNAP_AT + 0.14) {
    const shut = u >= SNAP_AT - 0.03;
    const grab = limb({
      out: 0.42,
      lift: 0.02,
      elbow: -0.5,
      wrist: -0.32,
      wristLift: 0,
      open: shut ? 0 : 0.9,
    });
    return {
      ...calm,
      up: -0.08,
      ahead: 0.75,
      pitch: 0.16,
      left: grab,
      right: grab,
      eyeL: 0.5,
      eyeR: 0.5,
      quick: 34,
    };
  }
  return { ...calm, quick: 8 };
}

/* ── The big crab ──────────────────────────────────────────── */

export type BruteBlow = 'hook' | 'slam' | 'jab';
const BLOWS: BruteBlow[] = ['hook', 'slam', 'jab'];
/** Which blow comes next: never the same one twice running. */
export const blowOf = (id: number, count: number): BruteBlow => BLOWS[(((id + count) % 3) + 3) % 3];

/** The big crab's joints, laid over its walk. */
export interface BrutePose {
  /** Hips: down, ahead, and shifted to a side. */
  sink: number;
  ahead: number;
  shift: number;
  lean: number;
  twist: number;
  tilt: number;
  /** Each arm: forward lift (negative is up), out to its side, and the elbow. */
  armL: [number, number, number];
  armR: [number, number, number];
  openL: number;
  openR: number;
  head: number;
  knees: number;
}

const between = (u: number, a: number, b: number) => {
  const k = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

const REST: BrutePose = {
  sink: 0,
  ahead: 0,
  shift: 0,
  lean: 0,
  twist: 0,
  tilt: 0,
  armL: [-0.55, 0.35, -1.1],
  armR: [-0.45, 0.4, -1.0],
  openL: 0.2,
  openR: 0.15,
  head: 0,
  knees: 0.12,
};

function mixPose(a: BrutePose, b: Partial<BrutePose>, k: number): BrutePose {
  const out = { ...a };
  for (const key of Object.keys(b) as (keyof BrutePose)[]) {
    const [x, y] = [a[key], b[key]];
    if (Array.isArray(x) && Array.isArray(y))
      Object.assign(out, { [key]: x.map((n, i) => n + (y[i] - n) * k) });
    else Object.assign(out, { [key]: (x as number) + ((y as number) - (x as number)) * k });
  }
  return out;
}

/** Wound up, and as the blow lands. */
const WOUND: Record<BruteBlow, [Partial<BrutePose>, Partial<BrutePose>]> = {
  // The crusher swings right round from behind, with the whole shell turning into it.
  hook: [
    {
      sink: 0.16,
      ahead: -0.2,
      shift: -0.12,
      twist: -0.85,
      lean: -0.05,
      tilt: -0.14,
      armR: [-1.2, 1.35, -0.7],
      armL: [-1.0, 0.1, -1.5],
      openR: 0.75,
      knees: 0.5,
    },
    {
      sink: 0.1,
      ahead: 0.5,
      shift: 0.12,
      twist: 0.75,
      lean: 0.3,
      tilt: 0.12,
      armR: [-1.45, -0.35, -0.25],
      armL: [-0.2, 0.7, -0.9],
      openR: 0,
      knees: 0.35,
    },
  ],
  // Both claws up over its eyes, up on its toes, then down in front.
  slam: [
    {
      sink: -0.08,
      ahead: -0.15,
      lean: -0.4,
      armL: [-2.7, 0.45, -0.35],
      armR: [-2.7, 0.45, -0.35],
      openL: 0.7,
      openR: 0.7,
      head: -0.2,
      knees: 0,
    },
    {
      sink: 0.26,
      ahead: 0.42,
      lean: 0.62,
      armL: [-0.95, 0.1, -0.1],
      armR: [-0.95, 0.1, -0.1],
      openL: 0,
      openR: 0,
      head: 0.25,
      knees: 0.75,
    },
  ],
  // A crouch behind the crusher, then the thin pincer shoots straight out.
  jab: [
    {
      sink: 0.24,
      ahead: -0.25,
      shift: 0.1,
      twist: 0.55,
      lean: 0.12,
      armL: [-0.5, 0.75, -2.1],
      armR: [-1.35, -0.2, -1.2],
      openL: 0.8,
      knees: 0.65,
    },
    {
      sink: 0.08,
      ahead: 0.62,
      shift: -0.08,
      twist: -0.6,
      lean: 0.28,
      armL: [-1.55, -0.1, -0.02],
      armR: [-0.3, 0.6, -1.2],
      openL: 0,
      knees: 0.3,
    },
  ],
};

/**
 * The big crab's pose. `walk` is 0 to 1; `blow` is what it throws while it snaps. Its shell rolls
 * over the leg it stands on, its arms swing late, and it is never quite still.
 */
export function brutePose(
  t: number,
  c: Pick<Crab, 'id' | 'state' | 'since' | 'hurt'>,
  walk: number,
  blow: BruteBlow,
): BrutePose {
  const breath = Math.sin(t * 1.9 + c.id);
  const step = t * 7 + c.id;
  const sway = Math.sin(step);
  let p: BrutePose = {
    ...REST,
    sink: 0.02 * breath + walk * 0.07 * (0.5 + 0.5 * Math.cos(step * 2)),
    shift: walk * 0.13 * sway + (1 - walk) * 0.05 * Math.sin(t * 0.9 + c.id),
    tilt: walk * 0.13 * sway + (1 - walk) * 0.04 * Math.sin(t * 0.9 + c.id),
    twist: walk * 0.2 * Math.sin(step - 0.5),
    lean: 0.05 + walk * 0.12 + 0.02 * breath,
    head: 0.06 * Math.sin(t * 1.3 + c.id),
    armL: [-0.55 + walk * 0.32 * Math.sin(step - 0.9), 0.35 + 0.05 * breath, -1.1 - 0.1 * breath],
    armR: [-0.45 - walk * 0.28 * Math.sin(step - 0.9), 0.4 - 0.05 * breath, -1.0 + 0.1 * breath],
    openL: 0.2 + 0.18 * Math.max(0, Math.sin(t * 3.1 + 1)),
    openR: 0.15 + 0.12 * Math.max(0, Math.sin(t * 2.3)),
  };
  if (c.state === 'back') {
    // It beats its claws together at you as it gives ground.
    const beat = Math.abs(Math.sin(c.since * 9));
    p = mixPose(
      p,
      { armL: [-1.35, 0.5 - beat * 0.65, -0.9], armR: [-1.35, 0.5 - beat * 0.65, -0.9], lean: 0 },
      between(c.since, 0, 0.2) * (1 - between(c.since, 0.85, 1.1)),
    );
  }
  if (c.state === 'drop')
    p = mixPose(p, { armL: [-2.3, 0.9, -0.4], armR: [-2.3, 0.9, -0.4], knees: 0.9 }, 1);
  if (c.state === 'run' && c.since < 0.45)
    // It lands heavily and comes up out of it.
    p = mixPose(p, { sink: 0.34, knees: 0.95, lean: 0.35 }, 1 - between(c.since, 0.05, 0.45));
  if (c.state === 'snap') {
    const u = c.since / SNAP_TIME;
    const [wound, landed] = WOUND[blow];
    p = mixPose(p, wound, between(u, 0, 0.34));
    p = mixPose(p, landed, between(u, SNAP_AT - 0.13, SNAP_AT) * (1 - between(u, 0.76, 1)));
    if (u > 0.76) p = mixPose(p, REST, between(u, 0.76, 1));
  }
  if (c.hurt > 0.02) p = mixPose(p, { lean: -0.28, head: -0.35, tilt: 0.12 }, c.hurt * 0.8);
  return p;
}
