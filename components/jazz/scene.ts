/**
 * The jazz cellar, to walk in (docs/specs/drive-jazz-bars.md): the scene of components/JazzCellar.tsx.
 * Where you can go is lib/art/jazz-cellar.ts. The room and everybody in it are in the group the room is
 * drawn in, `SIZE` times as big; you and the camera are in the game's own metres.
 */

import * as THREE from 'three';
import { groundBlob } from '@/components/drive/vehicles';
import { buildYou, type RebelView } from '@/components/mothership/rebels';
import { onFoot } from '@/components/mothership/tumble';
import { Glow } from '@/components/space/glow';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { later, Slices } from '@/components/space/slices';
import { Walker as Feet } from '@/components/space/walker';
import { TUNE } from '@/lib/art/cellar-band';
import {
  atStair,
  backFrom,
  COMES_IN,
  closedAt,
  REACH,
  ROOM,
  SIZE,
  STAGE,
  shotAt,
  solids,
  underRoof,
} from '@/lib/art/jazz-cellar';
import type { MainCape } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import { dropRoll, startRoll } from '@/lib/art/roll';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { standing } from '@/lib/art/stand-still';
import { type Pad, stepWalker, TownMap, type Walker } from '@/lib/art/town-walk';
import { type Bar, cellar } from './cellar';
import { CellarBand } from './cellar-band';
import { cellarFolk } from './cellar-folk';
import type { Company } from './folk';
import { roomLight } from './skins';

export interface CellarStatus {
  /** You have stopped to listen, and see the band as in a film. */
  listening: boolean;
  /** You stand at the foot of the stair. */
  stair: boolean;
}
export interface CellarSceneOpts {
  who?: MainCharacter;
  cape?: MainCape;
  autoplay?: boolean;
}

const PIECE = 14;
const YOUR_SCALE = 1.3;
const CAMERA = { back: 6.4, up: 1.3, head: 2.9, side: 1.5 };
/** The first look: the whole room from under the crown, then down to your shoulder. */
const OPENING = {
  at: new THREE.Vector3(1.6, 3.5, 8.9).multiplyScalar(SIZE),
  look: new THREE.Vector3(-0.2, 1.5, -9).multiplyScalar(SIZE),
  hold: 1.8,
  glide: 3.2,
};
/** Nobody stands nearer to the camera than this (m). */
const CLEAR = 1.7;

export class CellarScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(56, 1, 0.2, 90);
  pad: Pad = { x: 0, y: 0, run: false };
  walker: Walker = { pos: [COMES_IN.x, COMES_IN.z], yaw: COMES_IN.yaw, speed: 0 };
  onStatus: (s: CellarStatus) => void = () => {};
  /** How near you are to the stage, 0 to 1. */
  onNear: (near: number) => void = () => {};
  /** Where the sound is in the tune, while there is any. */
  heard: () => number | null = () => null;
  private map = new TownMap(REACH, () => 0, closedAt);
  private building: Slices<void> | null;
  private budget: FrameBudget;
  private phone: boolean;
  private env: THREE.Texture;
  private room: THREE.Texture | null = null;
  private bar: Bar | null = null;
  private folk: Company | null = null;
  private band: CellarBand | null = null;
  private you: RebelView;
  private feet: Feet;
  private blob: THREE.Mesh;
  private glow = new Glow();
  private clock = 0;
  private tune = 0;
  private listens: number | null = null;
  private aside = 0;
  private lift = 0;
  private boom = CAMERA.back;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();
  private opened = 0;
  private last = 0;
  private raf = 0;
  private asked = false;
  private drawn = false;
  private gone = false;
  private shownAs = '';

  constructor(canvas: HTMLCanvasElement, opts: CellarSceneOpts = {}) {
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
    r.toneMappingExposure = 1.25;
    // The lamps hang still, and so do the shadows: they are made once.
    r.shadowMap.enabled = !this.phone;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    this.glow.on = !this.phone;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color('#050302');
    this.you = buildYou(opts.who ?? 'yellow', this.env, !this.phone, opts.cape ?? 'none');
    this.you.group.scale.setScalar(YOUR_SCALE);
    const { leg, wide } = this.you.build;
    this.feet = new Feet({ leg: leg * YOUR_SCALE, wide: wide * YOUR_SCALE }, { floor: () => 0 });
    this.blob = groundBlob('#000000', 2.2, 2.2, false, 0.6) as THREE.Mesh;
    this.blob.geometry.rotateX(-Math.PI / 2);
    this.blob.renderOrder = 5;
    this.scene.add(this.you.group, this.blob);
    this.building = new Slices(() => this.build());
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  private build() {
    const few = this.phone ? 'few' : 'most';
    const inside = new THREE.Group();
    inside.scale.setScalar(SIZE);
    this.scene.add(inside);
    later(() => {
      this.bar = cellar({ fine: !this.phone, size: SIZE, lamps: few });
      this.bar.dress(this.env);
      this.scene.add(this.bar.group);
    });
    later(() => {
      this.folk = cellarFolk(this.env, false, few);
      inside.add(this.folk.group);
    });
    later(() => {
      this.band = new CellarBand(this.env, this.phone ? 0.4 : 0.55);
      inside.add(this.band.group);
    });
    later(() => {
      for (const s of solids()) this.map.stand(...s);
      this.renderer.shadowMap.needsUpdate = true;
    });
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    if (this.listens !== null || !this.drawn) this.snapCamera();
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

  turnHead(dx: number, dy: number) {
    if (this.listens !== null) return;
    this.aside = THREE.MathUtils.clamp(this.aside - dx * 0.006, -2.6, 2.6);
    this.lift = THREE.MathUtils.clamp(this.lift - dy * 0.005, -0.35, 0.8);
  }

  /** Where the band is in its tune (s). */
  tuneAt(): number {
    return this.tune;
  }

  /** You stop to listen, or go on your way. */
  listen(on = this.listens === null) {
    if (!this.drawn || on === (this.listens !== null)) return;
    this.listens = on ? 0 : null;
    this.pad = { x: 0, y: 0, run: false };
    dropRoll(this.walker);
    this.walker.speed = 0;
    this.opened = OPENING.hold + OPENING.glide;
    this.aside = this.lift = 0;
    this.snapCamera();
    this.say();
  }

  roll(): boolean {
    return this.drawn && this.listens === null && startRoll(this.walker, this.pad);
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
      if (ratio !== null) {
        this.renderer.setPixelRatio(ratio);
        // A device that has to draw fewer pixels does without the glow too.
        if (ratio < 1) this.glow.on = false;
      }
    }
    this.clock += dt;
    // The sound leads; without it they keep their own time.
    this.tune = this.heard() ?? (this.tune + dt) % TUNE.loop;
    if (this.drawn) {
      if (this.listens !== null) this.listens += dt;
      else stepWalker(this.walker, this.pad, this.map, dt);
      this.say();
    }
    this.drawPeople(dt);
    this.moveCamera(dt);
    if (this.building) return;
    if (!this.asked) {
      this.asked = true;
      void this.open();
    }
    if (!this.drawn) return;
    this.renderer.render(this.scene, this.camera);
    this.glow.draw(this.renderer, 'jungle', this.camera, null);
  }

  private async open() {
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.gone) return;
    this.wearRoom();
    this.opened = 0;
    this.drawn = true;
    this.snapCamera();
    this.say();
  }

  /** Metal and glass throw back this room, not the sky they were made under. */
  private wearRoom() {
    const people = [this.you.group, this.blob, this.folk?.group, this.band?.group];
    for (const o of people) if (o) o.visible = false;
    const eye = new THREE.Vector3(0, 1.7, 0.5).multiplyScalar(SIZE);
    this.room = roomLight(this.renderer, this.scene, eye);
    for (const o of people) if (o) o.visible = true;
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[])
        if (m.envMap === this.env) m.envMap = this.room;
    });
    this.scene.environment = this.room;
  }

  private drawPeople(dt: number) {
    const { pos, yaw, roll } = this.walker;
    this.you.group.position.set(pos[0], 0, pos[1]);
    this.you.group.rotation.set(0, yaw, 0);
    const near = Math.hypot(pos[0] - this.camAt.x, pos[1] - this.camAt.z);
    this.you.group.visible = near > (this.listens === null ? 2 : 3.4);
    this.blob.position.set(pos[0], 0.04, pos[1]);
    onFoot(this.you, this.feet, roll, this.clock, dt);
    this.you.flow(dt);
    this.bar?.update(this.tune);
    this.folk?.update(this.tune, TUNE.beat);
    this.band?.update(this.tune);
    for (const s of this.folk?.seats ?? []) {
      const [x, z] = [s.position.x * SIZE, s.position.z * SIZE];
      s.visible = Math.hypot(x - this.camAt.x, z - this.camAt.z) > CLEAR;
    }
    const far = Math.hypot(pos[0], pos[1] - STAGE.z * SIZE) / SIZE - STAGE.r;
    this.onNear(
      this.listens === null ? THREE.MathUtils.clamp(1 - far / (ROOM.to - ROOM.from), 0, 1) : 1,
    );
  }

  /* ── The camera ───────────────────────────────────────────── */

  /** 1 at the first look, 0 once the camera is at your shoulder. */
  private get opening(): number {
    const k = Math.min(1, Math.max(0, (this.opened - OPENING.hold) / OPENING.glide));
    return 1 - k * k * (3 - 2 * k);
  }

  private want(): { at: THREE.Vector3; look: THREE.Vector3; fov: number } {
    const tall = this.camera.aspect < 1;
    if (this.listens !== null) {
      const { shot, k } = shotAt(this.listens);
      const at = new THREE.Vector3(...shot.at).lerp(new THREE.Vector3(...shot.to), k);
      return {
        at: at.multiplyScalar(SIZE),
        look: new THREE.Vector3(...shot.look).multiplyScalar(SIZE),
        // Held upright, a phone sees less to the sides: it looks wider to keep them all in.
        fov: tall ? Math.min(82, shot.fov * 1.45) : shot.fov,
      };
    }
    const { pos, yaw } = this.walker;
    const way = yaw + this.aside;
    const [fx, fz] = [Math.sin(way), Math.cos(way)];
    const far = backFrom(pos[0], pos[1], -fx, -fz, CAMERA.back);
    // It comes in at once when a wall is behind you, and goes back out slowly.
    this.boom = far < this.boom ? far : this.boom + (far - this.boom) * 0.05;
    const near = this.boom / CAMERA.back;
    const side = CAMERA.side * near * Math.min(1, this.camera.aspect * 1.2);
    const [w, n, s] = [ROOM.half - 0.4, ROOM.from + 0.5, ROOM.to - 0.35].map((v) => v * SIZE);
    const at = new THREE.Vector3(
      THREE.MathUtils.clamp(pos[0] - fx * this.boom - fz * side, -w, w),
      CAMERA.head + Math.max(0.3, CAMERA.up - this.lift * 2.4) * near,
      THREE.MathUtils.clamp(pos[1] - fz * this.boom + fx * side, n, s),
    );
    at.y = Math.max(0.7, Math.min(at.y, underRoof(at.x, at.z)));
    const look = new THREE.Vector3(
      pos[0] + fx * 30 - fz * side,
      CAMERA.head + 0.2 + this.lift * 45,
      pos[1] + fz * 30 + fx * side,
    );
    const o = this.opening;
    return { at: at.lerp(OPENING.at, o), look: look.lerp(OPENING.look, o), fov: tall ? 70 : 56 };
  }

  private snapCamera() {
    this.boom = CAMERA.back;
    const w = this.want();
    this.camAt.copy(w.at);
    this.look.copy(w.look);
    this.aim(w.fov);
  }

  private aim(fov: number) {
    if (Math.abs(fov - this.camera.fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.copy(this.camAt);
    this.camera.lookAt(this.look);
  }

  private moveCamera(dt: number) {
    if (this.listens !== null) {
      // From one picture to the next it cuts; within one it drifts.
      this.snapCamera();
      return;
    }
    const walks = Math.abs(this.pad.x) > 0.2 || Math.abs(this.pad.y) > 0.2;
    if (walks) {
      const k = Math.exp(-1.6 * dt);
      this.aside *= k;
      this.lift *= k;
    }
    if (this.drawn) this.opened = (walks ? Math.max(this.opened, OPENING.hold) : this.opened) + dt;
    const w = this.want();
    // A roll toward the camera must not end under it.
    this.camAt.lerp(w.at, Math.min(1, dt * (this.walker.roll ? 14 : 7)));
    this.look.lerp(w.look, Math.min(1, dt * 9));
    this.aim(w.fov);
  }

  /* ── What is told ─────────────────────────────────────────── */

  now(): CellarStatus {
    const listening = this.listens !== null;
    return { listening, stair: !listening && atStair(this.walker.pos) };
  }

  private say() {
    const s = this.now();
    const key = `${s.listening} ${s.stair}`;
    if (key === this.shownAs) return;
    this.shownAs = key;
    this.onStatus(s);
  }

  dispose() {
    this.gone = true;
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    this.building = null;
    this.you.dispose();
    this.glow.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
    this.env.dispose();
    this.room?.dispose();
    letGo(this.renderer);
  }
}
