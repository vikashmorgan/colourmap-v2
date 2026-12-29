/**
 * The fighters' bodies (docs/specs/drive-blade.md): you, the pirate guards and the rival, Eclipse.
 *
 * You are Lantern, also when you play somebody else elsewhere: they cannot fence yet. Of him: the
 * neon rim helmet, the two chrome oxygen bottles and
 * the dark suit stay (2026-12-24: from behind they "looked super cool … so simple"). New here are
 * the joints: elbows, knees, hands that hold a hilt and feet that step, so a cut comes up from the
 * floor instead of swinging a stiff arm. The hands are in `hands.ts`, the walk in `blade-gait.ts`.
 *
 * Built around the floor between the feet, a body 1.8 m tall, scaled up to stand like the main
 * robot does in the hangar. +z is the way it faces.
 */

import * as THREE from 'three';
import {
  ARM,
  bend,
  HIP_JOINT,
  LEG,
  lanternTorso,
  NECK,
  SOLE,
  shoulderCap,
  suitLimb,
  suitMats,
  torso,
  WAIST,
} from '@/components/mothership/lantern-suit';
import type { Head } from '@/components/ride/lizard-head';
import { type Fighter, lanced, STYLES } from '@/lib/art/blade-duel';
import { Flow } from '@/lib/art/blade-flow';
import { Gait, type Going, type Manner, type Ride, type WalkStyle } from '@/lib/art/blade-gait';
import {
  BACKWARD,
  BLINDED,
  blownPose,
  drunkPose,
  EASY,
  FLIPS,
  FLOW_TIME,
  type Foot,
  flown,
  flowPose,
  GESTURE_COUNT,
  gesturePose,
  gestureTime,
  guardPose,
  type Kick,
  LAND,
  LAUNCH,
  lockPose,
  MOVES,
  type MoveId,
  mannerPose,
  metPose,
  movePose,
  OPEN,
  POWER,
  POWER_HOLD,
  type Pose,
  powerPose,
  pulsePose,
  pushPose,
  REEL,
  RISE,
  RUN,
  readyPose,
  reboundPose,
  SKID,
  SPREAD,
  settled,
  TUCKED,
  type V3,
} from '@/lib/art/blade-moves';
import type { LanceMoveId } from '@/lib/art/lance-keys';
import {
  LANCE_POSES,
  LANCE_ROUND,
  lanceFlourish,
  lanceFlung,
  lanceGuard,
  lanceLock,
  lancePower,
  lanceReady,
  lanceRebound,
  lanceReel,
  lanceWalk,
} from '@/lib/art/lance-moves';
import { type Ball, Clear } from './clear';
import {
  bringTo,
  buildHand,
  buildHilt,
  GRIP,
  type Hand,
  MOUTH,
  POMMEL,
  turnHand,
  wristOf,
} from './hands';
import { handOn, LANCE, Lance, mouthOf, type Shard } from './lance';
import {
  dressLizard,
  type LizardKind,
  lizardLimb,
  lizardMats,
  lizardPad,
  type Tail,
} from './lizard-man';
import { Marks } from './marks';
import { type Fencer, Rig } from './rig';
import { rivalHead } from './rival-head';
import { HIPS_WIDE, type LancerKind, livingMats, ScaleMan } from './scale-man';

export type Skin = 'you' | 'guard' | 'rival' | 'hask' | 'regent' | LizardKind | LancerKind;

/** How big each stands, and how long its blade is before scaling. */
export const SIZE: Record<Skin, number> = {
  you: 1.25,
  guard: 1.22,
  rival: 1.4,
  hask: 1.42,
  regent: 1.36,
  drifter: 1.3,
  sneak: 1.24,
  hunter: 1.34,
  stalker: 1.28,
};
export const BLADE: Record<Skin, number> = {
  you: 1.12,
  guard: 0.98,
  rival: 1.14,
  hask: 1.22,
  regent: 1.1,
  drifter: 1,
  sneak: 1,
  hunter: LANCE.light,
  stalker: LANCE.light,
};
/** Farther than this from everybody, a fighter lets the blade swing round; nearer, it waits (m). */
const ROOM = { swing: 3.9, wait: 3.2 };

/** Who walks how. The other styles are kept: any of them can go here. */
export const WALKS: Record<Skin, WalkStyle> = {
  you: 'first',
  guard: 'first',
  rival: 'first',
  hask: 'first',
  regent: 'first',
  drifter: 'cowboy',
  sneak: 'prowl',
  hunter: 'cowboy',
  stalker: 'prowl',
};
/** How near somebody may be, and how slow it may go, before it walks in its own manner (m, m/s). */
const SHOW = { room: 3.6, speed: 0.7 };
/** Faster than this, with nobody this near, it runs with the blade trailing (m/s, m). */
const DASHING = { speed: 3.4, room: 4.6 };
/** After a double flip it stays down on one knee this long (s), unless it has something to do. */
const KNEEL = 0.46;
/**
 * Stepping back this fast (m/s) with somebody between these distances (m), it does something with the
 * blade, `late` after its last cut landed and not again for `rest` (s).
 */
const GESTURE = { back: 1.1, near: 1.9, far: 11, late: 0.26, rest: 2 };

const HIP = 0.95;
/** From the ankle to the ball of the foot. */
const BALL = 0.12;
/** The middle of a head over its neck, and how near a blade may come to it (m). */
const CROWN = 0.24;
const HEAD: Record<Skin, number> = {
  you: 0.26,
  guard: 0.23,
  rival: 0.25,
  hask: 0.27,
  regent: 0.25,
  drifter: 0.27,
  sneak: 0.26,
  hunter: 0.26,
  stalker: 0.25,
};
/** How far that middle is ahead of the neck: a snout is long (m). */
const AHEAD: Partial<Record<Skin, number>> = {
  drifter: 0.12,
  sneak: 0.12,
  hunter: 0.12,
  stalker: 0.12,
};
const isLizard = (s: Skin): s is LizardKind => s === 'drifter' || s === 'sneak';
const isLiving = (s: Skin): s is LancerKind => s === 'hunter' || s === 'stalker';
const PIVOT = 1.02;
/** How fast a thrown blade turns (rad/s). */
const WHIRL = 27;
const WARM = '#ff8a3a';
const RED = '#ff2a1a';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

/** Lays a part built along +y from its middle between two points. */
function lay(part: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  part.position.copy(a).add(b).multiplyScalar(0.5);
  part.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
}

function skinMats(skin: Skin, env: THREE.Texture | null) {
  const metal = (color: number, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env });
  const glow = (c: string, k: number) =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(c).multiplyScalar(k),
      toneMapped: false,
    });
  if (skin === 'you') return suitMats(env);
  if (isLizard(skin)) return lizardMats(env);
  if (isLiving(skin)) return livingMats(skin, env);
  if (skin === 'guard')
    return {
      suit: metal(0x2b2522, 0.5, 0.55),
      plate: metal(0x7a4a30, 0.85, 0.38),
      dark: metal(0x191614, 0.6, 0.5),
      glass: metal(0x0e0d0d, 0.3, 0.12),
      glow: glow('#ff5a24', 1.7),
    };
  return {
    suit: metal(0x181517, 0.55, 0.42),
    plate: metal(0x2c272a, 0.9, 0.26),
    dark: metal(0x0e0c0d, 0.6, 0.4),
    glass: metal(0x060506, 0.4, 0.08),
    glow: glow(RED, 2),
  };
}

type Mats = ReturnType<typeof skinMats>;

interface Dress {
  head: THREE.Group;
  /** Limb thickness. */
  k: number;
  sides: number;
}

/** Lantern, in the same suit as everywhere else (lantern-suit.ts). */
function dressYou(m: Mats, chest: THREE.Group, hips: THREE.Group): Dress {
  const head = lanternTorso(m, chest, hips);
  const light = new THREE.PointLight(WARM, 3.2, 6, 2);
  light.position.set(0, 0.3, -0.1);
  head.add(light);
  return { head, k: 1, sides: 20 };
}

function dressGuard(m: Mats, chest: THREE.Group, hips: THREE.Group): Dress {
  torso(m.suit, chest, hips, 0.12, 0.24);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 32), m.plate);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.55;
  const breast = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 28, 14, 0, Math.PI, Math.PI * 0.28, Math.PI * 0.34),
    m.plate,
  );
  breast.position.set(0, 0.38, -0.03);
  breast.scale.set(1, 1, 0.92);
  chest.add(collar, breast);
  const head = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), m.dark);
  shell.scale.set(0.95, 1.2, 1.05);
  shell.position.y = 0.2;
  const slit = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.012, 8, 40, Math.PI * 0.62), m.glow);
  slit.rotation.set(Math.PI / 2, 0, Math.PI * 0.19);
  slit.position.y = 0.23;
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 8, 32, Math.PI * 0.8), m.plate);
  crest.rotation.set(0, Math.PI / 2, Math.PI * 0.3);
  crest.position.y = 0.2;
  head.add(shell, slit, crest);
  return { head, k: 0.82, sides: 16 };
}

/** Eclipse: black on black, thin and tall, with a black hammer for a head. */
function dressRival(
  m: Mats,
  chest: THREE.Group,
  hips: THREE.Group,
  env: THREE.Texture | null,
  fine: boolean,
): Dress {
  torso(m.suit, chest, hips, 0.115, 0.225);
  for (const s of [-1, 1]) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), m.plate);
    blade.position.set(s * 0.29, 0.54, -0.02);
    blade.rotation.z = -s * 1.05;
    blade.scale.z = 0.7;
    chest.add(blade);
  }
  const heart = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 8, 32), m.glow);
  heart.position.set(0, 0.36, 0.17);
  chest.add(heart);
  return { head: rivalHead(env, fine), k: 0.78, sides: 8 };
}

/** The upper half, the joint, the lower half and the end. */
interface Limb {
  parts: readonly THREE.Object3D[];
}

/** One arm or leg: two bones, a joint, and what is on the end of it. */
function limb(m: Mats, leg: boolean, k: number, sides: number): Limb {
  const [l0, l1] = leg ? LEG : ARM;
  const r = (leg ? 0.092 : 0.066) * k;
  const tube = (r0: number, r1: number, len: number, mat: THREE.Material) => {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, sides, 1), mat);
    g.castShadow = true;
    return g;
  };
  const upper = new THREE.Group();
  upper.add(tube(r * 1.12, r * 0.86, l0, m.suit));
  const joint = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, sides, 12), m.plate);
  const lower = new THREE.Group();
  const shin = tube(r * 0.84, r * 0.66, l1, m.suit);
  lower.add(shin);
  const guard = tube(r * 1.06, r * 0.84, l1 * 0.62, m.plate);
  guard.position.y = -l1 * 0.02;
  lower.add(guard);
  const end = new THREE.Group();
  if (leg) {
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.066 * k ** 0.5, 0.14, 6, 16), m.dark);
    boot.rotation.x = Math.PI / 2;
    boot.scale.set(1.1, 1, 0.85);
    boot.position.set(0, -0.012, 0.055);
    const ankle = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 16, 12), m.plate);
    end.add(boot, ankle);
  } else {
    // The wrist: a ring the hand turns in.
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.043 * k ** 0.5, 0.013, 8, 22), m.plate);
    cuff.rotation.x = Math.PI / 2;
    end.add(new THREE.Mesh(new THREE.SphereGeometry(0.042 * k ** 0.5, 16, 12), m.dark), cuff);
  }
  return { parts: [upper, joint, lower, end] };
}

/* ── The cape ──────────────────────────────────────────────── */

const COLS = 7;
const ROWS = 9;

/** Eclipse's cape: a sheet of points hung from the shoulders, falling and dragging behind. */
class Cape {
  readonly mesh: THREE.Mesh;
  private now: THREE.Vector3[] = [];
  private was: THREE.Vector3[] = [];
  private woke = false;
  constructor(private size: number) {
    const g = new THREE.PlaneGeometry(1, 1, COLS - 1, ROWS - 1);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({
        color: 0x2a0d0e,
        roughness: 0.85,
        side: THREE.DoubleSide,
        emissive: 0x1c0304,
      }),
    );
    this.mesh.frustumCulled = false;
    for (let i = 0; i < COLS * ROWS; i++) {
      this.now.push(v());
      this.was.push(v());
    }
  }

  /** `pin(u)` is the shoulder line, u from -1 to 1; `body` the middle of the back to stay out of. */
  update(dt: number, pin: (u: number) => THREE.Vector3, body: THREE.Vector3) {
    const drop = (0.92 * this.size) / (ROWS - 1);
    const at = (c: number, r: number) => r * COLS + c;
    if (!this.woke || this.now[0].distanceTo(pin(-1)) > 4) {
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          const p = pin((c / (COLS - 1)) * 2 - 1);
          p.y -= r * drop;
          this.now[at(c, r)].copy(p);
          this.was[at(c, r)].copy(p);
        }
      this.woke = true;
    }
    const h = Math.min(dt, 1 / 30);
    if (h > 1e-4) {
      for (let i = COLS; i < this.now.length; i++) {
        const p = this.now[i];
        const keep = p.clone();
        const move = p.clone().sub(this.was[i]).multiplyScalar(0.965);
        p.add(move);
        p.y -= 11 * h * h;
        this.was[i].copy(keep);
      }
    }
    for (let k = 0; k < 6; k++) {
      for (let c = 0; c < COLS; c++) this.now[c].copy(pin((c / (COLS - 1)) * 2 - 1));
      for (let r = 1; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          const p = this.now[at(c, r)];
          const hold = (q: THREE.Vector3, len: number, share: number) => {
            const d = p.clone().sub(q);
            const l = d.length() || 1e-4;
            if (l > len) {
              p.addScaledVector(d, (-(l - len) / l) * share);
              if (share < 1) q.addScaledVector(d, ((l - len) / l) * (1 - share));
            }
          };
          hold(this.now[at(c, r - 1)], drop, r === 1 ? 1 : 0.6);
          // It flares toward the hem.
          const wide = (0.52 + 0.4 * (r / ROWS)) * this.size;
          if (c > 0) hold(this.now[at(c - 1, r)], wide / (COLS - 1), 0.5);
          const off = p.clone().sub(body);
          const flat = Math.hypot(off.x, off.z);
          const keepOut = 0.2 * this.size;
          if (flat < keepOut && Math.abs(off.y) < 0.75 * this.size && flat > 1e-4) {
            p.x += (off.x / flat) * (keepOut - flat);
            p.z += (off.z / flat) * (keepOut - flat);
          }
          if (p.y < 0.04) p.y = 0.04;
        }
    }
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    this.now.forEach((p, i) => {
      pos.setXYZ(i, p.x, p.y, p.z);
    });
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/* ── The whole body ────────────────────────────────────────── */

/** Where a blade is now, in the arena's metres. */
export interface Edge {
  base: THREE.Vector3;
  tip: THREE.Vector3;
}

/** What a body is in the middle of, besides what the rules say. */
interface Middle {
  /** The cut still swinging round to ready, and when it landed on its own clock. */
  tail: MoveId | null;
  /** Seconds since the last cut landed. */
  since: number;
  /** Turning the blade through its easy eights, since when. */
  swing: number | null;
  clock: number;
  /** How fast it goes the way it faces (m/s). */
  ahead: number;
  /** Stepping back with a flourish: which, and since when; the next one, and how soon it may come. */
  gesture: { n: number; t: number } | null;
  flourish: number;
  rest: number;
  /** Down from a double flip, and nothing asked of it yet. */
  knee: boolean;
  /** Running with the blade trailing. */
  running: boolean;
  /** Standing in a held pose: which, and since when; and which comes next. */
  power: { n: number; t: number } | null;
  next: number;
  /** Standing free for this long (s); and the pose for the last one down has been held. */
  idle: number;
  done: boolean;
  /** Walking in its own manner, how many rounds of it so far, and how many a second. */
  manner: Manner | null;
  rounds: number;
  rate: number;
}

const kin = (f: Fighter) => (f.id === 0 ? 'you' : 'boss');

/** The movement a fighter is in, by name, and where its body is `ahead` seconds from now. */
export function movement(f: Fighter, near: boolean, m: Middle): [string, (ahead: number) => Pose] {
  switch (f.act) {
    case 'strike': {
      const t = f.t - MOVES[f.move].hit;
      if (f.stopped) return [`${f.move} stopped`, (a) => reboundPose(f.move, t + a)];
      const go = f.met && !f.struck ? metPose : movePose;
      return [`${f.move} ${f.from}`, (a) => go(f.move, t + a)];
    }
    case 'guard': {
      const p = guardPose(f.against);
      return [`guard ${f.against}`, () => p];
    }
    case 'push': {
      const t = f.id === 0 ? f.t : f.struck ? f.t - 0.3 : f.t / 3;
      return f.cast === 'pulse'
        ? ['pulse', (a) => pulsePose(t + a)]
        : ['push', (a) => pushPose(t + a)];
    }
    case 'reel':
      return ['reel', () => REEL];
    case 'open':
      // Held up off the floor there is nothing to kneel on.
      if (f.y > 0.3) return ['reel', () => REEL];
      if (f.drunk > 0) return ['drunk', (a) => drunkPose(f.drunk + a)];
      return ['open', () => OPEN];
    case 'down':
      return ['open', () => OPEN];
    case 'lock':
      return ['lock', (a) => lockPose(f.press, f.t + a)];
    case 'blown': {
      const over = f.spin1 !== 0;
      // The blades stay on each other for as long as the world holds its breath.
      const p = blownPose(f.t < 0.02 ? -1 : f.t / f.hold, over);
      return [`blown ${p.lean}`, () => p];
    }
    case 'air':
      if (f.turns === 0) return f.t < 0.16 ? ['launch', () => LAUNCH] : ['rise', () => RISE];
      if (Math.abs(f.spinTo - f.spin) < 1.1) return ['spread', () => SPREAD];
      if (f.spinTo < 0) return ['backward', () => BACKWARD];
      return [`flip ${f.turns}`, () => FLIPS[f.turns - 1] ?? TUCKED];
    default: {
      const { tail, since, swing, clock, power } = m;
      if (f.blind > 0 && !tail)
        return f.drunk > 0
          ? ['drunk blind', (a) => drunkPose(f.drunk + a, true)]
          : ['blinded', () => BLINDED];
      if (f.skid > 0) return ['skid', () => SKID];
      const { gesture } = m;
      if (gesture)
        return [`gesture ${gesture.n}`, (a) => gesturePose(kin(f), gesture.n, gesture.t + a)];
      if (tail) return [`${tail} ${f.from}`, (a) => movePose(tail, since + a)];
      if (m.knee) return ['land', () => LAND];
      if (m.running) return ['run', () => RUN];
      if (power) {
        const who = STYLES[f.kind] ? 'rival' : 'you';
        return [`power ${power.n}`, (a) => powerPose(who, power.n, power.t + a)];
      }
      const { manner } = m;
      if (manner) return [manner, (a) => mannerPose(manner, m.rounds + a * m.rate)];
      if (!near) return ['easy', () => EASY];
      if (swing !== null) return ['swing', (a) => flowPose(swing + a)];
      return ['ready', (a) => readyPose(clock + a)];
    }
  }
}

/** The same with a lance in its hands. */
function lancing(f: Fighter, near: boolean, m: Middle): [string, (ahead: number) => Pose] {
  if (f.act === 'free' && f.blind > 0 && !m.tail) return ['blinded', () => BLINDED];
  switch (f.act) {
    case 'strike': {
      if (!f.stopped) return movement(f, near, m);
      const t = f.t - MOVES[f.move].hit;
      return [`${f.move} stopped`, (a) => lanceRebound(f.move as LanceMoveId, t + a)];
    }
    case 'guard':
      return [`guard ${f.against}`, () => lanceGuard(f.against)];
    case 'reel':
      return ['reel', lanceReel];
    case 'lock':
      return ['lock', (a) => lanceLock(f.press, f.t + a)];
    case 'blown':
      return [`blown ${f.t < 0.02}`, f.t < 0.02 ? () => lanceGuard('fall') : lanceFlung];
    case 'free': {
      const { tail, since, swing, clock, power } = m;
      if (tail) return [`${tail} ${f.from}`, (a) => movePose(tail, since + a)];
      if (m.manner || !near) return [`walk ${m.manner}`, () => lanceWalk(m.manner)];
      if (power) return [`power ${power.n}`, (a) => lancePower(power.n, power.t + a)];
      if (swing !== null) return ['swing', (a) => lanceFlourish(swing + a)];
      return ['ready', (a) => lanceReady(clock + a)];
    }
    default:
      return movement(f, near, m);
  }
}

/** How fast the last movement dies away inside the next: at once in a cut, softly at rest. */
function haste(f: Fighter, m: Middle): number {
  if (m.knee) return 22;
  if (f.act === 'strike') return f.stopped ? 30 : 24;
  if (f.act === 'push') return 30;
  if (f.act === 'guard') return 26;
  if (f.act === 'blown') return f.t < 0 ? 42 : 26;
  if (f.act === 'reel' || f.act === 'air' || f.skid > 0) return 17;
  if (m.gesture) return 13;
  if (m.power) return 11;
  return 9;
}

export class DuelBody {
  readonly group = new THREE.Group();
  /** What hangs free of the body (the cape). */
  readonly loose = new THREE.Group();
  readonly size: number;
  /** The way it walks with nobody in reach: any of WALK_STYLES. */
  style: WalkStyle;
  /** The blade, and the second one Eclipse lights at the other end. */
  readonly edges: Edge[] = [
    { base: v(), tip: v() },
    { base: v(), tip: v() },
  ];
  /** How far each blade is lit, 0..1. */
  lit = [0, 0];
  want = [1, 0];
  private spinner = new THREE.Group();
  private inner = new THREE.Group();
  private chest = new THREE.Group();
  private hips = new THREE.Group();
  private head: THREE.Group;
  private hilt: THREE.Group;
  /** What a lizard man with a lance holds, and how far up it the front hand is. */
  private lance: Lance | null = null;
  private span = -GRIP;
  private hands: Hand[];
  private arms: Limb[];
  private legs: Limb[];
  private hipWide: number;
  /** The robot whose bones follow, if it is one of the game's own. */
  private rig: Rig | null = null;
  private bone: readonly [number, number] = LEG;
  private tall = HIP;
  /** How far its blade is out of its hand (m, before scaling). */
  private away = 0;
  private cape: Cape | null = null;
  private mats: Mats;
  /** The metals that light up under a blow. */
  private flushed: THREE.MeshStandardMaterial[] = [];
  private marks: Marks;
  private flow = new Flow(EASY);
  private clear = [new Clear(), new Clear()];
  private middle: Middle = {
    tail: null,
    since: 0,
    swing: null,
    clock: 0,
    ahead: 0,
    gesture: null,
    flourish: 0,
    rest: 0,
    knee: false,
    running: false,
    power: null,
    next: 0,
    idle: 0,
    done: true,
    manner: null,
    rounds: 0,
    rate: 0,
  };
  /** How far the lower hand has let go of the hilt (0..1), and where to. */
  private loosed = 0;
  private spare: V3 = [-0.34, -0.12, 0.08];
  /** That hand held open. */
  private flat = false;
  /** Drawn this way so two blades really touch, and where that is headed (the body's own metres). */
  private nudge = v();
  private nudgeTo = v();
  private gait = new Gait();
  /** Where the hips are over the feet (right, ahead), going to where the weight is. */
  private weight = new THREE.Vector2();
  /** The highest it got since it left the floor, and how many times it went over. */
  private flown = { top: 0, turns: 0 };
  private dip = 0;
  /** How drunk its head hangs (0..1). */
  private dizzy = 0;
  private aloft = 0;
  private t = 0;
  private placed = false;

  constructor(
    readonly skin: Skin,
    env: THREE.Texture | null = null,
    /** The robot in this skin; without one Lantern, a plain guard, Eclipse or a lizard. */
    who: Fencer | null = null,
    fine = true,
  ) {
    const m = skinMats(skin, env);
    this.mats = m;
    const rig = who && new Rig(who, env);
    this.rig = rig;
    this.size = SIZE[skin] * (rig?.size ?? 1);
    this.style = WALKS[skin];
    this.group.scale.setScalar(this.size);
    this.spinner.position.y = PIVOT;
    this.inner.position.y = -PIVOT;
    this.group.add(this.spinner);
    this.spinner.add(this.inner);
    this.inner.add(this.chest, this.hips);
    if (rig) {
      // What `body.ts` moves is empty: the robot's own bones go along with it.
      this.inner.add(rig.root);
      this.head = new THREE.Group();
      this.head.position.y = NECK;
      this.chest.add(this.head);
      this.marks = new Marks(rig.marked[0], [rig.marked[1]]);
      this.arms = [];
      this.legs = [];
      this.hipWide = rig.hipWide;
      this.bone = rig.bone;
      this.tall = HIP + rig.rise * 0.97;
      this.hilt = buildHilt(rig.mats, false);
      this.hands = ([1, -1] as const).map((s) => buildHand(rig.mats, s, 1.06));
      this.hands[1].group.name = 'upper hand';
      this.inner.add(this.hilt, ...this.hands.map((h) => h.group));
      return;
    }
    if (isLiving(skin)) this.lance = new Lance(env);
    const living = isLiving(skin)
      ? new ScaleMan(skin, m as ReturnType<typeof livingMats>, this.chest, this.hips, env, fine)
      : null;
    this.living = living;
    if (living) {
      this.tail = living.tail;
      this.jaw = living.jaw;
      this.inner.add(living.root);
    }
    const beast = isLizard(skin) ? skin : null;
    const lizard = beast && dressLizard(m, beast, this.chest, this.hips, env);
    if (lizard) {
      this.tail = lizard.tail;
      this.jaw = lizard.skull;
    }
    const put = skin === 'you' ? dressYou : skin === 'rival' ? dressRival : dressGuard;
    const own = lizard?.head ?? living?.head;
    const dress: Dress = own
      ? { head: own, k: 1, sides: 16 }
      : put(m, this.chest, this.hips, env, fine);
    this.head = dress.head;
    this.head.position.y = NECK;
    this.chest.add(this.head);
    this.flushed = [m.suit, m.plate];
    // Eclipse's head brings metals of its own.
    if (skin === 'rival')
      this.head.traverse((o) => {
        const own = (o as THREE.Mesh).material;
        if (own instanceof THREE.MeshStandardMaterial) this.flushed.push(own);
      });
    // Blows mark the chest, the hips and the head.
    this.marks = new Marks(this.chest, living ? [this.inner] : [this.chest, this.hips]);
    const lantern = skin === 'you';
    const made = (leg: boolean) =>
      beast
        ? lizardLimb(m, beast, leg)
        : lantern
          ? suitLimb(m, leg)
          : limb(m, leg, dress.k, dress.sides);
    this.arms = living ? [] : [0, 1].map(() => made(false));
    this.legs = living ? [] : [0, 1].map(() => made(true));
    this.hipWide = living ? HIPS_WIDE : lantern ? HIP_JOINT[0] : 0.1;
    for (const s of living ? [] : [-1, 1]) {
      const pad = beast
        ? lizardPad(m, beast)
        : lantern
          ? shoulderCap(m)
          : new THREE.Mesh(new THREE.SphereGeometry(0.115 * dress.k, 24, 16), m.suit);
      if (lantern || beast) pad.rotation.z = -s * 0.35;
      else pad.scale.set(1.1, 0.95, 1.1);
      pad.position.set(s * 0.27, 0.49, 0);
      this.chest.add(pad);
    }
    for (const l of [...this.arms, ...this.legs]) this.inner.add(...l.parts);
    this.hilt = this.lance?.group ?? buildHilt(m, skin === 'rival');
    this.hands = ([1, -1] as const).map((s) => buildHand(m, s, skin === 'you' ? 1.06 : 0.96));
    this.hands[1].group.name = 'upper hand';
    this.inner.add(this.hilt, ...this.hands.map((h) => h.group));
    if (skin === 'rival') {
      this.cape = new Cape(this.size);
      this.loose.add(this.cape.mesh);
    }
  }

  /** Where a part of the body is in the arena's metres, wherever in the world the arena stands. */
  private here(o: THREE.Object3D): THREE.Vector3 {
    return o.getWorldPosition(v()).applyMatrix4(this.home());
  }

  /** From the world back to the arena's metres. */
  private home(): THREE.Matrix4 {
    const at = this.group.parent;
    return at ? this.back.copy(at.matrixWorld).invert() : this.back.identity();
  }
  private back = new THREE.Matrix4();
  /** The living lizard man whose flesh follows, if it is one. */
  private living: ScaleMan | null = null;
  private tail: Tail | null = null;
  private jaw: Head | null = null;
  private faced = 0;
  private gape = 0;

  /** The hand that pushes, in the arena's metres. */
  palm(): THREE.Vector3 {
    return this.here(this.hands[0].group);
  }

  /** Its head, in the arena's metres, and the room a blade must leave it. */
  skull(): Ball {
    const at = v(0, CROWN, AHEAD[this.skin] ?? 0)
      .applyMatrix4(this.head.matrixWorld)
      .applyMatrix4(this.home());
    return { at, r: HEAD[this.skin] * this.size };
  }

  /** The blade knocked by another one (the way it goes: right, up, ahead of this fighter). */
  jolt(way: V3, k: number) {
    this.flow.jolt(way, k);
  }

  /** Shifts the hilt by this much more (the arena's metres), or lets it back where it belongs. */
  lean(by: THREE.Vector3 | null) {
    if (!by) {
      this.nudgeTo.set(0, 0, 0);
      return;
    }
    const m = this.home().clone().multiply(this.inner.matrixWorld).invert();
    this.nudgeTo.copy(this.nudge).add(
      by
        .clone()
        .transformDirection(m)
        .multiplyScalar(by.length() / this.size),
    );
    this.nudgeTo.clampLength(0, 0.3);
  }

  /** Where in its cut, its rest or its easy swings this body is. */
  private go(f: Fighter, dt: number, gap: number) {
    const m = this.middle;
    m.clock += dt;
    m.ahead = f.vel[0] * Math.sin(f.yaw) + f.vel[1] * Math.cos(f.yaw);
    const room = DASHING.room - (m.running ? 0.8 : 0);
    m.running =
      m.ahead > (this.style === 'first' ? DASHING.speed : 9) * (m.running ? 0.8 : 1) && gap > room;
    const own = this.style === 'first' ? null : this.style;
    const pace = Math.hypot(f.vel[0], f.vel[1]);
    const show = f.act === 'free' && !m.tail && gap > SHOW.room - (m.manner ? 0.5 : 0);
    m.manner = show && pace > SHOW.speed && f.drunk <= 0 ? own : null;
    m.rounds = this.gait.ride.rounds;
    m.rate = this.gait.ride.rate;
    if (f.act === 'air') {
      this.flown.top = Math.max(f.t < 0.05 ? 0 : this.flown.top, f.y);
      this.flown.turns = f.turns;
    } else if (f.act !== 'free') this.flown.turns = 0;
    // On one knee after a double flip, unless it already walks off.
    const walks = Math.hypot(f.vel[0], f.vel[1]) > 2.4 && f.landed > 0.12;
    if (f.landed > KNEEL || walks) this.flown.turns = f.act === 'air' ? f.turns : 0;
    m.knee = f.act === 'free' && this.flown.turns >= 2;
    if (f.act === 'strike') {
      m.tail = f.stopped ? null : f.move;
      m.since = f.t - MOVES[f.move].hit;
      m.swing = null;
    } else if (f.act !== 'free') {
      m.tail = null;
      m.swing = null;
    } else if (m.tail) {
      m.since += dt;
      if (m.since >= settled(m.tail)) m.tail = null;
    }
    this.flourish(f, dt, gap);
    this.stand(f, dt, gap);
    if (f.act !== 'free' || m.tail || m.gesture) return;
    if (m.power) m.swing = null;
    else if (m.swing !== null) m.swing = gap < ROOM.wait || gap > 90 ? null : m.swing + dt;
    else if (gap > ROOM.swing && gap < 90 && f.t > 0.25) m.swing = 0;
  }

  /** Going back from somebody it plays with the blade: out of the end of a cut, or out of nothing. */
  private flourish(f: Fighter, dt: number, gap: number) {
    const m = this.middle;
    m.rest -= dt;
    const free = f.act === 'free' && !m.knee && f.skid <= 0 && gap > GESTURE.near && gap < 90;
    if (m.gesture) {
      m.gesture.t += dt;
      const over = m.gesture.t > gestureTime(kin(f), m.gesture.n);
      if (free && !over && m.ahead < GESTURE.back) return;
      m.gesture = null;
      m.rest = GESTURE.rest;
      return;
    }
    if (!free || this.style !== 'first' || gap > GESTURE.far || m.rest > 0) return;
    if (m.ahead > -GESTURE.back || (m.tail && m.since < GESTURE.late)) return;
    m.tail = null;
    m.power = null;
    m.gesture = { n: m.flourish, t: 0 };
    m.flourish = (m.flourish + 1) % GESTURE_COUNT[kin(f)];
  }

  /**
   * With room and nothing asked of it, it takes up a pose and holds it, then the blade goes once round
   * before the next. The last one down, it does so once more.
   */
  private stand(f: Fighter, dt: number, gap: number) {
    const m = this.middle;
    const still = Math.hypot(f.vel[0], f.vel[1]) < 0.9;
    const alone = gap > 90;
    const free = f.act === 'free' && !m.tail && !m.gesture && !m.knee && f.skid <= 0 && still;
    if (!free || (gap < ROOM.wait && f.pause <= 0)) {
      m.power = null;
      m.idle = 0;
      return;
    }
    m.idle += dt;
    if (m.power) {
      m.power.t += dt;
      if (m.power.t < POWER_HOLD || f.pause > 0) return;
      m.power = null;
      m.idle = this.lance?.whole ? -LANCE_ROUND : -FLOW_TIME;
      m.next = (m.next + 1) % (this.lance?.whole ? LANCE_POSES : POWER.you.length);
    } else if (m.idle > 0.12 && (f.pause > 0 || gap > ROOM.swing) && !(alone && m.done)) {
      m.power = { n: m.next, t: 0 };
      m.done = alone;
    }
    if (!alone) m.done = false;
  }

  /**
   * Moves the body to where the rules have it. `gap`: how far the nearest one to fight is (m);
   * `heads`: the others' (arena's metres), for the blade to stay out of.
   */
  update(f: Fighter, dt: number, gap: number, heads: Ball[] = []) {
    this.t += dt;
    this.go(f, dt, gap);
    if (this.lance && this.lance.whole === f.broken) this.lance.snap(f.broken);
    const [key, at] = (lanced(f) ? lancing : movement)(f, gap < 90, this.middle);
    // Stopped short, or swung in to meet a blade in the air: nothing carries it past.
    const dead = (f.act === 'strike' && f.stopped) || (f.act === 'blown' && f.t < 0);
    const p = this.flow.step(at, key, dt, haste(f, this.middle), dead);
    this.loosed += ((p.palm ? 1 : 0) - this.loosed) * (1 - Math.exp(-(p.palm ? 22 : 15) * dt));
    if (p.palm) this.spare = p.palm;
    this.flat =
      f.act === 'push' ||
      f.act === 'open' ||
      (f.act === 'strike' && f.move === 'lift') ||
      this.middle.gesture !== null ||
      this.middle.knee ||
      this.middle.power !== null ||
      f.skid > 0;
    this.nudge.lerp(this.nudgeTo, 1 - Math.exp(-34 * dt));
    const breath = Math.sin(this.t * 2.1) * 0.008;
    this.group.position.set(f.pos[0], f.y, f.pos[1]);
    this.group.rotation.y = f.yaw;
    this.spinner.rotation.x = f.spin;
    this.inner.rotation.y = -p.turn;
    const up = f.y > 0.12 || f.act === 'air';
    this.aloft += ((up ? 1 : 0) - this.aloft) * (1 - Math.exp(-(up ? 22 : 40) * dt));
    const ride = this.walk(f, p, dt);
    // Landing goes down into the knees and comes up again, deeper from higher up.
    const deep = Math.min(0.44, 0.2 + this.flown.top * 0.045);
    const sink = deep * Math.exp(-f.landed * 7) * Math.min(1, f.landed * 40);
    const floor = 1 - this.aloft;
    // The hips begin a turn and the shoulders follow: a cut comes up from the floor.
    const lead = f.act === 'strike' ? (at(0.05).twist - at(0).twist) * 0.6 : 0;
    const curl = p.tuck * this.aloft;
    const hips = v(
      -(this.weight.x + ride.right) * floor,
      this.tall - (p.drop * 0.62 + sink - ride.up) * floor - 0.015 + breath,
      -0.1 * p.lean + this.weight.y * floor,
    );
    hips.y = Math.min(hips.y, this.reach(f, p, hips));
    this.hips.position.copy(hips);
    this.hips.rotation.set(
      p.lean * 0.4 + ride.lean * 0.7 - curl * 0.55,
      -(p.twist * 0.4 + lead + ride.hips * floor),
      -(p.side * 0.5 + ride.roll * floor + ride.tip * 0.6),
      'YXZ',
    );
    const bow = p.lean + ride.lean + curl * 0.35;
    const twist = p.twist + ride.chest * floor;
    const tip = p.side + ride.tip + ride.dip * floor;
    this.chest.rotation.set(bow, -twist, -tip, 'YXZ');
    // The chest turns on the waist, wherever the hips have taken it.
    const waist = v(0, WAIST, 0);
    this.chest.position
      .copy(waist)
      .applyEuler(this.hips.rotation)
      .add(hips)
      .sub(waist.applyEuler(this.chest.rotation));
    // The eyes stay on whoever it faces.
    // A drunk's head comes after the body, too late and too far.
    this.dizzy += ((f.drunk > 0 ? 1 : 0) - this.dizzy) * (1 - Math.exp(-6 * dt));
    this.head.rotation.set(
      -bow * 0.78 + curl * 0.9 + ride.nod * floor + this.dizzy * 0.3 * Math.sin(this.t * 1.9),
      // Side on, or with the back to them, he looks over his shoulder.
      twist * 0.9 + this.boot[3] * Math.max(-1.1, Math.min(1.1, Math.sin(p.turn) * 1.1)),
      tip * 0.7 - ride.tilt * floor - this.dizzy * 0.42 * Math.sin(this.t * 2.6 - 0.9),
    );
    this.head.position.z = ride.poke * floor;
    this.chest.updateMatrix();
    this.hips.updateMatrix();
    if (this.rig) {
      const c = Math.cos(f.yaw - p.turn);
      const n = Math.sin(f.yaw - p.turn);
      const [x, z] = [f.vel[0] + f.shove[0], f.vel[1] + f.shove[1]];
      // How it goes and which way is down, as it feels it, turned over or not.
      const go = new THREE.Vector2(c * x - n * z, n * x + c * z);
      const tipped = this.spinner.quaternion.clone().multiply(this.inner.quaternion);
      const down = v(0, -1, 0)
        .applyQuaternion(tipped.multiply(this.chest.quaternion).invert())
        .normalize();
      this.rig.trunk(this.hips, this.chest, this.head, this.t, dt, go, down, hips.y + f.y);
    }
    const out = f.act === 'strike' && f.move === 'throw' ? (flown(f.t) * f.fling) / this.size : 0;
    this.away = out > 0 ? out : this.away * Math.exp(-24 * dt);
    this.placeArms(p, hips, breath, ride, this.near(heads), dt);
    this.placeLegs(p, hips, dt);
    this.living?.trunk();
    this.living?.after(dt);
    this.group.updateMatrixWorld(true);
    this.rig?.after(dt, () => 0.02);
    this.lit = this.lit.map((l, i) => l + (this.want[i] - l) * (1 - Math.exp(-11 * dt)));
    this.placeEdges();
    // Your own go out again as you mend.
    this.marks.step(dt, this.skin === 'you' ? 0 : undefined);
    this.wag(f, dt);
    this.lance?.sway(dt);
    this.drape(dt);
    this.placed = true;
  }

  /** A blow leaves its line on the body: across `up`, on the side `out` it came from. */
  mark(up: THREE.Vector3, out: THREE.Vector3, colour: THREE.Color, high: number, heavy: boolean) {
    this.marks.add(v(0, 0.36 + high * 0.13, 0), up, out, heavy ? 0.42 : 0.33, colour);
  }

  /** The manner it walks in now, if any. */
  get manner(): Manner | null {
    return this.middle.manner;
  }

  /** How bright its marks are. */
  get marked(): number[] {
    return this.marks.heat;
  }

  /** Whole again, for the next one who comes in this body. */
  fresh() {
    this.marks.clear();
  }

  /** Every head a blade could reach, its own first, in the body's own metres. */
  private near(heads: Ball[]): Ball[] {
    this.head.updateMatrix();
    const own = v(0, CROWN, AHEAD[this.skin] ?? 0)
      .applyMatrix4(this.head.matrix)
      .applyMatrix4(this.chest.matrix);
    this.group.updateMatrixWorld(true);
    const m = this.home().clone().multiply(this.inner.matrixWorld).invert();
    return [
      { at: own, r: HEAD[this.skin] },
      ...heads.map((h) => ({ at: h.at.clone().applyMatrix4(m), r: h.r / this.size })),
    ];
  }

  private placeArms(
    p: Pose,
    hips: THREE.Vector3,
    breath: number,
    ride: Ride,
    heads: Ball[],
    dt: number,
  ) {
    // What the walk does to the shoulders, the hands go along with.
    const sway = new THREE.Euler(ride.lean, -ride.chest * 0.5, -(ride.tip + ride.dip * 0.6), 'YXZ');
    const dir = v(-p.blade[0], p.blade[1], p.blade[2]).normalize().applyEuler(sway);
    const at = v(-p.hilt[0], p.hilt[1] + breath, p.hilt[2])
      .applyEuler(sway)
      .add(hips);
    at.z -= ride.arm * 0.07 * this.loosed;
    at.add(this.nudge);
    const shoulders = [1, -1].map((s, i) =>
      (this.rig?.shoulder(i) ?? v(s * 0.255, 0.48, 0)).applyMatrix4(this.chest.matrix),
    );
    // Where both arms cannot reach, the hilt comes to the hands: neither ever lets go by itself.
    const holds = 1 - Math.min(1, this.loosed * 1.6);
    const reach = (ARM[0] + ARM[1]) * 0.992;
    const whole = !!this.lance?.whole;
    const apart = whole ? handOn(at, dir, shoulders[0]) : -GRIP;
    // It slides along the shaft; from one kind of grip to the other it lets go and takes hold again.
    if (Math.abs(apart - this.span) > 0.7) this.span = apart;
    this.span += (apart - this.span) * (1 - Math.exp(-30 * dt));
    const { span } = this;
    bringTo(at, dir, shoulders[1], shoulders[0], reach, holds, span);
    const long = BLADE[this.skin];
    const from = whole ? LANCE.foot : 0;
    this.clear[0].step(at, dir, from, this.mouth() + long, heads, dt);
    if (this.lit[1] > 0.1) this.clear[1].step(at, dir, -POMMEL - long, 0, heads, dt);
    bringTo(at, dir, shoulders[1], shoulders[0], reach, holds, span);
    const lower = at.clone().addScaledVector(dir, span);
    const e = this.loosed * this.loosed * (3 - 2 * this.loosed);
    if (e > 0.002) {
      const s = this.spare;
      const pump = ride.arm * (0.1 + 0.24 * ride.run);
      const free = v(-s[0], s[1] + breath + ride.run * 0.1 + Math.max(0, pump) * 0.5, s[2] + pump);
      lower.lerp(free.applyEuler(sway).add(hips), e);
    }
    const flat = e >= 0.5 && this.flat;
    this.hands[0].fist.visible = !flat;
    this.hands[0].open.visible = flat;
    // Its blade is on its way: the hand that threw it stays open for it.
    const gone = this.away > 0.25;
    this.hands[1].fist.visible = !gone;
    this.hands[1].open.visible = gone;
    [0, 1].forEach((i) => {
      const s = i === 0 ? 1 : -1;
      const shoulder = shoulders[i];
      const palm = i === 0 ? lower : at;
      const free = i === 0 && e >= 0.5;
      // An open hand is held up, its palm to the front.
      // One that swings by the side is a loose fist, its thumb to the front.
      const along = !free
        ? dir
        : flat
          ? v(s * 0.12, 1, 0.1).normalize()
          : v(0, 0.45, 1).normalize();
      const wrist = free && flat ? v(0, -0.055, -0.02).add(palm) : wristOf(palm, along, shoulder);
      // Elbows hang out and down, and lift as the hands go up.
      const high = Math.max(0, wrist.y - shoulder.y);
      const pole = v(s * (0.7 + high), -1 + high * 1.2, -0.35);
      const reached = wrist.clone();
      const elbow = bend(shoulder, reached, ARM[0], ARM[1], pole);
      if (this.rig) this.rig.arm(i, reached, pole, this.chest);
      else if (this.living)
        this.living.limb(false, i, { top: shoulder, mid: elbow, end: reached.clone(), pole });
      else {
        const { parts } = this.arms[i];
        lay(parts[0], shoulder, elbow);
        parts[1].position.copy(elbow);
        lay(parts[2], reached, elbow);
        parts[3].position.copy(reached);
        parts[3].quaternion.setFromUnitVectors(UP, reached.clone().sub(elbow).normalize());
      }
      palm.add(reached).sub(wrist);
      turnHand(this.hands[i].group, palm, along, free && flat ? v(0, 0, -1).add(palm) : reached);
    });
    this.hilt.position.copy(at);
    this.hilt.quaternion.setFromUnitVectors(UP, dir);
    if (this.away > 0.02) {
      // Out in front of it, level, whirling round.
      const u = Math.min(1, this.away);
      const a = this.t * WHIRL;
      const level = v(Math.sin(a), 0.06, Math.cos(a)).normalize();
      this.hilt.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(UP, level), u);
      this.hilt.position.lerp(v(0, 1.12, at.z), u * 0.8);
      this.hilt.position.z += this.away;
    }
  }

  /** How far each fist is from its place on the hilt (m): nothing, while it holds it. */
  slip(): number[] {
    if (this.away > 0.02) return [0, 0];
    const up = v(0, 1, 0).applyQuaternion(this.hilt.quaternion);
    return this.hands.map((h, i) =>
      i === 0 && this.loosed > 0.02
        ? 0
        : this.hilt.position
            .clone()
            .addScaledVector(up, i === 0 ? this.span : 0)
            .distanceTo(h.group.position),
    );
  }

  /** Takes the feet on, and the weight over them. */
  private walk(f: Fighter, p: Pose, dt: number): Ride {
    const face = f.yaw - p.turn;
    const [sin, cos] = [Math.sin(face), Math.cos(face)];
    const k = this.size;
    const spot = (foot: Foot): [number, number] => [
      f.pos[0] + (-cos * foot[0] + sin * foot[1]) * k,
      f.pos[1] + (sin * foot[0] + cos * foot[1]) * k,
    ];
    const going: Going = {
      pos: f.pos,
      vel: [f.vel[0] + f.shove[0], f.vel[1] + f.shove[1]],
      face,
      size: k,
      stand: [spot(p.left), spot(p.right)],
      free:
        f.drunk > 0 ||
        f.act === 'free' ||
        f.act === 'guard' ||
        f.act === 'reel' ||
        f.act === 'lock',
      manner: this.middle.manner,
    };
    const lost = Math.hypot(this.gait.feet[0].at[0] - f.pos[0], this.gait.feet[0].at[1] - f.pos[1]);
    if (!this.placed || this.aloft > 0.5 || lost > 4) this.gait.set(going);
    const ride = this.gait.step(going, dt);
    // Standing, the weight is between the feet, and goes ahead with a lean.
    const [a, b] = [0, 1].map((i) => this.foot(f, p, i).at);
    // On one leg, all of it is over that one.
    if (p.kick) b.lerp(a, p.kick[3]);
    const still = 1 - ride.on;
    const over = new THREE.Vector2(
      (-(a.x + b.x) / 2) * 0.8 * still,
      (((a.z + b.z) / 2) * 0.7 + p.lean * 0.3) * still,
    ).clampLength(0, 0.26);
    this.weight.lerp(over, 1 - Math.exp(-13 * dt));
    return ride;
  }

  /** A foot on the floor in the body's own metres: its ankle, the way it points, its pitch. */
  private foot(f: Fighter, p: Pose, i: number) {
    const s = this.gait.feet[i];
    const face = f.yaw - p.turn;
    const [sin, cos] = [Math.sin(face), Math.cos(face)];
    const dx = (s.at[0] - f.pos[0]) / this.size;
    const dz = (s.at[1] - f.pos[1]) / this.size;
    const yaw = s.yaw - face;
    // It rolls over the ball of the foot, and lands on the heel.
    const pivot = s.pitch > 0 ? BALL : -0.04;
    const back = pivot * (1 - Math.cos(s.pitch));
    const at = v(
      cos * dx - sin * dz + Math.sin(yaw) * back,
      SOLE + s.lift / this.size + Math.sin(s.pitch) * pivot,
      sin * dx + cos * dz + Math.cos(yaw) * back,
    );
    return { at, yaw, pitch: s.pitch, down: s.down };
  }

  /** How high the hips may be and both legs still reach the floor. */
  private reach(f: Fighter, p: Pose, hips: THREE.Vector3): number {
    this.stands = [0, 1].map((i) => this.foot(f, p, i));
    if (this.aloft > 0.4) return hips.y;
    let most = hips.y;
    this.stands.forEach(({ at, down }, i) => {
      if (!down || (i === 1 && p.kick && p.kick[3] > 0.2)) return;
      const flat = Math.hypot(
        at.x - hips.x - (i === 0 ? this.hipWide : -this.hipWide),
        at.z - hips.z,
      );
      const long = (this.bone[0] + this.bone[1]) * 0.985;
      most = Math.min(most, at.y + 0.04 + Math.sqrt(Math.max(0.3, long * long - flat * flat)));
    });
    // It gives in smoothly: the hips never jump.
    const want = hips.y - Math.max(hips.y - 0.3, most);
    this.dip += (want - this.dip) * 0.4;
    return hips.y - this.dip;
  }
  private stands = [0, 1].map(() => ({ at: v(0, SOLE, 0), yaw: 0, pitch: 0, down: true }));

  /** The kicking foot: it leaves the floor and comes back to it, whatever breaks the kick off. */
  private boot: Kick = [0.12, -0.5, 0.2, 0];
  private kicking: Edge = { base: v(), tip: v() };

  /** The lower half of the kicking leg, in the arena's metres; null while both feet have the floor. */
  leg(): Edge | null {
    if (this.boot[3] < 0.5) return null;
    const m = this.home().clone().multiply(this.inner.matrixWorld);
    return {
      base: this.kicking.base.clone().applyMatrix4(m),
      tip: this.kicking.tip.clone().applyMatrix4(m),
    };
  }

  private placeLegs(p: Pose, hips: THREE.Vector3, dt: number) {
    const on = p.kick?.[3] ?? 0;
    const near = 1 - Math.exp(-45 * dt);
    if (p.kick) this.boot = [p.kick[0], p.kick[1], p.kick[2], this.boot[3]];
    this.boot[3] += (on - this.boot[3]) * near;
    const k = (this.bone[0] + this.bone[1]) / (LEG[0] + LEG[1]);
    [0, 1].forEach((i) => {
      const s = i === 0 ? 1 : -1;
      const hip = v(s * this.hipWide, HIP_JOINT[1], 0).applyMatrix4(this.hips.matrix);
      const st = this.stands[i];
      // Off the floor: long at first, then one knee higher than the other, folding as it turns over.
      const long = i === 0 ? v(0.1, -0.95, 0.08) : v(-0.1, -0.93, -0.18);
      const loose = i === 0 ? v(0.12, -0.6, 0.24) : v(-0.12, -0.78, -0.28);
      const fold = i === 0 ? v(0.13, -0.3, 0.06) : v(-0.13, -0.33, 0.03);
      const half = Math.min(1, p.tuck / 0.55);
      const air = long.lerp(loose, half).lerp(fold, Math.max(0, (p.tuck - 0.55) / 0.45));
      const foot = st.at.clone().lerp(air.multiplyScalar(k).add(hips), this.aloft);
      const yaw = st.yaw * (1 - this.aloft);
      const pole = v(s * (0.12 + this.gait.ride.bow) + Math.sin(yaw), 0.12, Math.cos(yaw));
      const flat = new THREE.Euler(st.pitch * (1 - this.aloft) + this.aloft * 0.95, yaw, 0, 'YXZ');
      if (i === 1 && this.boot[3] > 1e-3) {
        const [right, high, ahead, on] = this.boot;
        foot.lerp(v(-right, high, ahead).multiplyScalar(k).add(hips), on);
        // Knee up to go forward; behind the back it stays below, and the heel leads.
        const behind = ahead < -0.15;
        pole.lerp(behind ? v(0, -0.9, 0.4) : v(-0.1, 0.8, 0.6), on);
        flat.x += ((behind ? 1.35 : -1.05 * Math.max(0, Math.min(1, ahead))) - flat.x) * on;
        flat.y *= 1 - on;
        // Out to the side it is the edge of the foot that arrives.
        flat.z = -1.35 * Math.max(0, Math.min(1, right)) * on;
        this.kicking = { base: foot.clone().lerp(hip, 0.42), tip: foot.clone() };
      }
      if (this.rig) {
        this.rig.leg(i, foot, pole, new THREE.Quaternion().setFromEuler(flat), this.hips);
        return;
      }
      const knee = bend(hip, foot, LEG[0], LEG[1], pole);
      if (this.living) {
        this.living.limb(true, i, { top: hip, mid: knee, end: foot, pole }, flat);
        return;
      }
      const { parts } = this.legs[i];
      lay(parts[0], hip, knee);
      parts[1].position.copy(knee);
      lay(parts[2], foot, knee);
      parts[1].quaternion.copy(parts[2].quaternion);
      parts[3].position.copy(foot);
      parts[3].rotation.copy(flat);
    });
  }

  /** Where the light starts, from the first fist. */
  private mouth() {
    return this.lance ? mouthOf(!this.lance.whole) : MOUTH;
  }

  /** What another blade can meet: the light, or the whole of a lance. */
  bar(): Edge {
    const [e] = this.edges;
    if (!this.lance?.whole) return e;
    const up = v(0, 1, 0).applyQuaternion(this.hilt.quaternion);
    up.transformDirection(this.inner.matrixWorld).transformDirection(this.home());
    const base = this.here(this.hilt).addScaledVector(up, LANCE.foot * this.size);
    return { base, tip: e.tip };
  }

  /** The foot of its lance, cut off, to fall by itself. */
  shard(push: THREE.Vector3): Shard | null {
    return this.lance?.shard(this.home().clone(), push) ?? null;
  }

  private placeEdges() {
    const dir = v(0, 1, 0).applyQuaternion(this.hilt.quaternion);
    dir.transformDirection(this.inner.matrixWorld).transformDirection(this.home());
    const mid = this.here(this.hilt);
    const len = BLADE[this.skin] * this.size;
    this.edges.forEach((e, i) => {
      const s = i === 0 ? 1 : -1;
      // The light starts in the mouth of the hilt, right above the fist.
      e.base.copy(mid).addScaledVector(dir, s * (i === 0 ? this.mouth() : POMMEL) * this.size);
      e.tip.copy(e.base).addScaledVector(dir, s * len * this.lit[i]);
    });
  }

  /** A tail trails behind; a jaw drops when it strikes, or is struck. */
  private wag(f: Fighter, dt: number) {
    if (!this.tail || !this.jaw) return;
    const turned = Math.atan2(Math.sin(f.yaw - this.faced), Math.cos(f.yaw - this.faced));
    this.faced = f.yaw;
    const { on, phase } = this.gait.ride;
    this.tail.step(dt, dt > 1e-4 ? turned / dt : 0, on, phase * Math.PI * 2, this.aloft);
    const gape = f.act === 'strike' || f.act === 'lock' ? 0.8 : f.act === 'free' ? 0.08 : 1;
    this.gape += (gape - this.gape) * (1 - Math.exp(-14 * dt));
    this.jaw.pose(this.t, this.gape, 1 - on);
  }

  private drape(dt: number) {
    if (!this.cape) return;
    const m = this.home().clone().multiply(this.chest.matrixWorld);
    const body = v(0, 0.05, 0).applyMatrix4(m);
    this.cape.update(
      dt,
      (u) => v(u * 0.23, 0.53, -0.12 - 0.03 * (1 - u * u)).applyMatrix4(m),
      body,
    );
  }

  /** A hit makes the metal glow for a moment. */
  flash(k: number) {
    if (this.rig) {
      this.rig.flash(k);
      this.marks.follow();
      return;
    }
    for (const m of this.flushed) {
      m.emissive.set('#ff7a30');
      m.emissiveIntensity = k * 0.4;
    }
    this.marks.follow();
  }

  dispose() {
    this.marks.dispose();
    for (const g of [this.group, this.loose])
      g.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
  }
}
