/**
 * One of the communists' three rooms, to walk in (docs/specs/drive-communist-insides.md): the scene of
 * components/CommuneRoom.tsx. Where you can go is lib/art/communist-insides.ts. The room stays as big as it
 * was made; you and the camera are drawn `SIZE` times smaller, and walk on a map that is `SIZE` times as big.
 */

import * as THREE from 'three';
import { groundBlob } from '@/components/drive/vehicles';
import { roomLight } from '@/components/jazz/skins';
import { buildYou, type RebelView } from '@/components/mothership/rebels';
import { onFoot } from '@/components/mothership/tumble';
import { Glow } from '@/components/space/glow';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { later, Slices } from '@/components/space/slices';
import { Walker as Feet } from '@/components/space/walker';
import {
  atDoor,
  backFrom,
  nearRadio,
  PLANS,
  type Plan,
  type RoomId,
  SIZE,
} from '@/lib/art/communist-insides';
import { shotOf } from '@/lib/art/jazz-cellar';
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
import { generalHall } from './general-hall';
import { hallFolk } from './hall-folk';
import { pit } from './pit';
import { pitFolk } from './pit-folk';
import type { Many, P3, Room } from './room';
import { works } from './works';
import { worksFolk } from './works-folk';

export interface InsideStatus {
  /** You have stopped to look around, and see the room as in a film. */
  looking: boolean;
  /** You stand at the door. */
  door: boolean;
}
export interface InsideOpts {
  room: RoomId;
  who?: MainCharacter;
  cape?: MainCape;
  autoplay?: boolean;
}
interface Folk {
  group: THREE.Group;
  each: THREE.Group[];
  update(t: number): void;
}
type Built = Room & { eye: P3; env?: number };
const ROOMS: Record<
  RoomId,
  {
    room: (fine: boolean, many: Many) => Built;
    folk: (env: THREE.Texture, fine: boolean, many: Many) => Folk;
  }
> = {
  hall: { room: generalHall, folk: hallFolk },
  works: { room: works, folk: worksFolk },
  pit: { room: pit, folk: pitFolk },
};

const PIECE = 14;
/** How big you are in the room, where 1.8 m is a man. */
const YOU = 1.3 / SIZE;
const CAMERA = { back: 3.9, up: 0.8, head: 1.8, side: 0.9 };
const OPENING = { hold: 1.8, glide: 3.2 };
/** Nobody stands nearer to the camera than this (m), and you are not drawn when it is in your neck. */
const CLEAR = 0.95;
const NECK = 1.15;

/** Marks on the map all that stands in the way: the room itself, without its floor and its air. */
function readRoom(map: TownMap, group: THREE.Group) {
  group.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return;
    if (o.material instanceof THREE.ShaderMaterial) return;
    later(() => {
      const p = o.geometry.attributes.position;
      const at = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++)
        v.fromBufferAttribute(p, i)
          .applyMatrix4(o.matrixWorld)
          .multiplyScalar(SIZE)
          .toArray(at, i * 3);
      map.read(at, o.geometry.index?.array ?? Uint32Array.from({ length: p.count }, (_, i) => i));
    });
  });
}

export class InsideScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(56, 1, 0.1, 160);
  readonly plan: Plan;
  pad: Pad = { x: 0, y: 0, run: false };
  /** On the map, which is `SIZE` times as big as the room. */
  walker: Walker;
  onStatus: (s: InsideStatus) => void = () => {};
  /** How near you are to where the room's sound comes from, 0 to 1. */
  onNear: (near: number) => void = () => {};
  private wasNear = -1;
  /** What you walk into, and what the camera would: the same without the people. */
  readonly map: TownMap;
  private walls: TownMap;
  private building: Slices<void> | null;
  private budget: FrameBudget;
  private phone: boolean;
  private env: THREE.Texture;
  private light: THREE.Texture | null = null;
  private room: Built | null = null;
  folk: Folk | null = null;
  private you: RebelView;
  private feet: Feet;
  private blob: THREE.Mesh;
  private glow = new Glow();
  private clock = 0;
  private looks: number | null = null;
  private aside = 0;
  private lift = 0;
  private boom = CAMERA.back;
  private high = 0;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();
  private opened = 0;
  private last = 0;
  private raf = 0;
  private asked = false;
  private drawn = false;
  private gone = false;
  private shownAs = '';

  constructor(canvas: HTMLCanvasElement, opts: InsideOpts) {
    const plan = PLANS[opts.room];
    this.plan = plan;
    const { x, z, yaw } = plan.comesIn;
    this.walker = { pos: [x * SIZE, z * SIZE], yaw, speed: 0 };
    const ground = (gx: number, gz: number) => plan.ground(gx / SIZE, gz / SIZE) * SIZE;
    const closed = (gx: number, gz: number) => plan.closed(gx / SIZE, gz / SIZE);
    this.map = new TownMap(plan.reach * SIZE, ground, closed);
    this.walls = new TownMap(plan.reach * SIZE, ground, closed);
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
    r.toneMappingExposure = 1.1;
    // The lamps hang still, and so do the shadows: they are made once.
    r.shadowMap.enabled = !this.phone;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    this.glow.on = !this.phone;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color('#0a0605');
    this.you = buildYou(opts.who ?? 'yellow', this.env, !this.phone, opts.cape ?? 'none');
    this.you.group.scale.setScalar(YOU);
    const { leg, wide } = this.you.build;
    this.feet = new Feet({ leg: leg * YOU, wide: wide * YOU }, { floor: plan.ground });
    this.blob = groundBlob('#000000', 1.35, 1.35, false, 0.6) as THREE.Mesh;
    this.blob.geometry.rotateX(-Math.PI / 2);
    this.blob.renderOrder = 5;
    this.scene.add(this.you.group, this.blob);
    this.building = new Slices(() => this.build(opts.room));
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  private build(id: RoomId) {
    const many: Many = this.phone ? 'few' : 'most';
    later(() => {
      this.room = ROOMS[id].room(false, many);
      this.room.dress(this.env);
      this.scene.add(this.room.group);
      this.scene.environmentIntensity = this.room.env ?? 1;
    });
    later(() => {
      if (!this.room) return;
      readRoom(this.map, this.room.group);
      readRoom(this.walls, this.room.group);
    });
    later(() => {
      this.folk = ROOMS[id].folk(this.env, false, many);
      this.scene.add(this.folk.group);
    });
    later(() => {
      for (const [x, z, r] of this.plan.solids) this.map.stand(x * SIZE, z * SIZE, r * SIZE);
      for (const { position: p } of this.folk?.each ?? [])
        if (p.y < 1.5) this.map.stand(p.x * SIZE, p.z * SIZE, 0.3 * SIZE);
      this.renderer.shadowMap.needsUpdate = true;
    });
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    if (this.looks !== null || !this.drawn) this.snapCamera();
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
    if (this.looks !== null) return;
    this.aside = THREE.MathUtils.clamp(this.aside - dx * 0.006, -2.6, 2.6);
    this.lift = THREE.MathUtils.clamp(this.lift - dy * 0.005, -0.35, 0.8);
  }

  /** You stop to look around, or go on your way. */
  lookAround(on = this.looks === null) {
    if (!this.drawn || on === (this.looks !== null)) return;
    this.looks = on ? 0 : null;
    this.pad = { x: 0, y: 0, run: false };
    dropRoll(this.walker);
    this.walker.speed = 0;
    this.opened = OPENING.hold + OPENING.glide;
    this.aside = this.lift = 0;
    this.snapCamera();
    this.say();
  }

  roll(): boolean {
    return this.drawn && this.looks === null && startRoll(this.walker, this.pad);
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
    if (this.drawn) {
      if (this.looks !== null) this.looks += dt;
      else stepWalker(this.walker, this.pad, this.map, dt);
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
    const { room, folk, light: before } = this;
    if (!room || before) return;
    const people = [this.you.group, this.blob, folk?.group];
    for (const o of people) if (o) o.visible = false;
    this.light = roomLight(this.renderer, this.scene, new THREE.Vector3(...room.eye));
    for (const o of people) if (o) o.visible = true;
    const light = this.light;
    room.dress(light);
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[])
        if (m.envMap === this.env) m.envMap = light;
    });
    this.scene.environment = light;
  }

  /** Where you are in the room. */
  private get here(): [number, number] {
    const [x, z] = this.walker.pos;
    return [x / SIZE, z / SIZE];
  }

  private drawPeople(dt: number) {
    const [x, z] = this.here;
    const y = this.plan.ground(x, z);
    // Up a step at once with the feet, the body a little after.
    this.high += (y - this.high) * Math.min(1, dt * 12);
    this.you.group.position.set(x, this.high, z);
    this.you.group.rotation.set(0, this.walker.yaw, 0);
    const { x: cx, z: cz } = this.camAt;
    // The pictures are of the room, without you.
    this.you.group.visible = this.looks === null && Math.hypot(x - cx, z - cz) > NECK;
    this.blob.visible = this.looks === null;
    this.blob.position.set(x, y + 0.025, z);
    onFoot(this.you, this.feet, this.walker.roll, this.clock, dt);
    this.you.flow(dt);
    this.room?.update(this.clock);
    this.folk?.update(this.clock);
    for (const s of this.folk?.each ?? [])
      s.visible = Math.hypot(s.position.x - cx, s.position.z - cz) > CLEAR;
  }

  /* ── The camera ───────────────────────────────────────────── */

  /** 1 at the first look, 0 once the camera is at your shoulder. */
  private get opening(): number {
    const k = Math.min(1, Math.max(0, (this.opened - OPENING.hold) / OPENING.glide));
    return 1 - k * k * (3 - 2 * k);
  }

  private isOpen = (x: number, z: number) => this.walls.open(x * SIZE, z * SIZE);

  private want(): { at: THREE.Vector3; look: THREE.Vector3; fov: number } {
    const { plan } = this;
    const tall = this.camera.aspect < 1;
    if (this.looks !== null) {
      const { shot, k } = shotOf(plan.shots, this.looks);
      return {
        at: new THREE.Vector3(...shot.at).lerp(new THREE.Vector3(...shot.to), k),
        look: new THREE.Vector3(...shot.look),
        // Held upright, a phone sees less to the sides: it looks wider to keep them all in.
        fov: tall ? Math.min(86, shot.fov * 1.4) : shot.fov,
      };
    }
    const [x, z] = this.here;
    const way = this.walker.yaw + this.aside;
    const [fx, fz] = [Math.sin(way), Math.cos(way)];
    const far = backFrom(plan, x, z, -fx, -fz, CAMERA.back, this.isOpen);
    // It comes in at once when a wall is behind you, and goes back out slowly.
    this.boom = far < this.boom ? far : this.boom + (far - this.boom) * 0.05;
    const near = this.boom / CAMERA.back;
    const [bx, bz] = [x - fx * this.boom, z - fz * this.boom];
    const wide = CAMERA.side * near * Math.min(1, this.camera.aspect * 1.2);
    const side = backFrom(plan, bx, bz, -fz, fx, wide + 0.3, this.isOpen) - 0.3;
    const aside = Math.max(0, Math.min(wide, side));
    const y = this.high + CAMERA.head;
    const at = new THREE.Vector3(
      bx - fz * aside,
      Math.min(plan.roof, Math.max(this.high + 0.5, y + (CAMERA.up - this.lift * 1.6) * near)),
      bz + fx * aside,
    );
    const look = new THREE.Vector3(
      x + fx * 18 - fz * aside,
      y + 0.1 + this.lift * 28,
      z + fz * 18 + fx * aside,
    );
    const o = this.opening;
    return {
      at: at.lerp(new THREE.Vector3(...plan.first.at), o),
      look: look.lerp(new THREE.Vector3(...plan.first.look), o),
      fov: tall ? 70 : 56,
    };
  }

  private snapCamera() {
    this.high = this.plan.ground(...this.here);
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
    if (this.looks !== null) {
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

  now(): InsideStatus {
    const looking = this.looks !== null;
    return { looking, door: !looking && atDoor(this.plan, ...this.here) };
  }

  private say() {
    const near = Math.round(nearRadio(this.plan, ...this.here) * 20) / 20;
    if (near !== this.wasNear) {
      this.wasNear = near;
      this.onNear(near);
    }
    const s = this.now();
    const key = `${s.looking} ${s.door}`;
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
    this.light?.dispose();
    letGo(this.renderer);
  }
}
