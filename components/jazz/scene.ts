/**
 * The jazz cellar, to walk in (docs/specs/drive-jazz-bars.md): the scene of components/JazzCellar.tsx.
 * How you walk and look is bar-scene.ts; where you can go is lib/art/jazz-cellar.ts.
 */

import type * as THREE from 'three';
import { crewTall } from '@/components/mafia/miami';
import { CrewGuest } from '@/components/mafia/miami-moves';
import { later } from '@/components/space/slices';
import { TUNE } from '@/lib/art/cellar-band';
import {
  atStair,
  backFrom,
  COMES_IN,
  CREW,
  closedAt,
  REACH,
  ROOM,
  SIZE,
  STAGE,
  shotAt,
  solids,
  underRoof,
} from '@/lib/art/jazz-cellar';
import { type BarPlace, BarScene, type BarSceneOpts } from './bar-scene';
import { type Bar, cellar } from './cellar';
import { CellarBand } from './cellar-band';
import { cellarFolk } from './cellar-folk';
import type { Company } from './folk';

export interface CellarStatus {
  /** You have stopped to listen, and see the band as in a film. */
  listening: boolean;
  /** You stand at the foot of the stair. */
  stair: boolean;
}

const CELLAR: BarPlace = {
  size: SIZE,
  reach: REACH,
  closedAt,
  solids,
  comesIn: COMES_IN,
  // The whole room from under the crown.
  opening: { at: [1.6, 3.5, 8.9], look: [-0.2, 1.5, -9] },
  keep: { half: ROOM.half - 0.4, from: ROOM.from + 0.5, to: ROOM.to - 0.35 },
  backFrom,
  underRoof,
  shotAt,
  eye: [0, 1.7, 0.5],
  far: 90,
  exposure: 1.25,
  dark: '#050302',
};

export class CellarScene extends BarScene<CellarStatus> {
  private bar: Bar | null = null;
  private folk: Company | null = null;
  private band: CellarBand | null = null;
  private crew: CrewGuest[] = [];

  constructor(canvas: HTMLCanvasElement, opts: BarSceneOpts = {}) {
    super(canvas, CELLAR, opts);
  }

  protected build(inside: THREE.Group) {
    const few = this.phone ? 'few' : 'most';
    later(() => {
      this.bar = cellar({ fine: !this.phone, size: SIZE, lamps: few });
      this.bar.dress(this.env);
      this.scene.add(this.bar.group);
    });
    later(() => {
      this.folk = cellarFolk(this.env, false, few);
      inside.add(this.folk.group);
    });
    CREW.slice(0, this.phone ? 2 : CREW.length).forEach(({ who, act, x, z, yaw }, i) => {
      later(() => {
        const man = new CrewGuest(who, act, this.env, this.phone ? 0.3 : 0.4, i * 5.3);
        man.group.position.set(x, 0, z);
        man.group.rotation.y = yaw;
        man.group.scale.setScalar(crewTall(who));
        inside.add(man.group);
        this.crew.push(man);
      });
    });
    later(() => {
      this.band = new CellarBand(this.env, this.phone ? 0.4 : 0.55);
      inside.add(this.band.group);
    });
  }

  protected people() {
    return [this.folk?.group, this.band?.group, ...this.crew.map((c) => c.group)];
  }
  protected seats() {
    return [...(this.folk?.seats ?? []), ...this.crew.map((c) => c.group)];
  }
  /** Never: the band's gestures count on through every time the tune comes round. */
  protected loop() {
    return Number.POSITIVE_INFINITY;
  }
  protected perform(tune: number) {
    this.bar?.update(tune);
    this.folk?.update(tune, TUNE.beat);
    this.band?.update(tune);
    for (const c of this.crew) c.update(tune);
  }
  protected near() {
    const [x, z] = this.walker.pos;
    const far = Math.hypot(x, z - STAGE.z * SIZE) / SIZE - STAGE.r;
    return Math.min(1, Math.max(0, 1 - far / (ROOM.to - ROOM.from)));
  }

  now(): CellarStatus {
    const listening = this.listens !== null;
    return { listening, stair: !listening && atStair(this.walker.pos) };
  }
}
