/**
 * The neon street as a place you walk through (docs/specs/drive-neon-street.md): the street at the
 * foot of the main city's towers, the city over it, and the people out tonight. All of it is made when
 * you come in and let go of when you leave. The walking is lib/art/town-walk.ts, in the street's plan.
 */

import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { loadFolk } from '@/components/canyon/folk-pack';
import { groundBlob } from '@/components/drive/vehicles';
import { buildYou, type RebelView } from '@/components/mothership/rebels';
import { onFoot } from '@/components/mothership/tumble';
import { Helper } from '@/components/small-robots/helper';
import { dropPictures, letGo, onlyOnCard } from '@/components/space/let-go';
import { AIR, inAir, marsSkyDome, setMood, stepAir } from '@/components/space/mars-air';
import { marsCity } from '@/components/space/mars-city';
import { MARS_FOG, MARS_SKY } from '@/components/space/mars-props';
import { inNeon, lampsOut } from '@/components/space/neon-light';
import { DRY, neonStreet } from '@/components/space/neon-street';
import { spaceEnv } from '@/components/space/props';
import { later, Slices } from '@/components/space/slices';
import { Walker as Feet } from '@/components/space/walker';
import { FOLK, type Folk } from '@/components/town/folk';
import { FolkOut } from '@/components/town/folk-out';
import { NEON_FOLK } from '@/components/town/neon-folk';
import type { MainCape } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import {
  doorAt,
  NEON_START,
  OUT_OF,
  partOfStreet,
  REACH,
  type StreetDoor,
  shut,
  streetfolk,
} from '@/lib/art/neon-people';
import { NEON_STREET } from '@/lib/art/neon-street';
import { startRoll } from '@/lib/art/roll';
import type { SmallBuild } from '@/lib/art/small-robots';
import { MARS_GROUND } from '@/lib/art/space';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { standing } from '@/lib/art/stand-still';
import type { Soul } from '@/lib/art/town-people';
import { type Pad, type Spot, stepWalker, TownMap, type Walker } from '@/lib/art/town-walk';
import { DINERS_FILE, Diners } from './diners';

export interface StreetStatus {
  /** Whether the street is built and you can walk. */
  ready: boolean;
  /** The part of it you stand in. */
  part: string;
  /** The door you stand before. */
  door?: StreetDoor;
}

/** How long one piece of building may hold a frame (ms), and how many triangles are read at a time. */
const PIECE = 14;
const PATCH = 24000;
/** You, and everybody else: the doors ask for people of 3 m. */
const YOUR_SCALE = 1.3;
const THEIR_SCALE = 1.6;
/** The street lies this high over the sand (m). */
const UP = 0.9;
/** The hour: how far the night is on, and how much of the evening's red is left low in the sky. */
const HOUR = { night: 0.8, dusk: 0.65 };
/** What the wet ground mirrors with, and how much rain falls: on a phone, and not. */
const WET = { phone: { sharp: 512, drops: 900 }, full: { sharp: 1024, drops: 2600 } };
/** How brightly the neon gleams on people. */
const GLEAM = 1.3;
/** `side`: you walk a third into the picture, never in front of what you walk toward (m). */
const CAMERA = { back: 7.6, up: 1.1, head: 3.1, side: 1.7 };
/** The first look: from low and far behind you through a long lens, then in to your shoulder. */
const OPENING = { back: 24, low: 1.7, lens: 0.68, hold: 2.6, glide: 3.4 };

/** Coats with high collars first, with a few from the desert among them. */
const CAST: readonly Folk[] = [
  NEON_FOLK.pirate[0],
  NEON_FOLK.outpost[1],
  NEON_FOLK.pirate[1],
  FOLK[1],
  NEON_FOLK.pirate[3],
  FOLK[2],
  NEON_FOLK.outpost[0],
  FOLK[5],
];

export class NeonScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.2, 9000);
  pad: Pad = { x: 0, y: 0, run: false };
  walker: Walker;
  map: TownMap | null = null;
  souls: Soul[] = [];
  onStatus: (s: StreetStatus) => void = () => {};
  private building: Slices<void> | null;
  private budget: FrameBudget;
  private env: THREE.Texture | null;
  private phone: boolean;
  /** Everything that stands in the street's own plan. */
  private plan = new THREE.Group();
  private you: RebelView;
  private helper: Helper | null = null;
  private feet: Feet;
  private folk: FolkOut | null = null;
  /** Whoever cooks and eats: they come in a file, and nobody waits for them. */
  private diners: Diners | null = null;
  private gone = false;
  private blobs: THREE.InstancedMesh | null = null;
  private ticks: ((t: number) => void)[] = [];
  /** How far you look aside and up from straight ahead. */
  private aside = 0;
  private lift = 0;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();
  private boom = CAMERA.back;
  /** Seconds of the first look gone by; from its end on, the camera is yours. */
  private opened = 0;
  private t = 20;
  private last = 0;
  private raf = 0;
  private seen = false;
  private told = '';

  constructor(
    canvas: HTMLCanvasElement,
    private as: {
      who: MainCharacter;
      cape: MainCape;
      /** The small robot that comes with you (docs/specs/drive-small-robots.md). */
      helper?: SmallBuild | null;
      /** You come out of one of the street's doors. */
      outOf?: StreetDoor;
      autoplay?: boolean;
    },
  ) {
    const start = as.outOf ? OUT_OF[as.outOf] : NEON_START;
    this.walker = { ...start, pos: [...start.pos] };
    // The first look is for whoever sees the street for the first time.
    if (as.outOf) this.opened = OPENING.hold + OPENING.glide;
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
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    // Nearly all the light is the signs'.
    this.scene.environmentIntensity = 0.1;
    this.scene.background = new THREE.Color(MARS_SKY);
    this.scene.fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
    const moon = new THREE.DirectionalLight('#8a7aa8', 0.05);
    moon.position.set(-0.4, 1, 0.5);
    this.camera.layers.enable(DRY);
    this.plan.position.set(NEON_STREET.x, MARS_GROUND + UP, NEON_STREET.z);
    this.scene.add(
      new THREE.HemisphereLight('#523840', '#3a1c14', 0.5),
      moon,
      marsSkyDome(),
      this.plan,
    );
    this.you = this.makeYou();
    this.feet = this.onFeet();
    if (as.helper) this.bringHelper(as.helper);
    this.building = new Slices(() => this.build());
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (as.autoplay !== false) this.start();
  }

  /* ── Building ─────────────────────────────────────────────── */

  private build() {
    const map = new TownMap(REACH, () => 0, shut);
    later(() => {
      const street = neonStreet(this.phone ? WET.phone : WET.full);
      this.plan.add(street.group);
      this.ticks.push(street.update);
      later(() => this.readWalls(street.group, map));
    });
    later(() => {
      const city = marsCity(MARS_GROUND);
      // Parts of it come in turns of their own, so this waits for the last of them.
      later(() =>
        city.group.traverse((o) => {
          // A third of all there is to draw, and nobody sees it in water that shakes.
          o.layers.set(DRY);
          if (!(o instanceof THREE.Mesh)) return;
          // It makes room for the street, which has houses and lamps of its own.
          lampsOut(o);
          for (const m of [o.material].flat() as THREE.Material[])
            if (m.userData.air) inNeon(m, 0, true);
        }),
      );
      this.scene.add(city.group);
      this.ticks.push(city.update);
    });
    later(() => {
      this.souls = streetfolk(map);
      this.bringFolk(this.souls);
      const blob = groundBlob('#000000', 2.4, 2.4, false, 0.6);
      this.blobs = new THREE.InstancedMesh(
        (blob.geometry as THREE.BufferGeometry).rotateX(-Math.PI / 2),
        blob.material as THREE.Material,
        this.souls.length + 1,
      );
      this.blobs.frustumCulled = false;
      this.blobs.renderOrder = 5;
      this.plan.add(this.blobs);
    });
    later(() => {
      this.map = map;
      this.walker.pos = map.nearest(...this.walker.pos) ?? this.walker.pos;
      for (const o of this.plan.children) if (o !== this.blobs) onlyOnCard(o);
      this.snapCamera();
      loadFolk(DINERS_FILE).then(
        (file) => this.bringDiners(file),
        (e) => console.warn('nobody cooks tonight:', e),
      );
    });
  }

  private bringDiners(file: Awaited<ReturnType<typeof loadFolk>>) {
    if (this.gone) return;
    this.diners = new Diners(file, this.phone);
    this.diners.group.traverse((o) => o.layers.set(DRY));
    this.diners.update(this.t, this.walker.pos);
    this.plan.add(this.diners.group);
  }

  private bringFolk(souls: Soul[]) {
    const folk = new FolkOut(
      souls,
      {
        world: (x, z) => [x + NEON_STREET.x, z + NEON_STREET.z],
        yaw: 0,
        floor: () => this.plan.position.y,
        plan: () => 0,
        size: THEIR_SCALE,
      },
      this.phone,
      CAST,
    );
    this.folk = folk;
    for (let k = 0; k < folk.kinds; k++)
      later(() => {
        const from = folk.far.length;
        folk.build(k, this.env, (v, size) => this.dressed(v, size), {
          world: this.scene,
          plan: this.plan,
        });
        for (const { mesh } of folk.far.slice(from)) {
          inNeon(mesh.material as THREE.Material, GLEAM);
          mesh.layers.set(DRY);
        }
      });
  }

  /** What is solid, off the metal, brick and enamel: cloth, light and steam stop nobody. */
  private readWalls(street: THREE.Group, map: TownMap) {
    street.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.aBake) return;
      const { index, attributes } = o.geometry as THREE.BufferGeometry;
      if (!index) return;
      const all = index.count / 3;
      for (let from = 0; from < all; from += PATCH)
        later(() =>
          map.read(attributes.position.array, index.array, from, Math.min(all, from + PATCH)),
        );
    });
  }

  /** Somebody in the light of the signs, at the size of the doors. */
  private dressed<T extends { group: THREE.Group }>(v: T, scale: number): T {
    v.group.scale.setScalar(scale);
    v.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const m of [o.material].flat() as THREE.Material[]) {
        if (!(m instanceof THREE.MeshStandardMaterial)) continue;
        if (!m.userData.air) inAir(m, { ownSand: true });
        inNeon(m, GLEAM);
      }
    });
    return v;
  }

  private makeYou(): RebelView {
    const { who, cape } = this.as;
    const you = this.dressed(buildYou(who, this.env, !this.phone, cape), YOUR_SCALE);
    this.scene.add(you.group);
    return you;
  }

  /** Your small robot. It goes only where somebody can stand. */
  private bringHelper(build: SmallBuild) {
    const { x: mx, z: mz } = NEON_STREET;
    this.helper = new Helper(build, this.env, {
      fine: !this.phone,
      scale: YOUR_SCALE,
      floor: () => this.plan.position.y,
      hold: (to, from) => {
        const { map } = this;
        if (!map) return to;
        const free = ([x, z]: Spot) => map.free(x - mx, z - mz, 0.35);
        // Along a wall it goes on in the one way that is left.
        const near = ([to, [to[0], from[1]], [from[0], to[1]], from] as Spot[]).find(free);
        if (near) return near;
        const out = map.nearest(to[0] - mx, to[1] - mz);
        return out ? [out[0] + mx, out[1] + mz] : to;
      },
    });
    const { group } = this.dressed(this.helper, YOUR_SCALE);
    const blob = groundBlob('#000000', 0.9, 0.9, false, 0.55);
    blob.position.y = 0.04;
    group.add(blob);
    this.scene.add(group);
  }

  /** Your own feet. They know the world, not the plan. */
  private onFeet(): Feet {
    const { leg, wide } = this.you.build;
    return new Feet(
      { leg: leg * YOUR_SCALE, wide: wide * YOUR_SCALE },
      { floor: () => this.plan.position.y },
    );
  }

  setWho(who: MainCharacter) {
    this.dress({ who });
  }

  /** Changes your cape, on the spot. */
  setCape(cape: MainCape) {
    this.dress({ cape });
  }

  private dress(next: Partial<{ who: MainCharacter; cape: MainCape }>) {
    this.as = { ...this.as, ...next };
    this.you.group.removeFromParent();
    this.you.dispose();
    this.you = this.makeYou();
    this.feet = this.onFeet();
  }

  /* ── Running ──────────────────────────────────────────────── */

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

  /** Turns your head: dragging a finger or the mouse over the picture. */
  turnHead(dx: number, dy: number) {
    this.aside = THREE.MathUtils.clamp(this.aside - dx * 0.006, -2.6, 2.6);
    this.lift = THREE.MathUtils.clamp(this.lift - dy * 0.005, -0.35, 0.95);
  }

  /** Rolls the way the stick points. */
  roll(): boolean {
    return this.map !== null && startRoll(this.walker, this.pad);
  }

  /** Everything still to build, at once. */
  finish() {
    this.building?.finish();
    this.building = null;
  }

  frame(real: number) {
    const dt = Math.min(0.05, real);
    if (this.building) {
      const from = performance.now();
      while (this.building && performance.now() - from < PIECE) {
        this.building.next();
        if (this.building.done) this.building = null;
      }
      // Until it is built there is nothing to see but a floor.
      if (this.building) return;
    } else {
      const ratio = budgetFrame(this.budget, real);
      if (ratio !== null) this.renderer.setPixelRatio(ratio);
    }
    this.t += dt;
    if (this.map) stepWalker(this.walker, this.pad, this.map, dt);
    // It is always this hour here, and the great storms stay out in the desert.
    setMood(null);
    stepAir(this.t, HOUR.night);
    AIR.uDusk.value = HOUR.dusk;
    AIR.uStorm.value = 0;
    for (const tick of this.ticks) tick(this.t);
    this.drawPeople(dt);
    this.moveCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.seen = true;
    this.tell();
  }

  private drawPeople(dt: number) {
    const { t, folk, blobs } = this;
    const { pos, yaw } = this.walker;
    this.you.group.position.set(
      pos[0] + NEON_STREET.x,
      this.plan.position.y,
      pos[1] + NEON_STREET.z,
    );
    this.you.group.rotation.set(0, yaw, 0);
    this.you.group.visible = this.boom > 2.4;
    onFoot(this.you, this.feet, this.walker.roll, t, dt);
    this.you.flow(dt);
    const { x, z } = this.you.group.position;
    this.helper?.step({ pos: [x, z], yaw, speed: this.walker.speed }, dt);
    this.diners?.update(t, pos);
    if (!folk || !blobs) return;
    const flat = new THREE.Matrix4();
    folk
      .draw(t, dt, pos, this.camAt)
      .forEach(({ at }, i) => blobs.setMatrixAt(i, flat.setPosition(at[0], 0.05, at[1])));
    blobs.setMatrixAt(this.souls.length, flat.setPosition(pos[0], 0.05, pos[1]));
    blobs.instanceMatrix.needsUpdate = true;
  }

  /* ── The camera ───────────────────────────────────────────── */

  /** Over your shoulder, in the plan, closer where a wall is behind you. */
  private camWant(): { at: THREE.Vector3; look: THREE.Vector3 } {
    const { pos, yaw } = this.walker;
    const way = yaw + this.aside;
    const [fx, fz] = [Math.sin(way), Math.cos(way)];
    const far = this.map?.clear(pos[0], pos[1], -fx, -fz, CAMERA.back) ?? CAMERA.back;
    // It comes in at once when a wall is behind you, and goes back out slowly.
    this.boom = far < this.boom ? far : this.boom + (far - this.boom) * 0.05;
    const near = this.boom / CAMERA.back;
    const low = Math.max(0.3, CAMERA.up - this.lift * 2.4) * near;
    const beside = CAMERA.side * near * Math.min(1, this.camera.aspect * 1.2);
    const room = this.map?.clear(pos[0], pos[1], -fz, fx, beside + 1) ?? beside;
    const aside = room > beside ? beside : 0;
    const o = this.opening;
    const back = this.boom + (OPENING.back - this.boom) * o;
    return {
      at: new THREE.Vector3(
        pos[0] - fx * back - fz * aside,
        CAMERA.head + low - (low + CAMERA.head - OPENING.low) * o,
        pos[1] - fz * back + fx * aside,
      ),
      look: new THREE.Vector3(
        pos[0] + fx * 30 - fz * aside,
        // A little up: the signs hang over your head.
        CAMERA.head + 3.4 + this.lift * 45 + 4 * o,
        pos[1] + fz * 30 + fx * aside,
      ),
    };
  }

  /** How much of the first look is left: 1 at its start, 0 once the camera is at your shoulder. */
  private get opening(): number {
    const k = Math.min(1, Math.max(0, (this.opened - OPENING.hold) / OPENING.glide));
    return 1 - k * k * (3 - 2 * k);
  }

  private zoom() {
    const wide = this.camera.aspect < 1 ? 70 : 56;
    this.camera.fov = wide * (1 + (OPENING.lens - 1) * this.opening);
  }

  private aim() {
    this.camera.position.copy(this.camAt).add(this.plan.position);
    this.camera.lookAt(this.look.clone().add(this.plan.position));
  }

  private snapCamera() {
    this.boom = CAMERA.back;
    const w = this.camWant();
    this.camAt.copy(w.at);
    this.look.copy(w.look);
    this.aim();
  }

  private moveCamera(dt: number) {
    // Walking on, you look where you go again.
    const walks = Math.abs(this.pad.y) > 0.2 || Math.abs(this.pad.x) > 0.2;
    if (walks) {
      const k = Math.exp(-1.6 * dt);
      this.aside *= k;
      this.lift *= k;
    }
    // Once you walk or look round you have seen enough of the first look.
    const moved = walks || this.aside !== 0 || this.lift !== 0;
    this.opened = moved ? Math.max(this.opened, OPENING.hold) + dt : this.opened + dt;
    this.zoom();
    this.camera.updateProjectionMatrix();
    const w = this.camWant();
    this.camAt.lerp(w.at, Math.min(1, dt * (this.walker.roll ? 14 : 7)));
    this.look.lerp(w.look, Math.min(1, dt * 9));
    this.aim();
  }

  status(): StreetStatus {
    const { pos } = this.walker;
    return { ready: this.seen, part: partOfStreet(...pos), door: doorAt(pos) };
  }

  private tell() {
    const s = this.status();
    const key = `${s.ready}${s.part}${s.door}`;
    if (key === this.told) return;
    this.told = key;
    this.onStatus(s);
  }

  dispose() {
    dropPictures(this.renderer, this.scene);
    this.gone = true;
    cancelAnimationFrame(this.raf);
    setMood(null);
    this.building = null;
    this.you.dispose();
    this.helper?.dispose();
    this.folk?.dispose();
    this.blobs?.dispose();
    this.scene.traverse((o) => {
      if (o instanceof Reflector) o.dispose();
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) {
        for (const v of [
          (m as THREE.MeshBasicMaterial).map,
          ...Object.values((m as THREE.ShaderMaterial).uniforms ?? {}).map((u) => u?.value),
        ])
          if (v instanceof THREE.Texture) v.dispose();
        m.dispose();
      }
    });
    this.env?.dispose();
    letGo(this.renderer);
  }
}
