/**
 * How the Miami crew stands about (docs/specs/drive-miami-crew.md): easy, sure of themselves, never
 * quite still. Every act is a pose that breathes with `t` (s), on the Mafia's bones.
 */

import type * as THREE from 'three';
import type { P3 } from '@/components/dali/solids';
import { danceTower } from '@/components/tower/dancing';
import type { Reach, TowerPose, TowerRobot } from '@/components/tower/robots';
import { V } from '@/components/tower/smith';
import { alienDance } from '@/lib/art/alien-dance';
import { type CrewMan, crewRobot, isBroad } from './miami';

export const ACTS = ['cool', 'drink', 'shades', 'dance', 'groove', 'talk', 'show', 'lean'] as const;
export type Act = (typeof ACTS)[number];
/** What one of them does at a party: an act, or the slow dances of the aliens. */
export type Deed = Act | 'flow';
/** Beats a second of the dance: a slow soul song, or whatever plays there. */
export const BEAT = 1.6;

const reach = (at: P3, pole: P3, grip?: P3, up?: P3): Reach => ({
  at: V(...at),
  pole: V(...pole),
  ...(grip && { grip: V(...grip).normalize() }),
  ...(up && { up: V(...up).normalize() }),
});

/** One of them doing something; `look` is how far round to his left he turns his head. */
export function crewPose(who: CrewMan, act: Act, t = 0, look = 0): TowerPose {
  const big = isBroad(who);
  /** How high his hips are, how far his feet and elbows are apart, and how far his belly comes out. */
  const [H, W, B] = big ? [0.865, 0.25, 0.13] : [0.985, 0.17, 0];
  const breath = 0.012 * Math.sin(t * 1.4);
  const sway = Math.sin(t * 0.55);
  const y = H + 0.02;
  const foot = (s: 1 | -1, x = W, z = 0, out = 0.34) => reach([s * x, 0.05, z], [s * out, 0, 1]);
  const easy = (s: 1 | -1): Reach =>
    reach([s * (W + (big ? 0.32 : 0.17)), y - 0.1, 0.08], [s * 0.5, 0, -1]);
  /** Fingers hooked in his belt, the elbow out. */
  const belt = (s: 1 | -1): Reach =>
    reach(
      [s * (big ? 0.33 : 0.215), y + 0.1, 0.13 + B],
      [s, 0.1, -0.55],
      [-s * 0.75, -0.5, 0.35],
      [0.1 * s, 0.6, 0.6],
    );
  /** A glass at his chest, upright whatever the arm does. */
  const glass = (high = 0): Reach =>
    reach(
      [-(big ? 0.3 : 0.2), y + 0.27 + high + breath, 0.3 + B - high * 0.5],
      [-1, -0.55, -0.2],
      [0.45, 0.05, 0.9],
      [0, 1, 0],
    );
  const pose: TowerPose = {
    hips: V(0.035 + 0.008 * sway, H, 0),
    turn: [0, 0.12, 0.035],
    chest: [-0.04 + breath, -0.05, -0.06],
    head: [0.02, look, 0.03 + 0.02 * sway],
    hands: [easy(1), easy(-1)],
    feet: [foot(1, W * 0.85, -0.03, 0.2), foot(-1, W * 1.25, 0.1, 0.5)],
  };

  switch (act) {
    case 'cool':
      pose.hands = [belt(1), easy(-1)];
      break;
    case 'drink': {
      // Now and then he drinks.
      const sip = Math.max(0, Math.sin(t * 0.5 - 0.6) - 0.72) / 0.28;
      const k = sip * sip * (3 - 2 * sip);
      pose.hands = [belt(1), glass(0.2 * k)];
      pose.head = [0.02 - 0.12 * k, look * (1 - k), 0.03];
      break;
    }
    case 'shades': {
      // Two fingers to the rim of his glasses.
      const eye = H + (big ? 0.96 : 0.9);
      pose.hands = [
        reach(
          [big ? 0.34 : 0.265, eye - 0.085 + breath, big ? 0.28 : 0.13],
          [1, -0.6, 0.3],
          [-0.5, 0.62, -0.2],
          [0, 0.3, -1],
        ),
        belt(-1),
      ];
      pose.head = [0.12, look * 0.5, 0.05];
      break;
    }
    case 'dance': {
      // Down on every beat, the hips from side to side, one arm up to the light.
      const b = t * Math.PI * BEAT;
      const side = Math.sin(b);
      const dip = 0.035 * Math.abs(Math.cos(b));
      const lift = 0.5 + 0.5 * Math.sin(b / 4);
      pose.hips = V(0.07 * side, H - 0.035 - dip, 0);
      pose.turn = [0, 0.3 * Math.sin(b / 2), -0.09 * side];
      pose.chest = [0.02, -0.18 * Math.sin(b / 2), 0.15 * side];
      pose.head = [0.08 * Math.cos(b * 2), look - 0.12 * side, -0.1 * side];
      const up = (s: 1 | -1, k: number): Reach =>
        reach(
          [
            s * (W + 0.2 + 0.16 * k + (big ? 0.16 : 0)),
            y + 0.18 + 0.72 * k + 0.05 * Math.cos(b * 2),
            0.3 + B * 0.6 - 0.12 * k,
          ],
          [s, -0.7, -0.35],
          [s * 0.25 - 0.1 * s, 0.35 + k, 0.7],
        );
      pose.hands = [up(1, lift), up(-1, 1 - lift)];
      const heel = 0.05 * Math.max(0, side);
      const other = 0.05 * Math.max(0, -side);
      pose.feet = [
        reach([W * 1.2, 0.05 + other, 0.06], [0.45, 0, 1]),
        reach([-W * 1.2, 0.05 + heel, -0.03], [-0.45, 0, 1]),
      ];
      break;
    }
    case 'groove': {
      // Only a shoulder and a knee, the glass held level.
      const b = t * Math.PI * BEAT;
      pose.hips = V(0.035 * Math.sin(b), H - 0.018 - 0.014 * Math.cos(b * 2), 0);
      pose.chest = [-0.03, 0.08 * Math.sin(b), 0.07 * Math.sin(b)];
      pose.head = [0.07 * Math.cos(b * 2), look, -0.05 * Math.sin(b)];
      pose.hands = [
        reach(
          [W + (big ? 0.3 : 0.22), y + 0.12 + 0.04 * Math.sin(b * 2), 0.24 + B],
          [1, -0.4, -0.5],
        ),
        glass(0.02 * Math.sin(b)),
      ];
      break;
    }
    case 'talk': {
      const a = Math.sin(t * 1.9) * Math.sin(t * 0.7 + 0.4);
      pose.hands = [
        reach(
          [W + 0.12 + 0.07 * a, y + 0.24 + 0.07 * a, 0.34 + B],
          [1, -0.7, -0.4],
          [0.3, 0.45, 0.8],
          [0.8, 0.2, -0.4],
        ),
        belt(-1),
      ];
      pose.head = [0.03 + 0.05 * a, look, 0.04];
      break;
    }
    case 'show':
      // Arms wide open: all of this.
      pose.hands = ([1, -1] as const).map((s) =>
        reach(
          [s * (big ? 0.78 : 0.62), y + 0.34 + 0.04 * Math.sin(t + s), 0.24],
          [s * 0.3, -1, -0.5],
          [s * 0.75, 0.2, 0.5],
          [-s * 0.2, 0, -1],
        ),
      );
      pose.chest = [-0.1 + breath, 0, 0];
      pose.head = [-0.1, look, 0.05];
      break;
    case 'lean':
      // Both forearms on a rail 1.13 m high, half a metre ahead of him.
      pose.hips = V(0.03, H - 0.02, -0.08);
      pose.turn = [0.12, 0, 0.02];
      pose.chest = [0.3 + breath, 0, 0];
      pose.head = [-0.36, look, 0.03];
      pose.hands = ([1, -1] as const).map((s) =>
        reach(
          [s * 0.12 + 0.006 * sway, 1.16, 0.62 + breath * 0.5],
          [s, -0.35, -0.1],
          [-s * 0.6, -0.1, 0.8],
        ),
      );
      pose.feet = [foot(1, W * 0.8, 0.05), foot(-1, W, -0.2)];
      break;
  }
  return pose;
}

/** Those who have a glass in the hand while they do it. */
const HOLDS: ReadonlySet<Deed> = new Set(['drink', 'groove']);

/** One of them at a party. He looks about, and turns his head to you when you come near. */
export class CrewGuest {
  readonly robot: TowerRobot;
  private look = 0;

  constructor(
    readonly who: CrewMan,
    readonly act: Deed,
    env: THREE.Texture | null = null,
    fine = 1,
    /** So that no two do the same at once (s). */
    private readonly shift = 0,
  ) {
    this.robot = crewRobot(who, env, fine, HOLDS.has(act));
    this.update(0);
  }

  get group(): THREE.Group {
    return this.robot.group;
  }

  /** `you`: how far round to his left you are, or null when you are far off. */
  update(t: number, you: number | null = null, dt = 0) {
    const s = t + this.shift;
    const about = 0.45 * Math.sin(s * 0.31) * Math.sin(s * 0.13 + 1);
    const want = you === null ? about : Math.max(-1, Math.min(1, you));
    this.look += (want - this.look) * Math.min(1, dt * 3);
    if (this.act === 'flow') danceTower(this.robot, alienDance(s, this.shift * 11), this.look);
    else this.robot.pose(crewPose(this.who, this.act, s, this.look));
  }

  dispose() {
    this.robot.dispose();
  }
}
