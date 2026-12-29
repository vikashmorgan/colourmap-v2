/**
 * Flying low over Mars on the megalodon or on the seahorse, drawn (docs/specs/drive-free-roam.md).
 * The rules are lib/art/glide.ts; the land is roam-world.ts.
 */

import * as THREE from 'three';
import {
  dash,
  type GlideEvent,
  type GlidePad,
  type Glider,
  type GliderId,
  newGlider,
  STILL,
  stepGlider,
  takeGlideEvents,
} from '@/lib/art/glide';
import { type FlightOpts, FlightScene } from './flight-scene';

export interface GlideStatus {
  /** Kilometres an hour. */
  speed: number;
  /** Whether it has rested enough to dash. */
  ready: boolean;
  dashing: boolean;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class GlideScene extends FlightScene {
  readonly glider: Glider;
  pad: GlidePad = { ...STILL };
  onStatus: (s: GlideStatus) => void = () => {};
  onEvents: (events: GlideEvent[]) => void = () => {};
  private roll = 0;
  private nose = 0;
  private rush = 0;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, opts: FlightOpts<GliderId>) {
    super(canvas, opts);
    this.glider = newGlider(this.world.land, opts.begin.at, opts.begin.yaw, opts.on);
    this.draw(0);
    this.follow(0);
    this.open(canvas, opts.autoplay);
  }

  dash(): boolean {
    const done = dash(this.glider);
    this.sendStatus(true);
    return done;
  }

  protected where() {
    const { pos, y, yaw, speed } = this.glider;
    return { x: pos[0], y, z: pos[1], yaw, speed };
  }

  protected fly(dt: number) {
    const g = this.glider;
    stepGlider(g, this.world.land, this.pad, dt);
    const events = takeGlideEvents(g);
    for (const e of events)
      this.shake = Math.max(this.shake, e.type === 'bump' ? 0.8 * e.hard : 0.3);
    this.draw(dt);
    this.follow(dt);
    if (events.length > 0) this.onEvents(events);
    this.sendStatus(events.length > 0);
  }

  private draw(dt: number) {
    const g = this.glider;
    const { cruise, turn } = g.feel;
    const pace = Math.abs(g.speed) / cruise;
    const round = clamp(g.turn / turn, -1, 1);
    const soft = dt > 0 ? 1 - Math.exp(-5 * dt) : 1;
    this.roll += (-round * this.view.bank * Math.min(1, 0.35 + pace) - this.roll) * soft;
    // Its nose goes where it flies.
    const nose = clamp(Math.atan2(g.vy, Math.max(14, Math.abs(g.speed))), -0.5, 0.6);
    this.nose += (nose - this.nose) * soft;
    this.rush += ((g.dash > 0 ? 1 : 0) - this.rush) * soft;
    // Standing, it floats up and down a little.
    const idle = 1 - Math.min(1, pace);
    const rise = 0.3 * Math.sin(this.t * 1.4) * (0.3 + 0.7 * idle);
    this.view.group.position.set(g.pos[0], g.y + rise, g.pos[1]);
    this.view.group.rotation.set(-this.nose, g.yaw, this.roll, 'YXZ');
    this.view.update({ t: this.t, dt, pace, dash: this.rush, turn: round });
    this.raise(dt, pace);
    this.bring();
  }

  /** From behind, above and a little to the side, so you show on its back; never under the sand,
   * nor in the rock overhead. */
  private follow(dt: number) {
    const g = this.glider;
    const { back, over } = this.view;
    const [s, c] = [Math.sin(g.yaw), Math.cos(g.yaw)];
    const far = back * (1 + 0.22 * this.rush);
    const it = new THREE.Vector3(g.pos[0], g.y, g.pos[1]);
    const side = back * 0.24;
    const at = new THREE.Vector3(-s * far + c * side, over - g.vy * 0.12, -c * far - s * side);
    const look = new THREE.Vector3(s * back * 0.6, over * 0.22 + g.vy * 0.2, c * back * 0.6);
    // Kept from where it is, so that it eases round but never falls behind.
    this.camAt.lerp(at, dt > 0 ? 1 - Math.exp(-4.5 * dt) : 1);
    this.look.lerp(look, dt > 0 ? 1 - Math.exp(-7 * dt) : 1);
    const eye = it.clone().add(this.camAt);
    this.see(eye, it.add(this.look), this.wide + 14 * this.rush, dt);
  }

  status(): GlideStatus {
    const g = this.glider;
    return {
      speed: Math.round(Math.abs(g.speed) * 3.6),
      ready: g.dash === 0 && g.rest === 0,
      dashing: g.dash > 0,
    };
  }

  protected tell() {
    this.onStatus(this.status());
  }
}
