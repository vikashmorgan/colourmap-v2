/**
 * The fortune teller out in the Rebel town (docs/specs/drive-towns.md, "The fortune teller";
 * lib/art/fortune.ts says where her tent stands and what she says). Come up to her table and she looks
 * at you; sit down and she reads your future in the glass.
 */

import * as THREE from 'three';
import { buildTeller, type TellerView } from '@/components/teller/teller';
import {
  beforeHer,
  FORTUNES,
  fromTellerTent,
  GLASS,
  inTellerTent,
  type Moment,
  nextFortune,
  reading,
  SEAT_Z,
  TELLER,
  tellerPosts,
} from '@/lib/art/fortune';
import type { TownMap } from '@/lib/art/town-walk';

/** How near you have to be for her to be there at all, and to look up (m). */
const DRAWN = { phone: 38, most: 60 };
const SEES = 8;
/** Your eyes, standing before her and sitting (m over the ground). */
const EYES = 2.9;
/** From your cushion: over the glass, up at her. It creeps in while she reads. */
const SEAT = { y: 2.52, far: 2.15, creep: 0.35, look: 1.76 };
/** On a wide screen, and on a tall one. */
const LENS = { wide: 25, tall: 40 };

export interface Shot {
  at: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  /** How far the picture is hers: 0 is still your own. */
  part: number;
}

export class TellerOut {
  private view: TellerView | null = null;
  private her: THREE.Object3D | null = null;
  private floor = 0;
  private near = false;
  private told: number[] = [];
  /** The reading going on, and the seconds of it gone by. */
  private now: { which: number; s: number } | null = null;

  constructor(private phone: boolean) {}

  /** Nobody walks through her table or the wall of the tent. */
  static stand(map: TownMap) {
    for (const { x, z, r } of tellerPosts()) map.stand(x, z, r);
  }

  build(env: THREE.Texture | null, ground: (x: number, z: number) => number, to: THREE.Object3D) {
    const v = buildTeller(env, !this.phone);
    this.floor = ground(TELLER.x, TELLER.z);
    v.group.position.set(TELLER.x, this.floor, TELLER.z);
    v.group.rotation.y = TELLER.yaw;
    this.her = v.group.getObjectByName('her') ?? null;
    this.view = v;
    to.add(v.group);
  }

  /** Whether you stand where she can read for you. */
  get asks(): boolean {
    return this.view !== null && this.near;
  }

  get reads(): boolean {
    return this.now !== null;
  }

  /** What she is saying; empty while she only looks. */
  get says(): string {
    if (!this.now) return '';
    const { line, over } = reading(this.now.s);
    return line < 0 || over ? '' : FORTUNES[this.now.which].says[line];
  }

  /** Sits you down, or lets you get up. `chance` (0 to 1) picks what she sees. */
  sit(chance = Math.random()): boolean {
    if (this.now) this.now = null;
    else if (this.asks) {
      const which = nextFortune(this.told, chance);
      this.told.push(which);
      this.now = { which, s: 0 };
    } else return false;
    return true;
  }

  draw(t: number, dt: number, you: readonly [number, number]) {
    if (!this.view) return;
    const far = Math.hypot(you[0] - TELLER.x, you[1] - TELLER.z);
    this.near = beforeHer(...you);
    let now: Moment | null = null;
    if (this.now) {
      this.now.s += dt;
      now = reading(this.now.s);
      if (now.over) this.now = now = null;
    }
    const drawn = far < (this.phone ? DRAWN.phone : DRAWN.most);
    if (this.her) this.her.visible = drawn;
    if (!drawn) return;
    const [x, z] = fromTellerTent(...you);
    const eyes = this.now
      ? new THREE.Vector3(0, SEAT.y, SEAT_Z + 4)
      : far < SEES
        ? new THREE.Vector3(x, EYES, z)
        : null;
    const reads = this.now && now ? { shows: FORTUNES[this.now.which].shows, now } : null;
    this.view.update(t, eyes, reads);
  }

  /** From your cushion while she reads, in the town's plan; null when the camera is yours. */
  film(tall: boolean): Shot | null {
    if (!this.now) return null;
    const { s } = this.now;
    const { close } = reading(s);
    const [x, z] = inTellerTent(0.28, SEAT.far - SEAT.creep * Math.min(1, s / 14));
    const [lx, lz] = inTellerTent(0, GLASS.z);
    return {
      at: new THREE.Vector3(x, this.floor + SEAT.y, z),
      look: new THREE.Vector3(lx, this.floor + SEAT.look, lz),
      fov: tall ? LENS.tall : LENS.wide,
      part: close,
    };
  }

  dispose() {
    this.view?.dispose();
    this.view = null;
  }
}
