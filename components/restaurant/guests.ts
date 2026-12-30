/** Who eats in the mafia's restaurant, and how they sit (docs/specs/drive-mafia-restaurant.md). */

import * as THREE from 'three';
import type { P3 } from '@/components/dali/solids';
import { Kit, place, skin } from '@/components/lake/kit';
import { Bodyguard, type Guard } from '@/components/mafia/bodyguards';
import { type Diner, diner, handOf, TALL } from '@/components/mafia/family';
import { GUNMAN_HAND, madeMan, REACH } from '@/components/mafia/made-men';
import { later } from '@/components/space/slices';
import { HEAD, type TowerPose, type TowerRobot } from '@/components/tower/robots';
import { V } from '@/components/tower/smith';
import {
  away,
  BOOKS,
  COUNTER,
  HIS,
  LEDGER,
  noteAt,
  STANDING,
  TABLE_HIGH,
  TABLES,
  type Table,
} from '@/lib/art/mafia-restaurant';
import { cards, cigar, fork, POINT, pasta, pencil, plate } from './tableware';

export type Company = 'all' | 'few';
/** All in metres from the middle of his seat on the floor; he looks along +z, his left is +x. */
export interface Way {
  seat?: number | null;
  back?: number;
  lean?: number;
  twist?: number;
  tilt?: number;
  head?: P3;
  /** Left hand, right hand. */
  hands: [P3, P3];
  /** Where the fingers of a closed hand point. */
  grips?: [P3 | null, P3 | null];
  poles?: [P3, P3];
  feet?: [P3, P3];
}
type Prop = 'cigar' | 'fork' | 'cards' | 'plates';
interface Guest extends Way {
  who: Diner;
  at: [number, number];
  yaw: number;
  /** In his right hand. */
  has?: Prop;
  /** How it is turned, from upright. */
  turn?: P3;
  /** Not there on a phone. */
  spare?: boolean;
}

/** Him, sitting or standing so. */
export function posed(who: Diner, w: Way): TowerPose {
  const k = TALL[who];
  const boss = who === 'boss';
  const v = (p: P3) => V(...p).divideScalar(k);
  const seat = w.seat === undefined ? 0.47 : w.seat;
  const hips = seat === null ? (boss ? 0.87 : 0.985) : seat / k + (boss ? 0.16 : 0.13);
  const feet: [P3, P3] =
    w.feet ??
    (seat === null
      ? [
          [0.15, 0.05, 0.05],
          [-0.15, 0.05, -0.03],
        ]
      : [
          [0.17, 0.05, 0.4],
          [-0.18, 0.05, 0.3],
        ]);
  return {
    hips: V(0, hips, w.back ?? -0.03),
    turn: [seat === null ? 0 : -0.06, 0, w.tilt ?? 0],
    chest: [w.lean ?? 0.05, w.twist ?? 0, 0],
    head: w.head ?? [0.05, 0, 0],
    hands: w.hands.map((h, i) => {
      const g = w.grips?.[i];
      return {
        at: v(h),
        pole: V(...(w.poles?.[i] ?? [i ? -0.9 : 0.9, -0.75, -0.35])),
        ...(g && { grip: V(...g).normalize() }),
      };
    }),
    feet: feet.map((f, i) => ({ at: v(f), pole: V(i ? -0.22 : 0.22, 0.15, 1) })),
  };
}

/** At a chair of a table. */
const at = (t: Table, a: number): Pick<Guest, 'at' | 'yaw'> => ({
  at: [t.x + Math.sin(a) * away(t), t.z + Math.cos(a) * away(t)],
  yaw: a + Math.PI,
});
/** His left hand lies open on the cloth. */
const REST: P3 = [0.24, 0.835, 0.32];

/** His pencil, from its point up; and the way his fingers go round it. */
const PENCIL = V(-0.3, 0.85, -0.42).normalize();
const FINGERS = V(0.72, -0.28, 0.63).normalize();
/** How the bookkeeper sits at `t`: his pencil on the line he is at. */
function writing(t: number): Way & { point: P3 } {
  const n = noteAt(t);
  const on = n.off > 0 ? 0 : 1;
  const [from, to] = LEDGER.page;
  const point = V(
    from + (to - from) * n.along + on * 0.0022 * Math.sin(t * 17),
    TABLE_HIGH + 0.022 + 0.05 * n.off,
    LEDGER.ahead +
      LEDGER.first +
      (LEDGER.last - LEDGER.first) * n.line +
      on * 0.003 * Math.sin(t * 23),
  );
  const wrist = point
    .clone()
    .addScaledVector(PENCIL, POINT)
    .addScaledVector(FINGERS, -REACH * GUNMAN_HAND * TALL.bookkeeper);
  return {
    lean: 0.3 - 0.06 * n.up,
    twist: -0.08,
    head: [0.36 - 0.3 * n.up, -0.12 + 0.12 * (1 - n.along) - 0.5 * n.up, 0.05],
    hands: [[0.2, 0.835, 0.38], wrist.toArray() as P3],
    grips: [null, FINGERS.toArray() as P3],
    point: point.toArray() as P3,
  };
}

export const GUESTS: Guest[] = [
  // The Boss, his back to the wall; he does not eat before you do.
  {
    who: 'boss',
    ...at(HIS, Math.PI),
    seat: 0.49,
    lean: 0.06,
    head: [0.07, 0, 0],
    hands: [
      [0.36, 0.86, 0.46],
      [-0.38, 1.12, 0.45],
    ],
    grips: [null, [0.35, 0.75, 0.5]],
    has: 'cigar',
    turn: [0, Math.PI - 0.3, 0.3],
  },
  {
    who: 'jacket',
    ...at(HIS, HIS.chairs[1]),
    lean: 0.2,
    twist: 0.25,
    head: [0.06, 0.55, 0.05],
    hands: [
      [0.2, 0.84, 0.4],
      [-0.17, 0.85, 0.36],
    ],
    grips: [null, [0.5, -0.2, 0.8]],
  },
  // The bookkeeper: his hand and his eyes are moved by `write`.
  {
    who: 'bookkeeper',
    ...at(HIS, BOOKS),
    ...writing(0),
  },
  // Two who talk low.
  {
    who: 'jacket',
    ...at(TABLES[0], 0),
    lean: 0.42,
    tilt: 0.04,
    head: [-0.12, 0.1, 0.08],
    hands: [
      [0.22, 0.84, 0.36],
      [-0.16, 1.17, 0.37],
    ],
    grips: [null, [0.3, 0.9, 0.3]],
    poles: [
      [0.9, -0.7, 0],
      [-0.7, -1, 0.3],
    ],
  },
  {
    who: 'vest',
    ...at(TABLES[0], Math.PI),
    lean: 0.26,
    twist: -0.2,
    head: [0.12, 0.42, 0.1],
    hands: [
      [0.16, 0.85, 0.34],
      [-0.2, 0.86, 0.3],
    ],
    grips: [null, [0.6, 0, 0.8]],
  },
  // One who only eats.
  {
    who: 'elder',
    spare: true,
    ...at(TABLES[1], Math.PI),
    lean: 0.3,
    head: [0.28, 0, 0],
    hands: [REST, [-0.06, 1.04, 0.32]],
    grips: [null, [0.8, 0.1, 0.6]],
    has: 'fork',
    turn: [0.9, 0.2, 0],
  },
  // One who watches the street through the blinds.
  {
    who: 'vest',
    ...at(TABLES[2], Math.PI),
    lean: -0.06,
    back: -0.08,
    head: [0.02, -0.35, 0],
    hands: [
      [0.27, 0.84, 0.34],
      [-0.26, 1.18, 0.34],
    ],
    grips: [null, [0.4, 0.7, 0.55]],
    has: 'cigar',
    turn: [0, -1.1, 0.5],
  },
  // Three at cards.
  ...[
    { who: 'vest', head: [0.2, 0, 0], lean: 0.2 },
    { who: 'jacket', head: [0.12, 0.5, 0], lean: 0.05 },
    { who: 'vest', head: [0.16, -0.35, 0.06], lean: 0.28 },
  ].map(
    (g, i): Guest => ({
      ...(g as Pick<Guest, 'who' | 'head' | 'lean'>),
      ...at(TABLES[3], TABLES[3].chairs[i]),
      hands: [
        [0.24, 0.84, 0.33],
        [-0.14, 1.0, 0.36],
      ],
      grips: [null, [0.6, 0.2, 0.7]],
      has: 'cards',
      turn: [-0.35, Math.PI, 0],
      spare: i === 2,
    }),
  ),
  // The waiter comes out of the kitchen; the barman waits.
  {
    who: 'waiter',
    at: [2.35, -3.75],
    yaw: -2.05,
    seat: null,
    lean: 0.02,
    head: [0.06, 0.12, 0],
    hands: [
      [0.2, 1.02, 0.27],
      [-0.28, 1.2, 0.36],
    ],
    grips: [null, [0.2, 0.2, 1]],
    has: 'plates',
  },
  {
    who: 'vest',
    spare: true,
    at: [COUNTER.x + 0.52, 0.75],
    yaw: -Math.PI / 2 - 0.2,
    seat: null,
    lean: 0.16,
    head: [0.1, 0.25, 0],
    hands: [
      [0.32, 1.17, 0.32],
      [-0.3, 1.17, 0.34],
    ],
    grips: [null, [0.3, -0.2, 0.9]],
  },
];

/** The Boss's bodyguards: the big one where you come in, the other by the arch to the kitchen. */
export const WATCH: {
  who: Guard;
  at: [number, number];
  yaw: number;
  from: number;
  spare?: boolean;
}[] = [
  { who: 'broad', at: STANDING[3], yaw: -1.75, from: 7 },
  { who: 'agent', at: STANDING[1], yaw: -0.25, from: 1.5, spare: true },
];

function prop(has: Prop, k: Kit) {
  if (has === 'cigar') cigar(k, place(0.055, 0.035, 0.03, 0, 1.4));
  if (has === 'fork') fork(k, place(0, 0, -0.035));
  if (has === 'cards') cards(k, place(0, 0.05, 0));
  if (has === 'plates') {
    plate(k, place(0, 0.0, 0.1));
    pasta(k, place(0, 0.0, 0.1), 5);
  }
}

export class Family {
  readonly group = new THREE.Group();
  readonly seats: THREE.Object3D[] = [];
  private heads: { bone: THREE.Bone; at: THREE.Quaternion; nr: number }[] = [];

  private watch: Bodyguard[] = [];
  private books: { r: TowerRobot; pencil: THREE.Object3D } | null = null;
  private first = new Map<Diner, TowerRobot>();

  constructor(env: THREE.Texture | null, fine = 1, company: Company = 'all') {
    const who = GUESTS.filter((g) => company === 'all' || !g.spare);
    const wood = skin(env, fine > 0.6);
    who.forEach((g, nr) => {
      later(() => {
        const r = diner(g.who, env, fine, this.first.get(g.who));
        if (!this.first.has(g.who)) this.first.set(g.who, r);
        r.pose(posed(g.who, g));
        if (g.has) {
          const k = new Kit(fine > 0.6);
          prop(g.has, k);
          const o = new THREE.Mesh(k.done(), wood);
          const hand = handOf(r, 1);
          const reach = REACH * (g.who === 'boss' ? 1.5 : GUNMAN_HAND);
          o.position.copy(V(0, 0, reach).applyQuaternion(hand.quaternion).add(hand.position));
          o.rotation.set(...((g.turn ?? [0, 0, 0]) as P3), 'YXZ');
          o.scale.setScalar(1 / TALL[g.who]);
          o.castShadow = true;
          r.group.add(o);
        }
        if (g.who === 'bookkeeper') {
          const k = new Kit(fine > 0.6);
          pencil(k, place(0, 0, 0));
          const o = new THREE.Mesh(k.done(), wood);
          o.scale.setScalar(1 / TALL.bookkeeper);
          o.quaternion.setFromUnitVectors(V(0, 1, 0), PENCIL);
          r.group.add(o);
          this.books = { r, pencil: o };
          this.write(0);
        }
        this.seat(r, g.at, g.yaw, nr);
      });
    });
    // The one with the gun stands where the Boss can see him.
    later(() => {
      const r = madeMan('gunman', env, fine);
      r.group.scale.setScalar(1.04);
      this.seat(r, STANDING[2], 0.3, 20);
    });
    for (const w of WATCH.filter((g) => company === 'all' || !g.spare))
      later(() => {
        const g = new Bodyguard(w.who, env, fine, w.from);
        g.group.scale.setScalar(1.04);
        g.group.position.set(w.at[0], 0, w.at[1]);
        g.group.rotation.y = w.yaw;
        this.group.add(g.group);
        this.seats.push(g.group);
        this.watch.push(g);
      });
  }

  private seat(r: TowerRobot, [x, z]: [number, number], yaw: number, nr: number) {
    r.group.position.set(x, 0, z);
    r.group.rotation.y = yaw;
    this.group.add(r.group);
    this.seats.push(r.group);
    this.heads.push({ bone: r.bones[HEAD], at: r.bones[HEAD].quaternion.clone(), nr });
  }

  private write(t: number) {
    if (!this.books) return;
    const { r, pencil: p } = this.books;
    const w = writing(t);
    r.pose(posed('bookkeeper', w));
    p.position
      .set(...w.point)
      .addScaledVector(PENCIL, POINT)
      .divideScalar(TALL.bookkeeper);
  }

  /** They breathe; now and then one looks up. */
  update(t: number) {
    const turn = new THREE.Quaternion();
    const e = new THREE.Euler();
    this.write(t);
    for (const g of this.watch) g.update(t);
    for (const { bone, at, nr } of this.heads) {
      // The bookkeeper's eyes follow his pencil.
      if (bone === this.books?.r.bones[HEAD]) continue;
      const s = t + nr * 3.1;
      e.set(0.025 * Math.sin(s * 0.9), 0.14 * Math.sin(s * 0.23) * Math.sin(s * 0.09 + 1), 0);
      bone.quaternion.copy(at).multiply(turn.setFromEuler(e));
    }
  }
}
