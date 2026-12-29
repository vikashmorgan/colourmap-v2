/**
 * Arms and legs of the small robots (docs/specs/drive-small-robots.md). A bone starts at its joint, at
 * 0, 0, 0, and runs along +z; +y is the side it bends to. A hand lies flat with its fingers along +z,
 * its palm down; so does a foot.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bead, hang, pipe, ring, type Site, turned } from '@/components/robots/kit';
import { BONES } from '@/lib/art/small-gaits';
import type { SmallBuild } from '@/lib/art/small-robots';
import { coil, screw, skin, TURN, tin, V } from './shapes';

type Bone = (s: Site, long: number, side: number) => void;

/** The joint at the start of a bone: a ball, or a bolt through it from side to side. */
function knuckle(s: Site, r: number, bolted = false) {
  const { p, t, g } = s;
  if (!bolted) {
    bead(s, g, r, V(0, 0, 0), p.worn(t.dark));
    return;
  }
  const o = hang(g, V(-r * 1.1, 0, 0), V(1, 0, 0));
  bar(s, o, r, 0, r * 2.2, p.worn(t.dark), 24);
  for (const k of [-1, 1]) screw(s, g, V(k * r * 1.1, 0, 0), r * 0.66, V(k, 0, 0), k);
}

const rod: Bone = (s, L) => {
  const { p, t, g } = s;
  knuckle(s, 0.0165);
  turned(
    s,
    g,
    [
      [0.013, 0.01],
      [0.0095, 0.03],
      [0.0078, L * 0.5],
      [0.0095, L - 0.03],
      [0.012, L - 0.012],
    ],
    p.worn(t.trim),
    18,
  );
  ring(s, g, 0.0105, 0.003, L * 0.32, p.worn(t.dark));
};
const spring: Bone = (s, L) => {
  const { p, t, g } = s;
  knuckle(s, 0.0165);
  bar(s, g, 0.006, 0.008, L - 0.008, p.worn(t.dark), 12);
  coil(s, hang(g, V(0, 0, 0.022)), 0.0135, 0.0036, L - 0.044, 8, p.worn('#a29a90'));
  for (const z of [0.018, L - 0.022]) bar(s, g, 0.0165, z - 0.004, z + 0.004, p.worn(t.trim), 20);
};
/** Two plates bolted to each other, painted. */
const plated: Bone = (s, L) => {
  const { p, t, g } = s;
  knuckle(s, 0.0175, true);
  tin(s, g, V(0, 0, L / 2), [0.036, 0.04, L - 0.05], 0.008, p.worn(t.plate, true), 0.004);
  bar(s, g, 0.011, 0.01, L - 0.01, p.worn(t.dark), 14);
  for (const k of [-1, 1])
    for (const z of [0.34, 0.66]) bead(s, g, 0.0046, V(k * 0.0185, 0, L * z), p.worn(t.trim));
};

/** A forearm that ends in a torch's flared head, with the hand coming out of it. */
const cuff: Bone = (s, L) => {
  const { p, t, g } = s;
  knuckle(s, 0.0175);
  turned(
    s,
    g,
    [
      [0.012, 0.008],
      [0.02, 0.026],
      [0.0225, 0.05],
      [0.026, L * 0.42],
      [0.043, L * 0.74],
      [0.0455, L * 0.78],
      [0.0455, L * 0.9],
      [0.04, L * 0.91],
      [0.036, L * 0.86],
      [0, L * 0.84],
    ],
    p.worn(t.plate, true),
    40,
  );
  ring(s, g, 0.0455, 0.0036, L * 0.8, p.worn(t.trim));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TURN;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    pipe(
      s,
      g,
      [V(x * 0.0262, y * 0.0262, L * 0.42), V(x * 0.042, y * 0.042, L * 0.73)],
      0.0022,
      p.worn(t.dark),
    );
  }
  bar(s, g, 0.012, L * 0.8, L - 0.006, p.worn(t.dark), 14);
};
/** A riveted drum of a forearm. */
const drum: Bone = (s, L) => {
  const { p, t, g } = s;
  knuckle(s, 0.0185, true);
  turned(
    s,
    g,
    [
      [0.013, 0.012],
      [0.0315, 0.026],
      [0.036, 0.034],
      [0.036, L - 0.04],
      [0.032, L - 0.032],
      [0.02, L - 0.03],
      [0.014, L - 0.008],
    ],
    p.worn(t.plate, true),
    40,
  );
  for (const z of [0.046, L - 0.052])
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TURN + z * 9;
      bead(s, g, 0.0043, V(Math.cos(a) * 0.036, Math.sin(a) * 0.036, z), p.worn(t.trim));
    }
};
/** A forearm of thin rods with a stitched leather cuff at the wrist. */
const laced: Bone = (s, L) => {
  const { p, t, g } = s;
  knuckle(s, 0.0175, true);
  for (const x of [-1, 1])
    pipe(
      s,
      g,
      [V(x * 0.009, 0, 0.012), V(x * 0.011, 0, L * 0.5), V(x * 0.008, 0, L - 0.012)],
      0.0058,
      p.worn(t.second, true),
    );
  const cloth = p.pad('#a98c62');
  turned(
    s,
    g,
    [
      [0.012, L * 0.54],
      [0.0245, L * 0.55],
      [0.0285, L * 0.7],
      [0.031, L * 0.88],
      [0.024, L * 0.9],
    ],
    cloth,
    32,
  );
  for (const z of [0.57, 0.87]) {
    ring(s, g, z < 0.6 ? 0.0262 : 0.0315, 0.0034, L * z, p.worn(t.plate, true));
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TURN;
      const r = z < 0.6 ? 0.0278 : 0.0322;
      const k = z < 0.6 ? 0.05 : -0.05;
      pipe(
        s,
        g,
        [
          V(Math.cos(a) * r, Math.sin(a) * r, L * z),
          V(Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r, L * (z + k)),
        ],
        0.0014,
        p.pad('#1d1510'),
      );
    }
  }
};

export const SMALL_ARM: Record<SmallBuild['arms'], [upper: Bone, fore: Bone]> = {
  rods: [rod, laced],
  springs: [spring, spring],
  cuffs: [rod, cuff],
  plates: [rod, drum],
};
export const SMALL_LEG: Record<SmallBuild['legs'], [thigh: Bone, shin: Bone]> = {
  rods: [rod, rod],
  springs: [spring, spring],
  plates: [rod, plated],
};

/** Three fingers and a thumb, each of two worn joints, a little curled. */
export function smallHand(s: Site, side: number) {
  const { p, t, g } = s;
  const m = p.worn('#8a7a66');
  bead(s, g, 0.0135, V(0, 0, 0), p.worn(t.dark));
  const palm = mesh(new THREE.SphereGeometry(0.021, p.n(18), p.n(12)), m, g);
  palm.scale.set(1.05, 0.5, 1.15);
  palm.position.set(0, -0.006, 0.022);
  const fingers: [x: number, out: number, long: number][] = [
    [-0.0145, -0.22, 0.9],
    [0, 0, 1],
    [0.0145, 0.22, 0.9],
  ];
  for (const [x, out, long] of fingers) {
    const at = [
      V(x, -0.006, 0.038),
      V(x + out * 0.018, 0.0, 0.038 + 0.02 * long),
      V(x + out * 0.03, -0.012, 0.038 + 0.038 * long),
      V(x + out * 0.032, -0.03, 0.038 + 0.046 * long),
    ];
    for (let i = 1; i < 4; i++) {
      pipe(s, g, [at[i - 1], at[i]], 0.0062 - i * 0.0006, m);
      if (i < 3) bead(s, g, 0.0068, at[i], p.worn(t.dark));
    }
    bead(s, g, 0.0046, at[3], m);
  }
  // The thumb is on the inside.
  const q = -side;
  pipe(
    s,
    g,
    [V(q * 0.016, -0.008, 0.012), V(q * 0.031, -0.012, 0.026), V(q * 0.032, -0.027, 0.04)],
    0.0056,
    m,
  );
  bead(s, g, 0.0055, V(q * 0.032, -0.027, 0.04), m);
}

const S = BONES.sole;
export const SMALL_FOOT: Record<SmallBuild['feet'], (s: Site) => void> = {
  /** A child's leather boots, too long. */
  boots(s) {
    const { p, t, g } = s;
    bead(s, g, 0.0155, V(0, 0, 0), p.worn(t.dark));
    const leather = p.pad('#4d2f1d');
    skin(
      s,
      g,
      (u, v) => {
        const a = u * TURN;
        // From the top of the shaft down, and out into the toe.
        const k = Math.max(0, (v - 0.35) / 0.65);
        const toe = k ** 0.8;
        const [sx, cz] = [Math.sin(a), Math.cos(a)];
        const w = 0.023 + 0.011 * toe + 0.004 * Math.sin(v * 9);
        const ahead = cz > 0 ? 0.024 + 0.07 * toe ** 1.4 : 0.025 + 0.007 * toe;
        return V(sx * w, 0.012 - v * (S + 0.004), cz * ahead);
      },
      [44, 20],
      leather,
    );
    const top = Array.from({ length: 20 }, (_, i) =>
      V(Math.sin((i / 20) * TURN) * 0.0232, 0.013, Math.cos((i / 20) * TURN) * 0.0245),
    );
    pipe(s, g, top, 0.0042, leather, true);
    const sole = hang(g, V(0, -S + 0.0055, 0), V(0, 1, 0));
    const out = new THREE.Shape(
      Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * TURN;
        const z = Math.cos(a) > 0 ? Math.cos(a) * 0.099 : Math.cos(a) * 0.036;
        return new THREE.Vector2(Math.sin(a) * 0.039, -z);
      }),
    );
    const geo = new THREE.ExtrudeGeometry(out, {
      depth: 0.006,
      bevelSize: 0.0012,
      bevelThickness: 0.0012,
      bevelSegments: 1,
    });
    const m = mesh(geo, p.pad('#2a1b12'), sole);
    m.position.z = -0.005;
    for (const z of [0.03, 0.045, 0.06])
      pipe(
        s,
        g,
        [
          V(-0.017, -0.017 - z * 0.22, z),
          V(0, -0.0085 - z * 0.24, z + 0.001),
          V(0.017, -0.017 - z * 0.22, z),
        ],
        0.0019,
        p.pad('#c3a677'),
      );
  },
  /** Half a ball, split at the front where the toe lifts. */
  domes(s) {
    const { p, t, g } = s;
    bead(s, g, 0.0155, V(0, 0, 0), p.worn(t.dark));
    const o = hang(g, V(0, -S, 0.014), V(0, 1, 0));
    o.scale.set(0.86, 1.18, 1);
    turned(
      s,
      o,
      [
        [0, 0.001],
        [0.044, 0.001],
        [0.047, 0.004],
        [0.046, 0.013],
        [0.041, 0.028],
        [0.027, 0.042],
        [0.013, 0.047],
        [0.011, 0.054],
      ],
      p.worn(t.plate, true),
      40,
    );
    ring(s, o, 0.0472, 0.0032, 0.008, p.worn(t.trim));
  },
  /** Three iron toes and a heel, to climb rock with. */
  toes(s) {
    const { p, t, g } = s;
    bead(s, g, 0.017, V(0, 0, 0), p.worn(t.dark));
    const iron = p.worn('#6d6359');
    tin(s, g, V(0, -0.02, 0.012), [0.042, 0.026, 0.058], 0.008, p.worn(t.plate, true), 0.005);
    for (const [x, z, out] of [
      [-0.017, 0.036, -0.3],
      [0, 0.042, 0],
      [0.017, 0.036, 0.3],
      [0, -0.012, Math.PI],
    ] as const) {
      const [sx, cz] = [Math.sin(out), Math.cos(out)];
      const at = (d: number, y: number) => V(x + sx * d, y, z + cz * d);
      pipe(
        s,
        g,
        [at(-0.006, -0.02), at(0.014, -0.022), at(0.028, -0.034), at(0.036, -S + 0.006)],
        0.0078,
        iron,
      );
      bead(s, g, 0.0078, at(0.036, -S + 0.0078), iron);
    }
  },
};
