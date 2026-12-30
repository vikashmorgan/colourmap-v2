/**
 * The way up to the radio tower, shot by shot from cover (docs/specs/drive-radio-tower.md): the
 * mountain and its shacks, you over your own shoulder, them behind their stones, and the long second
 * with its own cameras. The rules are in lib/art/cover-fight.ts.
 */

import * as THREE from 'three';
import { Sparks, Streaks } from '@/components/blade/light';
import { glowSprite } from '@/components/drive/vehicles';
import { Gunman } from '@/components/mothership/detective-gunman';
import { YellowPuppet } from '@/components/mothership/yellow-puppet';
import { freeAll } from '@/components/space/arena-kit';
import { dropPictures, letGo as letGoOf } from '@/components/space/let-go';
import { AIR, skyToward } from '@/components/space/mars-air';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT, marsWorld } from '@/components/space/mars-props';
import { spaceEnv } from '@/components/space/props';
import { rebelTown } from '@/components/space/rebel-town';
import { mountain } from '@/components/tower/mountain';
import { TURN } from '@/components/tower/place';
import { radioTower } from '@/components/tower/radio-tower';
import {
  armOut,
  chargeOf,
  flowOf,
  HUSH,
  LASER,
  PUNCHES,
  pressFire,
  SPARKS,
  WEIGHT,
} from '@/lib/art/combat';
import {
  againFrom,
  alive,
  type Choice,
  COVER_STAGES,
  type CoverEvent,
  type CoverFight,
  type CoverPad,
  canFreeze,
  chanceOf,
  coverNear,
  crouch,
  dirOf,
  eyeOf,
  freeze,
  gone,
  gunHeld,
  inReach,
  LONG_SECOND,
  leaves,
  letGo,
  lookAt,
  maySlide,
  missOf,
  newCoverFight,
  PARTS,
  type Part,
  paceOf,
  partAt,
  pick,
  punch,
  type Robot,
  shotsReady,
  spotOf,
  stepCover,
  TRAITS,
  targets,
  turnHead,
  unpick,
  WAKES,
  YOU,
} from '@/lib/art/cover-fight';
import {
  ahead,
  clear,
  floorAt,
  GROUND,
  leftOf,
  reachOf,
  SHACK,
  type V3,
  youAt,
} from '@/lib/art/cover-ground';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { DISH, DISH_WON, LOOKOUT, PEAK } from '@/lib/art/radio-tower';
import { sliding } from '@/lib/art/roll';
import { MARS_GROUND } from '@/lib/art/space';
import { standing } from '@/lib/art/stand-still';
import { onTop, SIZE, towerShift } from '@/lib/art/tower-fight';
import { ChestView, laserGun, OPENS } from './chest';
import { barricades, rocks, shacks } from './ground';
import { RobotView } from './robot';
import { Shards } from './wreck';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const of = (p: V3) => V(...p);
const ease = (u: number) => THREE.MathUtils.smoothstep(u, 0, 1);
const MINE = new THREE.Color(1, 0.62, 0.22);
const RED = new THREE.Color(1, 0.12, 0.04);
const LINE = new THREE.Color(1, 0.42, 0.1);
const DUST = new THREE.Color(0.75, 0.42, 0.22);
const MARK = new THREE.Color(1, 0.66, 0.3);
/** How late in the day it is. */
const DUSK = 0.55;

/** One of its parts as the long second shows it: where on the screen (0..1), and its chance. */
export interface Mark {
  part: Part;
  x: number;
  y: number;
  chance: number;
  picked: number;
  /** It has been shot off already. */
  gone?: boolean;
}
export interface CoverStatus {
  life: number;
  shots: number;
  filling: boolean;
  charge: number;
  canFreeze: boolean;
  hidden: boolean;
  /** You have a rock, whether you lean out of it or not. */
  behind: boolean;
  /** Crouched; and whether the button would hide you behind something, here. */
  low: boolean;
  /** The big ray is ready; and you run, so Crouch slides you. */
  full: boolean;
  slides: boolean;
  cover: boolean;
  /** Somebody is near enough for your fists. */
  close: boolean;
  /** The ray gun is in your hand; and how it stands with the chest it comes out of. */
  laser: boolean;
  chest: CoverFight['chest']['state'];
  /** What stands still: null while time goes. */
  second: null | {
    mode: 'choose' | 'play';
    marks: Mark[];
    kind: Robot['kind'];
    life: number;
    /** How many can be looked at, and which one this is. */
    of: number;
    at: number;
    left: number;
    picks: Choice[];
    now: number;
    /** A shot that has just landed, or gone by. */
    word: null | 'hit' | 'miss';
  };
  over: CoverFight['over'];
  /** Where you are with the tower: still fighting for it, looking up as its dish wakes, free to go up
   * its stair, or on its head. */
  tower: 'theirs' | 'wakes' | 'yours' | 'top';
}

/** Whose bodies are made: as many of each as can be about at once, those you ran past with them. */
const CAST: Robot['kind'][] = [
  ...(['mask', 'mask', 'mask', 'mask', 'hat', 'hat', 'bell', 'bell'] as const),
  ...(['boxer', 'boss', 'tommy'] as const),
];

interface Tracer {
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  time: number;
  /** A line of the ray gun: there all at once, and gone. */
  laser?: boolean;
  /** The big ray: thick, from end to end. */
  big?: boolean;
}

/** What takes longest to make: all of Mars, and the town in the crashed ship. */
export const coverLand = () => ({ world: marsWorld(), town: rebelTown(() => MARS_GROUND) });
type CoverLand = ReturnType<typeof coverLand>;

export interface CoverOpts {
  /** Made before (first-picture.ts). */
  land?: CoverLand;
  stage?: number;
  light?: boolean;
  autoplay?: boolean;
  /** Who you are: the detective, unless a story says so. */
  who?: 'detective' | 'yellow';
  rand?: () => number;
}

export class CoverScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.05, 26000);
  fight: CoverFight;
  private held: CoverPad = { x: 0, y: 0, fire: false };
  get pad(): CoverPad {
    return this.held;
  }
  /** A tap shorter than a frame still shoots. */
  set pad(to: CoverPad) {
    if (to.fire && !this.held.fire && this.fight.you.gun === 'pistol')
      pressFire(this.fight.you.charge);
    this.held = to;
  }
  onStatus: (s: CoverStatus) => void = () => {};
  onEvents: (e: CoverEvent[]) => void = () => {};

  /** Everything of the fight is in here, in its metres, from the mountain's middle. */
  private field = new THREE.Group();
  /** The town in the crashed ship: seen only from the top. */
  private town: CoverLand['town'];
  /** Where you look from the end of the gangway: a turn, and up. */
  private gaze: [number, number] = [0, 0];
  private dish = [DISH.way, DISH_WON].map((w) =>
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...w).normalize()),
  );
  private world: CoverLand['world'];
  private tower = radioTower();
  private you: Gunman;
  private laser: ReturnType<typeof laserGun>;
  private pistol: Gunman['gun'];
  private chest: ChestView;
  /** How far the camera has stepped to the side, for his fists. */
  private round = 0;
  /** Seconds the world still holds its breath, after a blow that ended somebody. */
  private hush = 0;
  private views: RobotView[] = [];
  private seats = new Map<number, RobotView>();
  private light = new Streaks(420);
  private sparks = new Sparks(170);
  private shards: Shards;
  /** The flash of a shot that lands. */
  private struck = glowSprite('#ffc070', 0.6, 1);
  private blaze = 0;
  private tracers: Tracer[] = [];
  private sun: THREE.DirectionalLight;
  private lamp = new THREE.PointLight('#ff8a3c', 0, 16, 1.5);
  /** A little of the evening thrown back on him from behind, or his own paint is lost in the dark. */
  gone = false;
  /** The first picture can be shown. */
  readonly ready: Promise<void>;
  private paint = new THREE.PointLight('#ffd9a6', 0, 6, 1.2);
  private flash = new THREE.PointLight('#ffb060', 0, 14, 1.6);
  private burst = glowSprite('#ffb45c', 0.8, 1);
  private puffs: THREE.InstancedMesh;
  private dust: { at: THREE.Vector3; t: number; s: number }[] = [];
  private fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
  private t = 0;
  private raf = 0;
  private last = 0;
  private fov = 50;
  private eye = V(0, 0, 0);
  private look = V(0, 0, 0);
  private fresh = true;
  private jolt = 0;
  /** Seconds since the last of them fell, in the picture's own time. */
  private wonBy = 0;
  /** 0 while time goes, 1 while it stands still: the picture fades to old paper. */
  private still = 0;
  /** Where the camera waits for the shot that plays now, from what it is meant for. */
  private seat: { pick: Choice; at: THREE.Vector3 } | null = null;
  private grade: ReturnType<typeof paper>;

  constructor(canvas: HTMLCanvasElement, opts: CoverOpts = {}) {
    const land = opts.land ?? coverLand();
    this.town = land.town;
    this.world = land.world;
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = r;
    const env = spaceEnv(r);
    this.scene.environment = env;
    this.scene.environmentIntensity = 0.55;
    this.scene.background = new THREE.Color(MARS_SKY);
    this.scene.fog = this.fog;
    this.fight = newCoverFight(opts.stage ?? 0, opts.rand);
    const hill = mountain(opts.light ? { round: 420, rings: 190 } : { round: 720, rings: 320 });
    this.field.position.set(PEAK.x, MARS_GROUND, PEAK.z);
    this.field.scale.setScalar(SIZE);
    const site = new THREE.Group();
    site.position.copy(this.field.position);
    const stones = rocks();
    stones.scale.setScalar(SIZE);
    site.add(shacks(), barricades(), stones);
    this.town.visible = false;
    this.scene.add(this.world.group, this.town, hill, this.tower.group, site, this.field);
    for (const o of [this.world.group, this.town, hill, this.tower.group])
      o.traverse((m) => {
        m.castShadow = false;
        m.receiveShadow = o === hill;
      });
    this.field.add(this.light.mesh, this.lamp, this.paint, this.flash, this.burst);
    this.burst.renderOrder = 7;
    this.sparks.thick = 0.4;
    this.light.mesh.renderOrder = 6;

    const L = MARS_SUNLIGHT;
    this.sun = new THREE.DirectionalLight(L.sun, L.power * (1 - 0.3 * DUSK));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(opts.light ? 1024 : 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    const lens = this.sun.shadow.camera;
    [lens.left, lens.right, lens.top, lens.bottom, lens.near, lens.far] = [
      -38, 38, 38, -38, 1, 400,
    ];
    const sky = new THREE.HemisphereLight(L.sky, L.sand, L.fill * (1 - 0.35 * DUSK));
    this.scene.add(this.sun, this.sun.target, sky);

    this.you =
      opts.who === 'yellow' ? new Gunman(env, new YellowPuppet(env, !opts.light)) : new Gunman(env);
    if (opts.who === 'yellow') this.paint.intensity = 9;
    this.laser = laserGun(env, !opts.light);
    this.laser.group.visible = false;
    this.pistol = this.you.gun;
    this.you.group.add(this.laser.group);
    this.chest = new ChestView(env, !opts.light);
    this.field.add(this.chest.group, this.chest.gun.group);
    this.shards = new Shards(env);
    this.struck.renderOrder = 7;
    this.field.add(this.you.group, this.shards.mesh, this.struck);
    for (const kind of CAST) {
      const v = new RobotView(kind, env, opts.light ? 0.4 : 0.5);
      v.group.visible = false;
      this.views.push(v);
      this.field.add(v.group);
    }
    const puff = new THREE.PlaneGeometry(1, 1);
    puff.setAttribute('aAge', new THREE.InstancedBufferAttribute(new Float32Array(26).fill(1), 1));
    this.puffs = new THREE.InstancedMesh(puff, puffSkin(), 26);
    this.puffs.frustumCulled = false;
    this.puffs.renderOrder = 5;
    this.field.add(this.puffs, this.camera);
    this.grade = paper();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    this.tower.red(1);
    this.settle(0);
    this.ready = opts.autoplay === false ? Promise.resolve() : this.open();
  }

  /** Every shader is made before the first picture, so that nothing stops the fight later. */
  async open() {
    // Asking each one for its errors makes the picture wait; that is for us, not for players.
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    await this.renderer.compileAsync(this.scene, this.camera);
    if (!this.gone) this.start();
  }

  /* ── What your thumbs do ──────────────────────────────────── */

  turn(yaw: number, pitch: number) {
    if (this.fight.over === 'won') {
      this.gaze[0] += yaw * 0.6;
      this.gaze[1] = THREE.MathUtils.clamp(this.gaze[1] + pitch * 0.6, -0.35, 0.4);
      return;
    }
    turnHead(this.fight, yaw, pitch);
  }
  crouch() {
    crouch(this.fight);
    this.tell();
  }
  punch() {
    punch(this.fight);
  }
  freeze() {
    if (freeze(this.fight)) this.tell();
  }
  other(way: 1 | -1) {
    lookAt(this.fight, way);
    this.tell();
  }
  choose(part: Part) {
    pick(this.fight, part);
    this.tell();
  }
  back() {
    unpick(this.fight);
    this.tell();
  }
  go() {
    letGo(this.fight);
    this.tell();
  }
  again() {
    this.fight = againFrom(this.fight);
    this.gaze = [0, 0];
    this.wonBy = 0;
    for (const v of this.views) v.again();
    this.seats.clear();
    this.shards.clear();
    this.you.rise();
    this.fresh = true;
  }

  /* ── Every frame ──────────────────────────────────────────── */

  start() {
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
      this.last = now;
      if (!standing()) this.frame(dt);
    };
    this.raf = requestAnimationFrame(tick);
  }

  frame(real: number) {
    const d = this.fight;
    this.hush = Math.max(0, this.hush - real);
    const dt = d.second ? real : real * flowOf(this.hush);
    stepCover(d, dt, this.pad);
    const { events } = d;
    for (const e of events) this.happens(e);
    if (events.length) this.onEvents(events);
    this.settle(dt);
    this.tell();
    this.grade.render(this.renderer, this.scene, this.camera, this.still);
  }

  private happens(e: CoverEvent) {
    if (e.type === 'shot') {
      const from = this.gunEnd();
      const slow = this.fight.second?.mode === 'play';
      this.tracers.push({
        from,
        to: of(e.to),
        t: 0,
        big: !!e.big,
        time: e.big
          ? 0.3
          : slow
            ? LONG_SECOND.fly
            : this.fast
              ? LASER.stays
              : from.distanceTo(of(e.to)) / 210,
        laser: this.fast && !slow,
      });
      this.you.shoot();
      this.flash.position.copy(from);
      this.flash.intensity = this.fast ? 6 : 10;
      this.jolt = Math.max(this.jolt, this.fast ? 0.35 : e.big ? 1.7 : 1);
    } else if (e.type === 'chip') {
      const at = of(e.at);
      this.sparks.burst(at, SPARKS.chip, 3.6, null, DUST);
      this.puff(at, 0.4);
    } else if (e.type === 'hit') {
      const r = this.fight.robots.find((o) => o.id === e.id);
      if (r) this.strikes(r, of(e.at), e);
      if (e.big || (e.fist && this.fight.you.fists.n === PUNCHES.length - 1)) this.hush = WEIGHT;
    } else if (e.type === 'crash') {
      // The whole weight of it, and the mountain feels it.
      const r = this.fight.robots.find((o) => o.id === e.id);
      const big = r?.kind === 'boss' ? 2 : r?.kind === 'boxer' ? 1.6 : 1;
      const at = of(e.at);
      for (const [x, z] of [
        [0, 0],
        [0.6, 0.2],
        [-0.5, 0.4],
        [0.1, -0.6],
      ])
        this.puff(at.clone().add(V(x * big, 0.25, z * big)), 1.5 * big);
      this.sparks.burst(at.clone().add(V(0, 0.2, 0)), 6, 4 * big, V(0, 1, 0));
      this.shards.burst(at.clone().add(V(0, 0.25, 0)), 7, 2.6, V(0, 0.9, 0), big);
      const far = at.distanceTo(V(this.fight.you.pos[0], at.y, this.fight.you.pos[1]));
      this.jolt = Math.max(this.jolt, (2.2 * big) / (1 + far / 14));
    } else if (e.type === 'hurt') {
      this.jolt = 2.4;
      this.you.hit(this.field.localToWorld(of(e.from)));
      if (this.fight.over === 'lost') this.you.fall();
    } else if (e.type === 'fell') {
      if (!this.fight.second) this.hush = Math.max(this.hush, HUSH.time);
    } else if (e.type === 'opens') this.fresh = true;
    else if (e.type === 'fill') this.you.reload();
    else if (e.type === 'land') this.jolt = 1.6;
    else if (e.type === 'rise') this.fresh = true;
  }

  /** The ray gun is in his hand. */
  private get fast() {
    return this.fight.you.gun === 'laser';
  }

  /** A shot or a fist lands: the body is thrown back by it, and a few sparks leave the wound. More only
   * when something breaks. */
  private strikes(
    r: Robot,
    at: THREE.Vector3,
    e: { part: Part; broke: boolean; fist?: boolean; big?: boolean },
  ) {
    const slow = !!this.fight.second;
    const light = this.fast && !slow && !e.fist && !e.broke && alive(r);
    const hard = (e.broke ? 1.5 : 1) * (slow ? 1.25 : 1) * (e.fist ? 1.3 : light ? 0.4 : 1);
    this.seats.get(r.id)?.hit(e.part, hard);
    const on = V(Math.sin(r.blow), 0.35, Math.cos(r.blow));
    // Most of it comes back at you, the rest goes through.
    const back = V(-on.x, 0.5, -on.z);
    if (!light || Math.random() < 0.5)
      this.sparks.burst(at, e.broke ? SPARKS.broke : light ? 2 : SPARKS.hit, e.broke ? 6 : 4, back);
    if (e.broke || !alive(r)) this.shards.burst(at, e.broke ? 9 : 5, 3.2, back);
    else if (!light) this.shards.burst(at, 1, 2.4, back);
    if (!light) this.puff(at.clone(), e.fist ? 0.5 : e.broke ? 0.6 : 0.3);
    this.struck.position.copy(at).addScaledVector(back, 0.12);
    this.blaze = Math.max(this.blaze, e.fist ? 0 : e.broke ? 0.75 : light ? 0.22 : 0.42);
    this.jolt = Math.max(
      this.jolt,
      slow ? 2 : e.big ? 2.4 : e.fist ? 1.1 : light ? 0 : e.broke ? 0.9 : 0.35,
    );
  }

  /** The end of his gun, in the fight's metres. */
  private gunEnd(): THREE.Vector3 {
    this.field.updateWorldMatrix(true, false);
    return this.field.worldToLocal(this.you.muzzle().at);
  }

  private puff(at: THREE.Vector3, s: number) {
    this.dust.push({ at, t: 0, s });
    if (this.dust.length > this.puffs.count) this.dust.shift();
  }

  /** Puts everybody and everything where the fight says. */
  private settle(dt: number) {
    const d = this.fight;
    const { you } = d;
    const s = d.second;
    // The world's own time: next to nothing while the long second lasts.
    const slow = s ? (s.mode === 'choose' ? 0 : 0.12) : 1;
    this.t += dt * slow;
    this.still += ((s ? 1 : 0) - this.still) * (1 - Math.exp(-7 * dt));
    if (dt === 0) this.still = 0;

    // On its head everything stands where the leaning tower carries it.
    const [sx, sz] = towerShift(you.pos);
    this.field.position.set(PEAK.x + sx, MARS_GROUND, PEAK.z + sz);
    this.town.visible = onTop(you.pos);
    // Yours: the red light gutters out, and the dish turns to the moon.
    this.wonBy = d.yours < 0 ? 0 : this.wonBy + dt;
    const w = this.wonBy;
    this.tower.red(d.yours < 0 ? 1 : Math.max(0, 1 - w / 0.7) * (0.6 + 0.4 * Math.sin(w * 40)));
    this.tower.dish.quaternion.slerpQuaternions(
      this.dish[0],
      this.dish[1],
      d.yours < 0 ? 0 : ease((w - 1.6) / TURN),
    );

    const spot = spotOf(you);
    const g = this.you;
    g.group.position.set(you.pos[0], floorAt(you.pos), you.pos[1]);
    const yaw = spot ? spot.yaw + (you.face < 0 ? Math.PI : 0) : you.yaw;
    g.group.rotation.y = yaw;
    const [f, l] = [ahead(yaw), leftOf(yaw)];
    const given = d.chest.state === 'opens' && d.chest.t > OPENS.held;
    const waits = d.chest.state === 'opens' && d.chest.t > OPENS.goes;
    g.hold(this.fast || given ? this.laser : this.pistol);
    if (!given) g.gun.group.visible = !waits;
    const blow = PUNCHES[you.fists.n];
    g.update(dt * (s?.mode === 'play' ? 0.5 : slow), {
      stance: sliding(you.legs)
        ? 'slide'
        : spot
          ? spot.kind === 'wall'
            ? 'wall'
            : 'low'
          : you.low
            ? 'crouch'
            : 'stand',
      // Seen with his back to the stone, his left is your left's other side.
      side: spot ? (you.side === 0 ? 0 : (-you.side as 1 | -1)) : 0,
      // It has come to him: he holds it up before him.
      out: waits ? 1 : you.out,
      aim: waits ? { yaw: you.yaw, pitch: 0.55 } : you.aim,
      punch: blow ? { id: blow.id, out: armOut(blow, you.fists.t) } : null,
      move: [-(you.vel[0] * l[0] + you.vel[1] * l[1]), you.vel[0] * f[0] + you.vel[1] * f[1]],
    });

    const seen = new Set<number>();
    for (const r of d.robots) {
      seen.add(r.id);
      let v = this.seats.get(r.id);
      if (!v) {
        const used = new Set(this.seats.values());
        v = this.views.find((o) => o.kind === r.kind && !used.has(o));
        if (!v) continue;
        v.again();
        v.group.visible = true;
        this.seats.set(r.id, v);
      }
      const pace = dt * paceOf(d, r);
      v.update(this.t, r, pace);
      // Wires spark where something came off.
      for (const at of v.stumps) if (Math.random() < pace * 7) this.sparks.burst(at, 5, 2.4, null);
      for (const at of v.struck) {
        this.puff(at, 0.55);
        this.sparks.burst(at, 5, 2.6, V(0, 1, 0));
      }
    }
    for (const [id, v] of this.seats)
      if (!seen.has(id)) {
        v.group.visible = false;
        this.seats.delete(id);
      }

    const hand = this.gunEnd();
    this.chest.update(this.t, dt, d.chest, {
      at: hand,
      turn: this.you.group.quaternion,
    });
    if (d.chest.state === 'opens') {
      // What burns in there lights the two of them.
      this.flash.position.copy(this.chest.over(0.5));
      this.flash.intensity = 9 * Math.min(1, d.chest.t);
    }
    this.jolt *= Math.exp(-7 * dt);
    this.flash.intensity *= Math.exp(-(s ? 5 : 22) * dt);
    const full = chargeOf(you.charge);
    if (full > 0 && !s) {
      // What you gather glows at the mouth of the gun, and beats once it is ready.
      this.flash.position.copy(hand);
      this.flash.intensity = 7 * full * full * (full < 1 ? 1 : 1 + 0.16 * Math.sin(this.t * 22));
    }
    if (sliding(you.legs) && Math.random() < dt * 40)
      this.puff(V(you.pos[0] + f[0] * 0.7, floorAt(you.pos) + 0.4, you.pos[1] + f[1] * 0.7), 0.3);
    // What flies about goes on where you watch it, more slowly.
    const hit = s?.mode === 'play' && d.robots.find((o) => o.id === s.picks[s.at].robot);
    this.glow(dt, slow, hit ? Math.max(slow, paceOf(d, hit)) : slow);
    this.view(dt);
    this.surround();
  }

  private glow(dt: number, slow: number, flies: number) {
    const d = this.fight;
    const { light } = this;
    const { you } = d;
    light.clear();
    this.tracers = this.tracers.filter((x) => {
      x.t += dt;
      if (x.big) {
        // Thick, from end to end, and gone softly.
        const k = 1 - x.t / x.time;
        if (k <= 0) return false;
        light.add(x.from, x.to, 0.03 + 0.07 * k, MINE, 2.4 * k, 0.45);
        return true;
      }
      if (x.laser) {
        // Thin and straight, from end to end: white in its middle, with a tight skin of its colour.
        const k = 1 - x.t / x.time;
        if (k <= 0) return false;
        light.add(x.from, x.to, LASER.wide * (0.7 + 0.3 * k), LINE, 3 * k, LASER.core);
        return true;
      }
      const u = x.t / Math.max(0.03, x.time);
      const long = Math.min(0.5, 5 / Math.max(5, x.from.distanceTo(x.to)));
      if (u - long > 1) return false;
      const a = x.from.clone().lerp(x.to, Math.max(0, u - long));
      const b = x.from.clone().lerp(x.to, Math.min(1, u));
      light.add(a, b, 0.03, MINE, 1.5, 0.35);
      return true;
    });
    const k = Math.min(1, this.flash.intensity / 10);
    this.burst.visible = k > 0.03 && d.chest.state !== 'opens';
    this.burst.position.copy(this.flash.position);
    this.burst.scale.setScalar(this.fast ? 0.16 + 0.2 * k : 0.25 + 0.55 * k);
    this.burst.material.opacity = k;
    for (const b of d.bolts) {
      const at = of(b.at);
      light.add(at.clone().addScaledVector(of(b.dir), -1.8), at, 0.07, RED, 2, 0.4);
    }
    // Before it shoots, a thin red line finds you and grows sure of itself.
    for (const r of d.robots) {
      if (r.act !== 'aim' && r.act !== 'stalk') continue;
      const a = of(partAt(r, 'arm').at);
      const to = V(d.you.pos[0], floorAt(d.you.pos) + 1.1, d.you.pos[1]);
      const u = Math.min(1, r.t / (TRAITS[r.kind].gun?.aim ?? 1));
      light.add(a, a.clone().lerp(to, ease(u * 2.5)), 0.018 + 0.02 * u, RED, 0.2 + 0.7 * u ** 3);
    }
    // What the button would hide you behind: a low line of light along the foot of that stone.
    const near = d.second || d.over !== 'none' || you.low || !d.on ? null : coverNear(d);
    if (near) {
      const k = 0.3 + 0.12 * Math.sin(this.t * 4);
      const p = (u: number) => {
        const [x, z] = youAt(near.spot, near.face, u * near.spot.half);
        return V(x, floorAt([x, z]) + 0.05, z);
      };
      for (let i = 0; i < 8; i++) light.add(p(-1 + i / 4), p(-0.86 + i / 4), 0.05, MARK, k, 0.2);
    }
    this.sparks.draw(dt * flies, light);
    light.flush();
    this.shards.draw(dt * flies, floorAt);
    this.blaze *= Math.exp(-(d.second ? 7 : 16) * dt);
    this.struck.visible = this.blaze > 0.03;
    this.struck.scale.setScalar(0.15 + 0.6 * this.blaze);
    this.struck.material.opacity = Math.min(1, this.blaze);
    const m = new THREE.Matrix4();
    const q = this.camera.quaternion;
    const skin = this.puffs.material as THREE.ShaderMaterial;
    this.dust = this.dust.filter((p) => {
      p.t += dt * flies;
      return p.t < 1.5;
    });
    const ages = this.puffs.geometry.getAttribute('aAge') as THREE.InstancedBufferAttribute;
    for (let i = 0; i < this.puffs.count; i++) {
      const p = this.dust[i];
      const u = p ? p.t / 1.5 : 1;
      const size = p ? p.s * (0.5 + 1.9 * Math.sqrt(u)) : 0;
      m.compose(p ? p.at.clone().setY(p.at.y + 0.5 * u * p.s) : V(0, 0, 0), q, V(size, size, size));
      this.puffs.setMatrixAt(i, m);
      ages.setX(i, u);
    }
    ages.needsUpdate = this.puffs.instanceMatrix.needsUpdate = true;
    skin.uniforms.uT.value = this.t;
  }

  /** Where the camera is, and what it looks at. */
  private view(dt: number) {
    const d = this.fight;
    const { you } = d;
    const s = d.second;
    const tall = this.camera.aspect < 0.8;
    let pos = of(eyeOf(d));
    const out = you.out;
    let look = pos.clone().add(of(dirOf(you.aim.yaw, you.aim.pitch)).multiplyScalar(20));
    let fov = (tall ? 68 : 52) - out * (tall ? 25 : 19);
    let rate = 18;
    if (s?.mode === 'choose') {
      const r = d.robots.find((o) => o.id === s.robot);
      if (r) {
        // Toward it as far as nothing stands in the way, it a third into the picture.
        const mid = of(partAt(r, 'heart').at);
        const way = mid.clone().sub(pos);
        const far = way.length();
        way.normalize();
        const side = V(way.z, 0, -way.x).normalize();
        fov =
          THREE.MathUtils.clamp((2 * Math.atan(1.75 / far) * 180) / Math.PI, 5, 40) *
          (tall ? 1.5 : 1.15);
        look = mid.add(V(0, tall ? -0.25 : 0.05, 0)).addScaledVector(side, tall ? 0 : 0.35);
        rate = 8;
      }
    } else if (s?.mode === 'play') {
      const p = s.picks[s.at];
      const r = d.robots.find((o) => o.id === p.robot);
      if (r) {
        const target = of(partAt(r, p.part).at);
        const gun = this.gunEnd();
        const way = target.clone().sub(gun);
        const far = way.length();
        way.normalize();
        const side = V(way.z, 0, -way.x).normalize();
        const go = leaves(s);
        const u = (s.t - go) / LONG_SECOND.fly;
        if (s.at === 0 && u < 0.18) {
          // Before the gun and beside it: the barrel, and his face behind it.
          pos = gun
            .clone()
            .addScaledVector(side, -0.62)
            .addScaledVector(way, 1.05 + 0.25 * s.t)
            .add(V(0, -0.1, 0));
          look = gun
            .clone()
            .addScaledVector(way, -0.35)
            .add(V(0, 0.12, 0));
          fov = tall ? 62 : 44;
          rate = 60;
        } else {
          // With the shot, and then low before the one it was meant for.
          const w = Math.min(1, Math.max(0, u));
          const near = this.beside(s, target, way, side).addScaledVector(
            way,
            -0.35 * Math.max(0, u - 1),
          );
          const along = gun
            .clone()
            .lerp(target, w * 0.94)
            .addScaledVector(way, -1.6)
            .add(V(0, 0.28, 0))
            .addScaledVector(side, 0.35);
          const close = s.at > 0 ? 1 : ease((u - 0.55) / 0.4);
          pos = along.lerp(near, close);
          const by = p.hit ? target : of(missOf(p, partAt(r, p.part).at));
          look = target.clone().lerp(by, 0.3);
          // It goes down before you, and the picture opens to hold all of it.
          fov = (tall ? 58 : 42) + (r.fall ? 16 * ease(r.t / r.fall.time) : 0);
          // From higher up, or the stone it hid behind would hide it still.
          if (r.fall) pos.add(V(0, 1.5 * ease(r.t / r.fall.time), 0));
          rate = far > 0 ? 60 : 18;
        }
      }
    }
    // For a fist fight it steps out to the side: his arms, and whom they hit.
    this.round +=
      ((you.fists.n >= 0 || you.fists.keeps > 0 ? 1 : 0) - this.round) * (1 - Math.exp(-12 * dt));
    if (this.round > 0.01 && !s) {
      const a = you.aim.yaw + 0.95;
      const mid = V(you.pos[0], floorAt(you.pos) + 1.35, you.pos[1]).add(
        V(Math.sin(you.aim.yaw), 0, Math.cos(you.aim.yaw)).multiplyScalar(0.6),
      );
      const out = tall ? 4.1 : 3;
      const by = V(-Math.sin(a) * out, 0.45, -Math.cos(a) * out);
      const free = reachOf(mid.toArray(), by.clone().normalize().toArray(), out);
      if (free > out - 0.05) {
        pos.lerp(mid.clone().add(by), this.round);
        look.lerp(mid, this.round);
        fov += ((tall ? 64 : 48) - fov) * this.round;
      }
    }
    if (d.chest.state === 'opens') {
      // Close before the chest while the gun rises out of it; then round to him, as it comes to him.
      const { t } = d.chest;
      const him = V(you.pos[0], floorAt(you.pos), you.pos[1]);
      const way = him.clone().sub(this.chest.group.position).setY(0).normalize();
      const side = V(way.z, 0, -way.x);
      // Then a cut to him, as it comes to his hand.
      const his = t > OPENS.goes - 0.1;
      if (his && t - dt <= OPENS.goes - 0.1) this.fresh = true;
      const rise = ease(t / OPENS.risen);
      const mid = this.chest.over(0);
      pos = mid
        .clone()
        .addScaledVector(way, 1.35 + 0.25 * rise)
        .addScaledVector(side, 1.25)
        .add(V(0, 0.55 + 0.3 * rise, 0));
      look = mid.clone().add(V(0, 0.1 + 0.45 * rise, 0));
      const back = him
        .clone()
        .addScaledVector(way, -1.75)
        .addScaledVector(side, 0.95)
        .add(V(0, 1.35, 0));
      if (his) {
        pos = back;
        look = him.clone().add(V(0, 1.32, 0));
      }
      fov = tall ? 62 : 44;
      rate = 14;
    }
    const won = d.over === 'won' ? null : this.dishShot(tall);
    if (won) {
      pos.lerp(won.pos, won.k);
      look.lerp(won.look, won.k);
      fov += (won.fov - fov) * won.k;
    }
    if (d.over === 'won') {
      // All of Mars: you at the edge, a third into the picture, the view turning slowly past you.
      const a = LOOKOUT.way + 0.42 * Math.sin(d.overT * 0.045) - this.gaze[0];
      const way = V(Math.cos(a), 0, Math.sin(a));
      const side = V(-way.z, 0, way.x);
      const u = ease(d.overT / 5);
      const at = V(you.pos[0], floorAt(you.pos) + 2.35 - 0.5 * ease(d.overT / 14), you.pos[1])
        .addScaledVector(way, -(tall ? 8 : 6.4))
        .addScaledVector(side, tall ? 0.9 : 2.3);
      const to = at
        .clone()
        .addScaledVector(way, 30)
        .addScaledVector(side, tall ? 0.6 : 0);
      to.y = at.y - 3.6 + 30 * Math.tan(this.gaze[1]);
      pos.lerp(at, u);
      look.lerp(to, u);
      fov += ((tall ? 66 : 50) - fov) * u;
      rate = 8;
    } else if (d.over === 'lost') {
      const u = ease(d.overT / 3);
      pos = pos.add(V(0, 1.6 * u, 0));
      fov += 6 * u;
      rate = 5;
    }
    const k = this.fresh || dt === 0 ? 1 : 1 - Math.exp(-rate * dt);
    this.fresh = dt === 0;
    this.eye.lerp(pos, k);
    this.look.lerp(look, rate >= 18 && !s ? 1 - (1 - k) ** 2 : k);
    this.fov += (fov - this.fov) * k;
    const { camera } = this;
    camera.position.copy(this.eye);
    const j = this.jolt * 0.012;
    camera.position.x += Math.sin(this.t * 91) * j;
    camera.position.y += Math.sin(this.t * 77 + 1) * j + (s ? 0 : this.jolt * 0.01);
    const at = this.look.clone();
    this.field.updateWorldMatrix(true, false);
    camera.lookAt(this.field.localToWorld(at));
    camera.fov = this.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  /** The dish wakes: from beside you, up along the tower to it. */
  private dishShot(tall: boolean) {
    const w = this.wonBy;
    const { you } = this.fight;
    if (w < WAKES.from || w > WAKES.till || onTop(you.pos)) return null;
    const head = V(DISH.at[0], PEAK.high + DISH.at[1], DISH.at[2]).divideScalar(SIZE);
    const way = V(you.pos[0], 0, you.pos[1]).normalize();
    const y = floorAt(you.pos);
    const pos = V(you.pos[0], y + 1.1, you.pos[1])
      .addScaledVector(way, tall ? 6 : 4.6)
      .addScaledVector(V(-way.z, 0, way.x), 2.6);
    pos.y = Math.max(pos.y, floorAt([pos.x, pos.z]) + 0.8);
    return {
      pos,
      look: V(you.pos[0], y + 2, you.pos[1]).lerp(head, 0.6),
      fov: tall ? 84 : 70,
      k: ease((w - WAKES.from) / 1.8) * (1 - ease((w - WAKES.till + 2.2) / 2.2)),
    };
  }

  /** A place near the one that is shot at, with nothing in between: kept for the whole shot. */
  private beside(
    s: { at: number; picks: Choice[] },
    target: THREE.Vector3,
    way: THREE.Vector3,
    side: THREE.Vector3,
  ): THREE.Vector3 {
    const pick = s.picks[s.at];
    if (this.seat?.pick !== pick) {
      const first = s.at % 2 ? -1 : 1;
      const tries = [1.3, -1.3, 0.7, -0.7, 0.25].map((u) =>
        target
          .clone()
          .addScaledVector(way, -2.9)
          .addScaledVector(side, u * first)
          .setY(target.y - 0.2),
      );
      const open = tries.find((p) =>
        [0, 0.45, -0.45].every((u) =>
          clear(p.toArray(), target.clone().addScaledVector(side, u).toArray()),
        ),
      );
      this.seat = { pick, at: open ?? tries[4] };
    }
    // It stays where it is, whatever the shot does to the one before it.
    return this.seat.at.clone();
  }

  /** The planet round it: its light follows you, its lamps burn at the nearest shack. */
  private surround() {
    const { you } = this.fight;
    const mid = this.field.localToWorld(
      V(you.pos[0], floorAt(you.pos) + 1, you.pos[1]).addScaledVector(
        V(Math.sin(you.aim.yaw), 0, Math.cos(you.aim.yaw)),
        18,
      ),
    );
    // In whole steps, or the edges of the shadows would crawl.
    mid.set(Math.round(mid.x * 4) / 4, Math.round(mid.y * 4) / 4, Math.round(mid.z * 4) / 4);
    this.sun.target.position.copy(mid);
    this.sun.position.copy(mid).addScaledVector(V(...MARS_LIGHT), 200);
    const near = GROUND.shacks
      .map((s) => ({ s, far: Math.hypot(s.at[0] - you.pos[0], s.at[1] - you.pos[1]) }))
      .reduce((a, b) => (b.far < a.far ? b : a)).s;
    const f = ahead(near.yaw);
    const l = leftOf(near.yaw);
    const u = -Math.sign(near.out) * 1.2;
    this.lamp.position.set(
      near.at[0] + l[0] * u - f[0] * 1.3,
      near.y + SHACK.high * 0.72,
      near.at[1] + l[1] * u - f[1] * 1.3,
    );
    const by = this.eye.clone().sub(V(you.pos[0], this.eye.y, you.pos[1]));
    this.paint.position
      .set(you.pos[0], floorAt(you.pos) + 2.3, you.pos[1])
      .addScaledVector(by.normalize(), 2.2);
    this.lamp.intensity = 16 * (0.88 + 0.08 * Math.sin(this.t * 9) + 0.04 * Math.sin(this.t * 23));
    this.world.update(this.t, this.camera);
    AIR.uDusk.value = DUSK;
    AIR.uGloom.value = 0;
    skyToward(
      this.camera.getWorldDirection(V(0, 0, 0)),
      this.camera.getWorldPosition(V(0, 0, 0)),
      this.fog.color,
    );
  }

  /* ── What the screen is told ──────────────────────────────── */

  status(): CoverStatus {
    const d = this.fight;
    const s = d.second;
    let second: CoverStatus['second'] = null;
    if (s) {
      const now = s.mode === 'play' ? s.at : s.picks.length;
      const id = s.mode === 'choose' ? s.robot : s.picks[s.at].robot;
      const r = d.robots.find((o) => o.id === id) as Robot;
      const all = targets(d);
      const marks = PARTS.map((part) => {
        const p = of(partAt(r, part).at);
        const at = this.field.localToWorld(p).project(this.camera);
        return {
          part,
          x: at.x * 0.5 + 0.5,
          y: 0.5 - at.y * 0.5,
          chance: s.mode === 'choose' ? chanceOf(d, r, part) : 0,
          picked: s.picks.filter((o) => o.robot === id && o.part === part).length,
          gone: gone(r, part),
        };
      });
      second = {
        mode: s.mode,
        marks,
        kind: r.kind,
        life: Math.max(0, r.life / TRAITS[r.kind].life),
        of: all.length,
        at: all.findIndex((o) => o.id === id),
        left: s.mode === 'choose' ? shotsReady(d) : 0,
        picks: s.picks,
        now,
        word: s.mode === 'play' && s.landed ? (s.picks[s.at].hit ? 'hit' : 'miss') : null,
      };
    }
    return {
      life: d.you.life / YOU.life,
      shots: d.you.shots / gunHeld(d.you).holds,
      filling: d.you.fill > 0,
      charge: d.charge / LONG_SECOND.shots,
      canFreeze: canFreeze(d),
      hidden: d.you.spot !== null && d.you.out < 0.2,
      behind: d.you.spot !== null,
      low: d.you.low,
      full: chargeOf(d.you.charge) === 1,
      slides: maySlide(d),
      cover: coverNear(d) !== null,
      close: d.second === null && d.over === 'none' && inReach(d) !== null,
      laser: d.you.gun === 'laser',
      chest: d.chest.state,
      second,
      over: d.over,
      tower:
        d.yours < 0
          ? 'theirs'
          : onTop(d.you.pos)
            ? 'top'
            : d.yours < WAKES.till
              ? 'wakes'
              : 'yours',
    };
  }
  private tell() {
    this.onStatus(this.status());
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fight.beside = w < h * 0.8 ? 0.6 : 1;
    this.camera.updateProjectionMatrix();
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.grade.resize(size.x, size.y);
  }

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    AIR.uDusk.value = 0;
    dropPictures(this.renderer, this.scene);
    for (const v of this.views) v.dispose();
    this.you.dispose();
    this.grade.dispose();
    freeAll(this.scene);
    letGoOf(this.renderer);
  }

  /** How many stages there are, for whoever opens it at one. */
  static readonly stages = COVER_STAGES.length;
}

/** Dust knocked out of stone: soft, lit from the sun's side. */
function puffSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    vertexShader: `attribute float aAge; varying vec2 vU; varying float vAge;
      void main(){ vU = uv - 0.5; vAge = aAge; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vU; varying float vAge;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float r = length(vU) * 2.0;
        float k = n(vU * 6.0 + vAge * 2.0) * 0.65 + n(vU * 14.0) * 0.35;
        float a = smoothstep(1.0, 0.1, r + (k - 0.5) * 1.1) * (1.0 - vAge) * (1.0 - vAge) * 0.6;
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(0.42, 0.22, 0.12), vec3(0.78, 0.5, 0.3), k + vU.x * 0.5), a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Time standing still: the picture goes to sepia on old paper, darker at its edges, and one ring
 * runs out through it, as over water. Drawn over the finished picture, and only while it is needed.
 */
function paper() {
  let shot: THREE.FramebufferTexture | null = null;
  let [w, h] = [1, 1];
  const mat = new THREE.ShaderMaterial({
    uniforms: { uP: { value: null }, uK: { value: 0 }, uA: { value: 1 } },
    vertexShader:
      'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uP; uniform float uK; uniform float uA; varying vec2 vU;
      void main(){
        vec2 p = (vU - 0.5) * vec2(uA, 1.0);
        float r = length(p);
        float wave = uK * 1.5;
        float ring = smoothstep(0.09, 0.0, abs(r - wave)) * (1.0 - uK);
        vec3 c = texture2D(uP, vU - normalize(p + 1e-5) * ring * 0.018 / vec2(uA, 1.0)).rgb;
        float in1 = smoothstep(wave + 0.02, wave - 0.06, r);
        float g = dot(c, vec3(0.3, 0.55, 0.15));
        // What burns red still does; the rest is ink and paper.
        float hot = smoothstep(0.12, 0.45, c.r - max(c.g, c.b) * 1.25);
        vec3 old = mix(vec3(0.085, 0.042, 0.024), vec3(0.93, 0.80, 0.60), smoothstep(0.0, 0.85, g));
        old = mix(old, c, hot);
        old *= 1.0 - 0.5 * smoothstep(0.32, 0.95, r);
        c = mix(c, old, in1 * 0.86);
        c += vec3(1.0, 0.7, 0.4) * ring * 0.16;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const flat = new THREE.Camera();
  return {
    resize(x: number, y: number) {
      [w, h] = [x, y];
    },
    render(r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera, k: number) {
      if (k < 0.004) {
        r.render(s, c);
        return;
      }
      r.render(s, c);
      // Copied after it is drawn, so its colours are the screen's own.
      if (!shot || shot.image.width !== w || shot.image.height !== h) {
        shot?.dispose();
        shot = new THREE.FramebufferTexture(w, h);
      }
      r.copyFramebufferToTexture(shot);
      mat.uniforms.uP.value = shot;
      mat.uniforms.uK.value = k;
      mat.uniforms.uA.value = w / h;
      const auto = r.autoClear;
      r.autoClear = false;
      r.render(scene, flat);
      r.autoClear = auto;
    },
    dispose() {
      shot?.dispose();
      quad.geometry.dispose();
      mat.dispose();
    },
  };
}
