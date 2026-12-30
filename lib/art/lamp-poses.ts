/**
 * What your body does in the films of the Red Lamp Station (docs/specs/drive-story.md, "The toll
 * road"), as poses at their moments. Pure: no three.js.
 */

import { along, type BodyPose, pose } from './body-pose';

/** On one knee by the postman, a hand out to him. */
export const HELPS: BodyPose = pose({
  hips: [0.12, 0, 0],
  chest: [0.38, 0.08, 0],
  head: [0.24, 0, 0],
  legs: [
    [-1.5, 0.16, 1.42],
    [-0.1, -0.1, 1.72],
  ],
  arms: [
    [-0.75, 0.2, -1.05],
    [-1.02, -0.02, -0.42],
  ],
});
/** Still down, and he looks round over his shoulder. */
export const LOOKS_BACK: BodyPose = {
  ...HELPS,
  chest: [0.24, 0.5, 0.04],
  head: [-0.12, 0.85, 0],
};
/** On both knees, his arms pulled out and back by those who hold him, his chin up at the gun. */
export const HELD: BodyPose = pose({
  hips: [0.06, 0, 0],
  chest: [0.2, 0, 0],
  head: [-0.42, 0, 0],
  legs: [
    [-0.2, 0.2, 1.78],
    [-0.2, -0.2, 1.78],
  ],
  arms: [
    [0.42, 0.95, -0.35],
    [0.42, -0.95, -0.35],
  ],
});
/** One hand is free, down in the sand by his knee. */
const DIGS: BodyPose = {
  ...HELD,
  hips: [0.24, 0, -0.1],
  chest: [0.5, 0.42, -0.2],
  head: [-0.55, -0.3, 0],
  arms: [
    [0.5, 0.9, -0.4],
    [-0.1, -0.12, -0.12],
  ],
};
/** The Pulse: the palm out, all of him behind it. */
const THROWS: BodyPose = {
  ...HELD,
  hips: [-0.06, 0, 0.03],
  chest: [0.02, 0.62, 0],
  head: [-0.3, -0.5, 0],
  arms: [
    [0.7, 1.05, -0.5],
    [-1.78, -0.1, -0.04],
  ],
};
/** Wound up on one foot, his back half turned. */
const WINDS: BodyPose = pose({
  hips: [0.18, -1.0, 0],
  chest: [0.34, -0.55, 0],
  head: [-0.2, 1.1, 0],
  legs: [
    [-0.95, 0.12, 1.5],
    [-0.5, -0.1, 1.35],
  ],
  arms: [
    [-0.6, 0.5, -1.5],
    [-0.3, -0.7, -1.3],
  ],
});
/** In the air, turning, both knees up. */
const FLIES: BodyPose = pose({
  hips: [-0.1, 2.4, 0],
  up: 0.52,
  chest: [0.3, 0.3, 0],
  head: [0, 0.7, 0],
  legs: [
    [-1.0, 0.1, 1.7],
    [-1.35, -0.2, 1.9],
  ],
  arms: [
    [-0.8, 0.7, -1.4],
    [-0.5, -0.8, -1.2],
  ],
});
/** The heel: his leg as long as it goes, his body laid back from it. */
const KICKS: BodyPose = pose({
  hips: [-0.62, 5.7, 0.12],
  up: 0.6,
  chest: [0.2, -0.3, 0],
  head: [0.5, 0.35, 0],
  legs: [
    [-0.15, 0.12, 1.75],
    [-1.28, -0.1, 0.03],
  ],
  arms: [
    [0.5, 1.15, -0.5],
    [0.2, -1.0, -0.9],
  ],
});
/** Down again, low, a hand in the sand. */
const LANDS: BodyPose = pose({
  hips: [0.4, 6.28, 0],
  chest: [0.4, 0.2, 0],
  head: [-0.75, -0.1, 0],
  legs: [
    [-1.5, 0.35, 1.62],
    [-0.15, -0.35, 1.5],
  ],
  arms: [
    [-0.35, 0.3, -0.1],
    [0.5, -0.9, -0.6],
  ],
});
/** On his feet, his fists up. */
const READY: BodyPose = pose({
  hips: [0.06, 6.28, 0],
  chest: [0.12, 0.2, 0],
  head: [-0.05, -0.15, 0],
  legs: [
    [-0.45, 0.14, 0.55],
    [0.12, -0.14, 0.4],
  ],
  arms: [
    [-0.75, 0.2, -1.5],
    [-0.6, -0.25, -1.4],
  ],
});

/** The moments of the Pulse and of the kick, in the films' own seconds. */
export const PULSE = { dig: 0.9, throw: 1.45, blind: 1.75 };
export const KICK = { wind: 0.6, fly: 1.15, hit: 1.65, land: 2.5, up: 3.5 };

export const pulsePose = (t: number): BodyPose =>
  along(
    [
      [0, HELD],
      [PULSE.dig, DIGS],
      [1.15, DIGS],
      [PULSE.throw, THROWS],
      [3.6, { ...THROWS, chest: [0.06, 0.55, 0] }],
    ],
    t,
  );
export const kickPose = (t: number): BodyPose =>
  along(
    [
      [0, THROWS],
      [KICK.wind, WINDS],
      [KICK.fly, FLIES],
      [KICK.hit, KICKS],
      [KICK.hit + 0.2, KICKS],
      [KICK.land, LANDS],
      [KICK.up, READY],
    ],
    t,
  );
/** Your eyes go left, then right, and he does not move: something is not right. */
export const lookYaw = (t: number) => {
  const turn = (a: number, b: number) => {
    const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  return 0.75 * turn(2.4, 3.1) - 1.5 * turn(5.9, 6.8) + 0.75 * turn(8.8, 9.6);
};
