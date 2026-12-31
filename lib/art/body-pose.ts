/**
 * A whole body told as angles, for the films of the story (docs/specs/drive-story.md, "The toll road"):
 * on one knee, held on both, throwing sand, kicking. Pure; components/mothership/rebel-pose.ts lays it
 * on the bones.
 *
 * Radians. Forward is under 0 for a thigh and an upper arm, as three.js turns them; a knee bends over 0,
 * an elbow under 0. Left limbs first, and + is to his left.
 */

export type Turn3 = [pitch: number, yaw: number, roll: number];
export type Limb3 = [fore: number, out: number, joint: number];
export interface BodyPose {
  /** All of him about his hips; the yaw comes on top of the way he faces. */
  hips: Turn3;
  /** How far he is off the ground (m, before he is scaled). */
  up: number;
  chest: Turn3;
  head: Turn3;
  legs: [Limb3, Limb3];
  arms: [Limb3, Limb3];
}
/** What a pose leaves out is as he stands. */
export type Some = Partial<BodyPose>;

export const STANDS: BodyPose = {
  hips: [0, 0, 0],
  up: 0,
  chest: [0.02, 0, 0],
  head: [0, 0, 0],
  legs: [
    [-0.05, 0.05, 0.1],
    [-0.05, -0.05, 0.1],
  ],
  arms: [
    [0.02, 0.12, -0.22],
    [0.02, -0.12, -0.22],
  ],
};
export const pose = (p: Some): BodyPose => ({ ...STANDS, ...p });

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const three = <T extends [number, number, number]>(a: T, b: T, k: number) =>
  a.map((v, i) => mix(v, b[i], k)) as T;
export function between(a: BodyPose, b: BodyPose, k: number): BodyPose {
  return {
    hips: three(a.hips, b.hips, k),
    up: mix(a.up, b.up, k),
    chest: three(a.chest, b.chest, k),
    head: three(a.head, b.head, k),
    legs: [three(a.legs[0], b.legs[0], k), three(a.legs[1], b.legs[1], k)],
    arms: [three(a.arms[0], b.arms[0], k), three(a.arms[1], b.arms[1], k)],
  };
}
const ease = (u: number) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};
/** Through poses, each at its moment (s). */
export function along(line: readonly (readonly [at: number, pose: BodyPose])[], t: number) {
  const last = line.length - 1;
  if (t <= line[0][0]) return line[0][1];
  if (t >= line[last][0]) return line[last][1];
  let i = 0;
  while (t > line[i + 1][0]) i++;
  const [[a, p], [b, q]] = [line[i], line[i + 1]];
  return between(p, q, ease((t - a) / (b - a)));
}

/** Behind and before the ankle, how far a boot reaches (m). */
const HEEL = 0.09;
const TOE = 0.2;
/**
 * How far a foot is tipped against the ground, over 0 with the toes down, `shin` being how far the leg
 * above it is: flat if the ankle can, and lying on its toes behind who kneels.
 */
export const footPitch = (shin: number) =>
  shin + (shin > 1 ? 0.75 : Math.max(-0.5, Math.min(0.75, -shin)));

/**
 * How high the hips' middle is so that the lowest of his knees and feet is on the ground: `long` his
 * thigh and shin, `joint` how far under that middle his legs begin, `sole` from ankle to floor, `knee`
 * how thick a knee is.
 */
export function hipsOver(
  p: BodyPose,
  long: readonly [number, number],
  { joint, sole, knee }: { joint: number; sole: number; knee: number },
): number {
  let deep = 0;
  for (const [fore, out, bend] of p.legs) {
    const thigh = p.hips[0] + fore;
    const at = long[0] * Math.cos(thigh) * Math.cos(out);
    // A leg out to the side takes its shin with it: what the knee bends stays in the thigh's own plane.
    const shin =
      Math.cos(out) * Math.cos(bend) * Math.cos(thigh) - Math.sin(bend) * Math.sin(thigh);
    const tip = footPitch(thigh + bend);
    // A foot that hangs back over the sand lies on its toes, not on its sole.
    const foot =
      thigh + bend > 1
        ? sole * 0.6
        : sole * Math.cos(tip) + (tip < 0 ? HEEL : TOE) * Math.abs(Math.sin(tip));
    deep = Math.max(deep, at + knee, at + long[1] * shin + foot);
  }
  return deep + joint * Math.cos(p.hips[0]) + p.up;
}
