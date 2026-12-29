/**
 * What every flight over Mars in free roam shares (docs/specs/drive-free-roam.md): the picture, the
 * light, the land and the dust. glide-scene.ts flies the animals over it, ship-scene.ts your ship.
 */

import * as THREE from 'three';
import { dropPictures, letGo } from '@/components/space/let-go';
import { lightMars } from '@/components/space/mars-night';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from '@/components/space/mars-props';
import { spaceEnv } from '@/components/space/props';
import { Dust } from '@/components/space/rally-fx';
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
import { buildGlider, type FlyerId, type GliderKit, type GliderView } from './gliders';
import type { RideWorld } from './world';

/** Half the width of the square of sand that takes shadows (m). */
const SHADE = 26;
/** Higher than this over the sand, it raises no dust (m). */
const LOW = 14;
const SUN = new THREE.Vector3(...MARS_LIGHT);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export type FlightOpts<Id extends FlyerId> = {
  on: Id;
  begin: Begin;
  world: RideWorld;
  autoplay?: boolean;
} & Omit<GliderKit, 'env' | 'fine'>;

export abstract class FlightScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.3, 26000);
  readonly world: RideWorld;
  readonly view: GliderView;
  readonly phone: boolean;
  protected fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
  protected t = 0;
  /** The view's own width (degrees), before any rush of speed. */
  protected wide = 58;
  protected shake = 0;
  private dust: Dust;
  private sun = new THREE.DirectionalLight(MARS_SUNLIGHT.sun, MARS_SUNLIGHT.power);
  private fill = new THREE.HemisphereLight();
  private env: THREE.Texture;
  private budget: FrameBudget;
  private last = 0;
  private raf = 0;
  private statusAt = -1;
  private height = 1;
  private owed = 0;

  constructor(canvas: HTMLCanvasElement, opts: FlightOpts<FlyerId>) {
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
    this.scene.fog = this.fog;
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
    this.world.ground.around(...opts.begin.at, true);
    this.view = buildGlider(opts.on, { ...opts, env: this.env, fine: !this.phone });
    this.dust = new Dust(this.phone ? 160 : 360);
    this.scene.add(this.world.group, this.view.group, this.dust.points);
  }

  /** Moves it by one step, and draws it and the camera where they are then. */
  protected abstract fly(dt: number): void;
  /** Where it is now: over the map, its height, its heading and its speed. */
  protected abstract where(): { x: number; y: number; z: number; yaw: number; speed: number };
  protected abstract tell(): void;

  /** Its first picture, and off it goes. */
  protected open(canvas: HTMLCanvasElement, autoplay = true) {
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (autoplay) this.start();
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
    this.fly(dt);
    this.world.update(this.t, this.camera);
    lightMars(this.scene, this.sun, this.fill);
    this.dust.update(dt, this.height * RATIO_STEPS[this.budget.step]);
  }

  /** The sun's shadows and the ground go where it goes. */
  protected bring() {
    const { x, y, z } = this.where();
    this.world.ground.around(x, z);
    const at = this.sun.target.position.set(Math.round(x), y, Math.round(z));
    this.sun.position.copy(at).addScaledVector(SUN, 120);
  }

  /** Low and fast, it draws the sand up behind it. */
  protected raise(dt: number, pace: number) {
    const g = this.where();
    const { floor } = this.world.land;
    const over = g.y - floor(g.x, g.z);
    if (over > LOW || pace < 0.25) return;
    this.owed += dt * (this.phone ? 14 : 34) * Math.min(1.6, pace) * (1 - over / LOW + 0.4);
    const [s, c] = [Math.sin(g.yaw), Math.cos(g.yaw)];
    const { size } = this.view;
    while (this.owed >= 1) {
      this.owed--;
      const side = rand(-1, 1) * size * 0.6;
      const lag = size * 1.2 + Math.random() * g.speed * dt;
      const at = new THREE.Vector3(g.x - s * lag + c * side, 0, g.z - c * lag - s * side);
      at.y = floor(at.x, at.z) + 0.3;
      const go = new THREE.Vector3(
        c * side * 0.6 - s * 3,
        rand(1, 3) * pace,
        -s * side * 0.6 - c * 3,
      );
      this.dust.puff(at, go, rand(0.5, 1) * size * 0.6, rand(1, 2.2));
    }
  }

  /** The camera to `at`, looking at `look`: never under the sand nor in the rock overhead. */
  protected see(at: THREE.Vector3, look: THREE.Vector3, fov: number, dt: number) {
    const p = this.camera.position.copy(at);
    const { floor, roof } = this.world.land;
    const rock = roof?.(p.x, p.z) ?? Number.POSITIVE_INFINITY;
    // Over the cave the rock is under you.
    if (this.where().y < rock) p.y = Math.min(p.y, rock - 1.5);
    p.y = Math.max(p.y, floor(p.x, p.z) + 1.5);
    this.shake *= Math.exp(-6 * dt);
    p.x += Math.sin(this.t * 71) * this.shake * 0.4;
    p.y += Math.sin(this.t * 83) * this.shake * 0.4;
    this.camera.lookAt(look);
    if (Math.abs(fov - this.camera.fov) > 0.05) {
      this.camera.fov += (fov - this.camera.fov) * (1 - Math.exp(-4 * dt));
      this.camera.updateProjectionMatrix();
    }
  }

  protected sendStatus(now: boolean) {
    if (!now && this.t - this.statusAt < 0.15) return;
    this.statusAt = this.t;
    this.tell();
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
