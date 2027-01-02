/**
 * The six who work in the Sky Maps lab (docs/specs/drive-sky-lab.md): blue aliens in pale linen coats
 * over the colour of their own bench. What floats over the bench goes where their hand sends it.
 */

import * as THREE from 'three';
import { F } from '@/components/aliens/flesh';
import { ALIENS, type AlienName } from '@/components/aliens/looks';
import { bodyOf } from '@/components/mafia/miami';
import { M } from '@/components/mafia/skin';
import { type Reach, type TowerPose, TowerRobot } from '@/components/tower/robots';
import { V } from '@/components/tower/smith';
import { BENCHES, type BenchId } from '@/lib/art/sky-lab';
import { sweep } from '@/lib/art/sky-lab-shapes';

const dyed = (coat: { paint: number }, colour: string) => ({ colour, paint: coat.paint });

/** An alien, and the colours under their coat. */
export interface Dress {
  who: AlienName;
  shirt: string;
  legs: string;
}
/** Who works where. */
export const WORKERS: Record<BenchId, Dress> = {
  cards: { who: 'whisk', shirt: '#d9707a', legs: '#4a3a6e' },
  boxes: { who: 'trio', shirt: '#e0a23c', legs: '#2f5d66' },
  building: { who: 'brine', shirt: '#2f9c9a', legs: '#6b3a2a' },
  shapes: { who: 'ladle', shirt: '#cf5f45', legs: '#38407a' },
  light: { who: 'finring', shirt: '#7a5cc8', legs: '#5a4a2c' },
  bodies: { who: 'pine', shirt: '#c98a2c', legs: '#6a2f52' },
};

/** At work: one hand sends it round, the other holds it up from below. `look` turns the head to you. */
export function workPose(t: number, look: number, both: boolean): TowerPose {
  const { hand, high } = sweep(t);
  const breath = 0.012 * Math.sin(t * 1.4);
  const reach = (x: number, y: number, z: number, side: 1 | -1, grip: THREE.Vector3): Reach => ({
    at: V(x, y, z),
    pole: V(side, -0.8, -0.3),
    grip: grip.normalize(),
  });
  // Now and then both hands open what floats, like a book.
  const open = both ? 0.5 + 0.5 * Math.sin(t * 0.7) : 0;
  const wide = both ? 0.2 + 0.3 * open : 0.2 + 0.26 * hand;
  return {
    hips: V(0.03 * hand, 0.985, 0),
    turn: [0, 0.1 * hand, 0],
    chest: [0.05 + breath, 0.14 * hand, 0],
    head: [-0.06, look, 0.03 * Math.sin(t * 0.5)],
    hands: [
      reach(wide, 1.34 + 0.12 * (both ? open : high), 0.42 - 0.1 * high, 1, V(-0.1, 0.5, 0.85)),
      reach(
        both ? -wide : -0.22,
        (both ? 1.34 + 0.12 * open : 1.16) + breath,
        0.4,
        -1,
        V(0.1, 0.5, 0.85),
      ),
    ],
    feet: [
      { at: V(0.15, 0.05, -0.04), pole: V(0.25, 0, 1) },
      { at: V(-0.19, 0.05, 0.1), pole: V(-0.4, 0, 1) },
    ],
  };
}

export class Worker {
  readonly robot: TowerRobot;
  private look = 0;

  constructor(
    private readonly nr: number,
    env: THREE.Texture | null,
    fine: number,
    { who, shirt, legs }: Dress = WORKERS[BENCHES[nr].id],
  ) {
    const body = bodyOf({
      alien: who,
      metal: { colour: ALIENS[who].face.skin, paint: F.skin },
      top: 'suit',
      suit: dyed(M.linen, '#d8cbb0'),
      shirt: dyed(M.shirt, shirt),
      tee: true,
      trousers: dyed(M.linen, legs),
      shoes: dyed(M.shoe, '#d6cbb6'),
    });
    this.robot = new TowerRobot(body, env, fine);
    this.robot.group.scale.setScalar(1.04);
    this.update(0, 0, null);
  }

  get group(): THREE.Group {
    return this.robot.group;
  }

  /** `you`: how far round to their left you are, or null when you are far off. */
  update(t: number, dt: number, you: number | null) {
    const want =
      you === null ? 0.3 * Math.sin(t * 0.21 + this.nr) : THREE.MathUtils.clamp(you, -1, 1);
    this.look += (want - this.look) * Math.min(1, dt * 3);
    this.robot.pose(workPose(t, this.look, this.nr % 2 === 1));
  }
}
