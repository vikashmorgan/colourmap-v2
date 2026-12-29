/**
 * Jack's yoga on the roof, to look at from all sides (docs/specs/drive-jack-yoga.md): the scene of
 * components/JackYoga.tsx. What happens when is lib/art/jack-yoga.ts. One sun with real shadows; every
 * shader is made before the first picture.
 */

import * as THREE from 'three';
import { Guard } from '@/components/croc/guard';
import { jackSkin } from '@/components/croc/skin';
import { YogaJack } from '@/components/croc/yoga';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { later, Slices } from '@/components/space/slices';
import {
  COACH,
  eyeOf,
  firstLook,
  GUARDS,
  type Look,
  momentAt,
  ROACH,
  ROOF,
  type Said,
  SUN,
  turned,
  YOGI,
} from '@/lib/art/jack-yoga';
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
import { Coach, Roach } from './yoga-coach';
import { Notes, yogaRoof } from './yoga-roof';

export interface YogaStatus {
  said: Said | null;
}
/** How long a build works at a stretch (ms). */
const PIECE = 14;

export class YogaScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(46, 1, 0.2, 900);
  onStatus: (s: YogaStatus) => void = () => {};
  /** Seconds into the lesson. */
  time = 0;
  look: Look = firstLook(1);
  private touched = false;
  private building: Slices<void> | null;
  private budget: FrameBudget;
  private phone: boolean;
  private env: THREE.Texture;
  private skin: THREE.Material;
  private hide: THREE.Material;
  private clock: Clock = { value: 0 };
  private sun = new THREE.DirectionalLight('#ffddb0', 4.5);
  private jack: YogaJack | null = null;
  private coach: Coach | null = null;
  private roach: Roach | null = null;
  private guards: Guard[] = [];
  private birds = new Birds();
  private notes: Notes;
  private eye = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private last = 0;
  private raf = 0;
  private asked = false;
  private drawn = false;
  private gone = false;
  private shown: Said | null | undefined;

  constructor(canvas: HTMLCanvasElement, { autoplay = true }: { autoplay?: boolean } = {}) {
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.phone,
      powerPreference: 'high-performance',
    });
    this.renderer = r;
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, this.phone));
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
    this.skin = skin(this.env, !this.phone);
    this.hide = jackSkin(this.env, { value: 1 });
    this.notes = new Notes(this.phone ? 110 : 220);
    this.light();
    this.scene.add(morningSky(this.clock), this.birds.mesh, this.notes.mesh);
    this.building = new Slices(() => this.build());
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (autoplay) this.start();
  }

  private light() {
    // Blue from above, warm back up from the tiles, and a soft gold from where you stand.
    const sky = new THREE.HemisphereLight('#bcd2dc', '#8a6844', 1.4);
    const fill = new THREE.DirectionalLight('#ffdcb4', 0.75);
    fill.position.set(5, 6, 12);
    const { sun } = this;
    sun.position
      .set(SUN[0], SUN[1], SUN[2])
      .multiplyScalar(40)
      .add(new THREE.Vector3(0, ROOF.y, -1));
    sun.target.position.set(0, ROOF.y, -1);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(this.phone ? 1024 : 3072);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 2.4;
    const c = sun.shadow.camera;
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-14, 14, 11, -11, 12, 70];
    this.scene.add(sky, fill, sun, sun.target);
  }

  private build() {
    const fine = !this.phone;
    const { scene } = this;
    const stand = (g: THREE.Group, p: { x: number; z: number; yaw: number }, up = 0) => {
      g.position.set(p.x, ROOF.y + up, p.z);
      g.rotation.y = p.yaw;
      scene.add(g);
    };
    later(() => {
      const sand = shoreSand();
      // Its colours are made for the night.
      (sand.material as THREE.MeshStandardMaterial).color.setScalar(3.6);
      scene.add(sand, morningWater(this.clock), palms());
    });
    later(() => scene.add(yogaRoof(this.skin, fine)));
    later(() => {
      this.jack = new YogaJack(this.env, fine);
      stand(this.jack.group, YOGI, 0.055);
    });
    GUARDS.forEach((p, i) => {
      later(() => {
        this.guards[i] = new Guard(this.hide, fine, i === 1);
        stand(this.guards[i].group, p);
      });
    });
    later(() => {
      this.coach = new Coach(this.skin, fine);
      stand(this.coach.group, COACH, 0.055);
    });
    later(() => {
      this.roach = new Roach(this.skin, fine);
      stand(this.roach.group, ROACH, 0.055);
    });
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    if (!this.touched) this.look = firstLook(this.camera.aspect);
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
    this.look = firstLook(this.camera.aspect);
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
    this.say();
  }

  /** Everybody where they are at this moment of the lesson. */
  pose() {
    const t = this.clock.value;
    const m = momentAt(this.time);
    this.jack?.update(t, m.shake, m.fall);
    this.coach?.update(t, Math.max(m.cross, m.fall > 0 && m.burst < 2.4 ? 1 : 0));
    this.roach?.update(t);
    GUARDS.forEach((p, i) => {
      // They watch him, and where he went.
      const to = Math.atan2(YOGI.x + 4 * m.fall - p.x, YOGI.z - p.z) - p.yaw;
      this.guards[i]?.update(t, to * 0.8);
    });
    this.notes.update(m.burst);
    this.birds.update(t);
    if (this.drawn) this.say();
  }

  private say() {
    const { said } = momentAt(this.time);
    if (said === this.shown) return;
    this.shown = said;
    this.onStatus({ said });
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
    this.jack?.dispose();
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
