/**
 * The mafia's restaurant, to walk in and eat in (docs/specs/drive-mafia-restaurant.md): the scene of
 * components/MafiaRestaurant.tsx. Where you can go is lib/art/mafia-restaurant.ts. The room is drawn
 * `SIZE` times as big; you and the camera are in the game's own metres.
 */

import * as THREE from 'three';
import { groundBlob } from '@/components/drive/vehicles';
import type { Bar } from '@/components/jazz/cellar';
import { roomLight } from '@/components/jazz/skins';
import { Kit, place, skin, V } from '@/components/lake/kit';
import { ownHand } from '@/components/mafia/family';
import { buildYou, type RebelView } from '@/components/mothership/rebels';
import { onFoot } from '@/components/mothership/tumble';
import { Glow } from '@/components/space/glow';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { later, Slices } from '@/components/space/slices';
import { Walker as Feet } from '@/components/space/walker';
import {
  atDoor,
  BITE,
  BITES,
  backFrom,
  COMES_IN,
  closedAt,
  FORKED,
  forkAt,
  HALL,
  PLATE,
  REACH,
  radioAt,
  SEAT,
  SHOTS,
  SIZE,
  solids,
} from '@/lib/art/mafia-restaurant';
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
import { Family } from './guests';
import { Photograph } from './photograph';
import { restaurant } from './room';
import { fork, pasta } from './tableware';

export interface RestaurantStatus {
  /** You sit at the table of the Boss. */
  sitting: boolean;
  /** You stand at the door to the street. */
  door: boolean;
  /** Mouthfuls left on your plate. */
  left: number;
}
export interface RestaurantSceneOpts {
  who?: MainCharacter;
  cape?: MainCape;
  autoplay?: boolean;
}

const PIECE = 14;
const YOUR_SCALE = 1.3;
const CAMERA = { back: 6, up: 1.1, head: 2.75, side: 1.5 };
/** The first look: the whole room from the door, the Boss at the end of it. */
const OPENING = {
  at: V(0.25, 1.3, 5.9).multiplyScalar(SIZE),
  look: V(-0.1, 1.4, -6).multiplyScalar(SIZE),
  fov: 36,
  hold: 2.4,
  glide: 3,
};
/** The colours of the street go out of the picture in this time (s). */
const FADES = 2.2;
const CLEAR = 1.5;
const EXPOSED = 1.35;
const OVER_PLATE = 1.08;

/** The fork in your fist: where the fist holds it, which way it points, and how far its tines are. */
const FIST = V(0.012, 0.005, 0.085);
const FORKWARD = V(0, 0.72, 0.7).normalize();
const GRIPPED = 0.055;
const TINES = GRIPPED + 0.1;
/** A hand by where its fingers and its thumb point. */
const turned = (fingers: THREE.Vector3, thumb: THREE.Vector3) => {
  const z = fingers.normalize();
  const x = thumb.cross(z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z),
  );
};
/** Before you, on the plate, at your mouth: where the tines are, and how your hand is turned. */
const EATING = [
  { tip: V(0.13, 0.11, 0.03), turn: turned(V(-0.6, -0.15, -0.8), V(-0.6, -0.45, 0.4)) },
  { tip: V(0.01, 0.05, 0), turn: turned(V(-0.55, -0.2, -0.8), V(-0.6, -0.75, 0.3)) },
  { tip: V(0.03, 0.55, 0.52), turn: turned(V(-0.6, 0.6, -0.4), V(-0.5, 0.1, 0.9)) },
];

export class RestaurantScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(54, 1, 0.12, 90);
  readonly print = new Photograph();
  pad: Pad = { x: 0, y: 0, run: false };
  walker: Walker = { pos: [COMES_IN.x, COMES_IN.z], yaw: COMES_IN.yaw, speed: 0 };
  onStatus: (s: RestaurantStatus) => void = () => {};
  /** How near the radio in the kitchen is. */
  onNear: (near: number) => void = () => {};
  private map = new TownMap(REACH, () => 0, closedAt);
  private building: Slices<void> | null;
  private budget: FrameBudget;
  private phone: boolean;
  private env: THREE.Texture;
  private light: THREE.Texture | null = null;
  private bar: Bar | null = null;
  private folk: Family | null = null;
  private you: RebelView;
  private feet: Feet;
  private blob: THREE.Mesh;
  private glow = new Glow();
  /** Your plate, one shape for each mouthful left on it, and the hand with the fork. */
  private plates: THREE.Mesh[] = [];
  private hand = new THREE.Group();
  private held = new THREE.Group();
  private wound: THREE.Mesh | null = null;
  private clock = 0;
  private sits = false;
  private left = BITES;
  private bite: number | null = null;
  private shown = 0;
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

  constructor(canvas: HTMLCanvasElement, opts: RestaurantSceneOpts = {}) {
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
    r.toneMappingExposure = EXPOSED;
    // Nothing that casts a shadow moves much: they are made once. The blinds need theirs on a phone too.
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    this.glow.on = !this.phone;
    this.print.strength = 0;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color('#050403');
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
    const inside = new THREE.Group();
    inside.scale.setScalar(SIZE);
    this.scene.add(inside);
    later(() => {
      this.bar = restaurant({ fine: !this.phone, size: SIZE, lamps: this.phone ? 'few' : 'all' });
      this.bar.dress(this.env);
      this.scene.add(this.bar.group);
    });
    later(() => {
      this.folk = new Family(this.env, 0.4, this.phone ? 'few' : 'all');
      inside.add(this.folk.group);
    });
    later(() => inside.add(this.lay()));
    later(() => {
      for (const s of solids()) this.map.stand(...s);
      this.renderer.shadowMap.needsUpdate = true;
    });
  }

  /** What only you use: your pasta, less with every mouthful, and your fork. */
  private lay(): THREE.Group {
    const g = new THREE.Group();
    const look = skin(this.env, !this.phone);
    const piece = (fill: (k: Kit) => void) => {
      const k = new Kit(!this.phone);
      fill(k);
      const m = new THREE.Mesh(k.done(), look);
      m.receiveShadow = true;
      return m;
    };
    for (let i = 1; i <= BITES; i++) {
      const m = piece((k) => pasta(k, place(...PLATE), 20, i / BITES));
      this.plates.push(m);
      g.add(m);
    }
    const silver = piece((k) => fork(k, place(0, 0, -GRIPPED)));
    this.wound = piece((k) => pasta(k, place(0, 0, 0, 0, 0.34), 4, 0.6));
    this.wound.rotation.set(-Math.PI / 2, 0, 0);
    this.wound.position.set(0, 0.005, -TINES + 0.02);
    this.held.add(silver, this.wound);
    this.held.position.copy(FIST);
    this.held.quaternion.setFromUnitVectors(V(0, 0, -1), FORKWARD);
    this.hand.add(ownHand(this.env, this.phone ? 0.5 : 1), this.held);
    g.add(this.hand);
    this.serve();
    return g;
  }

  /** Shows what is left on your plate. */
  private serve() {
    this.plates.forEach((p, i) => {
      p.visible = i === this.left - 1;
    });
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    if (this.sits || !this.drawn) this.snapCamera();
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
    const [w, up] = this.sits ? [0.9, 0.35] : [2.6, 0.8];
    this.aside = THREE.MathUtils.clamp(this.aside - dx * 0.006, -w, w);
    this.lift = THREE.MathUtils.clamp(this.lift - dy * 0.005, -0.35, up);
  }

  /** You sit down at his table, or get up. */
  sit(on = !this.sits) {
    if (!this.drawn || on === this.sits) return;
    this.sits = on;
    // The lamp hangs right over your plate.
    this.renderer.toneMappingExposure = on ? OVER_PLATE : EXPOSED;
    this.pad = { x: 0, y: 0, run: false };
    dropRoll(this.walker);
    this.walker.speed = 0;
    this.opened = OPENING.hold + OPENING.glide;
    this.aside = this.lift = 0;
    this.bite = null;
    if (on) this.left = BITES;
    this.serve();
    this.snapCamera();
    this.say();
  }

  /** A mouthful; from a clean plate, another plate. */
  eat() {
    if (!this.sits || (this.bite !== null && this.bite < FORKED)) return;
    if (this.left === 0) this.left = BITES;
    this.bite = 0;
    this.aside = this.lift = 0;
    this.serve();
    this.say();
  }

  roll(): boolean {
    return this.drawn && !this.sits && startRoll(this.walker, this.pad);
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
        // A device that has to draw fewer pixels does without the glow; the photograph stays.
        if (ratio < 1) this.glow.on = false;
      }
    }
    this.clock += dt;
    if (this.drawn) {
      this.print.strength = Math.min(1, this.print.strength + dt / FADES);
      if (this.bite !== null) this.chew(dt);
      else if (!this.sits) stepWalker(this.walker, this.pad, this.map, dt);
      this.say();
    }
    this.moveCamera(dt);
    this.drawPeople(dt);
    if (this.building) return;
    if (!this.asked) {
      this.asked = true;
      void this.open();
    }
    if (!this.drawn) return;
    this.renderer.render(this.scene, this.camera);
    this.glow.draw(this.renderer, 'jungle', this.camera, null);
    this.print.draw(this.renderer, this.clock);
  }

  private chew(dt: number) {
    const before = this.bite as number;
    const now = before + dt;
    this.bite = now;
    const lifted = BITE.down + BITE.wind;
    if (before < lifted && now >= lifted) {
      this.left--;
      this.serve();
    }
    if (before < FORKED && now >= FORKED) this.shown++;
    if (now >= FORKED + BITE.look) this.bite = null;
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
    const people = [this.you.group, this.blob, this.folk?.group, this.hand];
    for (const o of people) if (o) o.visible = false;
    this.light = roomLight(this.renderer, this.scene, V(0, 1.7, 0.5).multiplyScalar(SIZE));
    for (const o of people) if (o) o.visible = true;
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[])
        if (m.envMap === this.env) m.envMap = this.light;
    });
    this.scene.environment = this.light;
  }

  private drawPeople(dt: number) {
    const { pos, yaw, roll } = this.walker;
    this.you.group.position.set(pos[0], 0, pos[1]);
    this.you.group.rotation.set(0, yaw, 0);
    const near = Math.hypot(pos[0] - this.camAt.x, pos[1] - this.camAt.z);
    this.you.group.visible = this.blob.visible = !this.sits && near > 2;
    this.blob.position.set(pos[0], 0.04, pos[1]);
    onFoot(this.you, this.feet, roll, this.clock, dt);
    this.you.flow(dt);
    this.bar?.update(this.clock);
    this.folk?.update(this.clock);
    for (const s of this.folk?.seats ?? []) {
      const [x, z] = [s.position.x * SIZE, s.position.z * SIZE];
      s.visible = this.sits || Math.hypot(x - this.camAt.x, z - this.camAt.z) > CLEAR;
    }
    this.moveFork();
    this.onNear(
      this.sits ? radioAt(SEAT.at[0] * SIZE, SEAT.at[2] * SIZE) : radioAt(pos[0], pos[1]),
    );
  }

  private moveFork() {
    this.hand.visible = this.sits && !this.film;
    if (!this.hand.visible) return;
    const f = this.bite === null ? forkAt(0) : forkAt(this.bite);
    const [a, b] = [EATING[f.from], EATING[f.to]];
    this.hand.quaternion.slerpQuaternions(a.turn, b.turn, f.k);
    const winds = f.wound < 1 ? f.wound : 0;
    this.held.quaternion
      .setFromUnitVectors(V(0, 0, -1), FORKWARD)
      .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), winds * Math.PI * 4));
    // The hand goes where its fork has to be.
    const reach = FORKWARD.clone()
      .multiplyScalar(TINES)
      .add(FIST)
      .applyQuaternion(this.hand.quaternion);
    this.hand.position
      .set(...PLATE)
      .add(a.tip.clone().lerp(b.tip, f.k))
      .sub(reach);
    if (this.wound) this.wound.visible = f.wound > 0.5;
  }

  /* ── The camera ───────────────────────────────────────────── */

  /** You have looked up from your plate, and see a photograph. */
  private get film(): boolean {
    return this.bite !== null && this.bite >= FORKED;
  }

  /** 1 at the first look, 0 once the camera is at your shoulder. */
  private get opening(): number {
    const k = Math.min(1, Math.max(0, (this.opened - OPENING.hold) / OPENING.glide));
    return 1 - k * k * (3 - 2 * k);
  }

  private want(): { at: THREE.Vector3; look: THREE.Vector3; fov: number } {
    const tall = this.camera.aspect < 1;
    if (this.film) {
      const shot = SHOTS[(this.shown - 1) % SHOTS.length];
      const k = ((this.bite as number) - FORKED) / BITE.look;
      return {
        at: V(...shot.at)
          .lerp(V(...shot.to), k)
          .multiplyScalar(SIZE),
        look: V(...shot.look).multiplyScalar(SIZE),
        fov: tall ? shot.fov * 1.5 : shot.fov,
      };
    }
    if (this.sits) {
      const at = V(...SEAT.at);
      const way = V(...SEAT.look).sub(at);
      way.applyAxisAngle(V(0, 1, 0), this.aside);
      way.y += this.lift * 1.4;
      return {
        at: at.clone().multiplyScalar(SIZE),
        look: at.add(way).multiplyScalar(SIZE),
        fov: tall ? 74 : 67,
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
    const [w, n, s] = [HALL.half - 0.3, HALL.from + 0.3, HALL.to - 0.25].map((v) => v * SIZE);
    const at = V(
      THREE.MathUtils.clamp(pos[0] - fx * this.boom - fz * side, -w, w),
      CAMERA.head + Math.max(0.3, CAMERA.up - this.lift * 2.4) * near,
      THREE.MathUtils.clamp(pos[1] - fz * this.boom + fx * side, n, s),
    );
    at.y = THREE.MathUtils.clamp(at.y, 0.7, (HALL.high - 0.45) * SIZE);
    const look = V(
      pos[0] + fx * 30 - fz * side,
      CAMERA.head - 1.2 + this.lift * 45,
      pos[1] + fz * 30 + fx * side,
    );
    const o = this.opening;
    const fov = tall ? 68 : 54;
    return {
      at: at.lerp(OPENING.at, o),
      look: look.lerp(OPENING.look, o),
      fov: fov + ((tall ? 56 : OPENING.fov) - fov) * o,
    };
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
    if (this.sits) {
      // From one picture to the next it cuts.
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
    this.camAt.lerp(w.at, Math.min(1, dt * (this.walker.roll ? 14 : 7)));
    this.look.lerp(w.look, Math.min(1, dt * 9));
    this.aim(w.fov);
  }

  /* ── What is told ─────────────────────────────────────────── */

  now(): RestaurantStatus {
    return { sitting: this.sits, door: !this.sits && atDoor(this.walker.pos), left: this.left };
  }

  private say() {
    const s = this.now();
    const key = `${s.sitting} ${s.door} ${s.left}`;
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
    this.print.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
    this.env.dispose();
    this.light?.dispose();
    letGo(this.renderer);
  }
}
