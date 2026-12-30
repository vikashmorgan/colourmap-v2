/**
 * Your ship over Mars in free roam, drawn (docs/specs/drive-free-roam.md, "Your ship"). The rules are
 * lib/art/roam-ship.ts; what it flies round and over is lib/art/roam-sky.ts.
 */

import * as THREE from 'three';
import { Blasts, Streaks } from '@/components/space/effects';
import { SonicBoom } from '@/components/space/feel';
import { MARS_FOG } from '@/components/space/mars-props';
import {
  HANDS_OFF,
  newShip,
  type RoamShip,
  SHIP_CRUISE,
  SHIP_GUN,
  SHIP_TOP,
  type ShipEvent,
  type ShipPad,
  stepShip,
  takeShipEvents,
} from '@/lib/art/roam-ship';
import { openSky, type Sky } from '@/lib/art/roam-sky';
import { type FlightOpts, FlightScene } from './flight-scene';

export interface ShipStatus {
  /** Kilometres an hour, and metres over the ground. */
  speed: number;
  height: number;
  boosting: boolean;
}

/** Bolts alive at once, at the most. */
const BOLTS = 2 * Math.ceil(SHIP_GUN.life / SHIP_GUN.every) + 4;
/** From this height the haze begins to thin, and here it is thinnest: the map lies open (m). */
const HAZE = { from: 150, to: 1100, least: 0.4 };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class ShipScene extends FlightScene {
  readonly ship: RoamShip;
  pad: ShipPad = { ...HANDS_OFF };
  onStatus: (s: ShipStatus) => void = () => {};
  onEvents: (events: ShipEvent[]) => void = () => {};
  /** Every frame, for the sound of it. */
  onRun: (s: RoamShip) => void = () => {};
  readonly blasts = new Blasts();
  readonly bolts: THREE.InstancedMesh;
  private sky: Sky;
  private streaks = new Streaks();
  private boom = new SonicBoom();
  private roll = 0;
  private nose = 0;
  private burn = 0;
  private rush = 0;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, opts: FlightOpts<'ship'>) {
    super(canvas, opts);
    this.sky = this.world.sky ?? openSky(this.world.land);
    this.ship = newShip(this.sky, opts.begin.at, opts.begin.yaw);
    this.bolts = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.55, 0.55, 22),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ffb454').multiplyScalar(2.4),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      BOLTS,
    );
    this.bolts.frustumCulled = false;
    this.bolts.count = 0;
    this.scene.add(this.bolts, this.blasts.group, this.streaks.mesh, this.boom.group);
    this.draw(0);
    this.follow(0);
    this.open(canvas, opts.autoplay);
  }

  protected where() {
    const { pos, yaw, speed } = this.ship;
    return { x: pos[0], y: pos[1], z: pos[2], yaw, speed };
  }

  protected fly(dt: number) {
    const s = this.ship;
    stepShip(s, this.sky, this.pad, dt);
    const events = takeShipEvents(s);
    for (const e of events) {
      if (e.type === 'bump') this.shake = Math.max(this.shake, 0.8 * e.hard);
      if (e.type === 'boost') this.shake = Math.max(this.shake, 0.3);
      if (e.type === 'sonic') this.boom.trigger();
      // Further off it is drawn bigger, so that you see it land.
      if (e.type === 'hit') this.blasts.burst(e.pos, clamp(e.far / 28, 14, 48), 0.9);
    }
    this.draw(dt);
    this.follow(dt);
    this.blasts.update(dt);
    if (events.length > 0) this.onEvents(events);
    this.onRun(s);
    this.sendStatus(false);
  }

  private draw(dt: number) {
    const s = this.ship;
    const soft = dt > 0 ? 1 - Math.exp(-5 * dt) : 1;
    this.roll += (-s.turn * this.view.bank - this.roll) * soft;
    this.nose += (clamp(Math.atan2(s.vy, s.speed), -0.7, 0.75) - this.nose) * soft;
    this.burn += ((s.boosting ? 1 : 0) - this.burn) * soft;
    // The faster, the wider and the further back you see it.
    this.rush = Math.max(0, (s.speed - SHIP_CRUISE) / (SHIP_TOP - SHIP_CRUISE)) ** 0.6;
    this.view.group.position.set(...s.pos);
    this.view.group.rotation.set(-this.nose, s.yaw, this.roll, 'YXZ');
    this.view.update({
      t: this.t,
      dt,
      pace: s.speed / SHIP_CRUISE,
      dash: this.burn,
      turn: clamp(s.turn, -1, 1),
    });
    this.raise(dt, Math.min(2, s.speed / SHIP_CRUISE));
    this.bring();
    this.streaks.update(
      { alive: true, speed: s.speed, yaw: s.yaw, pitch: this.nose, pos: s.pos },
      dt,
    );
    this.boom.update(dt, this.view.group.position, this.view.group.quaternion);
    const o = new THREE.Object3D();
    this.bolts.count = Math.min(BOLTS, s.bolts.length);
    for (let i = 0; i < this.bolts.count; i++) {
      const { pos, vel } = s.bolts[i];
      o.position.set(...pos);
      o.lookAt(pos[0] + vel[0], pos[1] + vel[1], pos[2] + vel[2]);
      o.updateMatrix();
      this.bolts.setMatrixAt(i, o.matrix);
    }
    this.bolts.instanceMatrix.needsUpdate = true;
  }

  /** Metres over the ground. */
  private high() {
    const [x, y, z] = this.ship.pos;
    return y - this.world.land.floor(x, z);
  }

  private follow(dt: number) {
    const s = this.ship;
    const { back, over } = this.view;
    const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    const far = back * (1 + 0.5 * this.rush);
    const up = clamp((this.high() - HAZE.from) / (HAZE.to - HAZE.from), 0, 1);
    this.fog.density = MARS_FOG * (1 - (1 - HAZE.least) * up);
    // High up it looks down over the ship, at the map under it.
    const lift = over * (1 + 1.1 * up);
    const tip = clamp(this.nose, -0.6, 0.6);
    const at = new THREE.Vector3(-sin * far, lift - Math.sin(tip) * far * 0.7, -cos * far);
    const ahead = back * 1.2;
    const look = new THREE.Vector3(
      sin * ahead,
      over * 0.3 + Math.sin(tip) * ahead - up * back * 0.35,
      cos * ahead,
    );
    this.camAt.lerp(at, dt > 0 ? 1 - Math.exp(-5 * dt) : 1);
    this.look.lerp(look, dt > 0 ? 1 - Math.exp(-7 * dt) : 1);
    const it = new THREE.Vector3(...s.pos);
    // At full speed it trembles a little.
    this.shake = Math.max(this.shake, 0.12 * this.burn * this.rush);
    const fov = this.wide + 30 * this.rush;
    // Never inside a roof or a wall it has just gone by.
    const eye = it.clone().add(this.camAt);
    eye.set(...this.sky.hold([eye.x, eye.y, eye.z], 2));
    this.see(eye, it.add(this.look), fov, dt);
  }

  status(): ShipStatus {
    return {
      speed: Math.round(this.ship.speed * 3.6),
      height: Math.round(this.high()),
      boosting: this.ship.boosting,
    };
  }

  protected tell() {
    this.onStatus(this.status());
  }
}
