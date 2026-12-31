/**
 * How a team is glad when their racer wins (docs/specs/drive-race-finale.md). Asked 2026-12-30: "when
 * you win, they celebrate, they take each other in their arms, they do high fives, and they like dance
 * and they bring their arm up, and they like take you in their arms when you win"; and by the podium
 * they are "at the bottom, like applauding and everything". Each is a pose at a moment, with places for
 * the hands where one touches another. Pure; components/space/party-body.ts lays them on the bones.
 */

import { type BodyPose, type Limb3, pose } from './body-pose';
import { kneeDance } from './knee-dance';

type Vec3 = [number, number, number];

/** Where a hand goes: on his own chest's space, on the other's, or halfway between the two of them. */
export interface Hold {
  on: 'me' | 'them' | 'between';
  /** Metres to his left, up from the waist, and ahead; for `between`, only up over the ground counts. */
  at: Vec3;
  /** Which way the elbow goes. */
  elbow?: Vec3;
  /** Where the thumb's side looks. */
  thumb?: Vec3;
}
export interface Gesture {
  pose: BodyPose;
  /** Left and right; null hangs as the pose says. */
  hands: [Hold | null, Hold | null];
}
export type Act =
  | 'stand'
  | 'run'
  | 'clap'
  | 'clapHigh'
  | 'jump'
  | 'pump'
  | 'groove'
  | 'twist'
  | 'stomp'
  | 'knee'
  | 'hug'
  | 'hugged'
  | 'huddle'
  | 'five'
  | 'cup'
  | 'cupKiss'
  | 'offer'
  | 'take'
  | 'wave';

const TAU = Math.PI * 2;
const { sin, cos, abs, max, min, PI } = Math;
const clamp = (x: number) => max(0, min(1, x));
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
/** The beat they all dance and clap to (s). */
export const BEAT = 0.5;
/** Seconds from the start of a high five to when the hands meet. */
export const FIVE_MEETS = 0.55;
/** Metres between two who hug, and between two who strike hands (at 1.8 m tall). */
export const APART = { hug: 0.4, five: 0.92, huddle: 0.62 } as const;

const legs = (l: Limb3, r: Limb3): [Limb3, Limb3] => [l, r];
/** Both knees bent `k`, the feet `wide` apart. */
const squat = (k: number, wide = 0.1): [Limb3, Limb3] =>
  legs([-0.5 * k - 0.03, wide, k + 0.06], [-0.5 * k - 0.03, -wide, k + 0.06]);
const free = (p: Partial<BodyPose>): Gesture => ({ pose: pose(p), hands: [null, null] });

/** Off the ground and down again, once every two beats: knees first. */
function hop(t: number, high: number) {
  const u = (((t / (BEAT * 1.5)) % 1) + 1) % 1;
  const air = clamp((u - 0.28) / 0.52);
  const up = u > 0.28 && u < 0.8 ? 4 * high * air * (1 - air) : 0;
  const bend = u < 0.28 ? sin((u / 0.28) * PI) : u > 0.8 ? sin(((u - 0.8) / 0.2) * PI) * 0.8 : 0;
  return { up, bend, tuck: up / high };
}

/** Palms together before the chest, or over the head. */
function clapping(t: number, high: boolean): Gesture {
  const u = (((t / BEAT) % 1) + 1) % 1;
  // Quick together, slower apart.
  const gap = 0.035 + 0.17 * sin(PI * u) ** 0.8;
  const y = high ? 1.03 : 0.4 + 0.02 * cos(TAU * u);
  const z = high ? 0.16 : 0.4;
  const hold = (s: 1 | -1): Hold => ({
    on: 'me',
    at: [s * gap, y, z],
    elbow: high ? [s, 0.1, 0.25] : [s * 0.9, -0.8, -0.1],
    thumb: high ? [0, 0.2, -1] : [0, 1, 0.1],
  });
  const dip = 0.5 + 0.5 * cos(TAU * u);
  return {
    pose: pose({
      hips: [0, 0.05 * sin((PI * t) / BEAT), 0],
      chest: [high ? -0.08 : 0.04 + 0.03 * dip, 0, 0.03 * sin((PI * t) / BEAT)],
      head: [high ? -0.22 : -0.1 + 0.07 * dip, 0, 0.05 * sin((PI * t) / BEAT)],
      legs: squat(0.12 + 0.12 * dip, 0.09),
    }),
    hands: [hold(1), hold(-1)],
  };
}

/** Running, `t` seconds in: about three steps a second. */
export const RUN = { step: 0.31, speed: 4.6 } as const;
function running(t: number, glad = 0): BodyPose {
  const a = (PI * t) / RUN.step;
  const leg = (s: 1 | -1): Limb3 => {
    const w = s * sin(a);
    // The knee folds while the leg comes forward.
    const fold = max(0, s * cos(a));
    return [-0.32 - 0.78 * w, s * 0.05, 0.35 + 1.25 * fold];
  };
  const arm = (s: 1 | -1): Limb3 => {
    const swing: Limb3 = [0.1 + 0.85 * s * sin(a), s * 0.2, -1.45];
    const up: Limb3 = [-2.55 + 0.2 * sin(a + s), s * 0.42, -0.35];
    return swing.map((v, i) => v + (up[i] - v) * glad) as Limb3;
  };
  return pose({
    hips: [0.14, 0.1 * sin(a), 0],
    up: 0.05 * abs(cos(a)),
    chest: [0.08, -0.22 * sin(a), 0],
    head: [-0.2, 0.12 * sin(a), 0],
    legs: legs(leg(1), leg(-1)),
    arms: [arm(1), arm(-1)],
  });
}

/** Arms round the other: one over the shoulder, one under the arm, and a pat on the back. */
function hugging(t: number, under: boolean): Gesture {
  const rock = sin(t * 2.6);
  const pat = max(0, sin(t * 9)) ** 3 * 0.03;
  const over: Hold = {
    on: 'them',
    at: [0.13, 0.5, -0.2 - pat],
    elbow: [-0.8, 0.5, 0.2],
    thumb: [0, 1, 0],
  };
  const low: Hold = {
    on: 'them',
    at: [-0.12, 0.23, -0.21 - pat],
    elbow: [0.9, -0.5, 0.1],
    thumb: [0, 1, 0],
  };
  return {
    pose: pose({
      hips: [0.03, 0.05 * rock, 0.045 * (under ? -rock : rock)],
      chest: [0.1, 0, 0.05 * (under ? -rock : rock)],
      // Each looks over the other's shoulder, cheek to cheek.
      head: [0.06, 0.32, -0.2],
      legs: squat(under ? 0.16 : 0.08, 0.1),
    }),
    // His right goes over, his left goes under: mirrored for the other, the arms never cross.
    hands: [low, over],
  };
}

/** What he does, `t` seconds in. `late` keeps two of them from being one. */
export function gesture(act: Act, t: number, late = 0): Gesture {
  const b = (PI * (t + late)) / BEAT;
  switch (act) {
    case 'stand':
      return free({ chest: [0.02 + 0.01 * sin(t * 1.6 + late), 0, 0] });
    case 'run':
      return { pose: running(t + late, 0.0), hands: [null, null] };
    case 'clap':
      return clapping(t + late * 0.08, false);
    case 'clapHigh':
      return clapping(t + late * 0.08, true);
    case 'jump': {
      const { up, bend, tuck } = hop(t + late, 0.3);
      const shake = 0.12 * sin(t * 11 + late);
      return free({
        up,
        chest: [-0.1 + 0.2 * bend, 0.06 * sin(t * 3 + late), 0],
        head: [-0.3 + 0.2 * bend, 0, 0],
        legs: legs(
          [-0.45 * bend - 0.35 * tuck, 0.12, 0.9 * bend + 0.85 * tuck],
          [-0.45 * bend - 0.1 * tuck, -0.12, 0.9 * bend + 0.5 * tuck],
        ),
        arms: [
          [-2.75 + 0.5 * bend + shake, 0.34, -0.22 - 0.5 * bend],
          [-2.75 + 0.5 * bend - shake, -0.34, -0.22 - 0.5 * bend],
        ],
      });
    }
    case 'pump': {
      // One fist up and up again, the other at the hip.
      const k = 0.5 + 0.5 * cos(b);
      return free({
        hips: [0, -0.18, 0],
        chest: [-0.06, 0.18, -0.06],
        head: [-0.25, 0.05, 0],
        legs: squat(0.1 + 0.25 * (1 - k), 0.14),
        arms: [
          [0.25, 0.42, -1.35],
          [-2.35 - 0.5 * k, -0.2, -1.25 + 1.05 * k],
        ],
      });
    }
    case 'groove': {
      // Hips one way, chest the other, one arm up to the sky, then the other.
      const s = sin(b);
      const k = ease(0.5 + 0.9 * sin(b / 2));
      const arm = (side: 1 | -1, up: number): Limb3 => [
        -0.75 - 1.95 * up,
        side * (0.42 - 0.1 * up),
        -1.5 + 1.15 * up,
      ];
      return free({
        hips: [0.02, 0.24 * s, 0.13 * s],
        chest: [0.02, -0.34 * s, -0.17 * s],
        head: [-0.1 + 0.1 * cos(2 * b), 0.12 * s, 0.12 * s],
        legs: legs(
          [-0.22 - 0.2 * max(0, s), 0.13 - 0.12 * s, 0.4 + 0.42 * max(0, s)],
          [-0.22 - 0.2 * max(0, -s), -0.13 - 0.12 * s, 0.4 + 0.42 * max(0, -s)],
        ),
        arms: [arm(1, k), arm(-1, 1 - k)],
      });
    }
    case 'twist': {
      // Low on the knees, all of him turning on his toes, elbows out.
      const s = sin(b);
      return free({
        hips: [0.05, 0.42 * s, 0],
        chest: [0.1, -0.75 * s, 0.06 * cos(b / 2)],
        head: [-0.12, 0.3 * s, 0],
        legs: squat(0.62 + 0.14 * cos(b / 2), 0.14),
        arms: [
          [-0.75 - 0.5 * s, 0.5, -1.35],
          [-0.75 + 0.5 * s, -0.5, -1.35],
        ],
      });
    }
    case 'stomp': {
      // A knee up on every beat, both arms swinging over the head from side to side.
      const s = sin(b);
      const knee = (k: number, side: 1 | -1): Limb3 => [
        -0.12 - 1.1 * k,
        side * 0.12,
        0.2 + 1.3 * k,
      ];
      return free({
        hips: [0, 0, 0.07 * s],
        chest: [-0.06, 0, -0.12 * s],
        head: [-0.16, 0, 0.1 * s],
        legs: legs(knee(max(0, s) ** 1.3, 1), knee(max(0, -s) ** 1.3, -1)),
        arms: [
          [-2.8, 0.15 + 0.36 * s, -0.25],
          [-2.8, -0.15 + 0.36 * s, -0.25],
        ],
      });
    }
    case 'knee':
      return kneeDance(t);
    case 'hug':
      return hugging(t, false);
    case 'hugged':
      return hugging(t, true);
    case 'huddle': {
      // In a ring, arms over the shoulders on both sides, all bouncing together.
      const { up, bend } = hop(t, 0.12);
      // On the far shoulder of whoever stands beside him.
      const round = (s: 1 | -1): Hold => ({
        on: 'me',
        at: [s * 0.62, 0.52, 0.26],
        elbow: [s * 0.4, 0.5, -1],
        thumb: [0, 1, 0],
      });
      return {
        pose: pose({
          up,
          hips: [0.16, 0, 0],
          chest: [0.2 + 0.1 * bend, 0, 0],
          head: [-0.12, 0, 0],
          legs: squat(0.2 + 0.5 * bend, 0.12),
          arms: [
            [-0.55, 1.5, -0.35],
            [-0.55, -1.5, -0.35],
          ],
        }),
        hands: [round(1), round(-1)],
      };
    }
    case 'five': {
      const u = t / FIVE_MEETS;
      const meet = ease((u - 0.35) / 0.6) * (1 - ease((u - 1.12) / 0.9));
      const back = ease(u / 0.45) * (1 - ease((u - 0.45) / 0.4));
      const p = pose({
        hips: [0.02, -0.2 * back + 0.25 * meet, 0],
        up: 0.1 * sin(PI * clamp((u - 0.55) / 0.9)),
        chest: [0.02, -0.35 * back + 0.25 * meet, 0],
        head: [-0.18, 0.1, 0],
        legs: legs(
          [-0.35 * meet - 0.05, 0.08, 0.3 * meet + 0.1],
          [0.2 * meet - 0.05, -0.08, 0.25 * meet + 0.1],
        ),
        arms: [
          [0.3, 0.35, -0.8],
          [-1.7 - 0.7 * back, -0.45, -1.3],
        ],
      });
      return {
        pose: p,
        hands: [
          null,
          meet > 0.02
            ? { on: 'between', at: [0, 1.95, 0], elbow: [-0.7, -0.8, 0], thumb: [0.6, 0.2, -0.4] }
            : null,
        ],
      };
    }
    case 'cup': {
      const rise = ease(t / 1.1);
      const shake = 0.025 * sin(b * 2) * rise;
      const at = (s: 1 | -1): Hold => ({
        on: 'me',
        at: [s * CUP.grip, 0.26 + 0.72 * rise + shake, 0.42 - 0.26 * rise],
        elbow: [s, -0.35, 0.35 * rise - 0.1],
        thumb: [0, 0.4, 1],
      });
      return {
        pose: pose({
          hips: [0, 0.07 * sin(b / 2), 0],
          chest: [0.08 - 0.2 * rise, 0, 0.05 * sin(b / 2) * rise],
          head: [0.18 - 0.52 * rise, 0, 0],
          legs: squat(0.16 + 0.08 * cos(b), 0.13),
        }),
        hands: [at(1), at(-1)],
      };
    }
    case 'cupKiss': {
      const k = 0.5 + 0.5 * sin(t * 1.4 + late);
      const at = (s: 1 | -1): Hold => ({
        on: 'me',
        at: [s * CUP.grip, 0.32 + 0.05 * k, 0.4],
        elbow: [s, -0.8, -0.1],
        thumb: [0, 0.4, 1],
      });
      return {
        pose: pose({ chest: [0.03, 0, 0], head: [0.2 - 0.1 * k, 0, 0], legs: squat(0.1, 0.1) }),
        hands: [at(1), at(-1)],
      };
    }
    case 'offer':
    case 'take': {
      // The cup between them: one holds it by its foot, the other takes it by its ears.
      const gives = act === 'offer';
      const at = (s: 1 | -1): Hold => ({
        on: 'me',
        at: gives ? [s * 0.09, 0.2, 0.46] : [s * CUP.grip, 0.34, 0.5],
        elbow: [s, -0.8, -0.1],
        thumb: [0, 0.4, 1],
      });
      return {
        pose: pose({
          chest: [0.14, 0, 0],
          head: [gives ? 0.02 : 0.16, 0, 0],
          legs: squat(0.12, 0.09),
        }),
        hands: [at(1), at(-1)],
      };
    }
    case 'wave': {
      const s = sin(t * 6 + late);
      return free({
        hips: [0, 0.05 * sin(t + late), 0],
        chest: [-0.03, 0, 0.05],
        head: [-0.14, 0.15 * sin(t * 0.9 + late), 0],
        arms: [
          [0.05, 0.2, -0.35],
          [-2.5, -0.35 + 0.22 * s, -0.4],
        ],
      });
    }
  }
}

/** The cup: how far each hand is from its middle, how tall it is (m, at 1.8 m tall). */
export const CUP = { grip: 0.17, high: 0.52 } as const;
