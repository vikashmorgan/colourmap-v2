/**
 * A morning on Jack's lake, to look at from all sides: what his two yoga scenes share (yoga-scene.ts,
 * float-scene.ts). The renderer, the sun and its real shadows, the sky, the water and the sand, and the
 * camera that goes round. It is built in slices, and every shader is made before the first picture.
 */

import * as THREE from 'three';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { later, Slices } from '@/components/space/slices';
import { eyeOf, type Look, SUN, turned } from '@/lib/art/jack-yoga';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { standing } from '@/lib/art/stand-still';
import type { Clock } from './house';
import { skin } from './kit';
import { Birds, HAZE, morningSky, morningWater } from './morning';
import { palms } from './shore';
import { shoreSand } from './water';

/** How long a build works at a stretch (ms). */
const PIECE = 14;

/** How far the shadows reach, about the middle of the picture (m). */
export interface Shade {
  y: number;
  wide: number;
  high: number;
}

export abstract class MorningScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(46, 1, 0.2, 900);
  /** Seconds since you see it. */
  time = 0;
  look: Look;
  protected readonly fine: boolean;
  protected env: THREE.Texture;
  protected skin: THREE.Material;
  protected clock: Clock = { value: 0 };
  protected drawn = false;
  private touched = false;
  private building: Slices<void> | null;
  private budget: FrameBudget;
  private sun = new THREE.DirectionalLight('#ffddb0', 4.5);
  private birds = new Birds();
  private eye = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private last = 0;
  private raf = 0;
  private asked = false;
  private gone = false;

  constructor(
    canvas: HTMLCanvasElement,
    private first: (aspect: number) => Look,
    shade: Shade,
  ) {
    this.look = first(1);
    const phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    this.fine = !phone;
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: !phone,
      powerPreference: 'high-performance',
    });
    this.renderer = r;
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, phone));
    r.setPixelRatio(RATIO_STEPS[this.budget.step]);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.12;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.42;
    this.scene.background = new THREE.Color(HAZE);
    this.scene.fog = new THREE.Fog(HAZE, 70, 420);
    this.skin = skin(this.env, this.fine);
    this.light(shade);
    this.scene.add(morningSky(this.clock), this.birds.mesh);
    this.building = new Slices(() => {
      later(() => {
        const sand = shoreSand();
        // Its colours are made for the night.
        (sand.material as THREE.MeshStandardMaterial).color.setScalar(3.6);
        this.scene.add(sand, morningWater(this.clock), palms());
      });
      this.build();
    });
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
  }

  /** What stands here, each part in a `later`. */
  protected abstract build(): void;
  /** Everybody where they are at this moment; `t`: the clock they breathe by. */
  protected abstract move(t: number): void;
  /** Tells the page what it has to show. */
  protected abstract tell(): void;
  /** What a place has to put away of its own. */
  protected drop() {}

  /** The blue from above, warm back up from below, and a soft gold from where you stand. */
  private light({ y, wide, high }: Shade) {
    const sky = new THREE.HemisphereLight('#bcd2dc', '#8a6844', 1.4);
    const fill = new THREE.DirectionalLight('#ffdcb4', 0.75);
    fill.position.set(5, 6, 12);
    const { sun } = this;
    sun.position
      .set(SUN[0], SUN[1], SUN[2])
      .multiplyScalar(40)
      .add(new THREE.Vector3(0, y, -1));
    sun.target.position.set(0, y, -1);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(this.fine ? 3072 : 1024);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 2.4;
    const c = sun.shadow.camera;
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-wide, wide, high, -high, 12, 70];
    this.scene.add(sky, fill, sun, sun.target);
  }

  /** Stands `g` at a place, `y` high. */
  protected stand(g: THREE.Object3D, p: { x: number; z: number; yaw: number }, y: number) {
    g.position.set(p.x, y, p.z);
    g.rotation.y = p.yaw;
    this.scene.add(g);
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    if (!this.touched) this.look = this.first(this.camera.aspect);
    this.snap();
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? (now - this.last) / 1000 : 1 / 60;
      this.last = now;
      if (!standing()) this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Everything still to build, at once. */
  finish() {
    this.building?.finish();
    this.building = null;
  }

  /** Drag to go round him; `near` below 1 comes closer. */
  turn(dx: number, dy: number, near = 1) {
    this.touched = true;
    this.look = turned(this.look, -dx * 0.006, dy * 0.005, near);
  }

  /** Back to the picture you came in on. */
  reset() {
    this.touched = false;
    this.look = this.first(this.camera.aspect);
  }

  frame(real: number) {
    const dt = Math.min(0.05, real);
    if (this.building) {
      const from = performance.now();
      while (this.building && performance.now() - from < PIECE) {
        this.building.next();
        if (this.building.done) this.building = null;
      }
    } else if (this.drawn) {
      const ratio = budgetFrame(this.budget, real);
      if (ratio !== null) this.renderer.setPixelRatio(ratio);
    }
    this.clock.value += dt;
    if (this.drawn) this.time += dt;
    this.pose();
    this.moveCamera(dt);
    if (this.building) return;
    if (!this.asked) {
      this.asked = true;
      void this.open();
    }
    if (this.drawn) this.renderer.render(this.scene, this.camera);
  }

  private async open() {
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.gone) return;
    this.drawn = true;
    this.tell();
  }

  pose() {
    this.move(this.clock.value);
    this.birds.update(this.clock.value);
    if (this.drawn) this.tell();
  }

  private snap() {
    this.eye.set(...eyeOf(this.look));
    this.aim.set(...this.look.at);
    this.point();
  }
  private moveCamera(dt: number) {
    const k = Math.min(1, dt * 7);
    this.eye.lerp(new THREE.Vector3(...eyeOf(this.look)), k);
    this.aim.lerp(new THREE.Vector3(...this.look.at), k);
    this.point();
  }
  private point() {
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.aim);
    if (this.camera.fov !== this.look.fov) this.camera.fov = this.look.fov;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.gone = true;
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    this.building = null;
    this.drop();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
    this.sun.shadow.dispose();
    this.env.dispose();
    letGo(this.renderer);
  }
}
