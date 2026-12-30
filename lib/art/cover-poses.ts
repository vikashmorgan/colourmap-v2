/**
 * How the robot detective holds himself with a gun (docs/specs/drive-mothership.md, "His gun and
 * cover"): standing, crouched, back against a wall, sitting with his back against a low rock, and
 * out of cover to shoot. Only numbers, no three.js: `detective-gunman.ts` puts his skeleton there.
 *
 * Places are in his own metres: x to his left, y up, z the way his group faces. With his back to
 * cover that is away from it, and the cover's face is at z -BACK.
 */

import type { Punch } from './combat';
import { ANKLE } from './detective-walk';

export type CoverStance = 'stand' | 'crouch' | 'slide' | 'wall' | 'low';
/** The edge he leans round: his right (-1), his left (1), or over the top (0; a low rock only). */
export type CoverSide = -1 | 0 | 1;

/** From the middle of him to the face of the cover at his back. */
export const BACK = 0.25;
/** The cover the poses are made for: a rock he can hide behind sitting, a wall he can stand at. */
export const COVER = { low: [0.95, 1.15], wall: 2.1 } as const;

type Three = [number, number, number];
type PunchId = Punch['id'];

export interface FootPose {
  /** Where the ankle is; which way the toes point (+ to his left); heel up (+) or toes up. */
  at: Three;
  turn: number;
  tip: number;
}

/** Everything about how he stands. Angles in radians. */
export interface CoverPose {
  /** The middle of the hips. */
  hips: Three;
  /** The way his body faces, from the group's +z (+ to his left). */
  face: number;
  /** Hips and chest: forward, turned to the left, tipped to the right shoulder. */
  pelvis: Three;
  chest: Three;
  /** The head on the chest: down, to the left, tipped. */
  head: Three;
  /** The gun hand, from the hips, in the frame of his body: where, and where the barrel points. */
  gun: Three;
  barrel: [yaw: number, pitch: number];
  /** The other hand, the same way: where, and where its fingers point. */
  free: Three;
  reach: [yaw: number, pitch: number];
  /** How much that hand holds the gun too (0..1), and how far it is closed. */
  both: number;
  closed: number;
  /** How much the gun and his eyes are on what he aims at (0..1). */
  aim: number;
  /** Left and right, in the group's own metres. */
  feet: [FootPose, FootPose];
  /** How far each knee points out to its side. */
  knees: [number, number];
}

const foot = (x: number, z: number, turn = 0, tip = 0, y = ANKLE): FootPose => ({
  at: [x, y, z],
  turn,
  tip,
});

/** On his feet: the gun low at his side, ready. */
const STAND: CoverPose = {
  hips: [-0.015, 0.945, 0],
  face: 0,
  pelvis: [0.03, 0.1, 0],
  chest: [0.05, -0.06, 0.02],
  head: [0.02, 0, 0],
  gun: [-0.26, 0.05, 0.2],
  barrel: [0.12, -0.75],
  free: [0.25, -0.06, 0.12],
  reach: [0, -1.35],
  both: 0,
  closed: 0.45,
  aim: 0,
  feet: [foot(0.14, 0.12, 0.2), foot(-0.13, -0.1, -0.35)],
  knees: [0.15, 0.2],
};

/** On his feet and shooting: side on, both hands to the gun. */
const STAND_OUT: CoverPose = {
  ...STAND,
  hips: [0, 0.9, -0.02],
  pelvis: [0.05, -0.25, 0],
  chest: [0.1, -0.12, 0],
  both: 1,
  closed: 0.8,
  aim: 1,
  feet: [foot(0.17, 0.2, 0.15), foot(-0.16, -0.2, -0.7)],
  knees: [0.2, 0.35],
};

/** Low, to go from one rock to the next unseen: the gun ahead of him. */
const CROUCH: CoverPose = {
  hips: [0, 0.6, -0.1],
  face: 0,
  pelvis: [0.45, 0, 0],
  chest: [0.72, 0, 0],
  head: [-0.55, 0, 0],
  gun: [-0.13, 0.2, 0.46],
  barrel: [0.1, -0.35],
  free: [0.2, 0.1, 0.4],
  reach: [-0.4, -0.3],
  both: 0.0,
  closed: 0.4,
  aim: 0,
  feet: [foot(0.14, 0.2, 0.1), foot(-0.14, -0.22, -0.2, 0.55, 0.15)],
  knees: [0.3, 0.35],
};

const CROUCH_OUT: CoverPose = {
  ...CROUCH,
  hips: [0, 0.52, -0.08],
  pelvis: [0.12, -0.2, 0],
  chest: [0.14, -0.1, 0],
  head: [0, 0, 0],
  both: 1,
  closed: 0.8,
  aim: 1,
  feet: [foot(0.17, 0.3, 0.1), foot(-0.15, -0.3, -0.25, 1.0, 0.16)],
  knees: [0.25, 0.3],
};

/** On one hip through the sand, a boot ahead, the other leg folded under him, the gun up. */
const SLIDE: CoverPose = {
  ...CROUCH_OUT,
  hips: [0, 0.2, -0.1],
  pelvis: [-0.5, -0.25, 0.12],
  chest: [-0.12, -0.05, 0],
  head: [0.5, 0.15, 0],
  gun: [-0.18, 0.3, 0.4],
  barrel: [0.05, -0.05],
  feet: [foot(0.16, 0.86, 0.1, -0.5, 0.16), foot(-0.2, 0.34, -0.9, 0.2, 0.12)],
  knees: [0.12, 0.8],
};

/** Flat against a wall, the gun up by his face, one boot set back against the stone. */
const WALL: CoverPose = {
  hips: [0, 0.91, -0.045],
  face: 0,
  pelvis: [-0.1, 0, 0],
  chest: [-0.03, 0, 0],
  head: [0.05, 0, 0],
  gun: [-0.13, 0.36, 0.24],
  barrel: [-0.1, 1.42],
  free: [0.04, 0.29, 0.25],
  reach: [-0.9, 0.7],
  both: 0.85,
  closed: 0.75,
  aim: 0,
  feet: [foot(0.13, 0.16, 0.3), foot(-0.12, -0.05, -0.25, 0.75, 0.19)],
  knees: [0.25, 0.3],
};

/** Round its edge, on his left as he stood (the gun is on that side once he has turned). */
const WALL_OUT: CoverPose = {
  ...WALL,
  hips: [0.3, 0.86, 0.02],
  face: Math.PI,
  pelvis: [0.05, 0.1, 0.12],
  chest: [0.1, 0.02, 0.3],
  head: [0, 0, -0.18],
  both: 1,
  closed: 0.8,
  aim: 1,
  feet: [foot(0.08, 0.1, Math.PI + 0.35), foot(0.5, 0.08, Math.PI - 0.45)],
  knees: [0.15, 0.35],
};

/** Sitting on the ground, his back against a low rock, one knee up, the gun by his chest. */
const LOW: CoverPose = {
  hips: [0, 0.13, -0.03],
  face: 0,
  pelvis: [-0.22, 0, 0],
  chest: [0.06, 0, 0],
  head: [0.24, 0, 0],
  gun: [-0.15, 0.33, 0.25],
  barrel: [0.25, 1.2],
  free: [0.23, 0.36, 0.42],
  reach: [-0.3, -0.75],
  both: 0,
  closed: 0.3,
  aim: 0,
  feet: [foot(0.15, 0.4, 0.15), foot(-0.2, 0.55, -0.5, -0.1, 0.115)],
  knees: [0.12, 0.75],
};

/** Up on bent legs, over the top. */
const LOW_OVER: CoverPose = {
  ...LOW,
  hips: [0, 0.72, 0.1],
  face: Math.PI,
  pelvis: [0.12, -0.15, 0],
  chest: [0.2, -0.08, 0],
  head: [0, 0, 0],
  both: 1,
  closed: 0.8,
  aim: 1,
  feet: [foot(-0.18, 0.0, Math.PI + 0.15), foot(0.2, 0.4, Math.PI - 0.5, 0.45, 0.13)],
  knees: [0.25, 0.35],
};

/** Round its side on one knee, low, on his left as he sat. */
const LOW_ROUND: CoverPose = {
  ...LOW_OVER,
  hips: [0.28, 0.46, 0.1],
  pelvis: [0.08, 0.1, 0.1],
  chest: [0.14, 0.02, 0.32],
  head: [0, 0, -0.2],
  feet: [foot(0.02, 0.38, Math.PI + 0.3, 1.0, 0.16), foot(0.52, 0.02, Math.PI - 0.3)],
  knees: [0.2, 0.3],
};

/** Switched off: down on both knees, his head on his chest, the gun on the ground. */
export const FALLEN: CoverPose = {
  hips: [0, 0.33, -0.1],
  face: 0,
  pelvis: [0.35, 0, 0.04],
  chest: [0.95, 0.12, 0.1],
  head: [0.55, 0, 0.12],
  gun: [-0.3, -0.12, 0.34],
  barrel: [0.3, -0.35],
  free: [0.28, -0.2, 0.3],
  reach: [0.1, -0.9],
  both: 0,
  closed: 0.3,
  aim: 0,
  feet: [foot(0.13, -0.36, 0.1, 1.45, 0.11), foot(-0.13, -0.36, -0.1, 1.45, 0.11)],
  knees: [0.2, 0.2],
};

/** His guard between two punches: side on, knees soft, both fists before his face, the gun in one. */
const GUARD: CoverPose = {
  ...STAND,
  hips: [0, 0.86, 0],
  pelvis: [0.08, -0.3, 0],
  chest: [0.16, -0.12, 0],
  head: [0.1, 0.3, 0],
  gun: [-0.17, 0.44, 0.24],
  barrel: [0.5, 0.75],
  free: [0.15, 0.5, 0.36],
  reach: [-0.35, 0.75],
  both: 0,
  closed: 1,
  aim: 0,
  feet: [foot(0.16, 0.28, 0.1), foot(-0.17, -0.24, -0.6, 0.3, 0.12)],
  knees: [0.2, 0.4],
};
/** The arm all the way out: his left straight, the fist with the gun straight, and the left wide round. */
const STRUCK: Record<PunchId, CoverPose> = {
  jab: {
    ...GUARD,
    hips: [0, 0.85, 0.1],
    pelvis: [0.1, -0.5, 0],
    chest: [0.18, -0.55, 0],
    head: [0.05, 0.85, 0],
    free: [0.02, 0.5, 0.74],
    reach: [0, 0.02],
  },
  cross: {
    ...GUARD,
    hips: [0, 0.83, 0.16],
    pelvis: [0.14, 0.45, 0],
    chest: [0.22, 0.75, 0],
    head: [0.04, -0.95, 0],
    gun: [0.0, 0.5, 0.74],
    barrel: [0.1, 0.25],
    free: [0.2, 0.42, 0.2],
    feet: [foot(0.17, 0.3, 0.2), foot(-0.16, -0.24, 0, 0.7, 0.16)],
  },
  hook: {
    ...GUARD,
    hips: [0.02, 0.8, 0.18],
    pelvis: [0.16, -0.85, 0.05],
    chest: [0.2, -0.95, 0.16],
    head: [0.02, 1.2, 0],
    free: [-0.16, 0.56, 0.58],
    reach: [-1.15, 0.05],
    feet: [foot(0.18, 0.24, -0.5, 0.5, 0.14), foot(-0.18, -0.22, -0.5)],
  },
};
/** Drawn back before it goes. */
const LOADED: Record<PunchId, Partial<CoverPose>> = {
  jab: { free: [0.2, 0.44, 0.22], chest: [0.14, 0.1, 0] },
  cross: { gun: [-0.28, 0.42, 0.06], chest: [0.12, -0.45, 0], pelvis: [0.08, -0.45, 0] },
  hook: { free: [0.52, 0.42, 0.16], chest: [0.16, 0.6, -0.05], pelvis: [0.1, 0.3, 0] },
};
/** A punch as far as it is out: below 0 he draws back, 0 is his guard, 1 it has landed. */
export function punchPose(id: PunchId, out: number): CoverPose {
  if (out <= 0) return mixPose(GUARD, { ...GUARD, ...LOADED[id] }, Math.min(1, -out / 0.35));
  return mixPose(GUARD, STRUCK[id], Math.min(1, out));
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const list = <T extends readonly number[]>(a: T, b: T, k: number) =>
  a.map((x, i) => lerp(x, b[i], k)) as unknown as T;

/** Between two ways to stand. */
export function mixPose(a: CoverPose, b: CoverPose, k: number): CoverPose {
  const step = (i: 0 | 1): FootPose => ({
    at: list(a.feet[i].at, b.feet[i].at, k),
    turn: lerp(a.feet[i].turn, b.feet[i].turn, k),
    tip: lerp(a.feet[i].tip, b.feet[i].tip, k),
  });
  return {
    hips: list(a.hips, b.hips, k),
    face: lerp(a.face, b.face, k),
    pelvis: list(a.pelvis, b.pelvis, k),
    chest: list(a.chest, b.chest, k),
    head: list(a.head, b.head, k),
    gun: list(a.gun, b.gun, k),
    barrel: list(a.barrel, b.barrel, k),
    free: list(a.free, b.free, k),
    reach: list(a.reach, b.reach, k),
    both: lerp(a.both, b.both, k),
    closed: lerp(a.closed, b.closed, k),
    aim: lerp(a.aim, b.aim, k),
    feet: [step(0), step(1)],
    knees: list(a.knees, b.knees, k),
  };
}

/**
 * The same lean round the other edge. The gun stays in his right hand, so this is no mirror of the
 * hands: only of where the body goes.
 */
function otherEdge(p: CoverPose): CoverPose {
  const [l, r] = p.feet;
  const flip = (f: FootPose): FootPose => ({
    ...f,
    at: [-f.at[0], f.at[1], f.at[2]],
    turn: -f.turn,
  });
  const back = ([a, b, c]: Three): Three => [a, -b, -c];
  return {
    ...p,
    hips: [-p.hips[0], p.hips[1], p.hips[2]],
    face: -p.face,
    pelvis: back(p.pelvis),
    chest: back(p.chest),
    head: back(p.head),
    feet: [flip(r), flip(l)],
    knees: [p.knees[1], p.knees[0]],
  };
}

/**
 * How he stands: hidden at `out` 0, shooting at 1. In between he goes up or round first and brings
 * the gun to bear last. `peek` (-1..1) is the edge he looks toward while he waits.
 */
export function coverPose(
  stance: CoverStance,
  side: CoverSide,
  out: number,
  peek: number = side,
): CoverPose {
  if (stance === 'stand') return mixPose(STAND, STAND_OUT, out);
  if (stance === 'slide') return mixPose({ ...SLIDE, both: 0.3, aim: 0.5 }, SLIDE, out);
  if (stance === 'crouch') return mixPose(CROUCH, CROUCH_OUT, out);
  const low = stance === 'low';
  const hidden = low ? LOW : WALL;
  const wait: CoverPose = {
    ...hidden,
    head: [hidden.head[0], peek * 0.95, hidden.head[2]],
    chest: [hidden.chest[0], peek * 0.12, hidden.chest[2]],
  };
  const lean = low ? (side === 0 ? LOW_OVER : LOW_ROUND) : WALL_OUT;
  // Over the top he turns by his gun hand, away from the rock.
  const shown = side < 0 ? otherEdge(lean) : lean;
  const p = mixPose(wait, shown, out);
  // Turning round he draws the gun in, and only then holds it out.
  const turning = Math.sin(Math.PI * Math.min(1, Math.max(0, out)));
  p.gun = [p.gun[0], p.gun[1], p.gun[2] - 0.05 * turning];
  p.aim = Math.max(0, out - 0.45) / 0.55;
  // Up before round: the hips clear the ground early.
  p.hips[1] = lerp(wait.hips[1], shown.hips[1], out ** 0.7);
  // His feet step round one after the other.
  p.feet.forEach((f, i) => {
    const k = Math.min(1, Math.max(0, out * 1.5 - (i === 0 ? 0 : 0.5)));
    const [a, b] = [wait.feet[i], shown.feet[i]];
    f.at = [
      lerp(a.at[0], b.at[0], k),
      lerp(a.at[1], b.at[1], k) + 0.09 * Math.sin(Math.PI * k),
      lerp(a.at[2], b.at[2], k) + 0.1 * Math.sin(Math.PI * k),
    ];
    f.turn = lerp(a.turn, b.turn, k);
    f.tip = lerp(a.tip, b.tip, k);
  });
  return p;
}
