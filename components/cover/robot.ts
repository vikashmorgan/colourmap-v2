/**
 * One of the Robot Mafia in the shooting on the way up (docs/specs/drive-radio-tower.md): hiding,
 * leaning out, aiming, running, coming at you and falling, as lib/art/cover-fight.ts says.
 */

import * as THREE from 'three';
import { hold, type MadeMan, madeMan, STANCES } from '@/components/mafia/made-men';
import { BELL_MOVES, BOXER_MOVES, type GangKind, gangster } from '@/components/tower/gang';
import { between, KEYS, strideOf, walking } from '@/components/tower/moves';
import { HEAD, LIMBS, type TowerPose, type TowerRobot } from '@/components/tower/robots';
import { flinch } from '@/lib/art/combat';
import {
  alive,
  BARE,
  bodyAt,
  broken,
  type FallHow,
  FLAT,
  falling,
  gone,
  headless,
  injured,
  KNEELS,
  LEAP,
  lowOf,
  MID,
  type Part,
  type Robot,
  type RobotKind,
  stands,
  TALL,
  TRAITS,
  tips,
} from '@/lib/art/cover-fight';
import { ahead, floorAt } from '@/lib/art/cover-ground';
import { Limb } from './wreck';

/** The two of the old school, with their Tommy guns. */
const MADE = { boss: 'boss', tommy: 'gunman' } as const satisfies Partial<
  Record<RobotKind, MadeMan>
>;
const isMade = (kind: RobotKind): kind is keyof typeof MADE => kind in MADE;
const made = (kind: RobotKind): MadeMan | null => (isMade(kind) ? MADE[kind] : null);
/** Which body each of the others wears. */
const WEARS: Record<Exclude<RobotKind, keyof typeof MADE>, GangKind> = {
  mask: 'hose',
  hat: 'hat',
  bell: 'bell',
  boxer: 'boxer',
};
const { lookout: L } = KEYS;
/** Where a gun turns about when it is raised or lowered: the shoulders. */
const SHOULDER = 1.34;

/** They hide bent lower than the others, or their hats would show over the stone. */
const BENT: TowerPose = {
  ...L.duck,
  hips: new THREE.Vector3(0, 0.27, -0.2),
  turn: [0.62, 0.2, 0],
  chest: [0.5, 0.05, 0.04],
  head: [-0.42, -0.2, 0.05],
};

/**
 * How it takes a hit, by where: doubled over from one in the body, turned round and holding its arm, or
 * down on a knee. Asked 2026-12-30: "just different animations … also when you just hit them without the
 * slow motion".
 */
export function hurtAt(ready: TowerPose, part: Exclude<Part, 'head'>): TowerPose {
  const m = ready.hips.y / 0.99;
  const p = between(ready, ready, 0);
  const add = (a: P3 | undefined, b: P3): P3 => [0, 1, 2].map((i) => (a?.[i] ?? 0) + b[i]) as P3;
  const [left, right] = p.hands;
  if (part === 'heart') {
    p.hips.add(V(0, -0.12 * m, -0.16));
    p.turn = add(p.turn, [0.2, 0, 0]);
    p.chest = add(p.chest, [0.55, 0, 0]);
    p.head = add(p.head, [0.35, 0, 0.1]);
    for (const h of p.hands) h.at.lerp(V(h.at.x * 0.5, 0.95 * m, 0.24), 0.7);
  } else if (part === 'arm') {
    p.hips.add(V(0.05, -0.07 * m, -0.05));
    p.turn = add(p.turn, [0, -0.6, 0]);
    p.chest = add(p.chest, [0.2, -0.3, -0.24]);
    p.head = add(p.head, [0.3, -0.35, 0]);
    right.at.set(-0.4, 0.86 * m, 0.04);
    left.at.set(-0.2, 1.14 * m, 0.24);
  } else {
    p.hips.add(V(0.04, -0.42 * m, -0.02));
    p.turn = add(p.turn, [0.28, 0.1, 0.12]);
    p.head = add(p.head, [-0.25, 0, 0]);
    left.at.set(0.32, 0.52 * m, 0.4);
    p.feet[0].at.set(0.2, 0.05, 0.36);
    p.feet[1].at.set(-0.17, 0.08, -0.46 * m);
    p.feet[1].pole.set(-0.2, -0.5, 1);
  }
  return p;
}
/** How far it is in it now: thrown into it at once, and standing straight again when it is over. */
function reels(r: Robot): number {
  if (r.sting === 'head') return flinch(r.t);
  return Math.min(ease(r.t / 0.1), ease((r.hold - r.t) / 0.28));
}

/** Without its head, still on its feet: what its arms do. */
export function lostPose(r: Robot, ready: TowerPose): TowerPose {
  const m = ready.hips.y / 0.99;
  const p = between(ready, ready, 0);
  const { t } = r;
  const [left, right] = p.hands;
  p.chest = [0, 0, 0];
  if (r.fall?.lost?.how === 'roams') {
    // Feeling its way like somebody in the dark, and swaying.
    p.turn = [0.1 + 0.12 * Math.sin(t * 5), 0, 0.16 * Math.sin(t * 3.7)];
    left.at.set(0.2 + 0.22 * Math.sin(t * 4.3), (1.28 + 0.12 * Math.sin(t * 6.1)) * m, 0.48);
    right.at.set(-0.28 + 0.16 * Math.sin(t * 3.6), (1.05 + 0.1 * Math.cos(t * 5.2)) * m, 0.42);
  } else if (r.fall?.lost?.how === 'whirls') {
    p.turn = [0.08, 0, 0.12 * Math.sin(t * 15)];
    left.at.set(0.66, 1.3 * m, 0.05);
    right.at.set(-0.66, 1.18 * m, 0.05);
  } else if (r.fall?.lost?.how === 'feels') {
    // Where was it? Both hands go up and pat about.
    const up = ease(t / 0.45);
    p.turn = [0, 0, 0.06 * Math.sin(t * 9)];
    const pat = 0.06 * Math.sin(t * 13);
    left.at.lerp(V(0.16, (1.62 + pat) * m, 0.08), up);
    right.at.lerp(V(-0.16, (1.62 - pat) * m, 0.08), up);
  } else {
    // Straight as a post, trembling.
    const shake = 0.012 * Math.sin(t * 70);
    p.turn = [shake, 0, 0];
    left.at.set(0.3, 0.72 * m, 0.02 + shake);
    right.at.set(-0.3, 0.72 * m, 0.02 - shake);
    p.feet[0].at.set(0.11, 0.05, 0.02);
    p.feet[1].at.set(-0.11, 0.05, -0.02);
  }
  return p;
}
/** How each of them stands ready. */
function readyOf(r: Robot): TowerPose {
  const who = made(r.kind);
  if (who) return STANCES[who].ready.pose;
  return r.kind === 'bell' ? BELL_MOVES.ready : r.kind === 'boxer' ? BOXER_MOVES.ready : L.ready;
}

/** What it is doing, before its walk is put under it. A hit throws it back, and it stands again. */
export function poseOf(r: Robot): TowerPose {
  if (headless(r)) return lostPose(r, readyOf(r));
  const { rush } = TRAITS[r.kind];
  if (rush) {
    const M = r.kind === 'bell' ? BELL_MOVES : gone(r, 'arm') ? LEFT_HANDED : BOXER_MOVES;
    if (r.act === 'leap')
      return r.t < rush.wind ? M.wind : r.t < rush.wind + LEAP.time * 0.6 ? M.fly : M.strike;
    if (r.act === 'down') return M.hurt;
    if (r.act === 'reel') return between(M.ready, wounded(r, M.hurt), reels(r));
    return r.act === 'run' ? M.ready : M.duck;
  }
  if (r.act === 'down') return L.hurt;
  const who = made(r.kind);
  const [ready, aim] = who ? [STANCES[who].ready.pose, STANCES[who].aim.pose] : [L.ready, L.aim];
  if (r.act === 'reel') return between(ready, wounded(r, L.hurt), reels(r));
  // Too close to shoot: the butt of the gun.
  if (r.act === 'leap') return r.t < BARE.wind * 0.8 ? L.draw : L.swing;
  if (r.act === 'run' || (who && r.act === 'wait')) return ready;
  const p = between(who ? BENT : L.duck, aim, stands(r));
  // The barrel follows you up and down.
  const [s, c] = [Math.sin(r.pitch * r.out), Math.cos(r.pitch * r.out)];
  for (const h of p.hands) {
    const [y, z] = [h.at.y - SHOULDER, h.at.z];
    if (r.out > 0.5) h.at.set(h.at.x, SHOULDER + y * c + z * s, z * c - y * s);
    if (h.grip) h.grip.set(h.grip.x, h.grip.y * c + h.grip.z * s, h.grip.z * c - h.grip.y * s);
  }
  return p;
}

function wounded(r: Robot, thrown: TowerPose): TowerPose {
  return r.sting === 'head' ? thrown : hurtAt(readyOf(r), r.sting);
}

/** The other way round: right for left. */
export function mirrored(p: TowerPose): TowerPose {
  const flip = (v: THREE.Vector3) => new THREE.Vector3(-v.x, v.y, v.z);
  const turn = (t?: [number, number, number]) =>
    t && ([t[0], -t[1], -t[2]] as [number, number, number]);
  const reach = (h: TowerPose['hands'][number]) => ({
    at: flip(h.at),
    pole: flip(h.pole),
    ...(h.grip && { grip: flip(h.grip) }),
  });
  return {
    hips: flip(p.hips),
    turn: turn(p.turn),
    chest: turn(p.chest),
    head: turn(p.head),
    hands: [reach(p.hands[1]), reach(p.hands[0])],
    feet: [reach(p.feet[1]), reach(p.feet[0])],
  };
}
/** The Boxer strikes with his right; with that arm gone, with his left. */
const LEFT_HANDED: typeof BOXER_MOVES = {
  ...BOXER_MOVES,
  wind: mirrored(BOXER_MOVES.wind),
  fly: mirrored(BOXER_MOVES.fly),
  strike: mirrored(BOXER_MOVES.strike),
};

type P3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ease = (u: number) => THREE.MathUtils.smoothstep(u, 0, 1);

/** How it lies, kneels or flies: its limbs about the middle of its body, for one 0.9 tall there. */
const LIMP: Record<'fly' | 'kneel' | 'back' | 'front', { hands: [P3, P3]; feet: [P3, P3] }> = {
  fly: {
    hands: [
      [0.62, 0.62, 0.35],
      [-0.66, 0.5, 0.4],
    ],
    feet: [
      [0.3, -0.62, 0.5],
      [-0.26, -0.74, 0.18],
    ],
  },
  kneel: {
    hands: [
      [0.34, -0.05, 0.16],
      [-0.36, -0.02, 0.2],
    ],
    feet: [
      [0.2, -0.42, -0.4],
      [-0.2, -0.42, -0.4],
    ],
  },
  back: {
    hands: [
      [0.72, 0.12, -0.08],
      [-0.5, 0.86, -0.06],
    ],
    feet: [
      [0.26, -0.5, 0.08],
      [-0.2, -0.86, -0.04],
    ],
  },
  front: {
    hands: [
      [0.6, 0.72, 0.06],
      [-0.5, 0.02, 0.1],
    ],
    feet: [
      [0.22, -0.84, 0.02],
      [-0.24, -0.72, -0.1],
    ],
  },
};
function limp(kind: RobotKind, how: keyof typeof LIMP, wild = 0): TowerPose {
  const k = MID[kind] / 0.9;
  const mid = how === 'kneel' ? KNEELS : MID[kind];
  const L = LIMP[how];
  const at = (p: P3, i: number, w: number) =>
    V(
      p[0] * Math.max(k, 0.9) + Math.sin(wild * 13 + i * 2.1) * w,
      mid + p[1] * (how === 'kneel' ? 1 : k),
      p[2] + Math.cos(wild * 15 + i * 1.3) * w,
    );
  const loose = wild ? 0.16 : 0;
  return {
    hips: V(0, mid, 0),
    turn: [0, 0, 0],
    chest: how === 'kneel' ? [0.32, 0.12, 0.06] : how === 'fly' ? [0.3, 0.1, 0] : [0, 0.1, 0.05],
    head: how === 'kneel' ? [0.5, 0.2, 0.1] : [how === 'fly' ? -0.5 : -0.1, 0.35, 0.1],
    hands: L.hands.map((p, i) => ({ at: at(p, i, loose), pole: V(i ? -1 : 1, -0.2, -0.6) })),
    feet: L.feet.map((p, i) => ({ at: at(p, i + 2, loose), pole: V(i ? -0.3 : 0.3, 0, 1) })),
  };
}

/** How it falls: which limbs, and how far round it has turned (pitch, yaw, roll). */
export function fallen(r: Robot): { pose: TowerPose; turn: P3 } {
  const how: FallHow = r.fall?.how ?? 'back';
  const u = falling(r) / (r.fall?.time ?? 0.6);
  const flat = FLAT;
  const wild = r.t + r.id;
  if (how === 'knees') {
    if (u < 0.62) return { pose: limp(r.kind, 'kneel'), turn: [0.1 * ease(u * 3), 0, 0] };
    return {
      pose: limp(r.kind, 'front'),
      turn: [0.1 + (flat - 0.1) * Math.min(1, (u - 0.62) / 0.38) ** 2.2, 0, 0.05],
    };
  }
  if (how === 'board') return { pose: lostPose(r, readyOf(r)), turn: [-tips(u), 0, 0] };
  const go = Math.min(1, u);
  if (how === 'front')
    return {
      pose: limp(r.kind, u < 0.8 ? 'fly' : 'front', u < 0.8 ? wild : 0),
      turn: [flat * go ** 1.4, 0, 0.12 * go],
    };
  const pose = limp(r.kind, u < 0.92 ? 'fly' : 'back', u < 0.92 ? wild : 0);
  // Headlong: once over, and it lies on its back.
  if (how === 'off') return { pose, turn: [(2 * Math.PI - flat) * go ** 1.15, 0, 0.1 * go] };
  const round = how === 'spin' ? (r.id % 2 ? 1 : -1) * Math.PI * 2 * (1 - (1 - go) ** 1.4) : 0;
  return {
    pose,
    turn: [-flat * Math.sin((go * Math.PI) / 2) ** 0.8, round, (r.id % 2 ? 0.16 : -0.16) * go],
  };
}

/** Which bones a part takes with it when it comes off, and about where their middle is. */
export function comesOff(kind: RobotKind, part: Part): { bones: number[]; mid: P3 } | null {
  const legs = LIMBS + 6;
  if (part === 'head' && kind !== 'boxer') return { bones: [HEAD], mid: [0, 0.12, 0] };
  if (part === 'legs' && kind !== 'bell')
    return { bones: [legs + 1, legs + 2, legs + 6], mid: [0, -0.2, 0] };
  // The arm that holds the gun, or strikes; the Floater's left.
  if (part === 'arm') {
    const k = LIMBS + (kind === 'bell' ? 0 : 3);
    return { bones: [k + 1, k + 2], mid: [0, -0.2, 0] };
  }
  return null;
}
/** The bone each part leaves its stump on, and how far down it. */
const STUMPS: Partial<Record<Part, (kind: RobotKind) => [number, number]>> = {
  head: () => [1, -0.55],
  arm: (kind) => [LIMBS + (kind === 'bell' ? 0 : 3), 0.32],
  legs: () => [LIMBS + 6, 0.4],
};

export class RobotView {
  readonly body: TowerRobot;
  readonly group: THREE.Group;
  /** Where wires hang out and spark, in the fight's space; and where a limb has just struck. */
  readonly stumps: THREE.Vector3[] = [];
  readonly struck: THREE.Vector3[] = [];
  /** Where electricity jumps about: from the stumps, and from an arm or a leg that is only hurt. */
  readonly crackles: THREE.Vector3[] = [];
  private pose: TowerPose | null = null;
  private phase = 0;
  private go = 0;
  private low = 0;
  private gait: 'lookout' | 'furnace';
  /** How near the left hand of a made man is to the front grip of his gun. */
  private near = 1;
  private limbs = new Map<Part, Limb>();
  /** How a hit throws it about: back, round, and to the side; it swings and comes to rest. */
  private swing = V(0, 0, 0);
  private rush = V(0, 0, 0);
  private knock: Part = 'heart';
  /** To which side the next one throws it. */
  private turn: 1 | -1 = 1;

  constructor(
    readonly kind: Robot['kind'],
    env: THREE.Texture | null,
    fine = 0.5,
  ) {
    this.body = isMade(kind) ? madeMan(MADE[kind], env, fine) : gangster(WEARS[kind], env, fine);
    this.gait = kind === 'boxer' || kind === 'boss' ? 'furnace' : 'lookout';
    this.group = this.body.group;
    this.group.scale.setScalar(TALL[kind]);
  }

  /** Stands for somebody new. */
  again() {
    this.pose = null;
    this.go = this.low = 0;
    this.near = 1;
    this.limbs.clear();
    this.swing.set(0, 0, 0);
    this.rush.set(0, 0, 0);
    for (const b of this.body.bones) b.scale.setScalar(1);
  }

  /** A shot lands: `hard` 1 for a plain one, more when something breaks. */
  hit(part: Part, hard: number) {
    this.knock = part;
    const heavy = this.kind === 'boxer' || this.kind === 'boss' ? 0.6 : 1;
    this.turn = this.turn > 0 ? -1 : 1;
    const side = part === 'arm' ? (this.kind === 'bell' ? 1 : -1) : this.turn;
    const k = 5.5 * hard * heavy;
    if (part === 'arm') this.rush.add(V(k * 0.4, k * 1.3 * side, k * 0.25 * side));
    else if (part === 'legs') this.rush.add(V(-k * 0.7, k * 0.2 * side, k * 0.5 * side));
    else this.rush.add(V(k, k * 0.35 * side, k * 0.15 * side));
  }

  update(t: number, r: Robot, dt: number) {
    const { body, kind } = this;
    const speed = Math.hypot(...r.vel);
    const walks =
      r.act === 'run' || r.act === 'stalk' || headless(r) ? Math.min(1, speed / 1.4) : 0;
    this.go += (walks - this.go) * Math.min(1, dt * 9);
    this.phase += (speed * dt) / (TALL[kind] * strideOf(this.gait));
    this.low += (lowOf(r) * stands(r) - this.low) * (1 - Math.exp(-10 * dt));
    // Stiff springs: shaken, and still again in half a second.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.012) {
      const h = Math.min(left, 0.012);
      this.rush.addScaledVector(this.swing, -190 * h).multiplyScalar(Math.exp(-15 * h));
      this.swing.addScaledVector(this.rush, h);
    }
    const dead = alive(r) || headless(r) ? null : fallen(r);
    // Hit, or without that arm, he lets go of it.
    const holds = !dead && alive(r) && r.act !== 'reel' && !gone(r, 'arm') ? 1 : 0;
    this.near += (holds - this.near) * (1 - Math.exp(-14 * dt));
    const goal = dead?.pose ?? poseOf(r);
    const quick = dead ? 16 : r.act === 'reel' || r.act === 'leap' ? 20 : 12;
    this.pose = this.pose ? between(this.pose, goal, 1 - Math.exp(-quick * dt)) : goal;
    if (dead) this.lie(r, dead.turn);
    else this.stand(t, r);
    this.fly(r, dt);
    const lit = !alive(r)
      ? Math.max(0, 1 - Math.max(0, falling(r)) * 0.7) * (0.5 + 0.5 * Math.sin(r.t * 43))
      : 1 + 2.4 * r.hurt ** 2;
    body.heart.value = lit;
    for (const h of body.halos)
      if (h instanceof THREE.Sprite) h.material.opacity = Math.min(1, 0.55 * lit);
  }

  private stand(t: number, r: Robot) {
    const { group, body, kind, swing } = this;
    const floats = kind === 'bell';
    const p = walking(
      this.gait,
      this.pose as TowerPose,
      this.phase,
      floats ? 0 : this.go,
      [0, 1],
      t + r.id * 1.7,
    );
    if (floats) {
      // It hangs in the air, never quite still, and leans into where it goes.
      p.hips.y += 0.05 * Math.sin(t * 2.3 + r.id);
      p.turn = [(p.turn?.[0] ?? 0) + 0.3 * this.go, p.turn?.[1] ?? 0, 0.06 * Math.sin(t * 1.6)];
    }
    const add = (a: P3 | undefined, k: number): P3 => [
      (a?.[0] ?? 0) - swing.x * k,
      (a?.[1] ?? 0) + swing.y * k,
      (a?.[2] ?? 0) + swing.z * k,
    ];
    // What is hit goes first, and takes the rest with it.
    p.head = add(p.head, this.knock === 'head' ? 1.2 : 0.5);
    p.chest = add(p.chest, this.knock === 'head' ? 0.5 : 0.9);
    p.turn = add(p.turn, 0.4);
    const push = V(swing.y * 0.12, -Math.abs(swing.x) * 0.1, -swing.x * 0.22);
    p.hips.add(push);
    for (const h of p.hands) h.at.addScaledVector(push, 1.6);
    if (broken(r, 'head') && !gone(r, 'head'))
      p.head = [(p.head?.[0] ?? 0) + 0.35, p.head?.[1] ?? 0, 0.55];
    if (this.low > 0.001) {
      // On one leg: down on the stump of the other, and up again with every hop.
      const hop = 0.09 * Math.abs(Math.sin(this.phase * 12.6)) * this.go;
      p.hips.y += hop - this.low;
      for (const h of p.hands) h.at.y += hop - this.low;
      if (!floats) p.turn = [(p.turn?.[0] ?? 0) + 0.12, p.turn?.[1] ?? 0, -0.14];
    }
    if (injured(r, 'arm')) {
      // It shakes, and keeps sinking.
      const shake = 0.02 * Math.sin(t * 47) * (Math.sin(t * 5.3) > 0 ? 1 : 0.2);
      for (const h of p.hands) h.at.add(V(shake, -0.05 + shake, 0));
      p.chest = [(p.chest?.[0] ?? 0) + 0.08, p.chest?.[1] ?? 0, (p.chest?.[2] ?? 0) - 0.1];
    }
    if (injured(r, 'legs') && alive(r)) {
      // Every other step gives way under it.
      const gives = Math.max(0, Math.sin(this.phase * 2 * Math.PI)) * this.go;
      const down = 0.03 + 0.11 * gives;
      p.hips.y -= down;
      for (const h of p.hands) h.at.y -= down;
      p.turn = [
        (p.turn?.[0] ?? 0) + 0.06,
        p.turn?.[1] ?? 0,
        (p.turn?.[2] ?? 0) - 0.06 - 0.14 * gives,
      ];
    }
    const who = made(kind);
    if (who) hold(body, who, p, this.near);
    else body.pose(p);
    group.position.set(r.pos[0], floorAt(r.pos) + r.up, r.pos[1]);
    group.rotation.set(0, r.yaw, 0, 'YXZ');
  }

  /** Down it goes, turning about the middle of its body, and lies along the slope it falls on. */
  private lie(r: Robot, turn: P3) {
    const { group, body } = this;
    const p = this.pose as TowerPose;
    body.pose(p);
    const at = bodyAt(r);
    const f = ahead(r.yaw);
    const slope = Math.atan2(
      floorAt([at[0] + f[0], at[2] + f[1]]) - floorAt([at[0] - f[0], at[2] - f[1]]),
      2,
    );
    const down = Math.min(1, falling(r) / (r.fall?.time ?? 0.6)) ** 2;
    group.rotation.set(turn[0] - slope * down, r.yaw + turn[1], turn[2], 'YXZ');
    group.position
      .copy(p.hips)
      .multiplyScalar(-TALL[r.kind])
      .applyQuaternion(group.quaternion)
      .add(V(...at));
  }

  /** What has come off goes its own way. */
  private fly(r: Robot, dt: number) {
    const { body, group, kind } = this;
    this.struck.length = this.stumps.length = this.crackles.length = 0;
    const k = TALL[kind];
    for (const part of ['head', 'arm', 'legs'] as const) {
      if (alive(r) && part !== 'head' && injured(r, part)) {
        const at = this.wires(part);
        if (at) this.crackles.push(at);
      }
      const off = broken(r, part) ? comesOff(kind, part) : null;
      if (!off) continue;
      let limb = this.limbs.get(part);
      if (!limb) {
        const [s, c] = [Math.sin(r.blow), Math.cos(r.blow)];
        const side = (Math.random() - 0.5) * 2.4 + (part === 'arm' ? 1.4 : 0);
        const fast = part === 'head' ? 3.6 : 2.6;
        const vel = V(
          s * fast + c * side,
          part === 'head' ? 4.6 : part === 'arm' ? 3.6 : 1.8,
          c * fast - s * side,
        );
        const spin = V(c, 0, -s)
          .multiplyScalar(part === 'head' ? 11 : 8)
          .add(V(0, (Math.random() - 0.5) * 12, 0));
        limb = new Limb(
          off.bones.map((i) => body.bones[i]),
          group,
          V(...off.mid),
          vel,
          spin,
          (part === 'head' ? 0.15 : 0.09) * k,
        );
        this.limbs.set(part, limb);
      }
      if (limb.update(dt, floorAt)) this.struck.push(limb.loose.at.clone());
      if (limb.age > 5 && !alive(r)) continue;
      const at = this.wires(part);
      if (!at) continue;
      this.crackles.push(at);
      if (limb.age > 5) continue;
      this.stumps.push(at.clone());
      if (!limb.loose.still) this.stumps.push(limb.loose.at.clone());
    }
  }

  /** Where a part's wires hang out. */
  private wires(part: Part): THREE.Vector3 | null {
    const stump = STUMPS[part]?.(this.kind);
    if (!stump) return null;
    const bone = this.body.bones[stump[0]];
    return V(0, -stump[1], 0)
      .applyQuaternion(bone.quaternion)
      .add(bone.position)
      .applyMatrix4(this.group.matrix);
  }

  dispose() {
    this.body.dispose();
  }
}
