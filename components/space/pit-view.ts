/**
 * You at your team's station after lap one (docs/specs/drive-race-pit.md): your bike on its place there,
 * and the camera, which shows the station first, then whoever speaks, and your bike
 * while you move the levers. The race itself stands still where it was.
 */

import * as THREE from 'three';
import { Framing, type Head, mouthOf, type Shot } from '@/components/talk/framing';
import { newFlow } from '@/lib/art/ride-flow';
import type { PitSpot } from '@/lib/art/space-race-pit';
import { RACERS, type Racer, type Rally, yourRacer } from '@/lib/art/space-rally';
import type { Mouth } from '@/lib/art/talk';

/** What the picture is about now. */
export type PitLook = 'talk' | 'choose' | 'levers';

/** Seconds the station itself is shown before the camera goes to whoever speaks. */
export const SEE = 1.6;
/** Your own head over the floor as you sit on a bike (m), and how far before its middle. */
const SEAT = { up: 2, ahead: 0.35 };
/** A head this high over the floor is of the usual size (framing.ts). */
const HEAD = 2.1;

const ease = (v: number) => {
  const u = Math.max(0, Math.min(1, v));
  return u * u * (3 - 2 * u);
};
const mix = (a: Shot, b: Shot, k: number): Shot => ({
  at: a.at.clone().lerp(b.at, k),
  look: a.look.clone().lerp(b.look, k),
  fov: a.fov + (b.fov - a.fov) * k,
  face: k > 0.5 ? b.face : undefined,
});

export class PitView {
  look: PitLook = 'talk';
  /** The race as it is drawn: you at the station, the rivals at theirs, out of the picture. */
  readonly race: Rally;
  private framing: Framing;
  private him: Head;
  private you: Head;
  /** Seconds here, and since the camera went to the levers. */
  private s = 0;
  private bikeFor = 0;
  /** 0 while they speak, 1 while you choose: the camera comes nearer. */
  private near = 0;

  constructor(
    private camera: THREE.PerspectiveCamera,
    readonly spot: PitSpot,
    rally: Rally,
    /** With reduced motion the camera cuts. */
    private calm = false,
  ) {
    const { bike, speaker } = spot;
    this.framing = new Framing(camera);
    const f = new THREE.Vector3(Math.sin(bike.yaw), 0, Math.cos(bike.yaw));
    this.you = {
      at: new THREE.Vector3(...bike.at).addScaledVector(f, SEAT.ahead).setY(bike.at[1] + SEAT.up),
    };
    this.him = {
      at: new THREE.Vector3(...speaker.at).setY(speaker.at[1] + speaker.head),
      size: speaker.head / HEAD,
    };
    const parked: Racer = {
      ...yourRacer(rally),
      pos: [bike.at[0], bike.at[1] + RACERS.you.ride, bike.at[2]],
      yaw: bike.yaw,
      heading: bike.yaw,
      pitch: 0,
      roll: 0,
      swing: 0,
      speed: 0,
      vy: 0,
      air: false,
      wet: false,
      hot: false,
      flame: false,
      deck: null,
      flow: newFlow(),
    };
    this.race = { ...rally, racers: [parked] };
  }

  /** The bike's axes: before it, and to the side where whoever speaks stands. */
  private axes() {
    const { yaw } = this.spot.bike;
    const ahead = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const side = new THREE.Vector3(ahead.z, 0, -ahead.x);
    if (this.him.at.clone().sub(this.you.at).dot(side) < 0) side.negate();
    return { ahead, side };
  }

  /** A view from before the bike back into the station: `out` m before `from`, `by` m to the side of
   * whoever speaks and `up` m higher, looking at `from`. */
  private back(from: THREE.Vector3, out: number, by: number, up: number, fov: number): Shot {
    const { ahead, side } = this.axes();
    const at = from.clone().addScaledVector(ahead, out).addScaledVector(side, by);
    return { at: at.setY(from.y + up), look: from.clone(), fov };
  }
  /** All of the station, with you and whoever speaks in the middle. */
  private wide(tall: boolean, s: number): Shot {
    const mid = this.you.at.clone().add(this.him.at).multiplyScalar(0.5);
    return this.back(mid, (tall ? 13 : 9.5) - 1.6 * ease(s / SEE), -1.5, 0.7, tall ? 62 : 48);
  }
  /** Whoever speaks, you beside them, their station behind both; nearer while you choose. */
  private talk(tall: boolean, s: number): Shot {
    const near = this.near;
    const shot = this.back(
      this.him.at,
      (tall ? 4.4 : 4) - 1.1 * near - 0.3 * (1 - Math.exp(-s / 6)),
      0.5 + 0.4 * near,
      -0.15,
      tall ? 58 : 42,
    );
    return { ...shot, face: tall ? [0.5, 0.34 - 0.08 * near] : [0.4 - 0.08 * near, 0.4] };
  }

  /** Your bike from its front corner, over the levers. */
  private bike(tall: boolean, s: number): Shot {
    const { ahead, side } = this.axes();
    const [x, y, z] = this.spot.bike.at;
    // From the side where nobody stands before it.
    const way = 0.62 + 0.1 * Math.sin(s * 0.35);
    const far = tall ? 7.4 : 5.6;
    return {
      at: new THREE.Vector3(x, y + 1.5, z)
        .addScaledVector(ahead, Math.cos(way) * far)
        .addScaledVector(side, -Math.sin(way) * far),
      // Low in the picture lie the levers: the bike stands in the upper half.
      look: new THREE.Vector3(x, y + (tall ? -0.4 : -0.1), z),
      fov: tall ? 58 : 46,
    };
  }

  update(dt: number, w: number, h: number) {
    this.s += dt;
    const tall = w / h < 0.8;
    const to = this.look === 'choose' ? 1 : 0;
    this.near = this.calm ? to : this.near + (to - this.near) * (1 - Math.exp(-3 * dt));
    const talk = this.talk(tall, Math.max(0, this.s - SEE));
    this.bikeFor = this.look === 'levers' ? this.bikeFor + dt : 0;
    let shot = talk;
    if (this.look === 'levers')
      shot = mix(talk, this.bike(tall, this.bikeFor), this.calm ? 1 : ease(this.bikeFor / 0.9));
    else if (this.s < SEE + 0.8) {
      const k = this.calm ? Number(this.s >= SEE) : ease((this.s - SEE) / 0.8);
      shot = mix(this.wide(tall, this.calm ? 0 : this.s), talk, k);
    }
    this.camera.up.set(0, 1, 0);
    this.framing.update(dt, shot, this.him, this.you, false, w, h);
  }

  mouth(w: number, h: number): Mouth | null {
    return mouthOf(this.camera, this.him, w, h);
  }

  /** The camera is the race's again. */
  leave() {
    this.framing.leave();
  }
}
