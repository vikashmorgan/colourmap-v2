/**
 * Flying low over Mars on the megalodon, on the seahorse, or in your ship, drawn
 * (docs/specs/drive-free-roam.md). The rules are lib/art/glide.ts; the land is roam-world.ts.
 */

import * as THREE from 'three';
import { dropPictures, letGo } from '@/components/space/let-go';
import { lightMars } from '@/components/space/mars-night';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from '@/components/space/mars-props';
import { spaceEnv } from '@/components/space/props';
import { Dust } from '@/components/space/rally-fx';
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
import type { Begin } from '@/lib/art/lizard-land';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { standing } from '@/lib/art/stand-still';
import { buildGlider, type GliderKit, type GliderView } from './gliders';
import type { RideWorld } from './world';

export interface GlideStatus {
  /** Kilometres an hour. */
  speed: number;
  /** Whether it has rested enough to dash. */
  ready: boolean;
  dashing: boolean;
}

/** Half the width of the square of sand that takes shadows (m). */
const SHADE = 26;
/** Higher than this over the sand, it raises no dust (m). */
const LOW = 14;
const SUN = new THREE.Vector3(...MARS_LIGHT);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class GlideScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.3, 26000);
  readonly world: RideWorld;
  readonly glider: Glider;
  readonly view: GliderView;
  readonly phone: boolean;
  pad: GlidePad = { ...STILL };
  onStatus: (s: GlideStatus) => void = () => {};
  onEvents: (events: GlideEvent[]) => void = () => {};
  /** Every frame, for the sound of it. */
  onRun: (g: Glider) => void = () => {};
  private dust: Dust;
  private sun = new THREE.DirectionalLight(MARS_SUNLIGHT.sun, MARS_SUNLIGHT.power);
  private fill = new THREE.HemisphereLight();
  private env: THREE.Texture;
  private budget: FrameBudget;
  private t = 0;
  private last = 0;
  private raf = 0;
  private statusAt = -1;
  private height = 1;
  private wide = 58;
  private roll = 0;
  private nose = 0;
  private rush = 0;
  private shake = 0;
  private owed = 0;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      on: GliderId;
      begin: Begin;
      world: RideWorld;
      autoplay?: boolean;
    } & Omit<GliderKit, 'env' | 'fine'>,
  ) {
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.phone,
      powerPreference: 'high-performance',
    });
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, this.phone));
    r.setPixelRatio(RATIO_STEPS[this.budget.step]);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    if (r.shadowMap) {
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
    }
    this.renderer = r;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color(MARS_SKY);
    this.scene.fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
    this.scene.add(this.fill, this.sun, this.sun.target);
    this.sun.castShadow = true;
    const cam = this.sun.shadow.camera;
    [cam.left, cam.right, cam.top, cam.bottom] = [-SHADE, SHADE, SHADE, -SHADE];
    [cam.near, cam.far] = [1, 260];
    const size = this.phone ? 512 : 1024;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.bias = -0.001;
    this.sun.shadow.normalBias = 0.04;

    this.world = opts.world;
    this.glider = newGlider(this.world.land, opts.begin.at, opts.begin.yaw, opts.on);
    this.world.ground.around(...opts.begin.at, true);
    this.view = buildGlider(opts.on, { ...opts, env: this.env, fine: !this.phone });
    this.dust = new Dust(this.phone ? 160 : 360);
    this.scene.add(this.world.group, this.view.group, this.dust.points);
    this.draw(0);
    this.follow(0);
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  dash(): boolean {
    const done = dash(this.glider);
    this.sendStatus(true);
    return done;
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.height = Math.max(1, h);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.wide = this.camera.aspect < 1 ? 70 : 54;
    this.camera.fov = this.wide;
    this.camera.updateProjectionMatrix();
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      this.last = now;
      const ratio = budgetFrame(this.budget, dt);
      if (ratio) this.renderer.setPixelRatio(ratio);
      if (!standing()) this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt: number) {
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Everything of a frame but the drawing of it. */
  step(dt: number) {
    this.t += dt;
    const g = this.glider;
    stepGlider(g, this.world.land, this.pad, dt);
    const events = takeGlideEvents(g);
    for (const e of events)
      this.shake = Math.max(this.shake, e.type === 'bump' ? 0.8 * e.hard : 0.3);
    this.world.ground.around(...g.pos);
    this.draw(dt);
    this.follow(dt);
    this.world.update(this.t, this.camera);
    lightMars(this.scene, this.sun, this.fill);
    this.dust.update(dt, this.height * RATIO_STEPS[this.budget.step]);
    if (events.length > 0) this.onEvents(events);
    this.onRun(g);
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
    const at = this.sun.target.position.set(Math.round(g.pos[0]), g.y, Math.round(g.pos[1]));
    this.sun.position.copy(at).addScaledVector(SUN, 120);
  }

  /** Low and fast, it draws the sand up behind it. */
  private raise(dt: number, pace: number) {
    const g = this.glider;
    const { floor } = this.world.land;
    const over = g.y - floor(...g.pos);
    if (over > LOW || pace < 0.25) return;
    this.owed += dt * (this.phone ? 14 : 34) * Math.min(1.6, pace) * (1 - over / LOW + 0.4);
    const [s, c] = [Math.sin(g.yaw), Math.cos(g.yaw)];
    const { size } = this.view;
    while (this.owed >= 1) {
      this.owed--;
      const side = rand(-1, 1) * size * 0.6;
      const lag = size * 1.2 + Math.random() * g.speed * dt;
      const at = new THREE.Vector3(g.pos[0] - s * lag + c * side, 0, g.pos[1] - c * lag - s * side);
      at.y = floor(at.x, at.z) + 0.3;
      const go = new THREE.Vector3(
        c * side * 0.6 - s * 3,
        rand(1, 3) * pace,
        -s * side * 0.6 - c * 3,
      );
      this.dust.puff(at, go, rand(0.5, 1) * size * 0.6, rand(1, 2.2));
    }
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
    const p = this.camera.position.copy(it).add(this.camAt);
    const { floor, roof } = this.world.land;
    p.y = Math.min(p.y, (roof?.(p.x, p.z) ?? Number.POSITIVE_INFINITY) - 1.5);
    p.y = Math.max(p.y, floor(p.x, p.z) + 1.5);
    this.shake *= Math.exp(-6 * dt);
    p.x += Math.sin(this.t * 71) * this.shake * 0.4;
    p.y += Math.sin(this.t * 83) * this.shake * 0.4;
    this.camera.lookAt(it.add(this.look));
    const fov = this.wide + 14 * this.rush;
    if (Math.abs(fov - this.camera.fov) > 0.05) {
      this.camera.fov += (fov - this.camera.fov) * (1 - Math.exp(-4 * dt));
      this.camera.updateProjectionMatrix();
    }
  }

  status(): GlideStatus {
    const g = this.glider;
    return {
      speed: Math.round(Math.abs(g.speed) * 3.6),
      ready: g.dash === 0 && g.rest === 0,
      dashing: g.dash > 0,
    };
  }

  private sendStatus(now: boolean) {
    if (!now && this.t - this.statusAt < 0.15) return;
    this.statusAt = this.t;
    this.onStatus(this.status());
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    dropPictures(this.renderer, this.scene);
    this.view.dispose();
    this.world.ground.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points) {
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
      }
    });
    this.env.dispose();
    letGo(this.renderer);
  }
}
