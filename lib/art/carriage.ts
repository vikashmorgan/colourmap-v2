/**
 * How a body carries itself over its feet (docs/specs/drive-mothership.md, "Feet on the ground").
 * Asked 2026-12-26: "For the rebel's walk, the body looks very rigid. It can have a bit more
 * contrapposto style, you know, not too much, but a little bit more. More natural feeling of movement."
 *
 * The hips go over the leg that stands and rise on its side; the shoulders tilt and turn the other
 * way, a little late; the arms hang and swing after them; the head stays calm. Standing still, the
 * weight rests on one leg and the other is loose.
 *
 * Running (asked 2026-12-27: "sprinting … with his arms moving properly, like back and forth. And his
 * head a bit forwards"), the elbows close and the arms drive from the shoulder, the body leans into
 * it and the head goes ahead of it, more the faster he is. Numbers only: components/space/walker.ts wears it.
 */

import { mix } from './lizard';

/** What is somebody's own in it. 1 is the common measure of each. */
export interface Manner {
  /** The whole of it: 0 is stiff. */
  sway: number;
  /** How far the arms swing. */
  arms: number;
  /** How far the body leans forward as it walks. */
  lean: number;
  /** Seconds by which they are apart from the others, in shifting their weight and looking round. */
  late: number;
}
export const MANNER: Manner = { sway: 1, arms: 1, lean: 1, late: 0 };

/** Turns about x (forward), y (to the left) and z (the left side up), in radians. */
type Turn = [number, number, number];

export interface Carriage {
  /** How far the hips go to the left (m, for a leg of 1 m), and their turn. */
  shift: number;
  hips: Turn;
  /** The chest on the hips, and the head on the chest. */
  chest: Turn;
  head: Turn;
  /** Left, then right: the upper arm's swing and how far it hangs out, and the elbow's bend. */
  arms: { swing: number; out: number; elbow: number }[];
}

/** The middle of the left foot's time on the ground, on the beat of footfall.ts. */
const LEFT = 0.2;

/**
 * `beat` and `pace` are footfall.ts's; `on` is the leg that has the weight while they stand: 1 the
 * left, −1 the right, 0 both.
 */
export function carriage(
  beat: number,
  pace: number,
  t: number,
  on: number,
  own: Partial<Manner> = {},
  /** How much of it is a quick walk, a run, a sprint (footfall.ts). */
  { brisk = 0, run = 0, sprint = 0 }: { brisk?: number; run?: number; sprint?: number } = {},
): Carriage {
  const { sway, arms, lean, late } = { ...MANNER, ...own };
  const still = 1 - pace;
  const s = t + late;
  const breath = Math.sin(s * 1.5);

  const over = Math.cos(beat - LEFT);
  // The hip on the side of the leg in front goes with it.
  const turn = Math.sin(beat);
  const shift = sway * mix(0.065 * on, 0.03 * over * (1 - 0.5 * run), pace);
  const hips: Turn = [
    0.02 * pace + 0.04 * brisk + 0.04 * run + 0.12 * sprint,
    sway * mix(0.09 * on, (0.13 + 0.06 * run) * turn, pace),
    sway * mix(0.11 * on, 0.06 * over * (1 - 0.4 * run), pace),
  ];
  // The shoulders answer a little late, as they stand in the world.
  const tilt = sway * mix(-0.065 * on, -0.042 * Math.cos(beat - LEFT - 0.35), pace);
  const twist =
    sway * mix(-0.07 * on, -(0.15 + 0.07 * run + 0.06 * sprint) * Math.sin(beat - 0.3), pace);
  const bow =
    lean * (0.05 * pace + 0.07 * brisk + 0.08 * run + 0.3 * sprint) +
    0.018 * sway * pace * Math.cos(2 * (beat - LEFT) - 0.6) +
    0.012 * breath;
  const chest: Turn = [bow - hips[0], twist - hips[1], tilt - hips[2]];
  // The head keeps to the way it goes; standing, it looks round now and then.
  const look = still * (0.16 * Math.sin(s * 0.37) + 0.08 * Math.sin(s * 0.83 + 1));
  // It looks where he goes, but leads: in a sprint it no longer comes all the way back up.
  const head: Turn = [
    -(0.6 + 0.04 * sprint) * bow,
    look - 0.85 * twist,
    -0.8 * tilt + still * 0.03 * on,
  ];

  return {
    shift,
    hips,
    chest,
    head,
    arms: [1, -1].map((side) => {
      // Each arm goes against its own leg, after the shoulder; the forearm follows later still.
      const back = -side * Math.sin(beat - 0.35);
      const fore = Math.max(0, side * Math.sin(beat - 0.75));
      const free = 0.5 - 0.5 * side * on;
      // Behind him the elbow opens a little, in front it closes and the fist comes up.
      const drive = -1.42 - 0.32 * -back * (1 - 0.2 * sprint);
      const walked = -0.22 - pace * arms * (0.12 + 0.42 * fore) - still * 0.14 * free * sway;
      return {
        swing:
          pace * arms * ((0.4 + 0.18 * run + 0.4 * sprint) * back - 0.05 + 0.1 * run) +
          still * (0.03 * breath - 0.07 * free * sway),
        // They hang straight down, whatever the shoulders do.
        out: side * 0.1 - 0.7 * tilt + still * side * 0.03 * free,
        elbow: mix(walked, drive, run),
      };
    }),
  };
}
