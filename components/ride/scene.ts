/**
 * The lizard ride, drawn (docs/specs/drive-lizard.md). The rules are lib/art/lizard-ride.ts; this
 * puts the lizard, you, the crabs and the light on the dunes, and follows behind.
 */

import * as THREE from 'three';
import { type Hands, IDLE } from '@/components/combat/Aim';
import { buildStroll, type StrollView } from '@/components/dali/stroll';
import { gunsOf } from '@/components/mothership/hand-guns';
import { type GunView, kickOf, RayFx } from '@/components/mothership/ray-guns';
import { saddle } from '@/components/mothership/rebel-cape';
import { buildYou, type RebelView } from '@/components/mothership/rebels';
import { buildSpaceCrab } from '@/components/mothership/space-crab';
import { onFoot } from '@/components/mothership/tumble';
import { Helper } from '@/components/small-robots/helper';
import { RoadBand } from '@/components/small-robots/roadside';
import { dropPictures, letGo } from '@/components/space/let-go';
import { inAir } from '@/components/space/mars-air';
import { lightMars } from '@/components/space/mars-night';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from '@/components/space/mars-props';
import { spaceEnv } from '@/components/space/props';
import { Dust } from '@/components/space/rally-fx';
import { Walker } from '@/components/space/walker';
import { chargeOf, flowOf, pressFire, punching } from '@/lib/art/combat';
import {
  type EggEvent,
  type Eggs,
  eggPosts,
  newEggs,
  RIDDLES,
  riddleNow,
  sayOf,
  stepEggs,
} from '@/lib/art/dali-eggs';
import {
  closeDoor,
  mayStep,
  newStroll,
  petPosts,
  type Stroll,
  stepStroll,
} from '@/lib/art/dali-stroll';
import { type Gait, idleAt, PLAN } from '@/lib/art/lizard';
import { type Begin, clearOf, START } from '@/lib/art/lizard-land';
import {
  type Action,
  act,
  actionOf,
  boost,
  breathe,
  CLAW,
  crabsLeft,
  FOES,
  type Foe,
  type FoeKind,
  gather,
  gathers,
  hunt,
  inPunch,
  kickflip,
  type Land,
  LIFE,
  leap,
  maySlide,
  mountOf,
  mouthOf,
  newRide,
  punchOnFoot,
  type Ride,
  type RideEvent,
  type RidePad,
  RUN,
  rollingOnFoot,
  rollOnFoot,
  STILL,
  standUp,
  startOn,
  stepRide,
  swapGun,
  takeEvents,
  type Vec2,
  youAt,
} from '@/lib/art/lizard-ride';
import type { MainCape } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { fistsBody, LEANS, SLIDE_BODY } from '@/lib/art/punch-pose';
import { isRaider, type RaiderWhat } from '@/lib/art/raiders';
import { PLAY_SPOTS, TRAIL_HEAD } from '@/lib/art/rebel-trail';
import type { Weapon } from '@/lib/art/ride-saber';
import { lowOf, slideOf } from '@/lib/art/roll';
import type { ScorpionWhat } from '@/lib/art/scorpion';
import { aheadOf, lookBy, newSight, TILT } from '@/lib/art/sight';
import type { SmallBuild } from '@/lib/art/small-robots';
import { CRABS, GUN_IDS, type GunId } from '@/lib/art/space-crabs';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import type { Ear } from '@/lib/art/space-sound';
import { standing } from '@/lib/art/stand-still';
import { type BossWhat, bossFoe, type Sighting, watching, whereIs } from '@/lib/art/tantrum-boss';
import { FireBreath } from './fire';
import { buildLizard, type LizardView } from './lizard';
import { buildLizardMan } from './lizard-men';
import { buildRaiderMan } from './raider-men';
import { tip as tipOver, upright } from './reel';
import { RideSaber, saberAim } from './saber';
import { buildScorpion } from './scorpion';
import { buildSnail, type SnailView, snailTrail, type TrailView } from './snail';
import { SNAIL_LOOKS } from './snail-eyes';
import { TantrumView } from './tantrum-boss';
import { buildNest, buildTermite, type FoeView } from './termite';
import { Tracks, Trail } from './tracks';
import { RideTrail, type TrailEvent } from './trail';
import { type RideWorld, rideWorld } from './world';

export interface RideStatus {
  riding: boolean;
  /** What the action button would do now. */
  action: Action | null;
  /** You sit on a snail. */
  snail: boolean;
  gun: Weapon;
  /** It can spit a fireball now. */
  fire: boolean;
  /** On its back legs. */
  up: boolean;
  /** In a superboost, and ready for one. */
  glide: boolean;
  ready: boolean;
  /** In the game: the lizard's life left, 0 to 100, the wave, what you have beaten, and the end. */
  life: number;
  wave: number;
  beaten: number;
  over: boolean;
  /** Dalí has painted a door, and you stand near enough to step through. */
  door: boolean;
  /** The riddle from one of his eggs that you are at, or null. */
  riddle: string | null;
  /** Crabs still to shoot in this wave. */
  crabs: number;
  /** Emperor Tantrum: his life or his lobster's, 0 to 1, the way to him, and whether you still hunt. */
  boss: { life: number; lobster: boolean; at: Sighting; hunt: boolean } | null;
  /** The camera is on him, not on you. */
  scene: boolean;
  /** A line to say, or null. */
  say: string | null;
}

/** The Lantern's hips over its feet (m). */
const HIPS = 0.95 * 1.2;
const SAY: Partial<Record<RideEvent['type'], string>> = {
  wave: 'Space crabs! Digging out of the sand.',
  clear: 'All clear.',
  flip: 'Kickflip!',
  dismount: 'It waits for you here.',
  wild: 'A wild snail! Chase it, and jump on.',
  caught: 'You caught it! Hold on.',
};
const BOSS_SAY: Partial<Record<BossWhat, string>> = {
  hunt: 'Emperor Tantrum is out there. Follow his tracks.',
  fight: 'His claws block the front. Get behind him, or leap.',
  call: 'He calls more crabs!',
  slam: 'Leap over the wave!',
  thrown: 'It threw him off!',
  dance: 'There he is. He is dancing.',
  rage: 'He is having a tantrum. Now!',
  beaten: 'Emperor Tantrum is beaten!',
};
/** What is said of what Dalí does (docs/specs/drive-dali.md). */
const DALI_SAY = {
  egg: 'Dalí is painting an egg.',
  tap: 'He taps his anteater.',
  ride: 'Up he goes, with style.',
  paint: 'Dalí is painting something for you.',
  open: 'A door. Step through.',
  far: 'Dalí has painted you a door. Come closer.',
};
/** The life a treasure gives back to the lizard. */
const TREASURE_LIFE = 30;
/** Seconds that what is said of a find stays, whatever else there is to say. */
const FOUND_STAYS = 4;
/** Half the width of the square of sand that takes shadows. */
const SHADE = 17;
/** The middle of its body over its feet (m): what it rolls about in a kickflip. */
const CORE = 1.7;
/** How high you hang over the saddle while it rolls under you. */
const HANG = 2.5;
const SUN = new THREE.Vector3(...MARS_LIGHT);
const near = (a: number, k: number, dt: number) => a * Math.exp(-k * dt);
const ease = (k: number) => k * k * (3 - 2 * k);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** The wings' beat, `s` seconds after they opened: up, hard down, up again, then held in the wind. */
export const beatAt = (s: number, t: number) =>
  0.95 * Math.sin(s * 5.6) * Math.exp(-0.9 * s) + 0.06 * Math.sin(t * 1.7);

export class RideScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.2, 26000);
  readonly world: RideWorld;
  /** The dunes with what moves on them too: Dalí's great pet, and his eggs. */
  protected land: Land = {
    floor: (x, z) => this.world.land.floor(x, z),
    hold: (p, r, y) => {
      const { floor, hold } = this.world.land;
      return clearOf(
        this.alone
          ? []
          : [
              ...petPosts(this.stroll, floor),
              ...eggPosts(this.eggs, floor),
              ...(this.trail?.posts ?? []),
            ],
        hold(p, r, y),
        r,
        y,
      );
    },
  };
  readonly ride: Ride;
  readonly helper: Helper | null = null;
  /** The little ones who play on the road (docs/specs/drive-small-robots.md). */
  readonly band: RoadBand | null = null;
  protected alone = false;
  readonly phone: boolean;
  private pushed: RidePad = { ...STILL };
  get pad(): RidePad {
    return this.pushed;
  }
  /** A tap shorter than a frame still shoots. */
  set pad(to: RidePad) {
    if (to.fire && !this.pushed.fire && gathers(this.ride)) pressFire(this.ride.charge);
    this.pushed = to;
  }
  onStatus: (s: RideStatus) => void = () => {};
  /** What your hands can do on foot, whenever it changes. */
  onHands: (h: Hands) => void = () => {};
  private hands: Hands = IDLE;
  onEvents: (events: (RideEvent | EggEvent)[], ear: Ear) => void = () => {};
  /** What happens on the road to the Rebel town: the guitar, and its gate. */
  onTrail: (e: TrailEvent) => void = () => {};
  /** The road there; the game with the waves has none. */
  readonly trail: RideTrail | null = null;
  private begin = START;
  readonly lizard: LizardView;
  protected you: RebelView;
  private guns: Record<GunId, GunView>;
  readonly saber: RideSaber;
  private fx: RayFx;
  protected dust: Dust;
  private fire: FireBreath;
  /** Marks in the sand, and what draws them out: its tail, each snail's sole. */
  readonly tracks: Tracks;
  private tail: Trail;
  /** Your own two feet, once you are off its back. */
  private feet: Walker;
  private furrows = new Map<number, Trail>();
  /** How far its wings are open, and seconds since they began to. */
  private spread = 0;
  private wings = 0;
  private beat = 9;
  /** Seconds since it last spat, and where its head points as it aims. */
  private spat = 9;
  private gaze: [number, number] = [0, 0];
  private crabs = new Map<number, FoeView>();
  private snails = new Map<number, SnailView>();
  /** The amber each one leaves on the sand. */
  private slime = new Map<number, TrailView>();
  /** It has told you once that there are wild snails, and what moves under the sand. */
  private toldWild = false;
  private toldStir = false;
  protected spare: FoeView[] = [];
  /** A gun is in your hand; in some films it is not. */
  protected armed = true;
  /** Emperor Tantrum and his lobster; only the game has them. */
  readonly tantrum: TantrumView | null = null;
  private staged = false;
  /** Dalí and his anteater, out for a walk. */
  readonly stroll: Stroll = newStroll();
  readonly eggs: Eggs = newEggs();
  private foundAt = -FOUND_STAYS;
  private later: string | undefined;
  private dali: StrollView;
  protected sun = new THREE.DirectionalLight(MARS_SUNLIGHT.sun, MARS_SUNLIGHT.power);
  protected fill: THREE.HemisphereLight;
  protected env: THREE.Texture;
  protected budget: FrameBudget;
  protected t = 0;
  private last = 0;
  private raf = 0;
  private statusAt = -1;
  protected height = 1;
  /** The camera's angle at a run. */
  protected wide = 58;
  private sinceShot = 9;
  private spin = 0;
  protected shake = 0;
  private aimUp = 0;
  private bend = 0;
  private air = 0;
  private jaw = 0;
  /** How low its body is, on a spring, and how fast that is changing. */
  private dip = 0;
  private dipV = 0;
  /** Seconds since it last reared up, and since it last had to move. */
  private rearing = 9;
  private still = 0;
  private mouth = new THREE.Vector3();
  private lean = new THREE.Quaternion();
  private wasDown = [true, true, true, true];
  /** What the camera turns about on foot, how near it has come for a fight, and how the land rises. */
  private pivot = new THREE.Vector3();
  private near = 0;
  private lift = 0;
  /** How much of your fists shows. */
  private boxes = 0;
  /** How far it has gone round to your side, to see them. */
  private round = 0;
  /** Seconds the camera has been over your shoulder. */
  private afoot = 9;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      autoplay?: boolean;
      rand?: () => number;
      game?: boolean;
      /** Starts at the hunt for Emperor Tantrum. */
      boss?: boolean;
      /** Starts at the beginning of the road to the Rebel town. */
      trail?: boolean;
      who?: MainCharacter;
      /** The story (docs/specs/drive-story.md): you start on foot, alone in the desert. No lizard,
       * no Dalí, no wild snails, and only what the story sends comes at you. */
      alone?: { at: Vec2; yaw: number };
      cape?: MainCape;
      /** The dunes, when they were made before (first-picture.ts). */
      world?: RideWorld;
      /** Free roam: where you start on Mars, and on what. */
      begin?: Begin;
      on?: 'lizard' | 'snail' | 'foot';
      /** The small robot that comes with you on foot (docs/specs/drive-small-robots.md). */
      helper?: SmallBuild | null;
    } = {},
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
    const L = MARS_SUNLIGHT;
    this.fill = new THREE.HemisphereLight(L.sky, L.sand, L.fill);
    this.scene.add(this.fill, this.sun, this.sun.target);
    this.sun.castShadow = true;
    const cam = this.sun.shadow.camera;
    [cam.left, cam.right, cam.top, cam.bottom] = [-SHADE, SHADE, SHADE, -SHADE];
    [cam.near, cam.far] = [1, 120];
    const size = this.phone ? 512 : 1024;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.bias = -0.002;

    this.world = opts.world ?? rideWorld({ hours: !opts.alone });
    this.scene.add(this.world.group);
    // The story's desert and the game with the waves have no road.
    if (!opts.game && !opts.alone && !opts.begin) {
      this.trail = new RideTrail(this.world.ground, this.env, this.phone ? 0 : SHADE);
      this.scene.add(this.trail.group);
      const { floor, hold } = this.world.land;
      this.band = new RoadBand(PLAY_SPOTS, this.env, {
        fine: !this.phone,
        floor,
        hold: (p) => hold(p, 0.35),
      });
      warm(this.band.group);
      this.scene.add(this.band.group);
      if (opts.trail) this.begin = TRAIL_HEAD;
    }
    const { at, yaw } = opts.alone ?? opts.begin ?? this.begin;
    this.ride = newRide(this.world.land, at, yaw, opts.rand, opts.game ?? !!opts.alone);
    this.alone = !!opts.alone;
    if (this.alone) this.goAlone();
    if (opts.on) startOn(this.ride, opts.on, at, yaw, this.world.land);
    this.world.ground.around(...at, true);

    this.lizard = buildLizard(this.env);
    this.scene.add(this.lizard.group);
    this.you = buildYou(opts.who ?? 'lantern', this.env, !this.phone, opts.cape);
    this.guns = gunsOf(opts.who ?? 'lantern', this.env, !this.phone);
    const hand = new THREE.Group();
    for (const id of GUN_IDS) hand.add(this.guns[id].group);
    this.saber = new RideSaber(this.env);
    hand.add(this.saber.hilt);
    this.you.hold(hand);
    warm(this.you.group);
    if (opts.helper) {
      const { land } = this.world;
      this.helper = new Helper(opts.helper, this.env, {
        fine: !this.phone,
        floor: land.floor,
        hold: (p) => land.hold(p, 0.35),
      });
      warm(this.helper.group);
      this.scene.add(this.helper.group);
    }
    this.fx = new RayFx(this.world.land.floor);
    this.dust = new Dust(this.phone ? 160 : 320);
    this.fire = new FireBreath(this.phone ? 260 : 520);
    this.tracks = new Tracks(this.phone ? 500 : 1200, this.world.ground.sand);
    this.tail = new Trail(this.tracks, 'tail', 1);
    const { floor, sand } = this.world.ground;
    this.feet = new Walker(this.you.build, {
      floor: (x, z) => this.deck(x, z) ?? floor(x, z),
      sand: (x, z) => (this.deck(x, z) === null ? sand(x, z) : null),
      tracks: this.tracks,
      dust: this.dust,
    });
    this.scene.add(this.saber.group);
    this.scene.add(this.fx.group, this.dust.points, this.fire.group, this.tracks.mesh);
    // The first wave's crabs are made now, while the desert loads.
    for (let i = 0; i < 3; i++) this.shelve(buildFoe('scuttler', this.env, i));
    this.shelve(buildFoe('scorpion', this.env, 0));
    this.shelve(buildFoe('golden', this.env, 0));
    if (opts.game) {
      for (let i = 0; i < 3; i++) this.shelve(buildFoe('mason', this.env, i));
      this.shelve(buildFoe('nest', this.env, 0));
      this.tantrum = new TantrumView(this.env, this.world.ground.sand, this.phone);
      this.scene.add(this.tantrum.group, this.tantrum.blast.group);
      if (opts.boss) hunt(this.ride, this.world.land);
    }
    this.ride.wild.forEach(({ id }, i) => {
      const v = buildSnail(this.env, SNAIL_LOOKS[i % SNAIL_LOOKS.length]);
      const slime = snailTrail();
      this.snails.set(id, v);
      this.slime.set(id, slime);
      this.scene.add(v.group, slime.mesh);
    });
    this.dali = buildStroll(this.env, this.tracks, !this.phone);
    this.scene.add(this.dali.group);
    this.sit();
    this.draw(0, []);
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  /** Nobody else is out here, and nothing comes by itself. */
  protected goAlone() {
    const r = this.ride;
    r.riding = false;
    r.lizard.away = true;
    r.wild = [];
    r.wait = Number.POSITIVE_INFINITY;
    r.den = Number.POSITIVE_INFINITY;
  }

  /** The game again from the start, on the same dunes. */
  again() {
    const { rand, game } = this.ride;
    const { at, yaw } = this.begin;
    Object.assign(this.ride, newRide(this.world.land, at, yaw, rand, game));
    Object.assign(this.stroll, newStroll());
    Object.assign(this.eggs, newEggs());
    this.foundAt = -FOUND_STAYS;
    this.later = undefined;
    this.world.ground.around(...at, true);
    this.rearing = 9;
    this.sit();
    this.snapCamera();
    this.sendStatus(true);
  }

  /* ── What you press ───────────────────────────────────────── */

  act(): boolean {
    const done = act(this.ride, this.world.land);
    if (done) this.sit();
    return done;
  }

  /** Leap pressed: it gathers itself; let go, it springs. */
  gather(): boolean {
    return gather(this.ride);
  }

  leap(): boolean {
    return leap(this.ride);
  }

  /** Superboost: it springs, opens its wings and glides ahead. */
  boost(): boolean {
    const done = boost(this.ride);
    this.sendStatus(true);
    return done;
  }

  /** Springs if it stands, and rolls once round under you. */
  kickflip(): boolean {
    return kickflip(this.ride);
  }

  /** Up on its back legs, or down again. */
  standUp(): boolean {
    const done = standUp(this.ride);
    this.sendStatus(true);
    return done;
  }

  /** Fireball: the lizard spits one. */
  breathe(): boolean {
    const done = breathe(this.ride);
    this.sendStatus(true);
    return done;
  }

  swapGun(): Weapon {
    const gun = swapGun(this.ride);
    this.sendStatus(true);
    return gun;
  }

  /** Rolls the way the stick points, once you are on foot. */
  roll(): boolean {
    return rollOnFoot(this.ride, this.pad);
  }

  /** On foot: turns your look. */
  turn(yaw: number, pitch: number) {
    if (this.ride.sight) lookBy(this.ride.sight, yaw, pitch);
  }

  /** On foot: a punch, at whoever is nearest. */
  punch(): boolean {
    return punchOnFoot(this.ride);
  }

  /** Puts you in the saddle, or on your feet. */
  protected sit() {
    const g = this.you.group;
    const r = this.ride;
    const walks = !r.riding && r.on === null && !r.jump;
    r.sight = walks ? (r.sight ?? newSight(r.you.yaw)) : null;
    const under = this.ride.riding ? this.lizard : this.mount();
    if (under) {
      under.seat.add(g);
      g.position.set(0, 0.17 - HIPS, 0);
      g.rotation.set(0, 0, 0);
    } else {
      this.you.ride(null);
      this.scene.add(g);
    }
  }

  /* ── Running ──────────────────────────────────────────────── */

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.height = Math.max(1, h);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.wide = this.camera.aspect < 1 ? 72 : 58;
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

  /** Mars stands still while you are in the throne room. */
  pause() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** You are back: Dalí lets his door go, and everything moves on. */
  resume() {
    if (this.raf) return;
    this.last = 0;
    closeDoor(this.stroll);
    this.start();
  }

  frame(dt: number) {
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Everything of a frame but the drawing of it. */
  step(dt: number) {
    this.t += dt;
    const live = this.flow(dt) * flowOf(this.ride.hush);
    if (live > 0) stepRide(this.ride, this.land, this.pad, live);
    this.ride.hush = Math.max(0, this.ride.hush - (dt - live));
    const events = takeEvents(this.ride);
    const { pos } = youAt(this.ride);
    this.world.ground.around(...this.middle(pos));
    const did = this.alone ? null : stepStroll(this.stroll, this.eggs, this.world.land, pos, dt);
    const hatched = this.alone ? [] : stepEggs(this.eggs, pos, dt);
    this.draw(dt, events);
    this.stepTrail(dt);
    this.moveCamera(dt);
    this.world.update(this.t, this.camera);
    lightMars(this.scene, this.sun, this.fill);
    this.trail?.light(youAt(this.ride).pos, this.camera, {
      scene: this.scene,
      sun: this.sun,
      sky: this.fill,
    });
    this.tantrum?.blast.update(dt, this.camera.position);
    this.dust.update(dt, this.height * RATIO_STEPS[this.budget.step]);
    if (events.length + hatched.length > 0) {
      const { yaw } = youAt(this.ride);
      this.onEvents([...events, ...hatched], {
        pos: [pos[0], this.world.land.floor(...pos), pos[1]],
        yaw,
      });
    }
    const heard = events
      .map((e) => {
        if (e.type === 'wave' && this.ride.game) return `Wave ${e.wave}`;
        if (e.type === 'boss') return BOSS_SAY[e.what];
        // The first one is worth a word; after that you know them.
        if (e.type === 'wild' && this.toldWild) return undefined;
        if (e.type === 'wild') this.toldWild = true;
        if (e.type === 'scorpion' && e.what === 'stir' && !this.toldStir) {
          this.toldStir = true;
          return 'Something moves under the sand!';
        }
        return SAY[e.type];
      })
      .find(Boolean);
    const found = this.hatch(hatched);
    const far = did === 'open' && !mayStep(this.stroll, pos);
    if (found) this.foundAt = this.t;
    const busy = this.t - this.foundAt < FOUND_STAYS;
    // The last thing there was to say in the meantime is said after it.
    const dali = did && !watching(this.ride.boss) ? DALI_SAY[far ? 'far' : did] : undefined;
    this.later = heard ?? dali ?? this.later;
    const said = found ?? (busy ? undefined : this.later);
    if (!busy) this.later = undefined;
    this.sendStatus(!!said, said);
    this.tellHands();
  }

  private tellHands() {
    const r = this.ride;
    const h: Hands = {
      aims: r.sight !== null && r.gun !== 'saber' && !r.over && !punching(r.fists),
      on: r.target !== null,
      close: r.sight !== null && inPunch(r) !== null,
      full: chargeOf(r.charge) === 1,
      slides: maySlide(r),
    };
    if ((Object.keys(h) as (keyof Hands)[]).every((k) => h[k] === this.hands[k])) return;
    this.hands = h;
    this.onHands(h);
  }

  /** The road to the Rebel town, and what it has to say. */
  private stepTrail(dt: number) {
    const { trail, ride } = this;
    if (!trail) return;
    const { pos } = youAt(ride);
    // Nothing new comes out of the sand on the last stretch.
    if (ride.wait >= 0 && trail.quiet(pos)) ride.wait = Math.max(ride.wait, 6);
    const y = ride.riding ? ride.lizard.y : ride.you.y;
    for (const e of trail.step(this.t, dt, pos, y, ride.wait < 0 || ride.over)) this.onTrail(e);
  }

  /** How much of a frame's time passes for you and what comes at you: none while a film holds it. */
  protected flow(dt: number): number {
    return dt;
  }

  /** Round where the sand is laid out finely, and where shadows fall: you. */
  protected middle(you: Vec2): Vec2 {
    return you;
  }

  /** What Dalí's eggs do to you and to the sand, and what there is to say of it. */
  private hatch(events: EggEvent[]): string | undefined {
    let said: string | undefined;
    for (const e of events) {
      if (e.type === 'solved') {
        said = RIDDLES[e.id].solved;
        this.reward();
        continue;
      }
      const at: [number, number, number] = [e.pos[0], this.world.land.floor(...e.pos), e.pos[1]];
      if (e.type === 'bubble') {
        if (e.first) said = 'That was enough eggs. Pop.';
        continue;
      }
      if (e.type === 'thud') this.burst(at, 14, 3, 5);
      else {
        this.burst(at, 6, 1.6, 3);
        said = sayOf(e.find);
        if (e.find.kind === 'treasure') this.reward();
      }
    }
    return said;
  }

  /** A treasure, or a riddle solved: the lizard feels better, and its superboost is ready. */
  private reward() {
    const r = this.ride;
    // Too late for a lizard that is down.
    if (r.over) return;
    r.life = Math.min(LIFE, r.life + TREASURE_LIFE);
    r.lizard.rest = 0;
  }

  private draw(dt: number, events: RideEvent[]) {
    this.drawLizard(dt, events);
    this.drawSnails(dt);
    this.dali.group.visible = !this.alone;
    if (!this.alone)
      this.dali.update(this.t, this.stroll, this.eggs, this.world.land, youAt(this.ride).pos);
    this.drawTracks(dt);
    if (events.some((e) => e.type === 'mount')) this.sit();
    this.drawYou(dt, events);
    this.band?.step(youAt(this.ride).pos, dt);
    this.helper?.step(this.ride.riding || this.ride.on !== null ? null : this.ride.you, dt);
    this.cutDown(events);
    this.drawCrabs(dt);
    this.tantrum?.update(this.ride.boss, youAt(this.ride).pos, this.t, dt, this.world.land.floor);
    this.drawEvents(dt, events);
    // The shadow's square follows you, in whole steps, so its edge never crawls.
    const { pos, y } = this.ride.riding ? this.ride.lizard : this.ride.you;
    const [x, z] = this.middle(pos);
    const at = this.sun.target.position.set(Math.round(x), y, Math.round(z));
    this.sun.position.copy(at).addScaledVector(SUN, 60);
  }

  private drawLizard(dt: number, events: RideEvent[]) {
    const l = this.ride.lizard;
    const { floor } = this.world.land;
    const g = this.lizard.group;
    g.visible = !l.away;
    if (l.away) return;
    g.position.set(l.pos[0], l.y, l.pos[1]);
    // It lies along the slope it stands on, however steep, and leans into its turns.
    const [s, c] = [Math.sin(l.yaw), Math.cos(l.yaw)];
    const at = (ahead: number, left: number) =>
      floor(l.pos[0] + s * ahead + c * left, l.pos[1] + c * ahead - s * left);
    const climb = l.air ? (0.7 * l.vy) / Math.max(16, l.speed) : (at(1.2, 0) - at(-5, 0)) / 6.2;
    const across = l.air ? 0 : (at(-2, 2) - at(-2, -2)) / 4;
    const [ahead, left] = [new THREE.Vector3(s, climb, c), new THREE.Vector3(c, across, -s)];
    const up = new THREE.Vector3().crossVectors(ahead.normalize(), left).normalize();
    left.crossVectors(up, ahead);
    const want = new THREE.Quaternion()
      .setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, up, ahead))
      .multiply(
        new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 0, 1),
          -l.turn * (l.glide !== null ? 0.6 : 0.16) * Math.min(1, l.speed / RUN),
        ),
      );
    this.lean.slerp(want, dt > 0 ? 1 - Math.exp(-(l.air ? 6 : 11) * dt) : 1);
    g.quaternion.copy(this.lean);
    g.updateMatrixWorld(true);
    const w = new THREE.Vector3();
    if (this.air > 0.01 || l.air) {
      // It springs off its back feet and comes down on its front ones: neither goes into the ground.
      let deep = 0;
      for (const [x, z] of [
        [1.4, 2],
        [-1.4, 2],
        [1.4, -6],
        [-1.4, -6],
      ]) {
        g.localToWorld(w.set(x, 0.6 * this.air, z));
        deep = Math.max(deep, floor(w.x, w.z) - w.y);
      }
      g.position.y += deep * (l.air ? 1 : this.air);
      g.updateMatrixWorld(true);
    }
    const bend = Math.abs(l.speed) > 0.5 ? l.turn / Math.max(5, Math.abs(l.speed)) : l.turn * 0.08;
    const k = 1 - Math.exp(-6 * dt);
    this.bend += (bend - this.bend) * k;
    this.air += ((l.air ? 1 : 0) - this.air) * (1 - Math.exp(-9 * dt));
    // The wings open as it springs, beat down once hard, and shut again as it lands.
    const spread = l.glide !== null ? 1 : 0;
    this.spread += Math.max(-dt * 1.7, Math.min(dt * 2.8, spread - this.spread));
    this.wings = ease(this.spread);
    if (events.some((e) => e.type === 'wings')) this.beat = 0;
    this.beat += dt;
    const slow = Math.abs(l.speed) < 5 && !l.air;
    this.rearing += dt;
    const calm = this.ride.crabs.every(
      (c) => Math.hypot(c.pos[0] - l.pos[0], c.pos[1] - l.pos[1]) > 25,
    );
    this.still = slow && l.load === null && calm && !this.ride.over ? this.still + dt : 0;
    for (const e of events) {
      if (e.type === 'leap' || e.type === 'nip' || e.type === 'mount') this.jaw = 1;
      if (e.type === 'leap') this.dipV = -7;
      if (e.type === 'touch') this.dipV = 9 * e.hard;
      // Up on its back legs it greets a wave, and the end of one, if it is not running.
      if ((e.type === 'wave' || e.type === 'clear') && slow) this.rearing = 0;
    }
    const idle = idleAt(this.still);
    // Its body hangs in its legs as on a spring: down to gather, and down again as it lands.
    const low = this.ride.over ? 1 : l.load === null ? idle.crouch : 0.55 + 0.45 * l.load;
    this.dipV += ((low - this.dip) * 170 - this.dipV * 17) * dt;
    this.dip = Math.max(-0.3, Math.min(1.1, this.dip + this.dipV * dt));
    const rear =
      l.air || l.stand > 0 ? 0 : Math.sin(Math.min(1, this.rearing / 2.2) * Math.PI) ** 0.8;
    if (rear > 0.3) this.jaw = 1;
    this.spat += dt;
    if (events.some((e) => e.type === 'spit')) {
      this.spat = 0;
      this.jaw = 1;
      this.dipV += 2.2;
    }
    this.aimFire(dt);
    this.jaw = near(this.jaw, 2.2, dt);
    const pace = Math.min(1, (Math.abs(l.speed) + Math.abs(l.turn) * 1.6) / RUN);
    const gait: Gait = {
      phase: l.phase,
      pace,
      bend: this.bend,
      air: this.air,
      t: this.t,
      crouch: this.dip,
      rear,
      dance: idle.dance,
      stand: ease(l.stand),
      claw: l.claw && { side: l.claw.side, k: l.claw.t / CLAW.time },
      gaze: this.gaze,
      wings: this.wings,
      beat: beatAt(this.beat, this.t),
    };
    // How far the ground is over or under the lizard's own flat floor, right there.
    const under = (x: number, z: number) => {
      g.localToWorld(w.set(x, 0, z));
      return Math.max(-2, Math.min(1.4, (floor(w.x, w.z) - w.y) * up.y));
    };
    this.lizard.update(
      gait,
      (x, z) => under(x, z) * (1 - this.air),
      Math.min(1, this.jaw * 1.4),
      idle,
    );
    this.lizard.feet.forEach((f, i) => {
      if (f.down && !this.wasDown[i]) {
        g.localToWorld(w.set(...f.at));
        this.tracks.press('paw', w.x, w.z, l.yaw, f.at[0] > 0);
      }
      if (f.down && !this.wasDown[i] && l.speed > 5) {
        this.kick(w, 1 + Math.round(l.speed / 12), l.speed / RUN, l.yaw);
      }
      this.wasDown[i] = f.down;
    });
  }

  /** Its head turns to what it will spit at, and kicks up as it does. */
  private aimFire(dt: number) {
    const r = this.ride;
    const spits = r.lizard.asked || this.spat < 0.5;
    const c =
      (this.pad.fire || spits) && r.riding ? r.crabs.find((x) => x.id === r.target) : undefined;
    let [yaw, down] = [0, 0];
    if (c) {
      const [x, y, z] = mouthOf(r);
      const way = Math.atan2(c.pos[0] - x, c.pos[1] - z) - r.lizard.yaw;
      yaw = Math.atan2(Math.sin(way), Math.cos(way));
      if (Math.abs(yaw) > 1.3) yaw = 0;
      else down = Math.atan2(y - c.y - FOES[c.kind].mid, Math.hypot(c.pos[0] - x, c.pos[1] - z));
    }
    const k = 1 - Math.exp(-10 * dt);
    this.gaze[0] += (yaw - this.gaze[0]) * k;
    this.gaze[1] +=
      (Math.max(-0.4, Math.min(0.6, down)) - 0.3 * near(1, 9, this.spat) - this.gaze[1]) * k;
  }

  /** In a kickflip the lizard rolls about its own middle, and you hang in the air over it. */
  private flipOver() {
    const { flip } = this.ride.lizard;
    const g = this.lizard.group;
    const you = this.you.group;
    if (flip === null || !this.ride.riding) return;
    const { seat } = this.lizard;
    g.updateMatrixWorld(true);
    const u = ease(flip);
    const lift = HANG * Math.sin(Math.PI * flip) ** 0.7;
    const still = new THREE.Matrix4()
      .multiplyMatrices(seat.matrixWorld, new THREE.Matrix4().makeTranslation(0, lift, 0))
      .multiply(you.matrix);
    const turn = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 0, 1),
      -u * Math.PI * 2,
    );
    const middle = new THREE.Vector3(0, CORE, 0);
    const before = middle.clone().applyQuaternion(g.quaternion);
    g.quaternion.multiply(turn);
    g.position.add(before).sub(middle.applyQuaternion(g.quaternion));
    g.updateMatrixWorld(true);
    still.premultiply(seat.matrixWorld.clone().invert());
    still.decompose(you.position, you.quaternion, you.scale);
  }

  /** Sand thrown back by a foot. */
  private kick(at: THREE.Vector3, n: number, hard: number, yaw: number) {
    for (let i = 0; i < n; i++) {
      const go = new THREE.Vector3(
        -Math.sin(yaw) * 4 * hard + rand(-2, 2),
        rand(1, 3.2) * hard,
        -Math.cos(yaw) * 4 * hard + rand(-2, 2),
      );
      this.dust.puff(at, go, rand(1.4, 2.6) * (0.5 + hard * 0.6), rand(0.7, 1.4));
    }
  }

  /** The lines left in the sand; paws press their own marks as they come down. */
  private drawTracks(dt: number) {
    const r = this.ride;
    const l = r.lizard;
    const back = PLAN.tail - 2.5;
    const [s, c] = [Math.sin(l.yaw), Math.cos(l.yaw)];
    this.tail.go(l.pos[0] - s * back, l.pos[1] - c * back, !l.air && !l.away && this.air < 0.2);
    for (const { id, snail } of r.wild) {
      const v = this.furrows.get(id) ?? new Trail(this.tracks, 'furrow', 1.5);
      this.furrows.set(id, v);
      const near = Math.hypot(snail.pos[0] - l.pos[0], snail.pos[1] - l.pos[1]) < 160;
      v.go(...snail.pos, !snail.air && near);
    }
    this.tracks.update(dt);
  }

  private drawYou(dt: number, events: RideEvent[]) {
    const r = this.ride;
    this.sinceShot += dt;
    if (events.some((e) => e.type === 'shot')) this.sinceShot = 0;
    const saber = r.gun === 'saber';
    // A gun is up while there is something to shoot, the blade while it cuts.
    const slide = r.riding ? undefined : slideOf(r.you);
    const up = slide
      ? true
      : rollingOnFoot(r)
        ? false
        : saber
          ? r.cut !== null
          : punching(r.fists)
            ? false
            : this.pad.fire || r.target !== null || this.sinceShot < 1;
    this.aimUp += ((up ? 1 : 0) - this.aimUp) * Math.min(1, dt * 12);
    const kick = r.gun === 'saber' ? 0 : kickOf(r.gun, this.sinceShot);
    const you = youAt(r);
    const low = Math.max(0.1, Math.min(r.riding || r.on !== null ? 0.8 : 0.3, r.aim.tilt));
    const cut = saber ? saberAim(r.cut, this.aimUp, r.aim.yaw, low, you.yaw) : null;
    const arm = cut
      ? { yaw: cut.yaw, tilt: cut.tilt, up: 1 }
      : { yaw: r.aim.yaw, tilt: r.aim.tilt, up: this.aimUp };
    const g = this.you.group;
    if (r.riding) {
      g.rotation.set(0, 0, 0);
      g.position.set(0, 0, 0);
      const pace = Math.min(1, Math.abs(r.lizard.speed) / RUN);
      // You rise and fall with its stride, a beat behind.
      const beat = Math.sin(r.lizard.phase * Math.PI * 4 - 0.8);
      g.position.y = 0.17 - HIPS + 0.05 * pace * (1 + beat) + this.air * 0.12;
      this.you.ride({
        grip: this.lizard.grip.clone().sub(g.position),
        ...arm,
        tilt: arm.tilt - this.lizardPitch(),
        kick,
        // Forward up a climb, back on the way down.
        lean: 0.08 + 0.24 * pace + 0.03 * beat * pace - 0.45 * this.lizardPitch(),
        bank: -r.lizard.turn * 0.14 * pace,
      });
      g.updateMatrix();
      this.flipOver();
    } else if (r.on !== null) {
      const snail = mountOf(r)?.snail;
      const v = this.mount();
      if (!snail || !v) return;
      const pace = Math.min(1, Math.abs(snail.speed) / RUN);
      g.rotation.set(0, 0, 0);
      g.position.set(0, 0.17 - HIPS, 0);
      this.you.ride({
        grip: v.grip.clone().sub(g.position),
        ...arm,
        kick,
        lean: 0.06 + 0.3 * pace * snail.tuck,
        bank: -snail.turn * 0.2 * pace,
      });
    } else {
      const { pos, y, yaw } = r.you;
      g.position.set(pos[0], y, pos[1]);
      g.rotation.set(0, yaw + (cut ? cut.yaw * this.aimUp : r.aim.yaw * this.aimUp), 0);
      if (r.jump) this.you.update(this.t, 1);
      else {
        onFoot(this.you, this.feet, slide ? null : r.you.roll, this.t, dt);
        if (slide) {
          const k = lowOf(slide);
          this.you.pose(SLIDE_BODY, k);
          if (Math.random() < dt * 60 * k) this.spray(slide.slide, pos, y);
        }
        const roll = slide ? null : r.you.roll;
        // Sand flies up round him while he is on the ground.
        if (roll && roll.t > 0.2 && roll.t < 0.75) {
          const [a, out] = [Math.random() * Math.PI * 2, 0.5 + Math.random()];
          const to = [Math.sin(a) * out, Math.cos(a) * out];
          this.dust.puff(
            new THREE.Vector3(pos[0] + to[0] * 0.5, y + 0.1, pos[1] + to[1] * 0.5),
            new THREE.Vector3(to[0], 0.5, to[1]),
            0.7 + 0.5 * Math.random(),
            0.8,
          );
        }
      }
      this.you.aim(this.aimUp, arm.tilt + (slide ? LEANS * lowOf(slide) : 0), kick);
      const body = fistsBody(r.fists);
      this.boxes += ((body ? 1 : 0) - this.boxes) * (1 - Math.exp(-(body ? 34 : 12) * dt));
      if (body) this.you.pose(body, this.boxes);
      if (r.jump) {
        // One somersault about your hips on the way across.
        const u = ease(r.jump.t) * Math.PI * 2;
        g.rotation.set(u, yaw, 0, 'YXZ');
        const hips = new THREE.Vector3(0, HIPS, 0).applyQuaternion(g.quaternion);
        g.position.sub(hips).y += HIPS;
      } else g.rotation.order = 'XYZ';
    }
    this.film();
    this.you.flow(dt, r.riding || r.on !== null ? saddle : undefined);
    if (cut) this.saber.point(cut.way);
    this.saber.update(dt, saber, r.cut, {
      at: g.getWorldPosition(new THREE.Vector3()),
      yaw: you.yaw,
      saddle: r.riding || r.on !== null,
    });
    this.spin += dt * (this.sinceShot < 0.25 ? 26 : 1.5);
    for (const id of GUN_IDS) {
      this.guns[id].group.visible = this.armed && id === r.gun;
      this.guns[id].update(Math.max(0, 1 - this.sinceShot * 4), this.spin);
    }
  }

  /** The story bends you in its films, before your cape falls over you. */
  protected film() {}

  /** Something built that you stand on, high over the sand: how high it is there, or null. */
  protected deck(_x: number, _z: number): number | null {
    return null;
  }

  /** How far the lizard's back is tipped nose down, so the gun stays on its crab. */
  private lizardPitch(): number {
    const ahead = new THREE.Vector3(0, 0, 1)
      .applyQuaternion(this.lizard.seat.quaternion)
      .applyQuaternion(this.lean);
    return -Math.asin(Math.max(-1, Math.min(1, ahead.y)));
  }

  protected shelve(v: FoeView) {
    v.group.visible = false;
    if (!v.group.parent) this.scene.add(v.group);
    this.spare.push(v);
  }

  protected takeCrab(kind: Parameters<typeof buildFoe>[0], look: number): FoeView {
    const i = this.spare.findIndex((v) => v.kind === kind);
    const v = i >= 0 ? this.spare.splice(i, 1)[0] : buildFoe(kind, this.env, look, !this.phone);
    if (!v.group.parent) this.scene.add(v.group);
    v.group.visible = true;
    return v;
  }

  /** The snail you sit on, drawn. */
  private mount(): SnailView | undefined {
    return this.snails.get(this.ride.on ?? -1);
  }

  private drawSnails(dt: number) {
    for (const { id, snail } of this.ride.wild) {
      const v = this.snails.get(id);
      if (!v) continue;
      const { floor } = this.world.land;
      const d = Math.hypot(
        snail.pos[0] - this.camera.position.x,
        snail.pos[1] - this.camera.position.z,
      );
      v.update(snail, this.t, floor, d > (this.phone ? 45 : 90));
      this.slime.get(id)?.update(snail, this.t, floor);
      // Its shell throws sand as it rolls.
      if (snail.tuck < 0.8 || snail.speed < 15 || dt === 0) continue;
      const [x, z] = snail.pos;
      this.kick(new THREE.Vector3(x, snail.y, z), 1, snail.speed / RUN, snail.yaw);
    }
  }

  /** What your blade went through: sparks, and halves of what it cut down. */
  private cutDown(events: RideEvent[]) {
    for (const e of events) {
      if (e.type !== 'cut') continue;
      const at = new THREE.Vector3(...e.pos);
      const { pos } = youAt(this.ride);
      const yaw = Math.atan2(at.x - pos[0], at.z - pos[1]);
      const floor = this.world.land.floor(at.x, at.z);
      this.saber.hit(at, floor, e.side, yaw, this.phone ? 14 : 30);
      this.shake = Math.max(this.shake, e.down ? 0.25 : 0.15);
      const v = this.crabs.get(e.id);
      if (!e.down || !v || v.kind === 'nest') continue;
      this.saber.slice(v.group, at, floor, e.side, yaw);
    }
  }

  private drawCrabs(dt: number) {
    const crabs = this.ride.crabs.filter((c) => c.kind !== 'lobster' && c.kind !== 'emperor');
    for (const [id, v] of this.crabs) {
      if (crabs.some((c) => c.id === id)) continue;
      this.crabs.delete(id);
      this.furrows.delete(-id);
      this.shelve(v);
    }
    for (const c of crabs) {
      let v = this.crabs.get(c.id);
      if (!v) {
        v = this.takeCrab(c.kind as Parameters<typeof buildFoe>[0], c.id);
        this.crabs.set(c.id, v);
      }
      upright(v.group);
      v.update(this.t, c, this.world.land.floor, dt);
      tipOver(v.group, c);
      if (c.kind === 'scorpion') this.drawFurrow(c);
    }
  }

  /** The sand heaves over a scorpion as it tunnels, and keeps its furrow. */
  private drawFurrow(c: Foe) {
    const on = c.scorpion?.act === 'tunnel';
    let trail = this.furrows.get(-c.id);
    if (!trail && on) {
      trail = new Trail(this.tracks, 'furrow', 1.5);
      this.furrows.set(-c.id, trail);
    }
    trail?.go(...c.pos, on);
    if (!on || Math.random() > 0.5) return;
    const at = new THREE.Vector3(c.pos[0], this.world.land.floor(...c.pos), c.pos[1]);
    this.kick(at, 1, 0.8, c.yaw);
  }

  private drawEvents(dt: number, events: RideEvent[]) {
    this.scene.updateMatrixWorld(true);
    const { gun } = this.ride;
    const held = gun === 'saber' ? this.saber.hilt : this.guns[gun].tip;
    const tip = held.getWorldPosition(new THREE.Vector3());
    this.fx.pin(tip);
    this.fx.mouth = gun === 'saber' ? 1 : this.guns[gun].mouth;
    for (const e of events) {
      if (e.type === 'touch') {
        this.burst(e.pos, this.phone ? 10 : 18, 3 * e.hard, 5);
        this.shake = Math.max(this.shake, 0.4 * e.hard);
      } else if (e.type === 'scorpion') this.drawScorpion(e.what, e.pos);
      else if (e.type === 'boss') this.drawBoss(e.what, e.pos, tip);
      else if (e.type === 'raider') this.drawRaider(e.what, e.from, e.to);
      else if (e.type === 'fist') {
        if (e.what === 'swing') continue;
        this.fx.blow(new THREE.Vector3(...e.pos), e.hard);
        this.shake = Math.max(this.shake, e.hard ? 0.5 : 0.12);
      } else if (e.type === 'dig') this.burst(e.pos, this.phone ? 8 : 14, 2.6, 6);
      else if (e.type === 'leap') {
        const { pos, y } = this.ride.lizard;
        this.burst([pos[0], y, pos[1]], this.phone ? 6 : 12, 2.2, 3);
      } else if (e.type === 'spit') {
        this.lizard.mouth.getWorldPosition(this.mouth);
        this.fire.spit(e.id, this.mouth);
      } else if (e.type === 'burn') {
        this.fire.burst(e.pos);
        this.burst(e.pos, this.phone ? 4 : 8, 1.6, 4);
        this.shake = Math.max(this.shake, 0.2);
      } else if (e.type === 'swipe') {
        if (e.hit) this.shake = Math.max(this.shake, 0.25);
      } else if (
        e.type !== 'mount' &&
        e.type !== 'dismount' &&
        e.type !== 'stand' &&
        e.type !== 'flip' &&
        e.type !== 'wings' &&
        e.type !== 'jump' &&
        e.type !== 'wild' &&
        e.type !== 'draw' &&
        e.type !== 'slash' &&
        e.type !== 'cut' &&
        e.type !== 'caught' &&
        e.type !== 'snail' &&
        e.type !== 'over'
      ) {
        this.fx.on(e, tip);
        // A strong one goes through the ground and through you.
        if (e.type === 'hit' && e.big) this.shake = Math.max(this.shake, 0.5);
        else if (e.type === 'shot' && e.big) this.shake = Math.max(this.shake, 0.3);
        if (e.type === 'nip') this.shake = e.kind === 'brute' ? 0.7 : 0.4;
        if (e.type === 'pop') {
          const [x, y, z] = e.pos;
          this.burst([x, y - CRABS[e.kind].mid, z], 6, 2.4, 4);
          this.shake = Math.max(this.shake, e.kind === 'brute' ? 0.4 : 0.12);
        }
      }
    }
    this.fx.gather(tip, chargeOf(this.ride.charge), this.t);
    this.fx.update(dt, this.ride.bolts, this.camera.position);
    this.fire.update(dt, this.ride.balls, this.height * RATIO_STEPS[this.budget.step]);
  }

  /** Sand flies up on both sides of your boot as you slide. */
  private spray(yaw: number, [x, z]: Vec2, y: number) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const [ax, az] = [Math.sin(yaw), Math.cos(yaw)];
    this.dust.puff(
      new THREE.Vector3(x + ax * 0.9, y + 0.1, z + az * 0.9),
      new THREE.Vector3(
        ax * 2 + az * side * rand(1.5, 3.5),
        rand(0.8, 2.2),
        az * 2 - ax * side * rand(1.5, 3.5),
      ),
      rand(0.5, 1.1),
      rand(0.5, 0.9),
    );
  }

  /** The sand a scorpion throws: most of all when it bursts out. */
  private drawScorpion(what: ScorpionWhat, pos: [number, number, number]) {
    const hard = { stir: 0.3, burst: 1, stab: 0.45, dive: 0.7 }[what];
    this.burst(pos, Math.round((this.phone ? 14 : 30) * hard), 2 + 3 * hard, 3 + 7 * hard);
    // A column goes straight up with it.
    if (what === 'burst')
      for (let i = 0; i < (this.phone ? 6 : 14); i++)
        this.dust.puff(
          new THREE.Vector3(...pos),
          new THREE.Vector3(rand(-2.5, 2.5), rand(7, 17), rand(-2.5, 2.5)),
          rand(2.5, 4.5),
          rand(1, 2),
        );
    const near = Math.hypot(pos[0] - this.camAt.x, pos[2] - this.camAt.z);
    this.shake = Math.max(this.shake, 0.8 * hard * Math.max(0, 1 - near / 70));
  }

  /** Where a Scavenger's shot goes into the sand, and what comes down out of the air. */
  private drawRaider(
    what: RaiderWhat,
    from: [number, number, number],
    to: [number, number, number],
  ) {
    if (what === 'shot') this.shake = Math.max(this.shake, 0.4);
    if (what === 'miss') {
      const { pos } = youAt(this.ride);
      const far = Math.hypot(pos[0] - from[0], pos[1] - from[2]) + 6;
      const l = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1;
      const [x, z] = [
        from[0] + ((to[0] - from[0]) / l) * far,
        from[2] + ((to[2] - from[2]) / l) * far,
      ];
      this.burst([x, this.world.land.floor(x, z), z], this.phone ? 5 : 10, 1.4, 4);
    }
    if (what === 'slam') {
      this.burst(to, this.phone ? 14 : 28, 3.2, 7);
      this.shake = Math.max(this.shake, 0.7);
    }
  }

  /** Sparks off his claws, and the sand he throws up. */
  private drawBoss(what: BossWhat, pos: [number, number, number], tip: THREE.Vector3) {
    const { gun } = this.ride;
    if (what === 'block')
      this.fx.on({ type: 'hit', pos, gun: gun === 'saber' ? 'machine' : gun, id: -1 }, tip);
    if (what === 'blast' && this.ride.boss)
      this.tantrum?.blow(
        this.ride.boss,
        youAt(this.ride).pos,
        this.world.land.floor,
        this.camera.aspect < 1,
      );
    const hard = { slam: 0.9, thrown: 0.5, thud: 0.6, beaten: 0.5, charge: 0.3 }[what as 'slam'];
    if (!hard) return;
    this.burst(pos, this.phone ? 12 : 26, 5 * hard, 8);
    this.shake = Math.max(this.shake, hard);
  }

  /** A ring of sand thrown up from a place. */
  protected burst(at: [number, number, number], n: number, size: number, speed: number) {
    const p = new THREE.Vector3(...at);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2);
      const go = new THREE.Vector3(Math.sin(a) * speed, rand(1, speed), Math.cos(a) * speed);
      this.dust.puff(p, go, size * rand(0.7, 1.3), rand(0.9, 1.8));
    }
  }

  /* ── The camera ───────────────────────────────────────────── */

  /**
   * On foot: over your right shoulder, and straight along your look, so that the cross in the middle
   * of the picture is where the shot goes. It comes nearer for a fight.
   */
  private shoulder() {
    const r = this.ride;
    const s = r.sight ?? newSight(r.you.yaw);
    const dir = new THREE.Vector3(
      ...aheadOf({
        yaw: s.yaw + 0.62 * this.round,
        pitch: Math.max(TILT.down, Math.min(TILT.up, s.pitch + this.lift)),
      }),
    );
    const back = 6.4 - 1.9 * this.near;
    const right = (0.95 + 0.1 * this.near) * (1 - this.round);
    const at = this.pivot.clone().addScaledVector(dir, -back);
    at.x += Math.sin(s.yaw) * this.round;
    at.z += Math.cos(s.yaw) * this.round;
    at.y -= 0.6 * this.round;
    at.x -= Math.cos(s.yaw) * right;
    at.z += Math.sin(s.yaw) * right;
    at.y = Math.max(at.y, this.world.land.floor(at.x, at.z) + 0.7);
    return { at, look: at.clone().addScaledVector(dir, 20) };
  }

  /** What it turns about goes with you: at once along the ground, softly up and down. */
  private goAlong(dt: number) {
    const r = this.ride;
    const { pos, y } = r.you;
    const s = r.sight;
    if (!s) return;
    const { floor } = this.world.land;
    const rise = (floor(pos[0] + Math.sin(s.yaw) * 12, pos[1] + Math.cos(s.yaw) * 12) - y) / 12;
    // A little down, so that the cross lies on a chest and not over a head.
    const lift = 0.6 * Math.max(-0.35, Math.min(0.42, rise)) - 0.07;
    const fights = r.target !== null || s.hot > 0 || this.pad.fire || inPunch(r, 12) !== null;
    const k = (pace: number) => (dt > 0 ? 1 - Math.exp(-pace * dt) : 1);
    // While you aim, the hills leave your aim alone.
    if (!fights || dt === 0) this.lift += (lift - this.lift) * k(1.8);
    // Something big needs room in the picture.
    const big = r.crabs.some(
      (c) => FOES[c.kind].mid > 1.55 || c.kind === 'scorpion' || c.kind === 'golden',
    );
    this.near += ((fights ? (big ? 0.15 : 1) : 0) - this.near) * k(fights ? 5 : 1.6);
    const boxing = punching(r.fists) || r.fists.keeps > 0;
    this.round += ((boxing ? 1 : 0) - this.round) * k(boxing ? 11 : 5);
    const to = new THREE.Vector3(pos[0], y + 2.5, pos[1]);
    const up = this.pivot.y + (to.y - this.pivot.y) * k(9);
    this.pivot.lerp(to, k(rollingOnFoot(r) ? 8 : 16));
    this.pivot.y = up;
  }

  protected camWant() {
    if (this.ride.sight) return this.shoulder();
    const r = this.ride;
    const { pos, yaw } = youAt(r);
    const { floor } = this.world.land;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const snail = mountOf(r)?.snail;
    const foot = r.riding ? r.lizard.y : (snail?.y ?? r.you.y);
    // At a boost it falls further back, and sees wider.
    const pace = r.riding ? Math.max(0, r.lizard.speed) / RUN : 0;
    const tall = r.riding ? ease(r.lizard.stand) : 0;
    const wide = r.riding ? this.wings : 0;
    // Behind and a little to the right, so the gun and the way ahead both show.
    const [back, up, right, eye] = r.riding
      ? [
          10.5 + 2.5 * pace + 3 * tall + 3 * wide,
          5.4 + 1.6 * tall + 1.2 * wide,
          1.5 + 1.8 * tall,
          3.4 + 0.6 * tall,
        ]
      : snail
        ? [9.5 + (2 * snail.speed) / RUN, 7, 1.8, 4.4]
        : r.jump
          ? [12, 5, 1, 2]
          : [7.5, 4.2, 0.6, 2.4];
    const at = new THREE.Vector3();
    // With a rock close behind it comes nearer first, then looks over it.
    for (const k of [1, 0.85, 0.7]) {
      at.set(pos[0] - (s * back + c * right) * k, 0, pos[1] - (c * back - s * right) * k);
      at.y = Math.max(foot + up, floor(at.x, at.z) + 4);
      if (at.y < foot + up + 6) break;
    }
    // It looks up a climb and down a drop.
    const rise = Math.max(-5, Math.min(5, floor(pos[0] + s * 9, pos[1] + c * 9) - foot));
    const look = new THREE.Vector3(pos[0] + s * 9, foot + eye + rise * 0.6, pos[1] + c * 9);
    return { at, look };
  }

  protected snapCamera() {
    const s = this.ride.sight;
    if (s) {
      Object.assign(s, { yaw: this.ride.you.yaw, pitch: 0, eye: null, dir: null });
      this.goAlong(0);
    }
    const w = this.camWant();
    this.camAt.copy(w.at);
    this.look.copy(w.look);
    this.camera.position.copy(this.camAt);
    this.camera.lookAt(this.look);
  }

  protected moveCamera(dt: number) {
    const r = this.ride;
    const y = r.riding ? r.lizard.y : (mountOf(r)?.snail.y ?? r.you.y);
    const shot = this.tantrum?.shot(
      r.boss,
      { pos: youAt(r).pos, y },
      this.world.land.floor,
      this.camera.aspect < 1,
    );
    if (shot) {
      this.staged = true;
      this.camera.position.copy(shot.at);
      this.camera.fov = shot.fov;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(shot.look);
      return;
    }
    // Cut back behind you.
    if (this.staged) this.snapCamera();
    this.staged = false;
    const { sight } = r;
    this.goAlong(dt);
    const w = this.camWant();
    if (sight) {
      // Off a saddle it glides in behind you; from then on it goes with your thumb at once.
      this.afoot += dt;
      const k = this.afoot < 0.8 ? 1 - Math.exp(-9 * dt) : 1;
      this.camAt.lerp(w.at, k);
      this.look.lerp(w.look, k);
      const dir = this.look.clone().sub(this.camAt).normalize();
      sight.eye = [this.camAt.x, this.camAt.y, this.camAt.z];
      sight.dir = [dir.x, dir.y, dir.z];
    } else {
      this.afoot = 0;
      this.camAt.lerp(w.at, 1 - Math.exp(-6 * dt));
      this.look.lerp(w.look, 1 - Math.exp(-10 * dt));
    }
    this.camera.position.copy(this.camAt);
    const wide = this.trail?.shot(
      { at: this.camAt, look: this.look, fov: this.wide },
      this.camera.aspect,
    );
    if (wide) {
      this.camera.position.copy(wide.at);
      this.camera.fov = wide.fov;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(wide.look);
      return;
    }
    const speed = this.ride.riding
      ? this.ride.lizard.speed
      : (mountOf(this.ride)?.snail.speed ?? 0);
    const fast = Math.max(0, speed / RUN - 1);
    const fov = this.wide + 12 * Math.min(1, fast);
    if (Math.abs(fov - this.camera.fov) > 0.05) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.shake = near(this.shake, 7, dt);
    if (this.shake > 0.01) {
      this.camera.position.x += Math.sin(this.t * 71) * this.shake * 0.4;
      this.camera.position.y += Math.sin(this.t * 83) * this.shake * 0.4;
    }
    this.camera.lookAt(this.look);
  }

  status(say: string | null = null): RideStatus {
    const r = this.ride;
    const on = mountOf(r)?.snail;
    const b = r.boss;
    const foe = b && bossFoe(b);
    return {
      boss: b &&
        foe && {
          life: Math.max(0, foe.hp / (foe.full ?? foe.hp)),
          lobster: foe.kind === 'lobster',
          at: whereIs(b, youAt(r)),
          hunt: b.phase === 'hunt',
        },
      scene: watching(b) || (this.trail?.arrival.since ?? -1) >= 0,
      riding: r.riding,
      snail: r.on !== null,
      action: actionOf(r),
      gun: r.gun,
      fire: r.lizard.spit === 0,
      life: r.life,
      wave: r.wave,
      beaten: r.popped,
      over: r.over,
      up: r.lizard.up,
      glide: on ? on.boosting : r.lizard.glide !== null,
      ready: on ? !on.boosting && on.rest === 0 : r.lizard.glide === null && r.lizard.rest === 0,
      door: !r.over && !watching(b) && mayStep(this.stroll, youAt(r).pos),
      riddle: riddleNow(this.eggs),
      crabs: r.wait >= 0 ? 0 : crabsLeft(r),
      say,
    };
  }

  protected sendStatus(now: boolean, say: string | null = null) {
    if (!now && this.t - this.statusAt < 0.15) return;
    this.statusAt = this.t;
    this.onStatus(this.status(say));
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    dropPictures(this.renderer, this.scene);
    this.lizard.dispose();
    this.dali.dispose();
    this.you.dispose();
    this.helper?.dispose();
    this.band?.dispose();
    for (const v of [...this.crabs.values(), ...this.spare]) v.dispose();
    for (const v of [...this.snails.values(), ...this.slime.values()]) v.dispose();
    this.tantrum?.dispose();
    this.trail?.dispose();
    this.fx.dispose();
    this.fire.dispose();
    this.saber.dispose();
    this.tracks.dispose();
    this.world.ground.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.dispose();
      }
    });
    this.env.dispose();
    letGo(this.renderer);
  }
}

/** One of what comes at you: a crab, a termite, a mound, or a scorpion. */
function buildFoe(
  kind: Exclude<FoeKind, 'lobster' | 'emperor'>,
  env: THREE.Texture | null,
  look: number,
  fine = true,
): FoeView {
  if (kind === 'nest') return buildNest();
  if (kind === 'scorpion') return buildScorpion(env, look);
  if (kind === 'mason' || kind === 'warden') return buildTermite(kind, env, look);
  if (kind === 'lizardman' || kind === 'chief') return buildLizardMan(kind, env, look, fine);
  if (isRaider(kind)) return buildRaiderMan(kind, env, look, fine);
  const v = buildSpaceCrab(kind, env, look);
  // It throws a shadow on the sand, all but its glass and its glow.
  v.group.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = !(o.material as THREE.Material).transparent;
  });
  return {
    group: v.group,
    kind,
    update(t, c) {
      v.group.position.set(c.pos[0], c.y, c.pos[1]);
      v.group.rotation.y = c.yaw;
      v.update(t, { ...c, kind, state: c.state === 'leap' ? 'run' : c.state });
    },
    dispose: () => v.dispose(),
  };
}

/** Puts you in the Mars air, with its gold rim, and gives you a shadow. */
export function warm(g: THREE.Object3D) {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = true;
    const m = o.material as THREE.Material;
    if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
  });
}
