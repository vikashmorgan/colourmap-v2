/**
 * Jack's place by the lake, to walk in (docs/specs/drive-jack-lake.md): the scene of
 * components/JackLake.tsx. The rules are lib/art/jack-lake.ts. The lights are always the same ones, and
 * every shader is made before the first picture.
 */

import * as THREE from 'three';
import { crocodileJack, idle, JACK_POSES } from '@/components/croc/jack';
import { groundBlob } from '@/components/drive/vehicles';
import { Bodyguard } from '@/components/mafia/bodyguards';
import { CrewGuest } from '@/components/mafia/miami-moves';
import { buildYou, type RebelView } from '@/components/mothership/rebels';
import { onFoot } from '@/components/mothership/tumble';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { later, Slices } from '@/components/space/slices';
import { Walker as Feet } from '@/components/space/walker';
import type { Aim } from '@/components/story/hud';
import { type Head, mouthOf } from '@/components/talk/framing';
import type { TowerRobot } from '@/components/tower/robots';
import {
  answer,
  BEFORE_JACK,
  BOATS,
  COLUMN,
  COMES_IN,
  closedAt,
  company,
  DECK,
  goalOf,
  goOn,
  groundAt,
  HOUSE,
  JACK,
  type LakeStage,
  newLakeTale,
  REACH,
  saidOf,
  solids,
  stepLake,
  TANK,
  viewOf,
} from '@/lib/art/jack-lake';
import type { MainCape } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import type { Choice } from '@/lib/art/outpost-tale';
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
import type { Answer } from '@/lib/art/story';
import type { Mouth } from '@/lib/art/talk';
import { type Pad, stepWalker, TownMap, type Walker } from '@/lib/art/town-walk';
import { Shoal } from './fish';
import { Boats, Guest, type Reveller } from './guests';
import { type Clock, jackHouse } from './house';
import { skin } from './kit';
import { Person } from './person';
import { palms, villas } from './shore';
import { lakeWater, MOON, nightSky, shoreSand } from './water';

export interface LakeStatus {
  stage: LakeStage;
  line: { text: string; who?: string } | null;
  choices: Choice[];
  goal: Aim | null;
}
export interface LakeOpts {
  who?: MainCharacter;
  cape?: MainCape;
  /** What you told the chief of the lizard men you are. */
  told?: Answer;
  autoplay?: boolean;
}

const PIECE = 14;
const YOUR_SCALE = 1.3;
const CAMERA = { back: 7.2, up: 1.4, head: 3, side: 1.7 };
/** The first look: low over the jetty from behind you, then in to your shoulder. */
const OPENING = { back: 16, hold: 1.6, glide: 3 };
/** They turn to you from this near (m). */
const SEES = 7;

/** The middle of Jack's head as he stands there. */
const JACK_HEAD: Head = { at: new THREE.Vector3(JACK.x, DECK.y + 4.85, JACK.z), size: 2.7 };

export class LakeScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(56, 1, 0.2, 900);
  readonly tale = newLakeTale();
  pad: Pad = { x: 0, y: 0, run: false };
  walker: Walker = { pos: [COMES_IN.x, COMES_IN.z], yaw: COMES_IN.yaw, speed: 0 };
  onStatus: (s: LakeStatus) => void = () => {};
  onStage: (s: LakeStage) => void = () => {};
  private map = new TownMap(REACH, groundAt, closedAt);
  private building: Slices<void> | null;
  private budget: FrameBudget;
  private phone: boolean;
  private env: THREE.Texture;
  private skin: THREE.Material;
  private clock: Clock = { value: 0 };
  private you: RebelView;
  private feet: Feet;
  private jack: TowerRobot | null = null;
  private shoal: Shoal | null = null;
  private boats: Boats | null = null;
  private guests: Reveller[] = [];
  /** His bodyguards, then the Miami crew. */
  private guards: (Bodyguard | CrewGuest)[] = [];
  private there: ReturnType<typeof company>;
  private posts: { x: number; z: number; yaw: number }[];
  private blobs: THREE.InstancedMesh;
  /** A lamp that goes with you, and one on Jack's face while he speaks. */
  private lamp = new THREE.PointLight('#ff9a48', 9, 13, 1.5);
  private face = new THREE.PointLight('#ffc890', 14, 13, 1.4);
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

  constructor(
    canvas: HTMLCanvasElement,
    private opts: LakeOpts = {},
  ) {
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    this.there = company(this.phone);
    this.posts = [...this.there.guards, ...this.there.crew];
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
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.5;
    this.scene.background = new THREE.Color('#0a0c0b');
    this.skin = skin(this.env, !this.phone);
    this.light();
    this.you = buildYou(opts.who ?? 'yellow', this.env, !this.phone, opts.cape ?? 'none');
    this.you.group.scale.setScalar(YOUR_SCALE);
    const { leg, wide } = this.you.build;
    this.feet = new Feet({ leg: leg * YOUR_SCALE, wide: wide * YOUR_SCALE }, { floor: groundAt });
    this.scene.add(nightSky(), this.you.group);
    const blob = groundBlob('#000000', 2.4, 2.4, false, 0.6);
    this.blobs = new THREE.InstancedMesh(
      (blob.geometry as THREE.BufferGeometry).rotateX(-Math.PI / 2),
      blob.material as THREE.Material,
      this.there.guests.length + 2 + this.posts.length,
    );
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = 5;
    this.scene.add(this.blobs);
    this.building = new Slices(() => this.build());
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  private light() {
    const hemi = new THREE.HemisphereLight('#8a7f62', '#143a24', 0.75);
    const moon = new THREE.DirectionalLight('#ffdcae', 0.6);
    moon.position.copy(MOON).multiplyScalar(100);
    const at = (c: string, power: number, reach: number, x: number, y: number, z: number) => {
      const l = new THREE.PointLight(c, power, reach, 1.5);
      l.position.set(x, DECK.y + y, z);
      return l;
    };
    this.scene.add(
      hemi,
      moon,
      // The rooms, the front of the terrace, the juice, and green up from the water.
      at('#ff9c40', 130, 26, 0, HOUSE.high - 1.6, 2.5),
      at('#ffa650', 90, 24, 5, HOUSE.high - 1, 14),
      at('#ff9a28', 40, 15, COLUMN.x - 1, 3, COLUMN.z + 2.4),
      at('#4fe08a', 34, 15, TANK.x - 0.5, 3, TANK.z + 3.6),
      at('#4fe08a', 60, 26, -4, -1.4, 21),
      this.lamp,
      this.face,
    );
    this.face.position.set(-0.6, DECK.y + 4.6, 17.6);
  }

  private build() {
    const fine = !this.phone;
    const { scene, clock } = this;
    later(() => scene.add(shoreSand(), lakeWater(clock)));
    later(() => scene.add(palms(), villas(this.skin)));
    later(() => scene.add(jackHouse(this.skin, clock, fine)));
    later(() => {
      this.shoal = new Shoal(this.skin, fine);
      scene.add(this.shoal.group);
    });
    this.there.guests.forEach((g, i) => {
      later(() => {
        const v =
          g.who === 'robot'
            ? new Guest(i, this.skin, fine)
            : new Person(g.who, g.deed, this.skin, fine);
        if (g.mirror && v instanceof Person) v.mirror();
        v.group.position.set(g.x, DECK.y, g.z);
        v.group.rotation.y = g.yaw;
        this.guests[i] = v;
        scene.add(v.group);
      });
    });
    later(() => {
      this.boats = new Boats(BOATS, this.skin, false);
      scene.add(this.boats.group);
    });
    later(() => {
      this.jack = crocodileJack(this.env, this.phone ? 0.4 : 0.7);
      this.jack.group.position.set(JACK.x, DECK.y, JACK.z);
      this.jack.group.rotation.y = JACK.yaw;
      scene.add(this.jack.group);
    });
    this.there.guards.forEach((g, i) => {
      later(() => {
        const v = new Bodyguard(g.who, this.env, this.phone ? 0.3 : 0.7, 7 + i * 6.5);
        v.group.position.set(g.x, DECK.y, g.z);
        v.group.rotation.y = g.yaw;
        this.guards[i] = v;
        scene.add(v.group);
      });
    });
    this.there.crew.forEach((g, i) => {
      later(() => {
        const v = new CrewGuest(g.who, g.act, this.env, this.phone ? 0.3 : 0.4, i * 3.7);
        v.group.position.set(g.x, DECK.y, g.z);
        v.group.rotation.y = g.yaw;
        this.guards[this.there.guards.length + i] = v;
        scene.add(v.group);
      });
    });
    later(() => {
      for (const s of solids(this.there)) this.map.stand(...s);
      this.snapCamera();
    });
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.zoom();
    this.camera.updateProjectionMatrix();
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
    this.aside = THREE.MathUtils.clamp(this.aside - dx * 0.006, -2.6, 2.6);
    this.lift = THREE.MathUtils.clamp(this.lift - dy * 0.005, -0.35, 0.95);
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
    if (this.drawn) this.step(dt);
    this.drawPeople(dt);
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
    this.opened = 0;
    this.drawn = true;
    this.snapCamera();
    this.say();
  }

  private step(dt: number) {
    this.follow(stepLake(this.tale, this.walker.pos, dt, this.opts.told));
    if (this.tale.stage === 'jack') this.walker.speed = 0;
    else stepWalker(this.walker, this.pad, this.map, dt);
    this.say();
  }

  private follow(stage: LakeStage | null) {
    if (!stage) return;
    this.pad = { x: 0, y: 0, run: false };
    if (stage === 'jack') {
      dropRoll(this.walker);
      this.walker.speed = 0;
      this.walker.pos = [...BEFORE_JACK];
      this.walker.yaw = Math.atan2(JACK.x - BEFORE_JACK[0], JACK.z - BEFORE_JACK[1]);
    }
    this.aside = this.lift = 0;
    this.snapCamera();
    this.onStage(stage);
  }

  /** Rolls the way the stick points; not while Jack speaks. */
  roll(): boolean {
    return this.drawn && this.tale.stage !== 'jack' && startRoll(this.walker, this.pad);
  }

  /** Where Jack's face is on the screen. */
  mouth(): Mouth | null {
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    return mouthOf(this.camera, JACK_HEAD, w, h);
  }

  goOn() {
    this.follow(goOn(this.tale, this.opts.told));
    this.say();
  }

  answer(id: string) {
    answer(this.tale, id, this.opts.told);
    this.say();
  }

  private drawPeople(dt: number) {
    const t = this.clock.value;
    const { pos, yaw, roll } = this.walker;
    const y = groundAt(...pos);
    const at = new THREE.Matrix4();
    this.you.group.position.set(pos[0], y, pos[1]);
    this.you.group.rotation.set(0, yaw, 0);
    this.you.group.visible = this.boom > 2.4;
    onFoot(this.you, this.feet, roll, t, dt);
    this.you.flow(dt);
    this.lamp.position.set(
      pos[0] - Math.sin(yaw + 0.9) * 3.4,
      y + 4.4,
      pos[1] - Math.cos(yaw + 0.9) * 3.4,
    );
    this.shoal?.update(t);
    this.boats?.update(t, dt);
    this.jack?.pose(idle(JACK_POSES.toast, t));
    const film = this.tale.stage === 'jack';
    const live = (g: Reveller, p: { x: number; z: number; yaw: number }) => {
      const [dx, dz] = [pos[0] - p.x, pos[1] - p.z];
      const turn = Math.atan2(dx, dz) - p.yaw;
      const near = Math.hypot(dx, dz) < SEES;
      g.update(t, near ? Math.atan2(Math.sin(turn), Math.cos(turn)) : null, dt);
      // Nobody stands between you and the camera.
      g.group.visible = film || Math.hypot(p.x - this.camAt.x, p.z - this.camAt.z) > 1.6;
    };
    this.guests.forEach((g, i) => {
      live(g, this.there.guests[i]);
    });
    this.guards.forEach((g, i) => {
      live(g, this.posts[i]);
      const { x, z } = this.posts[i];
      this.blobs.setMatrixAt(
        this.there.guests.length + 2 + i,
        at.makeTranslation(x, DECK.y + 0.03, z),
      );
    });
    this.blobs.count = this.there.guests.length + 2 + this.guards.length;
    this.there.guests.forEach((p, i) => {
      this.blobs.setMatrixAt(i, at.setPosition(p.x, DECK.y + 0.03, p.z));
    });
    this.blobs.setMatrixAt(this.there.guests.length, at.setPosition(pos[0], y + 0.04, pos[1]));
    this.blobs.setMatrixAt(
      this.there.guests.length + 1,
      at.makeScale(1.7, 1, 1.7).setPosition(JACK.x, DECK.y + 0.03, JACK.z),
    );
    this.blobs.instanceMatrix.needsUpdate = true;
  }

  /* ── The camera ───────────────────────────────────────────── */

  /** 1 at the first look, 0 once the camera is at your shoulder. */
  private get opening(): number {
    const k = Math.min(1, Math.max(0, (this.opened - OPENING.hold) / OPENING.glide));
    return 1 - k * k * (3 - 2 * k);
  }

  private want(): { at: THREE.Vector3; look: THREE.Vector3; fov: number } {
    const tall = this.camera.aspect < 1;
    const v = viewOf(this.tale, tall);
    if (v)
      return { at: new THREE.Vector3(...v.at), look: new THREE.Vector3(...v.look), fov: v.fov };
    const { pos, yaw } = this.walker;
    const way = yaw + this.aside;
    const [fx, fz] = [Math.sin(way), Math.cos(way)];
    const head = new THREE.Vector3(pos[0], groundAt(...pos) + CAMERA.head, pos[1]);
    const far = this.map.clear(pos[0], pos[1], -fx, -fz, CAMERA.back);
    // It comes in at once when something is behind you, and goes back out slowly.
    this.boom = far < this.boom ? far : this.boom + (far - this.boom) * 0.05;
    const near = this.boom / CAMERA.back;
    const o = this.opening;
    const back = this.boom + (OPENING.back - this.boom) * o;
    const side = CAMERA.side * near * Math.min(1, this.camera.aspect * 1.2) * (1 + o);
    const at = new THREE.Vector3(
      head.x - fx * back - fz * side,
      head.y + Math.max(0.3, CAMERA.up - this.lift * 2.4) * near,
      head.z - fz * back + fx * side,
    );
    at.y = Math.max(at.y, groundAt(at.x, at.z) + 0.7, 0.8);
    // Under the roof it stays under the roof.
    if (Math.hypot(at.x, at.z) < HOUSE.eaves + 1) at.y = Math.min(at.y, DECK.y + HOUSE.high - 0.6);
    return {
      at,
      look: new THREE.Vector3(
        head.x + fx * 30 - fz * side,
        head.y + 0.4 + this.lift * 45,
        head.z + fz * 30 + fx * side,
      ),
      fov: tall ? 70 : 56,
    };
  }

  private zoom(fov = this.want().fov) {
    if (Math.abs(fov - this.camera.fov) < 0.01) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  private snapCamera() {
    this.boom = CAMERA.back;
    const w = this.want();
    this.camAt.copy(w.at);
    this.look.copy(w.look);
    this.aim(w.fov);
  }

  private aim(fov: number) {
    this.zoom(fov);
    this.camera.position.copy(this.camAt);
    this.camera.lookAt(this.look);
  }

  private moveCamera(dt: number) {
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

  now(): LakeStatus {
    const { pos, yaw } = this.walker;
    const goal = goalOf(this.tale, pos);
    const a = goal ? yaw - Math.atan2(goal.at[0] - pos[0], goal.at[1] - pos[1]) : 0;
    return {
      stage: this.tale.stage,
      ...saidOf(this.tale, this.opts.told),
      goal: goal && {
        name: goal.name,
        far: goal.far,
        side: Math.atan2(Math.sin(a), Math.cos(a)),
      },
    };
  }

  private say() {
    const s = this.now();
    const key = JSON.stringify([
      s.stage,
      s.line,
      s.choices.length,
      s.goal && [s.goal.name, s.goal.far, Math.round(s.goal.side * 20)],
    ]);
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
    this.jack?.dispose();
    for (const g of this.guards) g.dispose();
    for (const g of this.guests) if (g instanceof Person) g.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
    this.env.dispose();
    letGo(this.renderer);
  }
}
