/**
 * The seven who play in the music room (docs/specs/drive-music-room.md): blue aliens, two of a kind
 * facing each other across the pool and a red one at the far end. Their hands go where the sound is.
 */

import type * as THREE from 'three';
import { F } from '@/components/aliens/flesh';
import { ALIENS, type AlienName } from '@/components/aliens/looks';
import { bodyOf } from '@/components/mafia/miami';
import { M } from '@/components/mafia/skin';
import { type Reach, type TowerPose, TowerRobot } from '@/components/tower/robots';
import { V } from '@/components/tower/smith';
import { PARTS, type Sound } from '@/lib/art/alien-jam';
import { STANDS } from '@/lib/art/music-room';
import { BOWL } from './liquid';

interface Dress {
  who: AlienName;
  coat: string;
  shirt: string;
  legs: string;
}
/** In the order of PARTS. Each pair is alike: roots and veils, leaves, one eye, fins. */
export const BAND: readonly Dress[] = [
  { who: 'veil', coat: '#3a1f4e', shirt: '#e0a23c', legs: '#241433' },
  { who: 'quiff', coat: '#5a2350', shirt: '#e58a5c', legs: '#2a1836' },
  { who: 'smoke', coat: '#5a2350', shirt: '#e58a5c', legs: '#2a1836' },
  { who: 'ladle', coat: '#23406a', shirt: '#d676cd', legs: '#1b2444' },
  { who: 'trio', coat: '#23406a', shirt: '#d676cd', legs: '#1b2444' },
  { who: 'finring', coat: '#1f4f56', shirt: '#f3a868', legs: '#173238' },
  { who: 'whisk', coat: '#1f4f56', shirt: '#f3a868', legs: '#173238' },
];

export interface Playing {
  level: number;
  hit: number;
  /** How high the note is, 0 to 1. */
  high: number;
  /** Which hand strikes, for those who strike: 1 or -1. */
  hand: number;
}

/** How one of them stands while playing. `s` mirrors the pair. */
export function posePlaying(kind: Sound, t: number, p: Playing, s: 1 | -1): TowerPose {
  const { level: l, hit, high, hand } = p;
  const sway = Math.sin(t * 0.7) * 0.03;
  const breath = 0.012 * Math.sin(t * 1.4);
  const reach = (x: number, y: number, z: number, side: 1 | -1, grip: THREE.Vector3): Reach => ({
    at: V(x, y, z),
    pole: V(side, -0.8, -0.3),
    grip: grip.normalize(),
  });
  const feet: Reach[] = [
    { at: V(0.17, 0.05, -0.03), pole: V(0.25, 0, 1) },
    { at: V(-0.19, 0.05, 0.08), pole: V(-0.4, 0, 1) },
  ];
  const base = { hips: V(sway, 0.985 - 0.02 * l, 0), feet };
  if (kind === 'giant')
    // Bent back under the horn, the cheeks full, both hands on the pipe.
    return {
      ...base,
      turn: [0, s * sway, 0],
      chest: [-0.05 - 0.14 * l + breath, 0, s * 0.03 * Math.sin(t * 1.1)],
      head: [-0.02 - 0.05 * l, 0, 0],
      hands: [1, -1].map((h) =>
        reach(
          h * 0.07,
          1.46 - 0.1 * (h * s > 0 ? 1 : 0),
          0.44 + 0.07 * (h * s > 0 ? 1 : 0),
          h as 1 | -1,
          V(-h * 0.4, 0.7, 0.6),
        ),
      ),
    };
  if (kind === 'voice')
    // The arms open with the voice, and rise with the note.
    return {
      ...base,
      turn: [0, 0, 0],
      chest: [-0.03 - 0.16 * l + breath, 0, 0.05 * Math.sin(t * 0.9) * l],
      head: [0.02 - 0.3 * l - 0.14 * high * l, 0, 0.06 * Math.sin(t * 0.8)],
      hands: [1, -1].map((h) =>
        reach(
          h * (0.24 + 0.3 * l),
          1.08 + (0.2 + 0.42 * high) * l + breath * 2 + 0.03 * Math.sin(t * 1.7 + h),
          0.38 + 0.06 * l,
          h as 1 | -1,
          V(h * 0.25, 0.7, 0.7),
        ),
      ),
    };
  if (kind === 'water')
    // One hand after the other strikes a drop out of the air.
    return {
      ...base,
      turn: [0, 0.1 * hand * hit, 0],
      chest: [0.12 + breath + 0.06 * hit, 0.12 * hand * hit, 0],
      head: [0.1, 0.25 * (high - 0.5) * s, 0],
      hands: [1, -1].map((h) => {
        const k = h === hand ? hit : 0;
        return reach(
          h * 0.22 + (high - 0.5) * 0.3 * s * k,
          1.62 - 0.34 * k + 0.05 * Math.sin(t * 1.9 + h * 1.5),
          BOWL.z - 0.42 + 0.14 * k,
          h as 1 | -1,
          V(-h * 0.1, 0.1 - 0.7 * k, 1),
        );
      }),
    };
  // The one at the far end strokes two drops of liquid, and looks up at the tubes.
  const x = (high - 0.5) * 0.16 * l;
  return {
    ...base,
    turn: [0, 0.14 * (high - 0.5) * l, 0],
    chest: [0.07 + breath, 0, 0.05 * Math.sin(t * 0.6)],
    head: [-0.04 - 0.16 * l, 0.3 * (high - 0.5) * l, 0],
    hands: [1, -1].map((h) =>
      reach(
        h * 0.4 + x + 0.05 * Math.sin(t * 1.3 + h),
        1.4 - 0.05 * l + 0.03 * Math.cos(t * 1.3 + h) + 0.05 * hit,
        0.56,
        h as 1 | -1,
        V(0, -0.25, 1),
      ),
    ),
  };
}

export class Player {
  readonly robot: TowerRobot;
  private hand = 1;
  private before = 0;

  constructor(
    readonly nr: number,
    env: THREE.Texture | null,
    fine: number,
  ) {
    const { who, coat, shirt, legs } = BAND[nr];
    const body = bodyOf({
      alien: who,
      metal: { colour: ALIENS[who].face.skin, paint: F.skin },
      top: 'suit',
      suit: { colour: coat, paint: M.ribbon.paint },
      shirt: { colour: shirt, paint: M.shirt.paint },
      tee: true,
      trousers: { colour: legs, paint: M.linen.paint },
      shoes: { colour: '#d6cbb6', paint: M.shoe.paint },
    });
    this.robot = new TowerRobot(body, env, fine);
    const { group } = this.robot;
    group.scale.setScalar(1.04);
    group.position.set(STANDS[nr].at[0], 0, STANDS[nr].at[1]);
    group.rotation.y = STANDS[nr].yaw;
    this.update(0, { level: 0, hit: 0, high: 0.5 });
  }
  get group(): THREE.Group {
    return this.robot.group;
  }

  update(t: number, p: Omit<Playing, 'hand'>) {
    if (p.hit > this.before + 0.3) this.hand = -this.hand;
    this.before = p.hit;
    const { sound, side } = PARTS[this.nr];
    const own = t + Math.abs(STANDS[this.nr].deg) * 0.05;
    this.robot.pose(posePlaying(sound, own, { ...p, hand: this.hand }, side < 0 ? 1 : -1));
  }
}
