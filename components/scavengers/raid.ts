/**
 * The Scavengers who fight (docs/specs/drive-scavengers.md, "How they fight"): bodies of the cast with
 * something to hit with in their fists, and what they do with it. The weapon sits in the hand and goes
 * where the arm goes, so every pose here is only two arms, a back and a head.
 */

import * as THREE from 'three';
import { wound } from '@/components/canyon/cloth';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { buildRebel } from '@/components/mothership/rebels';
import { ease } from '@/components/mothership/tailor';
import { hang, type Site } from '@/components/robots/kit';
import type { Gesture } from '@/lib/art/toll-talk';
import { kilt, type Moves, type Stance, shut, stolenArm } from './body';
import { type CalmHead, CHROME, calmHead, RUST } from './calm-heads';
import { all, COAL, own, SACK, scavenger, treadsRags } from './cast';
import { dusty, rusty } from './rust';
import { cannon, WEAPONS, type Weapon } from './scrap';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** An arm: its shoulder forward (under 0) and out, its elbow (under 0 bends), all in radians. */
type Arm = [fore: number, out: number, elbow: number];
export interface Bearing {
  right: Arm;
  left: Arm;
  /** The back forward, and round to the left. */
  bow: number;
  turn: number;
  /** The head down, and round to the left. */
  nod: number;
  look: number;
}
type Bit = Partial<Bearing>;

const READY: Bearing = {
  right: [-0.55, 0.42, -1.35],
  left: [-0.4, 0.46, -0.95],
  bow: 0,
  turn: 0,
  nod: 0,
  look: 0,
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const blend = (a: Bearing, b: Bearing, k: number): Bearing => {
  const arm = (p: Arm, q: Arm) => p.map((v, i) => mix(v, q[i], k)) as Arm;
  return {
    right: arm(a.right, b.right),
    left: arm(a.left, b.left),
    bow: mix(a.bow, b.bow, k),
    turn: mix(a.turn, b.turn, k),
    nod: mix(a.nod, b.nod, k),
    look: mix(a.look, b.look, k),
  };
};
/** Through poses, each at its moment. */
export function through(line: [number, Bit][], u: number): Bearing {
  const full = line.map(([at, p]) => [at, { ...READY, ...p }] as const);
  let i = 0;
  while (i < full.length - 2 && u > full[i + 1][0]) i++;
  const [[a, p], [b, q]] = [full[i], full[Math.min(i + 1, full.length - 1)]];
  return blend(p, q, b > a ? ease(u, a, b) : 1);
}

/** A blow from the side, and one from above; it lands at 0.6. */
const SIDE: [number, Bit][] = [
  [0, {}],
  [0.38, { right: [-1.5, 1.7, -0.9], left: [-0.9, 0.2, -1.2], bow: -0.1, turn: -0.85 }],
  [0.52, { right: [-1.5, 1.5, -0.6], left: [-0.7, 0.4, -1.1], bow: 0, turn: -0.75 }],
  [0.64, { right: [-1.4, -0.35, -0.1], left: [0.3, 0.7, -0.7], bow: 0.32, turn: 0.75 }],
  [0.76, { right: [-1.1, -0.75, -0.25], left: [0.4, 0.8, -0.7], bow: 0.35, turn: 0.95 }],
  [1, {}],
];
const OVER: [number, Bit][] = [
  [0, {}],
  [0.4, { right: [-2.95, 0.3, -1.15], left: [-2.4, 0.1, -1.3], bow: -0.32, nod: 0.1 }],
  [0.54, { right: [-3, 0.25, -1.2], left: [-2.4, 0.1, -1.3], bow: -0.34, nod: 0.1 }],
  [0.65, { right: [-0.95, 0, -0.1], left: [-0.8, 0, -0.3], bow: 0.7, nod: -0.4 }],
  [0.78, { right: [-0.7, 0, -0.1], left: [-0.6, 0, -0.3], bow: 0.75, nod: -0.4 }],
  [1, {}],
];

/** What his body does with a line, `t` seconds into it. */
export type RaiderGesture = Gesture | 'blinded' | 'spent';
export function gesture(kind: RaiderGesture, t: number): Bearing {
  const wave = Math.sin(t * 2.2);
  const g = (p: Bit): Bearing => ({ ...READY, ...p });
  const down: Arm = [-0.1, 0.25, -0.25];
  switch (kind) {
    case 'aim-at-head':
      return g({ left: [-1.52, 0.06, -0.06], right: down, turn: 0.1, nod: 0.22, bow: 0.05 });
    case 'lift-tire':
      return g({ left: [-1.15, 0.12, -1.55 + 0.08 * wave], right: down, nod: 0.12, bow: 0.05 });
    case 'hand-on-chest':
      return g({
        left: [-0.95, -0.35, -1.75],
        right: down,
        look: 0.35 * ease(t, 1.2, 1.8),
        nod: 0.1,
      });
    case 'count-tires': {
      const i = Math.min(3, Math.floor(t / 0.65));
      return g({ left: [-1.3 - 0.12 * i, 0.12 - 0.22 * i, -1.9], right: down, nod: 0.32 });
    }
    case 'look-up':
      return g({ left: [-2.5, 0.35, -0.35], right: down, nod: -0.5, bow: -0.16 });
    case 'walk-round':
      return g({
        left: [-0.9, 0.5, -1.25 + 0.2 * wave],
        right: [-0.4, 0.3, -2.3],
        look: 0.3 * wave,
      });
    case 'palm':
      return g({ left: [-1.15 + 0.03 * Math.sin(t * 31), 0.1, -1.15], right: down, nod: 0.42 });
    case 'catch-coin':
      return through(
        [
          [0, { left: [-2.7, 0.2, -0.2] }],
          [0.7, { left: [-2.8, 0.1, -0.1] }],
          [1.2, { left: [-1.25, -0.1, -1.9], nod: 0.3 }],
        ],
        t,
      );
    case 'take-gun':
      return through(
        [
          [0, { left: [-1.4, 0, -0.2], right: down, bow: 0.2 }],
          [1, { left: [-1.4, 0, -0.2], right: down, bow: 0.2 }],
          [1.8, { left: [-1.1, 0.25, -1.7], right: down, nod: 0.25 }],
        ],
        t,
      );
    case 'laugh': {
      const ha = Math.abs(Math.sin(t * 9)) * Math.exp(-t * 0.35);
      return g({
        left: [-0.8, 0.1, -1.7],
        right: down,
        bow: -0.24 + 0.12 * ha,
        nod: -0.32 + 0.1 * ha,
      });
    }
    case 'hum':
      return g({
        left: [-0.75, 0.35, -1.5 + 0.18 * wave],
        right: down,
        nod: 0.12,
        look: 0.2 * wave,
      });
    case 'point-hammer':
      return g({ right: [-1.45, 0.55, -0.12], left: down, look: -0.45, turn: -0.15 });
    case 'lean-in':
      return g({ left: [-1.05, 0.1, -1.7], right: down, bow: 0.36, nod: -0.2 });
    case 'open-hand':
      return g({ left: [-0.95, 0.5, -0.9], right: [-0.3, 0.6, -0.5], nod: 0.15 });
    case 'measure':
      return g({ left: [-1.45, 0.25, -0.35], right: down, look: 0.12 * wave, bow: 0.1 });
    case 'look-back':
      return g({ left: [-0.35, 1.35, -0.3], right: down, look: 0.95, turn: 0.4 });
    case 'nod':
      return g({ left: down, right: down, nod: 0.12 + 0.26 * Math.max(0, Math.sin(t * 3.4)) });
    case 'look-round':
      return g({ left: down, right: down, look: 0.8 * Math.sin(t * 1.3) });
    case 'hammer-up':
      return g({ right: [-2.2, 0.35, -1.7], left: [-0.7, 0.3, -1.4], bow: -0.08, nod: 0.12 });
    case 'point-at-small':
      return g({ left: [-0.6, 0.9, -0.5], right: down, look: 0.5, nod: 0.25, bow: 0.14 });
    case 'grab':
      return HOLDS;
    case 'blinded': {
      // Both fists at his eyes, and he does not know where to go.
      const rub = 0.12 * Math.sin(t * 13);
      return g({
        left: [-1.75, -0.35, -2.15 + rub],
        right: [-1.6, -0.3, -2.2 - rub],
        bow: 0.24 + 0.12 * Math.sin(t * 2.7),
        nod: 0.3,
        look: 0.4 * Math.sin(t * 3.1),
      });
    }
    case 'spent':
      return g({ left: [-0.15, 0.5, -0.3], right: [-0.1, 0.6, -0.2], bow: 0.3, nod: 0.12 });
    default:
      return g({ left: down, right: down });
  }
}
/** Two of them have you by the arms. */
export const HOLDS: Bearing = {
  right: [-0.95, 0.12, -0.35],
  left: [-1.05, -0.05, -0.45],
  bow: 0.42,
  turn: 0,
  nod: 0.1,
  look: 0,
};

/** What he does now. */
export interface Doing {
  /** How far he is into a blow, 0 to 1. */
  blow?: number | null;
  /** His gun is up. */
  aims?: boolean;
  gesture?: { kind: RaiderGesture; t: number } | null;
  /** In the air, his weapon over his head. */
  leaps?: boolean;
  /** Thrown over by a hit: forward (+) or back, and to his right (+) or left. */
  reel?: readonly [number, number];
}

interface Mood {
  want: Bearing;
  quick: number;
  now: Bearing;
  t: number;
  reel: readonly [number, number];
}

/** The pose laid over the stance. The blows are already smooth; everything else is eased into. */
function posed(b: Fitted, mood: Mood): Moves {
  return (t, w) => {
    const dt = Math.max(0, Math.min(0.1, t - mood.t));
    mood.t = t;
    mood.now = blend(mood.now, mood.want, 1 - Math.exp(-mood.quick * dt));
    const { now } = mood;
    ([1, 0] as const).forEach((i) => {
      const [fore, out, elbow] = i ? now.right : now.left;
      const { group, low } = b.arms[i];
      const swing = 0.05 * Math.sin(t * 2.3 + i * 2) + 0.35 * w * group.rotation.x;
      group.rotation.set(fore + swing, 0, (i ? -1 : 1) * out);
      low.rotation.x = elbow;
    });
    b.chest.rotation.x += now.bow;
    b.chest.rotation.y += now.turn;
    b.head.rotation.x += now.nod - now.bow * 0.7;
    b.head.rotation.y += now.look - now.turn * 0.7;
    const [over, aside] = mood.reel;
    b.chest.rotation.x += 0.6 * over;
    b.chest.rotation.z += 0.5 * aside;
    b.head.rotation.x += 0.45 * over;
  };
}

/** A weapon in the fist: held out before him it stands up, its edge away from him. */
function carry(b: Fitted, i: 0 | 1, kind: Weapon, grip: number) {
  const g = new THREE.Group();
  g.userData.part = 'weapon';
  WEAPONS[kind]({ ...b.site, g } as Site, g);
  const at = hang(shut(b, i), V(0, 0.032, 0));
  at.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(V(0, -1, 0), V(1, 0, 0), V(0, 0, 1)),
  );
  g.position.z = -grip;
  at.add(g);
}
/** A gun in the fist points where the arm points. */
function armed(b: Fitted, i: 0 | 1, size: number): THREE.Object3D {
  const g = new THREE.Group();
  g.userData.part = 'gun';
  g.rotation.x = Math.PI / 2;
  g.scale.setScalar(size);
  hang(shut(b, i), V(0, 0.032, 0)).add(g);
  return hang(g, cannon({ ...b.site, g } as Site, g));
}

export type RaiderLook = 'bat' | 'wrench' | 'saw' | 'magpie' | 'gunner' | 'treads' | 'warlord';
export const RAIDER_LOOKS: RaiderLook[] = [
  'bat',
  'wrench',
  'saw',
  'magpie',
  'gunner',
  'treads',
  'warlord',
];

interface Spec {
  own: NonNullable<RobotChoice['own']>;
  how: Stance;
  wears(b: Fitted): Moves;
  hold: [Weapon, grip: number] | null;
  /** His gun: which hand, and how big. */
  gun?: [0 | 1, number];
  arm: string;
  more: RobotChoice;
  blow: [number, Bit][];
}

const rags =
  (cloth: typeof SACK, sash: typeof SACK, seed: number) =>
  (b: Fitted): Moves => {
    const skirt = kilt(b, cloth, 0.46);
    wound(b.hips, b.mats, [[0.06, 0.196, 0.036, 0.008]], sash, seed);
    return skirt;
  };

/** A plain face on a body of rust, or of dusty chrome. */
const plain = (head: CalmHead, tone: typeof RUST): Spec['own'] => ({
  tone,
  head: (env, fine) => calmHead(head, tone, env, fine),
});

const SPECS: Record<RaiderLook, Spec> = {
  bat: {
    own: plain('still', RUST),
    how: { crouch: 0.3, hunch: 0.26, wide: 0.13, tilt: 0.1, late: 0.4 },
    wears: rags(COAL, SACK, 5),
    hold: ['bat', 0.12],
    arm: '#9c9186',
    more: { torso: 'twin', cut: 'boots', cloth: 'dark' },
    blow: SIDE,
  },
  wrench: {
    own: plain('slit', CHROME),
    how: { crouch: 0.26, hunch: 0.22, wide: 0.15, tilt: -0.12, late: 6.1 },
    wears: rags(SACK, COAL, 6),
    hold: ['wrench', 0.14],
    arm: '#6e4630',
    more: { torso: 'drum', cut: 'straight', cloth: 'dark' },
    blow: OVER,
  },
  saw: {
    own: plain('ridge', RUST),
    how: { crouch: 0.3, hunch: 0.24, wide: 0.14, tilt: 0.08, late: 1.3 },
    wears: rags(COAL, SACK, 21),
    hold: ['saw', 0.24],
    arm: '#9c9186',
    more: { torso: 'coin', cut: 'boots', cloth: 'dark' },
    blow: SIDE,
  },
  magpie: {
    own: plain('seam', CHROME),
    how: { crouch: 0.24, hunch: 0.26, wide: 0.13, tilt: 0.16, late: 12.6 },
    wears: rags(SACK, COAL, 11),
    hold: ['bat', 0.12],
    arm: '#6e4630',
    more: { torso: 'pebble', cut: 'straight', cloth: 'dark' },
    blow: OVER,
  },
  gunner: {
    own: plain('one', RUST),
    how: { crouch: 0.18, hunch: 0.14, wide: 0.15, tilt: 0.06, late: 10.1 },
    wears: rags(COAL, SACK, 24),
    hold: null,
    gun: [1, 1.15],
    arm: '#9c9186',
    more: { torso: 'pebble', cut: 'straight', cloth: 'dark' },
    blow: SIDE,
  },
  treads: {
    own: own('treads'),
    how: { crouch: 0.18, hunch: 0.18, wide: 0.17, tilt: 0, late: 3.7 },
    wears: treadsRags,
    hold: ['maul', 0.3],
    gun: [0, 1.5],
    arm: '#9c9186',
    more: { torso: 'motor', cut: 'boots', cloth: 'sand' },
    blow: OVER,
  },
  // The chief of those in the station: the rim of a cog behind his head, and a jacket that is not his.
  warlord: {
    own: plain('cog', CHROME),
    how: { crouch: 0.2, hunch: 0.18, wide: 0.17, tilt: -0.06, late: 5.3 },
    wears: (b) => {
      b.root.scale.multiplyScalar(1.24);
      return kilt(b, COAL, 0.4);
    },
    hold: ['saw', 0.24],
    arm: '#6e4630',
    more: { biker: { kind: 'road', sign: true, rolled: true }, cut: 'biker', cloth: 'leather' },
    blow: SIDE,
  },
};

export interface RaiderBody {
  readonly group: THREE.Group;
  readonly look: RaiderLook;
  /** `walk` 0 stands, 1 runs. */
  update(t: number, walk: number, doing?: Doing): void;
  /** His gun is seen, or put away. */
  gun(on: boolean): void;
  /** His gun flies out of his hand, into `world`; null gives it back. */
  loose(world: THREE.Object3D | null): THREE.Object3D | null;
  /** The middle of his head, and the end of his gun, in the world. */
  head(): THREE.Vector3;
  muzzle(): THREE.Vector3 | null;
  dispose(): void;
}

export function buildRaider(look: RaiderLook, env: THREE.Texture | null, fine = true): RaiderBody {
  const s = SPECS[look];
  const mood: Mood = { want: READY, quick: 12, now: READY, t: 0, reel: [0, 0] };
  let body: Fitted | null = null;
  let tip: THREE.Object3D | null = null;
  const part = scavenger(
    s.own,
    s.how,
    (b) => {
      body = b;
      const cloth = s.wears(b);
      if (s.hold) carry(b, 1, ...s.hold);
      if (s.gun) tip = armed(b, ...s.gun);
      if (s.gun?.[0] !== 0 && s.hold) shut(b, 0);
      if (!s.more.biker) stolenArm(b, 0, s.arm);
      return all(cloth, posed(b, mood));
    },
    s.more,
  );
  const man = buildRebel(part.kind, env, part.choice, fine);
  (s.own.tone === CHROME ? dusty : rusty)(man.group);
  const b = body as Fitted | null;
  if (!b) throw new Error('A raider without a body');
  const at = (o: THREE.Object3D, up = 0) => {
    o.updateWorldMatrix(true, false);
    return o.localToWorld(V(0, up, 0));
  };
  const guns = tip as THREE.Object3D | null;
  // Whoever needs both hands has put down what he hits with.
  const sticks: THREE.Object3D[] = [];
  man.group.traverse((o) => {
    if (o.userData.part === 'weapon') sticks.push(o);
  });
  // Where his gun belongs.
  const held = guns?.parent;
  const fist = held?.parent ? { on: held.parent, at: held.clone(false) } : null;
  return {
    group: man.group,
    look,
    update(
      t,
      walk,
      { blow = null, aims = false, gesture: says = null, leaps = false, reel = [0, 0] } = {},
    ) {
      mood.reel = [reel[0], reel[1]];
      mood.quick = blow === null ? 11 : 40;
      const both = says?.kind === 'grab' || (says?.kind === 'blinded' && s.gun?.[0] !== 0);
      for (const o of sticks) o.visible = !both;
      if (blow !== null) mood.want = through(s.blow, blow);
      else if (leaps) mood.want = { ...READY, ...OVER[2][1] };
      else if (aims) {
        const [arm, other]: [Arm, Arm] = [
          [-Math.PI / 2 - b.chest.rotation.x, 0, 0],
          [-0.2, 0.3, -0.4],
        ];
        const right = s.gun?.[0] !== 0;
        mood.want = { ...READY, right: right ? arm : other, left: right ? other : arm };
      } else mood.want = says ? gesture(says.kind, says.t) : READY;
      man.update(t, walk);
    },
    gun(on) {
      if (guns?.parent) guns.parent.visible = on;
    },
    loose(world) {
      const gun = guns?.parent;
      if (!gun || !fist) return null;
      if (world) world.attach(gun);
      else {
        fist.on.add(gun);
        gun.position.copy(fist.at.position);
        gun.quaternion.copy(fist.at.quaternion);
        gun.scale.copy(fist.at.scale);
      }
      return gun;
    },
    head: () => at(b.head, 0.14),
    muzzle: () => guns && at(guns),
    dispose: man.dispose,
  };
}
