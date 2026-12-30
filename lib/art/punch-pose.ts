/**
 * Your punches as whole-body poses (docs/specs/drive-combat.md, "Your fists") for the figures of the
 * ride and the story, as angles (body-pose.ts). The climb has its own (cover-poses.ts). Pure.
 */

import { type BodyPose, between, pose } from './body-pose';
import { armOut, type Fists, PUNCHES, type Punch } from './combat';

/** Fists up, side on, weight on the front foot. */
const GUARD = pose({
  hips: [0.1, -0.35, 0],
  chest: [0.16, -0.12, 0],
  head: [0, 0.4, 0],
  legs: [
    [-0.42, 0.1, 0.5],
    [0.22, -0.12, 0.42],
  ],
  arms: [
    [-0.95, 0.05, -1.75],
    [-0.75, -0.12, -1.95],
  ],
});
const STRUCK: Record<Punch['id'], BodyPose> = {
  jab: pose({
    ...GUARD,
    hips: [0.16, -0.5, 0],
    chest: [0.2, -0.45, 0],
    head: [0, 0.85, 0],
    arms: [
      [-1.62, 0.12, -0.05],
      [-0.75, -0.15, -2],
    ],
  }),
  cross: pose({
    ...GUARD,
    hips: [0.2, 0.42, 0],
    chest: [0.24, 0.62, 0],
    head: [0, -0.9, 0],
    legs: [
      [-0.55, 0.08, 0.6],
      [0.42, -0.1, 0.3],
    ],
    arms: [
      [-0.7, 0.1, -1.95],
      [-1.66, -0.1, -0.06],
    ],
  }),
  hook: pose({
    ...GUARD,
    hips: [0.16, -0.95, 0.06],
    chest: [0.22, -0.85, 0.16],
    head: [0, 1.3, 0],
    legs: [
      [-0.6, 0.14, 0.7],
      [0.35, -0.16, 0.4],
    ],
    arms: [
      [-1.55, 0.55, -1.25],
      [-0.7, -0.2, -2],
    ],
  }),
};
const LOADED: Record<Punch['id'], BodyPose> = {
  jab: pose({ ...GUARD, chest: [0.14, 0.15, 0] }),
  cross: pose({ ...GUARD, chest: [0.12, -0.55, 0], hips: [0.08, -0.55, 0] }),
  hook: pose({
    ...GUARD,
    hips: [0.12, 0.2, 0],
    chest: [0.18, 0.6, -0.08],
    head: [0, -0.6, 0],
    arms: [
      [-0.8, 0.7, -1.5],
      [-0.75, -0.12, -1.95],
    ],
  }),
};

/** How he stands with that punch so far out: under 0 he draws back, 0 is his guard, 1 it lands. */
export const punchBody = (id: Punch['id'], out: number): BodyPose =>
  out <= 0
    ? between(GUARD, LOADED[id], Math.min(1, -out / 0.35))
    : between(GUARD, STRUCK[id], Math.min(1, out));

/** Down on the seat of his trousers, a boot ahead and one knee up: the slide (roll.ts). */
export const SLIDE_BODY = pose({
  hips: [-0.55, 0.12, 0.06],
  chest: [-0.06, 0, 0],
  head: [0.5, -0.1, 0],
  legs: [
    [-0.85, 0.1, 0.06],
    [-1.78, -0.14, 1.8],
  ],
  arms: [
    [-0.6, 0.35, -0.7],
    [-1, -0.1, -0.2],
  ],
});
/** How far that leans his arms back with him (radians). */
export const LEANS = -(SLIDE_BODY.hips[0] + SLIDE_BODY.chest[0]);

/** The body for the fists as they are now, or null with none up. */
export function fistsBody(f: Fists): BodyPose | null {
  const p = PUNCHES[f.n];
  if (p) return punchBody(p.id, armOut(p, f.t));
  return f.keeps > 0.2 ? GUARD : null;
}
