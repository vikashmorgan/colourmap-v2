/**
 * The pirates (docs/specs/drive-pirates.md). Asked 2026-12-26: "badass space robot pirates", not
 * "Disney cartoon pirates"; "a big fur jacket for one of the pirates"; "lizard jackets … or like
 * crocodile kind of fabric"; and "yeah, all of them". Captain Hask in his great fur, Dray, the one
 * human, in red crocodile, and Tamber of the shipyard in a long lizard coat. The robot lizards of the
 * crew are in `lizards.ts`.
 *
 * Each stands with its feet at y 0, facing +z, in metres.
 */

import * as THREE from 'three';
import { buildHilt } from '@/components/blade/hands';
import { furMaterial, furOn } from '@/components/dali/fur';
import {
  body,
  carve,
  egg,
  letGo,
  melt,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  V,
} from '@/components/dali/solids';
import { bend } from '@/components/mothership/lantern-suit';
import type { PirateId } from '@/lib/art/pirates';
import type { BeltKind, PlateKind } from './armour';
import { drayHead } from './dray-head';
import { frame, hand, rest } from './frame';
import { buildHead, type HeadKind, IRON } from './heads';
import { type Arm, jacket, over, roomFor, type Scute, scutes } from './jacket';
import { hide } from './leather';
import { buildLizardPirate } from './lizards';
import { guides, type Mane, strands } from './mane';
import { C, join, mesh, type Paint, paints } from './paint';
import { rayRifle } from './rifle';

export interface PirateView {
  group: THREE.Group;
  kind: PirateId;
  /** `look`: how far round it would turn its head to see you (radians, + to its left). */
  update(t: number, look?: number): void;
  /** Draws only this share of its hair and fur, 0 to 1. */
  thin(share: number): void;
  dispose(): void;
}

/** A body in the pieces that move on their own. */
export interface Made {
  legs: THREE.Group;
  top: THREE.Group;
  head: THREE.Group;
  /** How far the head turns. */
  turn: number;
  /** Drawn from the first hair to the last, so fewer can be drawn. */
  hair: THREE.Mesh[];
  size: number;
  /** What else it does by itself. */
  live?: (dt: number) => void;
}

/** The middle of the head, over the floor. */
const HEAD = V(0, 1.795, 0.022);

function headAt(at: THREE.Vector3) {
  const g = new THREE.Group();
  g.position.copy(at);
  g.userData.moving = true;
  return g;
}

const strand = (p: Paint, geo: THREE.BufferGeometry, to: THREE.Group, rough?: number) => {
  const mat = furMaterial(p.env);
  if (rough) mat.roughness = rough;
  const m = mesh(geo, mat, to);
  m.userData.moving = true;
  return m;
};

/** How many hairs his coat has on a computer. */
export const COAT_HAIRS = 46000;

/** What he wears that can be changed for another. */
export const HASK: { head: HeadKind; chest: PlateKind; belt: BeltKind } = {
  head: 'mask',
  chest: 'cuirass',
  belt: 'links',
};

/** Captain Hask: iron, under one great dark fur with pale ends, a red light blade held low. */
function hask(p: Paint): Made {
  const {
    legs,
    top: g,
    m,
    lines,
  } = frame(p, {
    plate: '#7d746c',
    under: '#3b3532',
    glow: '#ff3a14',
    feet: [
      [-0.21, 0.09, 0.12],
      [0.2, 0.09, -0.04],
    ],
    turn: [-0.3, 0.4],
    cloth: p.metal('#1a1614', 0.3, 0.55),
    boot: '#2a2422',
    trim: IRON.trim,
    ...HASK,
  });
  const sh = [V(-0.255, 1.5, -0.01), V(0.255, 1.5, -0.01)];
  const wr = [V(-0.47, 0.99, 0.14), V(0.5, 0.98, 0.05)];
  const el = [
    bend(sh[0], wr[0].clone(), 0.31, 0.29, V(-0.7, 0, -0.7)),
    bend(sh[1], wr[1].clone(), 0.31, 0.31, V(0.7, 0, -0.7)),
  ];
  const a = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];
  const parts: [Solid, number][] = [
    [egg([0, 1.36, -0.03], [0.29, 0.32, 0.21]), 0],
    [rod([-0.24, 1.545, -0.03], [0.24, 1.545, -0.03], 0.125), 0.1],
    // The long skirts, in deep folds.
    [
      (x, y, z) => {
        const u = smooth(1.35, 0.38, y);
        const an = Math.atan2(x, z);
        const r = 0.25 + 0.15 * u + 0.018 * u * Math.cos(an * 7 + 0.6);
        return Math.max(
          (Math.hypot(x, (z + 0.03) * 1.28) - r) * 0.78,
          0.36 + 0.03 * Math.cos(an * 3) - y,
          y - 1.4,
        );
      },
      0.08,
    ],
  ];
  for (let i = 0; i < 2; i++)
    parts.push(
      [rod(a(sh[i]), a(el[i]), 0.115, 0.108), 0.05],
      [rod(a(el[i]), a(wr[i].clone().lerp(el[i], 0.12)), 0.108, 0.1), 0.04],
    );
  // The collar, high behind his head and low at his throat.
  parts.push([
    (x, y, z) => {
      const an = Math.abs(Math.atan2(x, z + 0.02));
      const high = 1.665 + 0.07 * smooth(0.7, 2.6, an) - 0.2 * smooth(0.95, 0.25, an);
      return (
        Math.hypot(
          Math.hypot(x, (z + 0.02) * 1.08) - 0.185 - 0.03 * smooth(0.4, 1.6, an),
          y - high,
        ) - 0.082
      );
    },
    0.05,
  ]);
  const whole = body(parts);
  // It hangs wide open: the front, the room for his legs, his neck.
  const open: Solid = (x, y, z) =>
    Math.max(
      Math.abs(x) - 0.125 - 0.075 * smooth(1.25, 1.6, y) - 0.12 * smooth(1.05, 0.4, y),
      0.03 - z,
    );
  const inside: Solid = (x, y, z) => {
    const u = smooth(1.35, 0.38, y);
    return Math.max((Math.hypot(x, (z + 0.02) * 1.28) - (0.19 + 0.15 * u)) * 0.78, y - 1.1);
  };
  // His legs push it out where they stand forward, and stay out of it.
  const legRoom = (r: number): Solid => {
    const [l0, l1] = lines.map(([hip, knee, ankle]) => {
      const [up, low] = [rod(a(hip), a(knee), 0.105, 0.09), rod(a(knee), a(ankle), 0.095, 0.08)];
      return (x: number, y: number, z: number) => Math.min(up(x, y, z), low(x, y, z)) - r;
    });
    return (x, y, z) => Math.min(l0(x, y, z), l1(x, y, z));
  };
  const [round, room] = [legRoom(0.065), legRoom(0.02)];
  const neck = rod([0, 1.58, 0.03], [0, 2.1, 0.03], 0.105, 0.15);
  const coat: Solid = (x, y, z) =>
    carve(
      carve(
        carve(
          y > 0.95
            ? whole(x, y, z)
            : melt(whole(x, y, z), Math.max(round(x, y, z), 0.37 - y, y - 0.85), 0.09),
          -open(x, y, z),
          0.05,
        ),
        -inside(x, y, z),
        0.03,
      ),
      -Math.min(neck(x, y, z), y > 0.95 ? 1 : room(x, y, z)),
      0.03,
    );
  // On a phone the skin is already the colour of the fur over it.
  const skin = skinOf(coat, [-0.75, 0.28, -0.5], [0.75, 1.95, 0.5], p.cell(0.02, 1.5), () =>
    C(p.fine ? '#1a1210' : '#3a2a20'),
  );
  const [root, mid, tip, warm] = ['#0d0908', '#30231c', '#d8c8b2', '#5d3a22'].map(C);
  const collar = (q: THREE.Vector3) => q.y > 1.5 && Math.hypot(q.x, q.z + 0.02) < 0.33;
  const hair = furOn(
    skin,
    {
      count: COAT_HAIRS,
      long: (q, r) =>
        (collar(q) ? 0.125 : 0.07 + 0.045 * smooth(1.2, 0.4, q.y)) *
        (0.5 + 0.75 * r) *
        (Math.abs(q.x) < 0.24 && q.z < 0.12 && q.z > -0.1 && q.y < 1.05 ? 0.3 : 1),
      // Dark at the root, then brown, with pale frosted ends; darker down the spine.
      tint: (q, u, r) => {
        const spine = smooth(0.13, 0.03, Math.abs(q.x)) * (q.z < 0 ? 1 : 0) * (collar(q) ? 0 : 1);
        const patch =
          0.5 + 0.5 * Math.sin(q.x * 13 + Math.sin(q.y * 9) * 2) * Math.sin(q.y * 11 + q.z * 8);
        const c = root.clone().lerp(mid.clone().lerp(warm, 0.55 * patch), smooth(0.04, 0.5, u));
        return c.lerp(
          tip,
          smooth(0.5, 0.95, u) *
            (r > 0.3 ? 0.85 : 0.2) *
            (1 - 0.8 * spine) *
            (0.45 + 0.55 * (collar(q) ? 1 : patch)),
        );
      },
      lay: (_q, n) => V(n.x * 0.45, -1, n.z * 0.35),
      wide: 0.004,
      lift: 0.72,
      seed: 5,
    },
    p.fine,
  );
  mesh(skin, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), g);
  const fur = strand(p, hair, g);
  const down = V(-0.25, -0.86, 0.45).normalize();
  const at = V(-0.5, 0.93, 0.2);
  hand(g, m, -1, at, down, wr[0]);
  const hilt = buildHilt(m, false);
  hilt.position.copy(at);
  hilt.quaternion.setFromUnitVectors(V(0, 1, 0), down);
  hilt.scale.setScalar(1.1);
  g.add(hilt);
  const long = 0.98;
  const mid0 = at.clone().addScaledVector(down, 0.14 + long / 2);
  for (const [r, c, k, o] of [
    [0.013, '#ffe2cf', 1.6, 1],
    [0.024, '#ff3a14', 1.4, 0.5],
    [0.045, '#ff2a08', 1, 0.16],
  ] as const) {
    const light = new THREE.MeshBasicMaterial({
      color: C(c).multiplyScalar(k),
      toneMapped: false,
      transparent: o < 1,
      opacity: o,
      blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: o === 1,
    });
    const b = mesh(new THREE.CapsuleGeometry(r, long, 6, 16), light, g);
    b.position.copy(mid0);
    b.quaternion.copy(hilt.quaternion);
  }
  const lamp = new THREE.PointLight('#ff4a20', 1.6, 2.2);
  lamp.position.copy(mid0);
  g.add(lamp);
  rest(g, p, m.dark, -1, wr[1], el[1], V(-1, 0, 0.3));
  const head = headAt(HEAD.clone().add(V(0, 0.022, 0.012)));
  const f = buildHead(HASK.head, p, IRON);
  f.scale.setScalar(1.12);
  f.rotation.x = 0.06;
  head.add(f);
  return { legs, top: g, head, turn: 0.45, hair: [fur], size: 1.1 };
}

const armsTo = (
  S: THREE.Vector3[],
  W: THREE.Vector3[],
  l: [number, number],
  way: THREE.Vector3[],
) => S.map((s, i): Arm => [s, bend(s, W[i].clone(), l[0], l[1], way[i]), W[i]]);
const lining = (color: string) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide });

/** Dray: long hair, a short beard, red crocodile with horn on the shoulders, hands in his pockets. */
function dray(p: Paint): Made {
  const leather = new THREE.MeshPhysicalMaterial({
    color: '#17120f',
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    envMap: p.env,
  });
  const { legs, top: g } = frame(p, {
    plate: '#8a8078',
    under: '#1a1717',
    glow: '#ff2a1a',
    feet: [
      [-0.13, 0.09, 0.0],
      [0.19, 0.09, 0.1],
    ],
    turn: [-0.15, 0.5],
    cloth: leather,
    boot: '#241812',
    trim: '#b9aca0',
    belt: 'crossed',
    human: true,
  });
  const arms = armsTo(
    [V(-0.235, 1.505, -0.01), V(0.235, 1.505, -0.01)],
    [V(-0.2, 1.035, 0.1), V(0.2, 1.035, 0.1)],
    [0.3, 0.27],
    [V(-1, 0, -0.75), V(1, 0, -0.75)],
  );
  const on = jacket(
    g,
    p,
    {
      hem: 0.93,
      flare: 0,
      wide: [
        [0.232, 0.92],
        [0.222, 1.02],
        [0.218, 1.15],
        [0.24, 1.32],
        [0.252, 1.45],
        [0.235, 1.55],
        [0.165, 1.605],
        [0.13, 1.63],
      ],
      gap: (y) => 0.56 + 0.18 * smooth(1.2, 1.6, y) + 0.14 * smooth(1.05, 0.93, y),
      sleeve: 0.006,
      collar: 0.075,
    },
    {
      skin: hide('croc', p, '#3a0a0b', '#8a1c14', '#0c0304'),
      lining: lining('#120d0d'),
      trim: p.metal('#16090a', 0.1, 0.35),
    },
    arms,
  );
  const horn = new THREE.MeshPhysicalMaterial({
    color: '#2a0a0a',
    roughness: 0.3,
    clearcoat: 0.9,
    clearcoatRoughness: 0.2,
    envMap: p.env,
  });
  const at: Scute[] = [];
  for (const s of [-1, 1])
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 4; i++) {
        const u = i / 3;
        const n = V(s * (0.25 + 0.6 * u), 1, (r - 1) * 0.45).normalize();
        at.push({
          p: V(
            s * (0.17 + 0.11 * u),
            1.6 - 0.035 * u - 0.03 * u * u,
            -0.075 + r * 0.055,
          ).addScaledVector(n, 0.012),
          n,
          along: V(s, -0.4 * u, 0),
          k: 1.05 - 0.12 * Math.abs(r - 1),
        });
      }
  for (let i = 0; i < 11; i++)
    for (const s of [-1, 1])
      at.push({
        p: on(Math.PI + s * 0.16, 1.5 - i * 0.05, 0.004),
        n: V(s * 0.15, 0, -1).normalize(),
        along: V(0, 1, 0),
        k: 0.95,
      });
  scutes(g, horn, at);
  // The zips of the pockets his hands are in.
  for (const s of [-1, 1])
    mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          [0, 1, 2, 3].map((q) => on(s * (0.82 + q * 0.13), 0.985 + q * 0.035, 0.004)),
        ),
        20,
        0.005,
        6,
      ),
      p.metal('#b9aca0', 1, 0.25),
      g,
    );
  const head = headAt(HEAD);
  const tilt = new THREE.Euler(0.05, 0, 0.03);
  const f = drayHead(p);
  f.rotation.copy(tilt);
  head.add(f);
  const mane: Mane = {
    clumps: p.fine ? 460 : 240,
    strands: p.fine ? 18 : 5,
    bends: p.fine ? 13 : 7,
    long: 0.5,
    sweep: [0.2, 0.26, -0.8],
    wave: 0.07,
    wide: p.fine ? 0.0024 : 0.0044,
    part: 0.12,
    front: 0.38,
    seed: 7,
    tint: (u, r) =>
      C('#120a08')
        .lerp(C('#432819'), 0.75 * r)
        .lerp(C('#754628'), 0.5 * smooth(0.45, 1, u) * r),
  };
  const skull = egg([0, 0.02, -0.01], [0.079, 0.1, 0.101]);
  const neck = rod([0, 1.5, 0], [0, 1.72, 0.01], 0.07);
  const cloth = over(arms, 0.95);
  const lines = guides(mane, HEAD, (x, y, z) =>
    Math.min(skull(x - HEAD.x, y - HEAD.y, z - HEAD.z), cloth(x, y, z), neck(x, y, z)),
  );
  // The roots go with the tilt of his head, the ends stay where they fell.
  const lean = new THREE.Euler();
  for (const q of lines.flat()) {
    const k = smooth(1.5, 1.78, q.y);
    lean.set(tilt.x * k, 0, tilt.z * k);
    q.sub(HEAD).applyEuler(lean);
  }
  const hair = strand(p, strands(mane, lines, V(0, 0, 0)), head, 0.42);
  return { legs, top: g, head, turn: 0.12, hair: [hair], size: 1 };
}

/** Tamber, who runs the shipyard: brass, one round eye behind a welder's window, a long lizard coat. */
function tamber(p: Paint): Made {
  const {
    legs,
    top: g,
    m,
  } = frame(p, {
    plate: '#9a6a3a',
    under: '#3a2a1e',
    glow: '#ff8a2a',
    feet: [
      [-0.2, 0.09, 0.1],
      [0.15, 0.09, -0.04],
    ],
    turn: [-0.4, 0.25],
    cloth: p.metal('#1d1712', 0.2, 0.6),
    boot: '#33241a',
    trim: '#b98a52',
    chest: 'bands',
    belt: 'pouches',
  });
  const W = [V(-0.24, 1.36, 0.235), V(0.4, 0.97, 0.07)];
  const arms = armsTo(
    [V(-0.235, 1.505, -0.01), V(0.235, 1.505, -0.01)],
    W,
    [0.29, 0.27],
    [V(-0.8, -0.8, 0.1), V(0.6, 0, -0.8)],
  );
  jacket(
    g,
    p,
    {
      hem: 0.45,
      flare: 1,
      wide: [
        [0.36, 0.44],
        [0.32, 0.65],
        [0.262, 0.86],
        [0.218, 1.06],
        [0.222, 1.2],
        [0.243, 1.34],
        [0.252, 1.45],
        [0.235, 1.55],
        [0.165, 1.605],
        [0.13, 1.63],
      ],
      gap: (y) => 0.5 + 0.16 * smooth(1.2, 1.6, y) + 0.36 * smooth(1.0, 0.45, y),
      sleeve: 0.012,
      collar: 0.115,
    },
    {
      skin: hide('lizard', p, '#1f1d0e', '#94622a', '#0a0804'),
      lining: lining('#3a1410'),
      trim: p.metal('#2a1a0e', 0.1, 0.5),
    },
    arms,
    roomFor([legs]),
  );
  // The rifle lies back over the shoulder.
  const at = V(-0.235, 1.43, 0.275);
  const dir = V(-0.12, 0.42, -0.9).normalize();
  hand(g, m, -1, at, dir, W[0]);
  const gun = rayRifle(p);
  gun.position.copy(at);
  gun.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  g.add(gun);
  rest(g, p, m.dark, -1, W[1], arms[1][1], V(-1, 0, 0.3));
  const head = headAt(HEAD.clone().add(V(0, 0.012, 0.004)));
  const f = buildHead('visor', p);
  f.scale.setScalar(1.08);
  f.rotation.set(0.02, 0, -0.05);
  head.add(f);
  return { legs, top: g, head, turn: 0.6, hair: [], size: 1.03 };
}

const MAKE: Record<PirateId, (p: Paint) => Made> = {
  hask,
  dray,
  tamber,
  skarn: (p) => buildLizardPirate(p, 'skarn'),
  vesk: (p) => buildLizardPirate(p, 'vesk'),
  grit: (p) => buildLizardPirate(p, 'grit'),
};

export function buildPirate(kind: PirateId, env: THREE.Texture | null, fine = true): PirateView {
  const { legs, top, head, turn, hair, size, live } = MAKE[kind](paints(env, fine));
  const group = new THREE.Group();
  group.userData.pirate = kind;
  group.scale.setScalar(size);
  top.add(head);
  join(legs);
  join(top);
  join(head);
  group.add(legs, top);
  const all = hair.map((h) => (h.geometry.index?.count ?? 0) / 3);
  // Nobody breathes in step with the next one.
  const own = kind.charCodeAt(0) * 1.7 + kind.length;
  let was = 0;
  let faced = 0;
  return {
    group,
    kind,
    update(t, look = 0) {
      const dt = Math.min(0.1, Math.max(0, t - was));
      was = t;
      const breath = Math.sin(t * 1.5 + own);
      top.scale.y = 1 + 0.0035 * breath;
      top.rotation.set(
        0.004 * breath,
        0.012 * Math.sin(t * 0.37 + own),
        0.006 * Math.sin(t * 0.53 + own),
      );
      const want = THREE.MathUtils.clamp(look, -turn, turn) + 0.05 * Math.sin(t * 0.43 + own);
      faced += (want - faced) * (1 - Math.exp(-3 * dt));
      head.rotation.y = faced;
      live?.(dt);
    },
    thin(share) {
      hair.forEach((h, i) => {
        h.geometry.setDrawRange(0, 3 * Math.round(share * all[i]));
      });
    },
    dispose: () => letGo(group),
  };
}
