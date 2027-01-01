/**
 * A town as a place of its own (docs/specs/drive-towns.md): its sky, a little desert, its buildings
 * and its people, and you walking through. Only one town is ever built, and all of it is let go of
 * when you leave. The walking is lib/art/town-walk.ts, everything in the town's own plan.
 */

import * as THREE from 'three';
import { buildRobot } from '@/components/drive/robots';
import { groundBlob } from '@/components/drive/vehicles';
import { REBEL_CAST, UNCLE_JIM } from '@/components/mothership/rebel-cast';
import { buildTwin, TWIN_MANNERS } from '@/components/mothership/rebel-twins';
import { buildBuilt, buildRebel, buildYou, type RebelView } from '@/components/mothership/rebels';
import { onFoot } from '@/components/mothership/tumble';
import { buildPirate } from '@/components/pirates/crew';
import { Helper } from '@/components/small-robots/helper';
import { dropPictures, letGo, onlyOnCard } from '@/components/space/let-go';
import { inLounge, loungeFor } from '@/components/space/lounge-light';
import { AIR, inAir, marsSkyDome, setMood, stepAir } from '@/components/space/mars-air';
import { desertSkin, mesas } from '@/components/space/mars-land';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from '@/components/space/mars-props';
import { pirateOutpost } from '@/components/space/pirate-outpost';
import { pirateTown } from '@/components/space/pirate-town';
import { spaceEnv } from '@/components/space/props';
import { rebelTown } from '@/components/space/rebel-town';
import { type SandVeil, sandVeil } from '@/components/space/sand-veil';
import { later, Slices } from '@/components/space/slices';
import { sulfurGround, sulfurSkin } from '@/components/space/sulfur';
import { Walker as Feet } from '@/components/space/walker';
import { mouthOf } from '@/components/talk/framing';
import type { Manner } from '@/lib/art/carriage';
import {
  fromTown,
  hallFloor,
  inTown,
  onPier,
  PIER,
  PIRATE_LAKE,
  PIRATE_SHORE,
  PIRATE_SPOTS,
  POSTS,
  type Post,
  partOf,
  REBEL_SPOTS,
  type RebelName,
  TOWNS,
  type TownSide,
} from '@/lib/art/faction-towns';
import { betweenCurtains, tellerBoom, tellerRoof } from '@/lib/art/fortune';
import type { MainCape } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { SULFUR, type SulfurField, sulfurAt } from '@/lib/art/mars-sulfur';
import { deckAt } from '@/lib/art/rebel-decks';
import { BIKER_BAR, inward, ringAt } from '@/lib/art/rebel-plan';
import { robotById } from '@/lib/art/robots';
import { dropRoll, startRoll } from '@/lib/art/roll';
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
import type { Mouth, TalkChoice, TalkLine } from '@/lib/art/talk';
import { DUNES_END, duneAt, levelAt, shoreAt } from '@/lib/art/town-dunes';
import { postAt, type Soul, soulAt, townsfolk } from '@/lib/art/town-people';
import { type Pad, type Spot, stepWalker, TownMap, type Walker } from '@/lib/art/town-walk';
import { BEFORE_TWINS, byTheTwins, type TwinName } from '@/lib/art/twins';
import { FOLK } from './folk';
import { FolkOut } from './folk-out';
import { candlelight, MonksOut } from './monks-out';
import { NEON_FOLK } from './neon-folk';
import { TellerOut } from './teller-out';
import { TWIN_FACE, TwinsTalk } from './twins-talk';

export interface TownStatus {
  /** Whether the town is built and you can walk. */
  ready: boolean;
  /** The part of it you stand in. */
  part: string;
  /** The fortune teller, while you stand before her: whether she reads for you now, and what she says. */
  teller?: { reads: boolean; says: string };
  /** The Twins at the Rebels' gate, while you stand by them: what they say once you talk. */
  twins?: { talks: boolean; line: TalkLine | null; choices: readonly TalkChoice[] };
}

const isTwin = (who: RebelName): who is TwinName => who === 'dusk' || who === 'dawn';

/** How long one piece of building may hold a frame (ms). */
const PIECE = 14;
/** How many triangles are read for walls at a time. */
const PATCH = 24000;
/** You are as tall as the doors ask for: everybody here is about 3 m. */
const YOUR_SCALE = 1.3;
const THEIR_SCALE = 1.6;
/** Built in full: more than this and a phone feels it. */
/** How much of the day is left in each: evening, smoke, and the last light on the rocks. */
const FILL: Record<TownSide, number> = { rebel: 0.65, pirate: 0.55, outpost: 0.3 };
const SUN: Record<TownSide, number> = { rebel: 0.7, pirate: 0.14, outpost: 0.5 };
const BUILD = { rebel: rebelTown, pirate: pirateTown, outpost: pirateOutpost };
/** Robots of the arena who are out in the towns too; everybody else is in folk-out.ts. */
const FULL: Record<TownSide, readonly string[]> = {
  rebel: [],
  pirate: ['rusk', 'brute', 'rusk', 'wick', 'brute', 'rusk'],
  outpost: ['wick', 'brute', 'rusk'],
};
/** Nearer than this one of them is drawn; farther off, one of the others is there (m). */
const NEAR = 32;
/** And never more of them at once than this: each is as much to draw as a small house. */
const MOST = 2;
/** Those who have a name are drawn from nearer than this, and see you from here (m). */
const NAMED = { drawn: 55, sees: 14 };
/** And no more of the Rebels' robots at once than this, the nearest first: on a phone, and not. */
const ROBOTS = { phone: 2, most: 3 };
/** Where you come in: on the sand before the gate, with all of the town in the picture. */
const START: Record<TownSide, Walker> = {
  rebel: { pos: [-201, 9], yaw: Math.PI / 2 + 0.05, speed: 0 },
  pirate: { pos: [-190, 10], yaw: Math.PI / 2 + 0.04, speed: 0 },
  outpost: { pos: [-158, 8], yaw: Math.PI / 2 - 0.08, speed: 0 },
};
/** `side`: you walk a third into the picture, never in front of what you walk toward (m). */
const CAMERA = { back: 7.6, up: 1.5, head: 3.1, side: 1.7 };
/** Seconds the sand of the trail takes to blow off. */
const SAND_OFF = 2;
/** The first look at a town (asked 2026-12-26: "everything has to be good photography, good
 * composition"): from low and far behind you through a long lens, then in to your shoulder. */
const OPENING = { back: 27, low: 1.9, lens: 0.62, hold: 2.6, glide: 3.4 };

/** The Rebels' ship is too wide for a look from the sand: the first one there is from above the dunes,
 * `fov` on a wide screen and on a tall one. */
const ABOVE: Partial<
  Record<
    TownSide,
    { at: [number, number, number]; look: [number, number, number]; fov: [number, number] }
  >
> = { rebel: { at: [-236, 119, -200], look: [40, 14, 18], fov: [39.5, 72] } };

/** Somebody with a place of their own. */
interface Named {
  group: THREE.Group;
  post: Post;
  /** Goes to where they are now, on their own feet. */
  go?(at: readonly [number, number], yaw: number, dt: number): void;
  update(t: number, look: number): void;
  dispose(): void;
}

interface Figure {
  group: THREE.Group;
  update(t: number, walk: number): void;
  dispose(): void;
}

export class TownScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.2, 9000);
  readonly side: TownSide;
  pad: Pad = { x: 0, y: 0, run: false };
  walker: Walker;
  map: TownMap | null = null;
  onStatus: (s: TownStatus) => void = () => {};
  protected building: Slices<void> | null;
  /** How high the camera may be where something low hangs over you, in the plan. */
  private roofs: ((x: number, z: number) => number)[] = [];
  private budget: FrameBudget;
  protected env: THREE.Texture | null;
  protected phone: boolean;
  /** Everything that stands in the town's plan. */
  protected plan = new THREE.Group();
  private who: MainCharacter;
  private cape: MainCape;
  private you: RebelView;
  private helper: Helper | null = null;
  private feet: Feet;
  private lamp: THREE.PointLight;
  private souls: Soul[] = [];
  private full: Figure[] = [];
  protected named: Named[] = [];
  /** Lamplight on the nearest of the Rebels' robots: the low sun is behind them all. */
  private onThem = new THREE.PointLight('#ff9450', 0, 13, 1.4);
  /** Everybody who is out. */
  private folk: FolkOut | null = null;
  private monks: MonksOut | null = null;
  private teller: TellerOut | null = null;
  private twins: TwinsTalk | null = null;
  private blobs: THREE.InstancedMesh | null = null;
  private tick: (t: number) => void = () => {};
  /** How far you look aside and up from straight ahead. */
  private aside = 0;
  private lift = 0;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();
  private boom = CAMERA.back;
  /** Seconds of the first look gone by; from its end on, the camera is yours. */
  protected opened = 0;
  private t = 20;
  private last = 0;
  private raf = 0;
  /** Off while the first picture is not wanted yet, though the town stands. */
  protected drawn = true;
  private told = '';
  /** The sand you came in through, and a scene with nothing else, for while the town is built. */
  private sand: { veil: SandVeil; only: THREE.Scene } | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      side: TownSide;
      who?: MainCharacter;
      cape?: MainCape;
      autoplay?: boolean;
      /** The small robot that comes with you (docs/specs/drive-small-robots.md). */
      helper?: SmallBuild | null;
      /** You rode here: it opens out of blown sand (docs/specs/drive-trails.md). */
      fromTrail?: boolean;
      /** You come out of the bikers' bar, and stand before it (docs/specs/drive-biker-bar.md). */
      fromBar?: boolean;
    },
  ) {
    this.side = opts.side;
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
    r.toneMappingExposure = this.side === 'pirate' ? 1.3 : 1.12;
    if (r.shadowMap) {
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
      // Nothing that throws a shadow ever moves: it is worked out once.
      r.shadowMap.autoUpdate = false;
    }
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color(MARS_SKY);
    this.scene.fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
    setMood(this.side);
    loungeFor(this.phone);
    this.light(this.phone);
    this.walker = { ...START[this.side], pos: [...START[this.side].pos] };
    if (opts.fromBar && this.side === 'rebel') {
      const { deg, rad } = BIKER_BAR;
      this.walker = { pos: ringAt(rad - 7, deg), yaw: inward(deg) + Math.PI / 2, speed: 0 };
      this.opened = OPENING.hold + OPENING.glide;
    }
    const { x, z, yaw } = TOWNS[this.side].at;
    this.plan.position.set(x, this.floor(x, z), z);
    this.plan.rotation.y = yaw;
    this.scene.add(marsSkyDome(), this.plan);
    this.who = opts.who ?? 'yellow';
    this.cape = opts.cape ?? 'none';
    this.you = this.dressed(buildYou(this.who, this.env, !this.phone, this.cape), YOUR_SCALE);
    this.feet = this.onFeet();
    this.scene.add(this.you.group);
    if (opts.helper) this.bringHelper(opts.helper);
    this.lamp = new THREE.PointLight(
      this.side === 'pirate' ? '#ff5a3a' : '#ff9a48',
      this.side === 'outpost' ? 9 : 26,
      15,
      1.5,
    );
    this.plan.add(this.lamp);
    if (opts.fromTrail) {
      this.sand = { veil: sandVeil(), only: new THREE.Scene() };
      this.sand.only.add(this.sand.veil.mesh);
    }
    if (this.side === 'rebel') this.plan.add(this.onThem);
    if (this.side === 'rebel') this.twins = new TwinsTalk(this.ground, () => this.snapCamera());
    this.building = new Slices(() => this.build());
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  /* ── Building ─────────────────────────────────────────────── */

  private light(phone: boolean) {
    const L = MARS_SUNLIGHT;
    // Evening over the Rebels, smoke over the Pirates.
    const hemi = new THREE.HemisphereLight(L.sky, L.sand, L.fill * FILL[this.side]);
    const sun = new THREE.DirectionalLight(L.sun, L.power * SUN[this.side]);
    this.scene.environmentIntensity = { rebel: 0.7, pirate: 0.6, outpost: 0.45 }[this.side];
    const { x, z } = TOWNS[this.side].at;
    const mid = new THREE.Vector3(x, MARS_GROUND + 24, z);
    sun.target.position.copy(mid);
    sun.position.copy(mid).addScaledVector(new THREE.Vector3(...MARS_LIGHT), 420);
    sun.castShadow = true;
    const cam = sun.shadow.camera;
    [cam.left, cam.right, cam.top, cam.bottom] = [-170, 170, 130, -130];
    [cam.near, cam.far] = [1, 900];
    const size = phone ? 2048 : 4096;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.12;
    this.scene.add(hemi, sun, sun.target);
  }

  private get lake() {
    return this.side === 'pirate' ? SULFUR.find((f) => f.id === PIRATE_LAKE) : undefined;
  }

  /** The sand's height in the world. */
  protected floor = (x: number, z: number): number => {
    const f = this.lake;
    const near = f && Math.hypot(x - f.x, z - f.z) < f.r;
    const sand = duneAt(this.side, x, z, f);
    return (
      MARS_GROUND +
      (near ? Math.max(sand, shoreAt(this.side, x, z, sulfurAt(f, x - f.x, z - f.z).y)) : sand)
    );
  };

  private water = (x: number, z: number): boolean => {
    const f = this.lake;
    if (!f || onPier(x, z)) return false;
    const [a, b] = inTown(TOWNS[this.side].at, x, z);
    return Math.hypot(a - f.x, b - f.z) < f.r && sulfurAt(f, a - f.x, b - f.z).shore < 0.01;
  };

  /** What you stand on at a place in the plan, over the town's own middle. */
  protected ground = (x: number, z: number): number => {
    const sand = this.floor(...inTown(TOWNS[this.side].at, x, z)) - this.plan.position.y;
    if (this.side === 'rebel') return Math.max(sand, hallFloor(x, z), deckAt(x, z));
    if (this.side !== 'pirate' || !onPier(x, z)) return sand;
    const up = Math.min(1, (x - PIRATE_SHORE + 6) / 5);
    return sand + (PIER.top - sand) * up;
  };

  /** The same, for whoever knows only the world: the sand, or what lies on it. */
  private stand = (wx: number, wz: number): number =>
    this.plan.position.y + this.ground(...fromTown(TOWNS[this.side].at, wx, wz));

  private build() {
    const at = TOWNS[this.side].at;
    const f = this.lake;
    later(() => this.scene.add(sandRound(this.side, f)));
    later(() => this.scene.add(mesas()));
    if (f)
      later(() => {
        const lake = new THREE.Mesh(trodden(sulfurGround(f), this.side), lakeSkin());
        lake.position.y = MARS_GROUND;
        lake.renderOrder = -2;
        this.scene.add(lake);
      });
    let town: THREE.Group;
    later(() => {
      town = BUILD[this.side](this.floor);
      this.scene.add(town);
      town.traverse((o) => {
        if (o.userData.roof) this.roofs.push(o.userData.roof);
      });
      this.tick = (t) => (town.userData.tick as ((t: number) => void) | undefined)?.(t);
    });
    const map = new TownMap(at.r + 80, this.ground, this.water);
    later(() => this.readWalls(town, map));
    if (this.side === 'rebel') {
      later(() => this.bringMonks(map));
      later(() => this.bringTeller(map));
    }
    later(() => {
      this.souls = townsfolk(this.side, map, this.posts());
      this.bringFolk(this.souls);
      const blob = groundBlob('#000000', 2.6, 2.6, false, 0.6);
      this.blobs = new THREE.InstancedMesh(
        (blob.geometry as THREE.BufferGeometry).rotateX(-Math.PI / 2),
        blob.material as THREE.Material,
        this.souls.length + 1 + this.posts().length,
      );
      this.blobs.frustumCulled = false;
      this.blobs.renderOrder = 5;
      this.plan.add(this.blobs);
    });
    for (const [i, kind] of FULL[this.side].entries())
      later(() => {
        this.full[i] = this.dressed(buildRobot(robotById(kind), this.env), THEIR_SCALE);
        this.plan.add(this.full[i].group);
      });
    if (this.side === 'rebel')
      for (const who of Object.keys(REBEL_SPOTS) as RebelName[]) later(() => this.bringRobot(who));
    if (this.side === 'pirate')
      for (const who of Object.keys(PIRATE_SPOTS) as (keyof typeof PIRATE_SPOTS)[])
        later(() => this.bringPirate(who));
    this.more();
    later(() => {
      this.map = map;
      this.walker.pos = map.nearest(...this.walker.pos) ?? this.walker.pos;
      for (const o of this.scene.children) if (o !== this.plan) onlyOnCard(o);
      if (this.renderer.shadowMap) this.renderer.shadowMap.needsUpdate = true;
      this.snapCamera();
    });
  }

  /** The places kept for those who have a name. */
  protected posts(): readonly Post[] {
    return POSTS[this.side];
  }

  /** What a story adds to the town, before you can walk in it. */
  protected more() {}

  private bringFolk(souls: Soul[]) {
    const town = TOWNS[this.side].at;
    const folk = new FolkOut(
      souls,
      {
        world: (x, z) => inTown(town, x, z),
        yaw: town.yaw,
        floor: this.stand,
        plan: this.ground,
        size: THEIR_SCALE,
      },
      this.phone,
      this.side === 'rebel' ? FOLK : NEON_FOLK[this.side],
    );
    this.folk = folk;
    for (let k = 0; k < folk.kinds; k++)
      later(() =>
        folk.build(k, this.env, (v, size) => this.dressed(v, size, false), {
          world: this.scene,
          plan: this.plan,
        }),
      );
  }

  private bringMonks(map: TownMap) {
    MonksOut.stand(map);
    const monks = new MonksOut(this.ground, THEIR_SCALE, this.phone);
    this.monks = monks;
    for (let i = 0; i < MonksOut.count; i++)
      later(() => monks.build(i, this.env, (v, size) => this.dressed(v, size), this.plan));
  }

  private bringTeller(map: TownMap) {
    TellerOut.stand(map);
    this.teller = new TellerOut(this.phone);
    this.teller.build(this.env, this.ground, this.plan);
    this.roofs.push(tellerRoof);
  }

  private bringPirate(who: keyof typeof PIRATE_SPOTS) {
    const post: Post = PIRATE_SPOTS[who];
    // On a phone their furs have far fewer hairs.
    const v = buildPirate(who, this.env, !this.phone);
    v.group.scale.multiplyScalar(THEIR_SCALE);
    v.group.position.set(post.x, this.ground(post.x, post.z), post.z);
    v.group.rotation.y = post.yaw;
    inTheAir(v.group);
    this.named.push({
      group: v.group,
      post,
      update: (t, look) => v.update(t, look),
      dispose: () => v.dispose(),
    });
    this.plan.add(v.group);
  }

  private bringRobot(who: RebelName) {
    const post = REBEL_SPOTS[who];
    const fine = !this.phone;
    const made = (): [RebelView, Partial<Manner>] => {
      if (isTwin(who)) return [buildTwin(who, this.env, fine), TWIN_MANNERS[who]];
      if (who === 'uncleJim')
        return [buildBuilt(UNCLE_JIM.build, this.env, fine), UNCLE_JIM.manner];
      const { kind, choice, manner } = REBEL_CAST[who];
      return [buildRebel(kind, this.env, choice, fine), manner];
    };
    const [built, manner] = made();
    const v = this.dressed(built, THEIR_SCALE);
    v.group.userData.robot = who;
    // The shadows are worked out once, and they move.
    v.group.traverse((o) => {
      o.castShadow = false;
    });
    // Feet know the world, not the plan.
    const feet = new Feet(
      { leg: 1.1 * THEIR_SCALE, wide: 0.15 * THEIR_SCALE },
      { floor: this.stand },
      manner,
    );
    const town = TOWNS[this.side].at;
    const go = ([x, z]: readonly [number, number], yaw: number, dt: number) => {
      const [wx, wz] = inTown(town, x, z);
      v.group.position.set(wx, this.stand(wx, wz), wz);
      v.group.rotation.y = yaw + town.yaw;
      feet.go(v.group, dt);
    };
    // They have just walked up, so they stand on one leg with the other at rest.
    if (!post.to)
      for (let i = 60; i >= -30; i--) {
        const d = Math.max(0, i) * 0.05;
        const { x, z, yaw } = post;
        go([x - Math.sin(yaw) * d, z - Math.cos(yaw) * d], yaw, 1 / 30);
      }
    this.named.push({
      group: v.group,
      post,
      go,
      update: (t, look) => {
        v.update(t, 0, feet);
        v.look(look);
      },
      dispose: () => v.dispose(),
    });
    this.scene.add(v.group);
  }

  /** What is solid, off the metal the town is made of: cloth, light and smoke stop nobody. */
  private readWalls(town: THREE.Group, map: TownMap) {
    town.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.castShadow || o.userData.cloth) return;
      const { index, attributes } = o.geometry as THREE.BufferGeometry;
      if (!index) return;
      const all = index.count / 3;
      for (let from = 0; from < all; from += PATCH)
        later(() =>
          map.read(attributes.position.array, index.array, from, Math.min(all, from + PATCH)),
        );
    });
  }

  /** Your small robot, at the size of the doors as you are. It goes only where somebody can stand. */
  private bringHelper(build: SmallBuild) {
    const town = TOWNS[this.side].at;
    this.helper = new Helper(build, this.env, {
      fine: !this.phone,
      scale: YOUR_SCALE,
      floor: this.stand,
      hold: (to, from) => {
        const { map } = this;
        if (!map) return to;
        const free = ([x, z]: Spot) => map.free(...fromTown(town, x, z), 0.35);
        // Along a wall it goes on in the one way that is left.
        const near = ([to, [to[0], from[1]], [from[0], to[1]], from] as Spot[]).find(free);
        if (near) return near;
        const out = map.nearest(...fromTown(town, ...to));
        return out ? inTown(town, ...out) : to;
      },
    });
    const { group } = this.helper;
    this.dressed({ group, update: () => {}, dispose: () => {} }, YOUR_SCALE);
    // Its shadow, as everybody's here: the sun's own are worked out once.
    const blob = groundBlob('#000000', 0.9, 0.9, false, 0.55);
    blob.position.y = 0.04;
    group.add(blob);
    this.scene.add(group);
  }

  /** Your own feet. They know the world, not the plan. */
  private onFeet(): Feet {
    const { leg, wide } = this.you.build;
    return new Feet({ leg: leg * YOUR_SCALE, wide: wide * YOUR_SCALE }, { floor: this.stand });
  }

  /** Somebody in the town's air, at the size of its doors. */
  protected dressed<T extends Figure>(v: T, scale: number, soot = true): T {
    v.group.scale.setScalar(scale);
    const black = soot && this.side === 'pirate' && scale === THEIR_SCALE;
    v.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.air) return;
      if (black) m.color.multiplyScalar(0.6);
      // Every bristle of a crest would take the low sun's rim, and its colour be lost.
      const crest = o.userData.part === 'bristles';
      inAir(m, crest ? { ownSand: true, flat: true, key: 'crest' } : { ownSand: true });
      if (this.side === 'rebel') inLounge(m);
    });
    return v;
  }

  setWho(who: MainCharacter) {
    if (this.who === who) return;
    this.who = who;
    this.dress();
  }

  /** Changes your cape, on the spot. */
  setCape(cape: MainCape) {
    if (this.cape === cape) return;
    this.cape = cape;
    this.dress();
  }

  private dress() {
    this.you.group.removeFromParent();
    this.you.dispose();
    this.you = this.dressed(buildYou(this.who, this.env, !this.phone, this.cape), YOUR_SCALE);
    this.feet = this.onFeet();
    this.scene.add(this.you.group);
  }

  /* ── Running ──────────────────────────────────────────────── */

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.zoom();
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
    return this.map !== null && !this.twins?.on && startRoll(this.walker, this.pad);
  }

  /** Sits you down before the fortune teller, or lets you get up. */
  sit(): boolean {
    return this.teller?.sit() ?? false;
  }

  /** You stop before the Twins, and they speak to you. */
  talk() {
    const { twins, walker } = this;
    if (!this.map || !twins || twins.on || !byTheTwins(...walker.pos)) return;
    walker.pos = [BEFORE_TWINS.x, BEFORE_TWINS.z];
    walker.yaw = BEFORE_TWINS.yaw;
    walker.speed = 0;
    dropRoll(walker);
    this.aside = this.lift = 0;
    this.opened = OPENING.hold + OPENING.glide;
    twins.begin();
  }
  goOn() {
    this.twins?.goOn();
  }
  answer(id: string) {
    this.twins?.answer(id);
  }
  /** Where the face of whoever speaks is on the screen. */
  mouth(): Mouth | null {
    if (!this.twins?.on) return null;
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    const at = this.plan.localToWorld(this.twins.face());
    return mouthOf(this.camera, { at, size: TWIN_FACE.size }, w, h);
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
    } else {
      const ratio = budgetFrame(this.budget, real);
      if (ratio !== null) this.renderer.setPixelRatio(ratio);
    }
    this.t += dt;
    this.walk(dt);
    stepAir(this.t);
    // The great storms stay out in the desert.
    AIR.uStorm.value = 0;
    this.tick(this.t);
    this.drawPeople(dt);
    this.moveCamera(dt);
    this.tell();
    // Until it is built there is nothing to see but a floor, or the sand you came in through.
    if (!this.building && this.drawn) this.renderer.render(this.scene, this.camera);
    this.blowOff();
  }

  /** The sand of the trail: all over the picture until the town stands, then the wind takes it. */
  private blowOff() {
    if (!this.sand) return;
    const { veil, only } = this.sand;
    const k = Math.min(1, this.building ? 0 : this.opened / SAND_OFF);
    veil.cover(1 - k * k * (3 - 2 * k), this.camera.aspect);
    const r = this.renderer;
    r.autoClear = this.building !== null;
    r.render(only, this.camera);
    r.autoClear = true;
    if (k < 1) return;
    disposeOf(veil.mesh);
    this.sand = null;
  }

  protected walk(dt: number) {
    if (this.twins?.on) return this.twins.step(dt);
    // Whoever walks off gets up first.
    if (this.teller?.reads && (this.pad.x !== 0 || this.pad.y !== 0)) this.teller.sit();
    if (this.map) stepWalker(this.walker, this.pad, this.map, dt);
  }

  private drawPeople(dt: number) {
    const { t } = this;
    const { pos, yaw } = this.walker;
    const y = this.ground(...pos);
    const town = TOWNS[this.side].at;
    const [wx, wz] = inTown(town, ...pos);
    this.you.group.position.set(wx, this.stand(wx, wz), wz);
    this.you.group.rotation.set(0, yaw + town.yaw, 0);
    // Whoever sits before the fortune teller is the camera, and nobody stands in the way.
    const sits = (this.teller?.film(false)?.part ?? 0) > 0.35;
    this.you.group.visible = this.boom > 2.4 && !sits;
    onFoot(this.you, this.feet, this.walker.roll, t, dt);
    this.you.flow(dt);
    this.helper?.step({ pos: [wx, wz], yaw: yaw + town.yaw, speed: this.walker.speed }, dt);
    if (this.helper) this.helper.group.visible = !sits;
    this.lamp.position.set(
      pos[0] - Math.sin(yaw + 0.9) * 4,
      y + 5,
      pos[1] - Math.cos(yaw + 0.9) * 4,
    );
    const { blobs, folk } = this;
    if (!blobs || !folk) return;
    const flat = new THREE.Matrix4().setPosition(pos[0], y + 0.07, pos[1]);
    blobs.setMatrixAt(this.souls.length, flat);
    const where = this.souls.map((s) => soulAt(s, t));
    const off = where.map(({ at }) => Math.hypot(at[0] - pos[0], at[1] - pos[1]));
    const nearest = this.full
      .map((_, i) => i)
      .filter((i) => off[i] < NEAR)
      .sort((a, b) => off[a] - off[b])
      .slice(0, MOST);
    folk.draw(t, dt, pos, this.camAt, new Set(nearest));
    this.souls.forEach((s, i) => {
      const { at, yaw: faces } = where[i];
      const h = this.ground(...at);
      const v = this.full[i];
      const near = nearest.includes(i);
      if (v) {
        v.group.visible = near;
        if (near) {
          v.group.position.set(at[0], h, at[1]);
          v.group.rotation.y = faces;
          v.update(t + s.lag * 9, s.pace ? 0.7 : 0);
        }
      }
      // Nobody stands between you and the camera.
      const close = Math.hypot(at[0] - this.camAt.x, at[1] - this.camAt.z) < 3.4;
      if (v && close) v.group.visible = false;
      blobs.setMatrixAt(i, flat.setPosition(at[0], h + 0.07, at[1]));
    });
    const there = this.named.map((v) => postAt(v.post, t));
    const away = there.map(({ at }) => Math.hypot(at[0] - pos[0], at[1] - pos[1]));
    const most = this.side === 'pirate' ? away.length : this.phone ? ROBOTS.phone : ROBOTS.most;
    const drawn = [...away].sort((a, b) => a - b)[most - 1] ?? NAMED.drawn;
    this.named.forEach((v, i) => {
      const {
        at: [x, z],
        yaw: faces,
      } = there[i];
      const far = away[i];
      const close = Math.hypot(x - this.camAt.x, z - this.camAt.z) < 3.4;
      v.group.visible = far < NAMED.drawn && far <= drawn && !close;
      const foot = this.ground(x, z) + 0.07;
      blobs.setMatrixAt(this.souls.length + 1 + i, flat.setPosition(x, foot, z));
      if (!v.group.visible) return;
      v.go?.([x, z], faces, dt);
      const turn = Math.atan2(pos[0] - x, pos[1] - z) - faces;
      // While one of the Twins speaks, the other looks over at him.
      const who = v.group.userData.robot as RebelName;
      const over = this.twins?.on && isTwin(who) && who !== this.twins.speaker;
      if (over) v.update(t, who === 'dusk' ? 1.2 : -1.2);
      else v.update(t, far < NAMED.sees ? Math.atan2(Math.sin(turn), Math.cos(turn)) : 0);
    });
    const first = away.indexOf(Math.min(...away));
    if (this.side === 'rebel' && first >= 0) {
      const [x, z] = there[first].at;
      const from = Math.atan2(pos[0] - x, pos[1] - z) - 0.7;
      this.onThem.position.set(
        x + Math.sin(from) * 4,
        this.ground(x, z) + 4.4,
        z + Math.cos(from) * 4,
      );
      // It comes up as you come near, so it never jumps from one to another.
      this.onThem.intensity = 30 * THREE.MathUtils.smoothstep(26 - away[first], 0, 12);
      // The monks sit far from all of them, and it is their candles that light them.
      const { far, at } = candlelight(pos);
      if (far < away[first]) {
        this.onThem.position.set(at[0], this.ground(at[0], at[2]) + at[1], at[2]);
        this.onThem.intensity = 15 * THREE.MathUtils.smoothstep(34 - far, 0, 14);
      }
    }
    if (this.twins?.on) {
      const { at, power } = this.twins.lamp();
      this.onThem.position.copy(at);
      this.onThem.intensity = power;
    }
    this.monks?.draw(t, pos, this.camAt);
    this.teller?.draw(t, dt, pos);
    blobs.instanceMatrix.needsUpdate = true;
  }

  /* ── The camera ───────────────────────────────────────────── */

  /** Where a film is seen from, in the plan; null while the camera is yours. */
  protected film(): { at: THREE.Vector3; look: THREE.Vector3; fov: number } | null {
    return this.twins?.film(this.camera.aspect < 1) ?? null;
  }

  private camWant(): { at: THREE.Vector3; look: THREE.Vector3 } {
    const film = this.film();
    if (film) return film;
    const w = this.shoulder();
    const from = ABOVE[this.side];
    const hers = this.teller?.film(this.camera.aspect < 1);
    if (hers) {
      w.at.lerp(hers.at, hers.part);
      w.look.lerp(hers.look, hers.part);
      return w;
    }
    if (!from) return w;
    w.at.lerp(new THREE.Vector3(...from.at), this.opening);
    w.look.lerp(new THREE.Vector3(...from.look), this.opening);
    w.at.y = Math.max(w.at.y, this.ground(w.at.x, w.at.z) + 0.7);
    return w;
  }

  private shoulder(): { at: THREE.Vector3; look: THREE.Vector3 } {
    const { pos, yaw } = this.walker;
    const way = yaw + this.aside;
    const [fx, fz] = [Math.sin(way), Math.cos(way)];
    const head = new THREE.Vector3(pos[0], this.ground(...pos) + CAMERA.head, pos[1]);
    const room = this.teller ? Math.min(CAMERA.back, tellerBoom(...pos)) : CAMERA.back;
    const far = this.map?.clear(pos[0], pos[1], -fx, -fz, room) ?? room;
    // It comes in at once when a wall is behind you, and goes back out slowly.
    this.boom = far < this.boom ? far : this.boom + (far - this.boom) * 0.05;
    // Close behind you it is at your shoulder, under the roof you stand under.
    const near = this.boom / CAMERA.back;
    const low = Math.max(0.3, CAMERA.up - this.lift * 2.4) * near;
    // Over your shoulder, unless a wall stands there.
    const beside = CAMERA.side * near * Math.min(1, this.camera.aspect * 1.2);
    const aside =
      (this.map?.clear(pos[0], pos[1], -fz, fx, beside + 1) ?? beside) > beside ? beside : 0;
    const o = this.opening;
    const back = this.boom + (OPENING.back - this.boom) * o;
    const at = new THREE.Vector3(
      head.x - fx * back - fz * aside * (1 + 2.6 * o),
      head.y + low - (low + CAMERA.head - OPENING.low) * o,
      head.z - fz * back + fx * aside * (1 + 2.6 * o),
    );
    if (this.teller) [at.x, at.z] = betweenCurtains(at.x, at.z);
    // Never through a tent, and never under a dune.
    const under = this.ground(at.x, at.z);
    for (const roof of this.roofs) at.y = Math.min(at.y, under + roof(at.x, at.z));
    at.y = Math.max(at.y, under + 0.7);
    return {
      at,
      look: new THREE.Vector3(
        head.x + fx * 30 - fz * aside,
        head.y + 0.4 + this.lift * 45 + 6 * o,
        head.z + fz * 30 + fx * aside,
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
    const above = ABOVE[this.side];
    const first = above ? above.fov[this.camera.aspect < 1 ? 1 : 0] : wide * OPENING.lens;
    const hers = this.teller?.film(this.camera.aspect < 1);
    const yours = hers
      ? wide + (hers.fov - wide) * hers.part
      : wide + (first - wide) * this.opening;
    const fov = this.film()?.fov ?? yours;
    if (Math.abs(fov - this.camera.fov) < 0.01) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  private aim() {
    this.camera.position.copy(this.camAt);
    this.plan.updateMatrixWorld();
    this.plan.localToWorld(this.camera.position);
    this.camera.lookAt(this.plan.localToWorld(this.look.clone()));
  }

  protected snapCamera() {
    this.boom = CAMERA.back;
    const w = this.camWant();
    this.camAt.copy(w.at);
    this.look.copy(w.look);
    this.zoom();
    this.aim();
  }

  private moveCamera(dt: number) {
    // Walking on, you look where you go again.
    if (Math.abs(this.pad.y) > 0.2 || Math.abs(this.pad.x) > 0.2) {
      const k = Math.exp(-1.6 * dt);
      this.aside *= k;
      this.lift *= k;
    }
    if (this.map) {
      // Once you walk or look round you have seen enough of it.
      const moved = this.pad.x !== 0 || this.pad.y !== 0 || this.aside !== 0 || this.lift !== 0;
      this.opened = moved ? Math.max(this.opened, OPENING.hold) + dt : this.opened + dt;
    }
    this.zoom();
    const w = this.camWant();
    // A roll toward the camera must not end under it.
    this.camAt.lerp(w.at, Math.min(1, dt * (this.walker.roll ? 14 : 7)));
    this.look.lerp(w.look, Math.min(1, dt * 9));
    this.aim();
  }

  status(): TownStatus {
    const at = { ready: this.map !== null, part: partOf(this.side, ...this.walker.pos) };
    const v = this.teller;
    const { twins } = this;
    if (twins && at.ready && (twins.on || byTheTwins(...this.walker.pos)))
      return { ...at, twins: { talks: twins.on, line: twins.line, choices: twins.choices } };
    return v && (v.asks || v.reads) ? { ...at, teller: { reads: v.reads, says: v.says } } : at;
  }

  private tell() {
    const s = this.status();
    const key = `${s.ready}${s.part}${s.teller?.reads}${s.teller?.says}${s.twins?.talks}${s.twins?.line?.text}${s.twins?.choices.length}`;
    if (key === this.told) return;
    this.told = key;
    this.onStatus(s);
  }

  dispose() {
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    setMood(null);
    this.building = null;
    this.you.dispose();
    this.helper?.dispose();
    for (const v of this.full) v?.dispose();
    for (const v of this.named) v.dispose();
    this.folk?.dispose();
    this.monks?.dispose();
    this.teller?.dispose();
    this.blobs?.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.DirectionalLight) o.shadow.dispose();
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) {
        for (const v of Object.values((m as THREE.ShaderMaterial).uniforms ?? {}))
          if (v?.value instanceof THREE.Texture) v.value.dispose();
        m.dispose();
      }
    });
    if (this.sand) disposeOf(this.sand.veil.mesh);
    this.env?.dispose();
    letGo(this.renderer);
  }
}

function disposeOf(mesh: THREE.Mesh) {
  mesh.geometry.dispose();
  (mesh.material as THREE.Material).dispose();
}

/** The lake's ground, level where the town stands on its shore. */
function trodden(g: THREE.BufferGeometry, side: TownSide): THREE.BufferGeometry {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, shoreAt(side, p.getX(i), p.getZ(i), p.getY(i)));
  g.computeVertexNormals();
  return g;
}

/** The lake, laid on the sand like a glaze: right after it, and before whatever stands in the water. */
function lakeSkin(): THREE.Material {
  const m = sulfurSkin();
  // Blended, yet drawn among the solid things, which come first.
  m.transparent = false;
  m.blending = THREE.CustomBlending;
  m.blendSrc = THREE.SrcAlphaFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.depthWrite = false;
  // The sand is a coarser sheet: this lifts the water clear of it, near and far.
  m.polygonOffset = true;
  m.polygonOffsetFactor = -4;
  m.polygonOffsetUnits = -1600;
  return m;
}

/** The desert as far as you can see from a town: level where it stands, high dunes all round it. */
function sandRound(side: TownSide, lake?: SulfurField): THREE.Mesh {
  const { x, z, r } = TOWNS[side].at;
  // Fine where the dunes stand, wide in the level town and out where they are only painted.
  const far: number[] = [];
  for (
    let d = 30;
    d < 9000;
    d +=
      d < r - 25
        ? side === 'rebel' && d > 50
          ? 5
          : 30
        : d < 620
          ? 7
          : d < DUNES_END
            ? 7 + (d - 620) * 0.05
            : d * 0.3
  )
    far.push(d);
  const rings = far.length;
  const round = 190;
  const pos: number[] = [0, 0, 0];
  const grown: number[] = [0, 1, 0];
  for (const d of far)
    for (let j = 0; j < round; j++) {
      const a = (j / round) * Math.PI * 2;
      const [dx, dz] = [Math.cos(a) * d, Math.sin(a) * d];
      pos.push(dx, duneAt(side, x + dx, z + dz, lake), dz);
      grown.push(0, levelAt(side, x + dx, z + dz, lake), 0);
    }
  const idx: number[] = [];
  const at = (i: number, j: number) => 1 + (i - 1) * round + (j % round);
  for (let j = 0; j < round; j++) idx.push(0, at(1, j + 1), at(1, j));
  for (let i = 1; i < rings; i++)
    for (let j = 0; j < round; j++)
      idx.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(grown, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, desertSkin());
  m.position.set(x, MARS_GROUND, z);
  m.receiveShadow = true;
  // After the buildings, so the sand behind them costs nothing; but always before a lake.
  m.renderOrder = lake ? -3 : 2;
  return m;
}

/** Puts whatever has no air of its own yet in the air of Mars. */
function inTheAir(g: THREE.Group) {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.Material[])
      if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
  });
}
