/**
 * The robot lizard as meshes (docs/specs/drive-lizard.md); lib/art/lizard.ts holds its plan and its
 * walk. A line of overlapping copper shells runs from neck to tail tip with warm light in the gaps,
 * round windows down its flanks, a swept crest, and four sprawled legs whose feet hold the sand.
 *
 * Kept light: each kind of piece is one instanced drawing, moved every frame.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AMBER, GATE_NEON } from '@/components/space/amber';
import { COPPER } from '@/components/space/copper';
import {
  footAt,
  type Gait,
  girth,
  kneeOf,
  LEGS,
  PLAN,
  smooth,
  spineAt,
  stepOf,
  type V3,
} from '@/lib/art/lizard';
import { lizardSkin, warmLight } from './skin';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
/** Clean gold for rims and rings, and near-black for joints. */
const RIM = '#e0a95c';
const DARK = '#2a1b13';

/* ── Pieces ────────────────────────────────────────────────── */

interface Piece {
  geo: THREE.BufferGeometry;
  colour: string;
  /** Keeps the piece's uv as plates; otherwise it is all one plate. */
  plates?: boolean;
}

/** Joins pieces into one geometry the lizard's metal can be laid on. */
function forge(pieces: Piece[], seed = 0): THREE.BufferGeometry {
  const ready = pieces.map(({ geo, colour, plates }) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count;
    const c = new THREE.Color(colour);
    const tint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(tint, i * 3);
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    out.setAttribute(
      'aPlate',
      plates ? g.attributes.uv : new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.5), 2),
    );
    return out;
  });
  const all = mergeGeometries(ready);
  const n = all.attributes.position.count;
  all.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(n).fill(seed), 1));
  return all;
}

const moved = (geo: THREE.BufferGeometry, at: V3, turn: V3 = [0, 0, 0], size: V3 = [1, 1, 1]) =>
  geo.applyMatrix4(
    new THREE.Matrix4().compose(
      V(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      V(...size),
    ),
  );

const lathe = (profile: [number, number][], seg = 28) =>
  new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );

/** A tapering, curved horn or claw through some points. */
function horn(pts: V3[], r0: number, r1: number, flat = 1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
  const seg = 14;
  const round = 10;
  const geo = new THREE.TubeGeometry(curve, seg, 1, round, false);
  const p = geo.attributes.position;
  for (let i = 0; i <= seg; i++) {
    const at = curve.getPointAt(i / seg);
    const r = r0 + (r1 - r0) * (i / seg) ** 0.85;
    for (let j = 0; j <= round; j++) {
      const k = i * (round + 1) + j;
      p.setXYZ(
        k,
        at.x + (p.getX(k) - at.x) * r * flat,
        at.y + (p.getY(k) - at.y) * r,
        at.z + (p.getZ(k) - at.z) * r,
      );
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** A body drawn through round-cornered slices: z, half width, top, bottom. */
function loft(slices: [number, number, number, number][], square: number): THREE.BufferGeometry {
  const curveOf = (k: number) =>
    new THREE.CatmullRomCurve3(slices.map((s, i) => V(i, s[k], 0))).getPoints(48).map((p) => p.y);
  const [zs, ws, tops, lows] = [0, 1, 2, 3].map(curveOf);
  const round = 40;
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const pow = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square);
  zs.forEach((z, i) => {
    const mid = (tops[i] + lows[i]) / 2;
    const half = (tops[i] - lows[i]) / 2;
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * TAU;
      pos.push(Math.max(0, ws[i]) * pow(Math.sin(a)), mid + half * pow(Math.cos(a)), z);
      uv.push((j / round) * 6, (i / (zs.length - 1)) * 4);
    }
  });
  for (let i = 0; i < zs.length - 1; i++)
    for (let j = 0; j < round; j++) {
      const a = i * (round + 1) + j;
      const b = a + round + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  // Which way round depends on whether the slices run forward or back.
  if (zs[zs.length - 1] < zs[0]) geo.index?.array.reverse();
  geo.computeVertexNormals();
  // The last and first corners of each slice are one place: they share a normal, so no seam shows.
  const n = geo.attributes.normal;
  for (let i = 0; i < zs.length; i++) {
    const a = i * (round + 1);
    const both = V(n.getX(a), n.getY(a), n.getZ(a))
      .add(V(n.getX(a + round), n.getY(a + round), n.getZ(a + round)))
      .normalize();
    n.setXYZ(a, both.x, both.y, both.z);
    n.setXYZ(a + round, both.x, both.y, both.z);
  }
  return geo;
}

/** One shell of the body: a ring one long and one in radius, flared at its back lip so it laps over
 * the next one down. Rounder on top than under. */
function shellGeometry(): THREE.BufferGeometry {
  const profile: [number, number][] = [
    [0.62, 0.82],
    [0.55, 0.9],
    [0.3, 0.965],
    [0, 1],
    [-0.35, 1.035],
    [-0.52, 1.07],
    [-0.57, 1.075],
    [-0.6, 1.045],
    [-0.57, 1],
    [-0.4, 0.94],
  ];
  const round = 40;
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  profile.forEach(([z, r], i) => {
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * TAU;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      // A keel along the back, and a flatter belly.
      const keel = 1 + 0.07 * Math.max(0, c) ** 10;
      pos.push(r * Math.sign(s) * Math.abs(s) ** 0.9, r * (c > 0 ? c * keel : c * 0.86), z);
      uv.push((j / round) * 8 + 0.5, i <= 7 ? (0.62 - z) / 1.24 : 0.5);
    }
  });
  for (let i = 0; i < profile.length - 1; i++)
    for (let j = 0; j < round; j++) {
      const a = i * (round + 1) + j;
      const b = a + round + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** A crest plate: a swept blade with a thick foot, one high, leaning back. */
function finGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.5, -0.12);
  s.quadraticCurveTo(0.2, 0.62, -0.62, 1);
  s.quadraticCurveTo(-0.3, 0.42, -0.42, -0.12);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.045,
    bevelThickness: 0.05,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.025);
  // Drawn in x and y; it stands along the back.
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/** How high the ankle's joint stands over the sand. */
const ANKLE = 0.4;

/**
 * A paw: the ankle's ball in its cup, a broad low palm, and five toes of overlapping plates that
 * arch up at the knuckle and end in a hooked claw. The long toe is the outer one but one, as a
 * running lizard's is, so a left paw and a right one differ.
 */
function footGeometry(hand: 1 | -1): THREE.BufferGeometry {
  const pieces: Piece[] = [
    { geo: moved(new THREE.SphereGeometry(0.17, 24, 16), [0, ANKLE, 0]), colour: COPPER.burnt },
    // The cup the ball turns in, running down into the palm.
    {
      geo: moved(
        lathe([
          [0.185, 0.02],
          [0.2, -0.02],
          [0.25, -0.12],
          [0.33, -0.22],
        ]),
        [0, ANKLE, 0],
      ),
      colour: COPPER.copper,
    },
    {
      geo: moved(
        new THREE.TorusGeometry(0.187, 0.028, 10, 32),
        [0, ANKLE + 0.02, 0],
        [Math.PI / 2, 0, 0],
      ),
      colour: RIM,
    },
    {
      geo: moved(
        new THREE.SphereGeometry(0.4, 30, 18),
        [0, 0.15, 0.1],
        [0.12, 0, 0],
        [1, 0.42, 1.12],
      ),
      colour: COPPER.copper,
    },
  ];
  for (const [a, l] of [
    [-0.95, 0.68],
    [-0.45, 0.9],
    [0, 1.04],
    [0.45, 1.14],
    [1.1, 0.72],
    [Math.PI * 0.94, 0.46],
  ]) {
    const [x, z] = [hand * Math.sin(a), Math.cos(a)];
    const p = (d: number, y: number): V3 => [x * d, y, z * d + 0.06];
    // Up over the knuckle and down to the sand.
    const arch = (u: number): V3 =>
      p(0.2 + l * 0.8 * u, 0.2 + 0.13 * Math.sin(Math.min(1, u * 1.35) * Math.PI) - 0.1 * u);
    const fat = 0.135 * (0.75 + 0.25 * l);
    // Three plates, each lapping over the next.
    for (let k = 0; k < 3; k++) {
      const [u0, u1] = [k / 3, (k + 1) / 3 + 0.07];
      const w = fat * (1 - 0.17 * k);
      pieces.push({
        geo: horn([arch(u0), arch((u0 + u1) / 2), arch(Math.min(1, u1))], w, w * 0.78, 1.12),
        colour: k === 1 ? COPPER.copper : COPPER.sand,
      });
    }
    const tip = arch(1);
    pieces.push({
      geo: horn(
        [
          arch(0.93),
          [tip[0] + x * 0.12, tip[1] + 0.05, tip[2] + z * 0.12],
          [tip[0] + x * 0.27, 0, tip[2] + z * 0.27],
        ],
        0.075,
        0.008,
      ),
      colour: DARK,
    });
  }
  return forge(pieces, 4);
}

/** Along +y, from the hip to the knee: a strong thigh in three lapping plates. */
function thighGeometry(): THREE.BufferGeometry {
  const l = PLAN.thigh;
  const plate = (y0: number, y1: number, r0: number, r1: number) =>
    lathe([
      [r0 - 0.05, y0 - 0.02],
      [r0 + 0.02, y0],
      [r0 + 0.035, y0 + 0.05],
      [(r0 + r1) / 2 + 0.045, (y0 + y1) / 2],
      [r1, y1],
      [r1 - 0.08, y1 + 0.04],
    ]);
  return forge(
    [
      { geo: plate(-0.28, 0.42, 0.34, 0.4), colour: COPPER.copper },
      { geo: plate(0.34, 0.86, 0.4, 0.31), colour: COPPER.burnt },
      { geo: plate(0.78, l - 0.12, 0.31, 0.2), colour: COPPER.copper },
      {
        geo: moved(new THREE.TorusGeometry(0.425, 0.03, 10, 36), [0, 0.36, 0], [Math.PI / 2, 0, 0]),
        colour: RIM,
      },
      {
        geo: moved(new THREE.TorusGeometry(0.335, 0.026, 10, 36), [0, 0.8, 0], [Math.PI / 2, 0, 0]),
        colour: RIM,
      },
    ],
    1,
  );
}

/** Along +y, from the knee right to the ankle: a calf that narrows to the wrist, plated down the
 * front, with one thin piston behind. */
function shinGeometry(): THREE.BufferGeometry {
  const l = PLAN.shin;
  const ring = (y: number, r: number) =>
    moved(new THREE.TorusGeometry(r, 0.024, 10, 32), [0, y, 0], [Math.PI / 2, 0, 0]);
  return forge(
    [
      {
        geo: lathe([
          [0.1, 0.02],
          [0.22, 0.08],
          [0.285, 0.26],
          [0.29, 0.44],
          [0.245, 0.72],
          [0.2, 0.86],
          [0.14, 0.88],
        ]),
        colour: COPPER.sand,
      },
      {
        geo: lathe([
          [0.15, 0.8],
          [0.19, 0.84],
          [0.175, 1.05],
          [0.145, 1.28],
          [0.16, l - 0.16],
          [0.2, l - 0.08],
          [0.15, l - 0.02],
        ]),
        colour: COPPER.copper,
      },
      { geo: ring(0.86, 0.195), colour: RIM },
      { geo: ring(l - 0.09, 0.2), colour: RIM },
      {
        geo: horn(
          [
            [0, 0.3, -0.27],
            [0, 0.8, -0.33],
            [0, l - 0.14, -0.17],
          ],
          0.05,
          0.035,
        ),
        colour: DARK,
      },
    ],
    2,
  );
}

function kneeGeometry(): THREE.BufferGeometry {
  return forge(
    [
      { geo: new THREE.SphereGeometry(0.25, 22, 16), colour: COPPER.burnt },
      { geo: new THREE.TorusGeometry(0.25, 0.045, 10, 30), colour: RIM },
      {
        geo: horn(
          [
            [0, 0.1, -0.1],
            [0, 0.36, -0.2],
            [0, 0.56, -0.42],
          ],
          0.13,
          0.015,
        ),
        colour: COPPER.sand,
      },
    ],
    6,
  );
}

/** The round plate over a shoulder or a hip, lying in x and y, its dome toward +z. */
function capGeometry(): THREE.BufferGeometry {
  const dome = lathe(
    [
      [0.001, 0.34],
      [0.2, 0.32],
      [0.42, 0.22],
      [0.56, 0.05],
      [0.6, -0.12],
    ],
    36,
  );
  return forge(
    [
      { geo: dome.rotateX(Math.PI / 2), colour: COPPER.copper },
      { geo: moved(new THREE.TorusGeometry(0.6, 0.055, 12, 44), [0, 0, -0.1]), colour: RIM },
      { geo: moved(new THREE.TorusGeometry(0.24, 0.03, 10, 32), [0, 0, 0.3]), colour: RIM },
    ],
    3,
  );
}

/* ── The head ──────────────────────────────────────────────── */

interface Head {
  group: THREE.Group;
  jaw: THREE.Group;
  /** Where the reins meet the head, on each side. */
  bits: THREE.Object3D[];
}

function head(skin: THREE.Material, glow: THREE.Material, seam: THREE.Material): Head {
  const group = new THREE.Group();
  const jaw = new THREE.Group();
  const eye: V3 = [0.42, 0.3, 0.72];
  const pieces: Piece[] = [
    // The skull: broad cheeks, a dip before the eyes, a long blunt snout.
    {
      geo: loft(
        [
          [-0.35, 0.36, 0.34, -0.3],
          [0, 0.56, 0.46, -0.2],
          [0.45, 0.6, 0.5, -0.12],
          [0.95, 0.47, 0.4, -0.1],
          [1.45, 0.36, 0.23, -0.1],
          [1.9, 0.27, 0.16, -0.1],
          [2.08, 0.15, 0.08, -0.08],
          [2.12, 0.02, 0.01, -0.02],
        ],
        2.5,
      ),
      colour: COPPER.copper,
      plates: true,
    },
    // A smooth pale plate down the middle of the snout.
    {
      geo: horn(
        [
          [0, 0.47, 0.35],
          [0, 0.4, 0.95],
          [0, 0.25, 1.45],
          [0, 0.13, 1.98],
        ],
        0.17,
        0.05,
        0.9,
      ),
      colour: COPPER.sand,
    },
  ];
  for (const x of [-1, 1]) {
    pieces.push(
      // A heavy brow over each eye, swept back into the first horn.
      {
        geo: horn(
          [
            [x * 0.3, 0.38, 1.16],
            [x * 0.46, 0.56, 0.74],
            [x * 0.52, 0.62, 0.2],
            [x * 0.62, 0.78, -0.55],
          ],
          0.075,
          0.03,
        ),
        colour: COPPER.sand,
      },
      {
        geo: moved(
          new THREE.TorusGeometry(0.19, 0.05, 12, 40),
          [x * (eye[0] + 0.07), eye[1], eye[2]],
          [0, x * 1.18, 0],
        ),
        colour: RIM,
      },
      {
        geo: moved(new THREE.SphereGeometry(0.045, 12, 10), [x * 0.17, 0.13, 1.96]),
        colour: DARK,
      },
      // The hinge of the jaw.
      {
        geo: moved(
          new THREE.CylinderGeometry(0.17, 0.17, 0.12, 28),
          [x * 0.56, -0.12, 0.12],
          [0, 0, Math.PI / 2],
        ),
        colour: COPPER.burnt,
      },
      {
        geo: moved(
          new THREE.TorusGeometry(0.17, 0.03, 10, 28),
          [x * 0.62, -0.12, 0.12],
          [0, Math.PI / 2, 0],
        ),
        colour: RIM,
      },
    );
    // The crest: long horns fanned back from the cheek, each lower and shorter than the last.
    [
      [0.5, 0.3, 1.15],
      [0.56, 0.08, 1],
      [0.52, -0.14, 0.78],
    ].forEach(([ox, oy, l], i) => {
      pieces.push({
        geo: horn(
          [
            [x * ox, oy, 0.05],
            [x * (ox + 0.16 * l), oy + (0.22 - i * 0.12) * l, -0.45 * l],
            [x * (ox + 0.42 * l), oy + (0.52 - i * 0.26) * l, -1.05 * l],
          ],
          0.12,
          0.012,
          0.7,
        ),
        colour: i % 2 ? COPPER.burnt : COPPER.sand,
      });
    });
  }
  group.add(new THREE.Mesh(forge(pieces, 5), skin));
  for (const x of [-1, 1]) {
    // One clean round eye of warm light.
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.172, 28, 18), glow);
    lens.scale.z = 0.55;
    lens.rotation.y = x * 1.18;
    lens.position.set(x * (eye[0] + 0.05), eye[1], eye[2]);
    group.add(lens);
  }
  jaw.position.set(0, -0.14, 0.12);
  jaw.add(
    new THREE.Mesh(
      forge(
        [
          {
            geo: loft(
              [
                [-0.25, 0.4, 0, -0.12],
                [0.1, 0.52, 0.02, -0.22],
                [0.7, 0.42, 0.02, -0.2],
                [1.3, 0.3, 0.03, -0.15],
                [1.78, 0.2, 0.03, -0.1],
                [1.92, 0.04, 0, -0.04],
              ],
              2.4,
            ),
            colour: COPPER.burnt,
            plates: true,
          },
        ],
        7,
      ),
      skin,
    ),
  );
  group.add(jaw);
  // A thin line of light along the mouth.
  const mouth = [-1, 1].map(
    (x) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          V(x * 0.575, -0.12, 0.34),
          V(x * 0.46, -0.115, 0.95),
          V(x * 0.35, -0.105, 1.45),
          V(x * 0.25, -0.1, 1.9),
        ]),
        24,
        0.016,
        6,
      ),
  );
  group.add(new THREE.Mesh(mergeGeometries(mouth), seam));
  const bits = [1, -1].map((x) => {
    const o = new THREE.Object3D();
    o.position.set(x * 0.64, -0.12, 0.12);
    group.add(o);
    return o;
  });
  return { group, jaw, bits };
}

/** The saddle: a dark padded seat in a copper shell, and the grip you hold with one hand. */
function saddle(skin: THREE.Material): { group: THREE.Group; grip: THREE.Object3D } {
  const group = new THREE.Group();
  const leather = '#4a2c1c';
  const seat = loft(
    [
      [-0.62, 0.3, 0.42, -0.1],
      [-0.5, 0.44, 0.34, -0.12],
      [-0.2, 0.42, 0.15, -0.14],
      [0.2, 0.36, 0.11, -0.14],
      [0.5, 0.3, 0.2, -0.12],
      [0.62, 0.14, 0.18, -0.05],
    ],
    2.8,
  );
  const under = loft(
    [
      [-0.82, 0.3, 0.2, -0.3],
      [-0.66, 0.66, 0.16, -0.46],
      [0, 0.72, -0.02, -0.5],
      [0.62, 0.6, 0.04, -0.42],
      [0.82, 0.22, 0, -0.28],
    ],
    2.6,
  );
  const pieces: Piece[] = [
    { geo: under, colour: COPPER.sand, plates: true },
    { geo: seat, colour: leather },
    // The horn and its crossbar.
    {
      geo: horn(
        [
          [0, -0.05, 0.62],
          [0, 0.3, 0.72],
          [0, 0.62, 0.66],
        ],
        0.1,
        0.06,
      ),
      colour: COPPER.burnt,
    },
    {
      geo: moved(
        new THREE.CapsuleGeometry(0.05, 0.62, 6, 14),
        [0, 0.64, 0.66],
        [0, 0, Math.PI / 2],
      ),
      colour: DARK,
    },
  ];
  for (const x of [-1, 1])
    pieces.push({
      geo: moved(new THREE.SphereGeometry(0.075, 14, 10), [x * 0.37, 0.64, 0.66]),
      colour: RIM,
    });
  group.add(new THREE.Mesh(forge(pieces, 8), skin));
  const grip = new THREE.Object3D();
  grip.position.set(0.22, 0.68, 0.66);
  group.add(grip);
  return { group, grip };
}

/* ── The whole animal ──────────────────────────────────────── */

/** The shells along the spine: more and shorter down the tail. */
export const SHELLS: { s: number; l: number }[] = (() => {
  const out: { s: number; l: number }[] = [];
  let s = PLAN.neck + 0.1;
  while (s < PLAN.tail - 0.1) {
    const l = s < -0.2 ? 0.42 : s < PLAN.hips ? 0.52 : Math.max(0.2, 0.5 - 0.035 * (s - PLAN.hips));
    out.push({ s: s + l / 2, l });
    s += l;
  }
  return out;
})();
/** The shells that carry a round window on each side. */
const WINDOWS = [1.05, 1.6, 2.15, 2.7];
const CORD = 12;

export interface LizardView {
  group: THREE.Group;
  /** Moves with its back: put the rider in here, hips at 0,0,0. */
  seat: THREE.Group;
  /** Where the holding hand goes, in the seat's own space. */
  grip: THREE.Vector3;
  /**
   * Poses it. `floor` gives the sand's height at a place in the lizard's own space; `jaw` opens its
   * mouth, 0 to 1.
   */
  update(g: Gait, floor?: (x: number, z: number) => number, jaw?: number): void;
  /** Where each foot was put last, in the lizard's own space, and whether it bears weight. */
  feet: { at: V3; down: boolean }[];
  dispose(): void;
}

export function buildLizard(env: THREE.Texture | null = null): LizardView {
  const group = new THREE.Group();
  group.name = 'robot-lizard';
  const skin = lizardSkin(env);
  const eyes = warmLight('#ff9c34', 1.25);
  const seam = warmLight('#ffffff', 1);
  const line = warmLight(GATE_NEON, 1.2);

  const many = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = true;
    group.add(m);
    return m;
  };
  const seeds = (geo: THREE.BufferGeometry, n: number) => {
    geo.setAttribute(
      'aSeed',
      new THREE.InstancedBufferAttribute(
        new Float32Array(n).map((_, i) => i * 1.37 + 0.4),
        1,
      ),
    );
    return geo;
  };
  const n = SHELLS.length;
  const shells = many(
    seeds(forge([{ geo: shellGeometry(), colour: '#ffffff', plates: true }]), n),
    skin,
    n,
  );
  const tones = [COPPER.copper, COPPER.copper, COPPER.sand, COPPER.copper, COPPER.burnt];
  SHELLS.forEach((_, i) => {
    shells.setColorAt(i, new THREE.Color(tones[i % tones.length]));
  });
  const fins = many(seeds(forge([{ geo: finGeometry(), colour: COPPER.sand }]), n), skin, n);
  // The light in the gaps, and the dark core it shines from.
  const glows = many(new THREE.TorusGeometry(0.93, 0.035, 8, 40), seam, n);
  glows.castShadow = false;
  const w = WINDOWS.length * 2;
  const rims = many(
    seeds(
      forge([
        { geo: new THREE.TorusGeometry(0.17, 0.045, 12, 32), colour: RIM },
        { geo: new THREE.TorusGeometry(0.12, 0.02, 8, 28), colour: DARK },
      ]),
      w,
    ),
    skin,
    w,
  );
  const panes = many(new THREE.CircleGeometry(0.135, 28), eyes, w);
  panes.castShadow = false;

  const thighs = many(thighGeometry(), skin, 4);
  const shins = many(shinGeometry(), skin, 4);
  const knees = many(kneeGeometry(), skin, 4);
  const paws = { 1: many(footGeometry(1), skin, 2), [-1]: many(footGeometry(-1), skin, 2) };
  const caps = many(capGeometry(), skin, 4);

  const face = head(skin, eyes, line);
  const seat = new THREE.Group();
  const sad = saddle(skin);
  seat.add(sad.group);
  group.add(face.group, seat);
  for (const g of [face.group, seat])
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
  const cords = many(
    forge([{ geo: new THREE.CylinderGeometry(0.022, 0.022, 1, 7), colour: '#4a2c1c' }], 9),
    skin,
    CORD * 2,
  );

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const basis = new THREE.Matrix4();
  const at = V(0, 0, 0);
  const size = V(1, 1, 1);
  const ahead = V(0, 0, 1);
  const up = V(0, 1, 0);
  const side = V(1, 0, 0);
  const glowing = new THREE.Color();
  const deep = new THREE.Color(AMBER.deep);
  const hot = new THREE.Color(AMBER.edge);
  const placed = LEGS.map(() => ({ at: [0, 0, 0] as V3, down: true }));

  let lie: (x: number, z: number) => number = () => 0;
  /** The spine at `s`, held off the sand under it. */
  const spine = (s: number, g: Gait, out: THREE.Vector3) => {
    const p = spineAt(s, g);
    // Feet carry the back over bumps; the tail lies along them by itself.
    // In a leap there is no sand to lie on.
    const low = Math.max(-0.9, lie(p[0], p[2])) * (1 - g.air);
    const own = low * smooth(PLAN.hips, PLAN.hips + 3, s);
    return out.set(p[0], Math.max(p[1] + own, low + girth(s)[1] * 0.9), p[2]);
  };
  const a = V(0, 0, 0);
  const b = V(0, 0, 0);
  /** Turns `q` so +z runs up the spine at `s`, and puts `at` there. */
  const frame = (s: number, g: Gait) => {
    spine(s - 0.12, g, a);
    spine(s + 0.12, g, b);
    ahead.subVectors(a, b).normalize();
    side.crossVectors(V(0, 1, 0), ahead).normalize();
    up.crossVectors(ahead, side);
    q.setFromRotationMatrix(basis.makeBasis(side, up, ahead));
    spine(s, g, at);
  };
  /** Turns `q` so +y runs from one point to another, its front toward `face`. */
  const between = (from: THREE.Vector3, to: THREE.Vector3, face: THREE.Vector3) => {
    up.subVectors(to, from).normalize();
    side.crossVectors(up, face).normalize();
    ahead.crossVectors(side, up);
    q.setFromRotationMatrix(basis.makeBasis(side, up, ahead));
  };

  const update = (g: Gait, floor: (x: number, z: number) => number = () => 0, jaw = 0) => {
    lie = floor;
    SHELLS.forEach(({ s, l }, i) => {
      frame(s, g);
      const [gw, gh] = girth(s);
      shells.setMatrixAt(i, m.compose(at, q, size.set(gw, gh, l * 1.02)));
      // The crest stands high on the neck, lies flat under the saddle, and dies away down the tail.
      const seatGap = smooth(1.5, 0.95, Math.abs(s - PLAN.seat));
      const high =
        (0.34 + 0.34 * smooth(0.4, -1.6, s) + 0.26 * smooth(3, 4.6, s)) *
        (1 - seatGap) *
        (0.32 + 0.68 * smooth(PLAN.tail, PLAN.hips + 1, s));
      a.copy(up).multiplyScalar(gh * 1.02);
      fins.setMatrixAt(
        i,
        m.compose(b.copy(at).add(a), q, size.set(1, high || 1e-4, Math.max(1e-4, high * 1.1))),
      );
      // Light runs down the body with its stride.
      a.copy(ahead).multiplyScalar(-l * 0.62);
      glows.setMatrixAt(i, m.compose(b.copy(at).add(a), q, size.set(gw, gh, 1)));
      const beat = 0.5 + 0.5 * Math.sin((g.phase + g.t * 0.16) * TAU - i * 0.42);
      glows.setColorAt(
        i,
        glowing
          .copy(deep)
          .lerp(hot, beat ** 3)
          .multiplyScalar(0.7 + beat ** 3),
      );
    });
    WINDOWS.forEach((s, i) => {
      frame(s, g);
      const [gw, gh] = girth(s);
      const [cx, cy, cz] = at.toArray();
      const flat = q.clone();
      const [ux, sx] = [up.clone(), side.clone()];
      for (const x of [1, -1]) {
        const k = i * 2 + (x > 0 ? 0 : 1);
        const lift = 0.5;
        a.set(cx, cy, cz)
          .addScaledVector(sx, x * gw * Math.cos(lift) * 1.02)
          .addScaledVector(ux, gh * Math.sin(lift));
        const turn = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(-lift, (x * Math.PI) / 2, 0, 'YXZ'),
        );
        const look = flat.clone().multiply(turn);
        rims.setMatrixAt(k, m.compose(a, look, size.set(1, 1, 1)));
        a.add(b.set(0, 0, 0.012).applyQuaternion(look));
        panes.setMatrixAt(k, m.compose(a, look, size));
      }
    });
    LEGS.forEach((leg, i) => {
      frame(leg.s, g);
      const [gw] = girth(leg.s);
      const hip = at
        .clone()
        .addScaledVector(side, leg.side * gw * 0.93)
        .addScaledVector(up, 0.05);
      const out = side.clone().multiplyScalar(leg.side);
      const flat = footAt(leg, g);
      const step = stepOf(leg.beat, g);
      // The ankle stands a little over the sand it lands on.
      const goal: V3 = [flat[0], flat[1] + floor(flat[0], flat[2]) + ANKLE, flat[2]];
      const { knee, foot } = kneeOf(hip.toArray() as V3, goal, leg.side);
      const kneeV = V(...knee);
      const ankle = V(...foot);
      q.setFromRotationMatrix(
        basis.lookAt(out.clone().addScaledVector(V(0, 1, 0), 0.35), V(0, 0, 0), V(0, 1, 0)),
      );
      caps.setMatrixAt(i, m.compose(hip, q, size.set(1, 1, 1)));
      between(hip, kneeV, V(0, 0, 1));
      thighs.setMatrixAt(i, m.compose(hip, q, size.set(1, 1, 1)));
      between(kneeV, ankle, V(0, 0, 1));
      shins.setMatrixAt(i, m.compose(kneeV, q, size));
      // The knee's spike points out over the bend.
      const bend = kneeV.clone().sub(hip.clone().add(ankle).multiplyScalar(0.5)).normalize();
      between(V(0, 0, 0), bend, V(0, 0, 1));
      knees.setMatrixAt(i, m.compose(kneeV, q, size));
      // Toes hang in the air and lie flat on the sand.
      const hang = g.air * 0.9 + (step.down ? 0 : (step.y / 0.85) * 0.8) * (1 - g.air);
      const splay = leg.side * 0.28 + Math.max(-0.4, Math.min(0.4, g.bend * 3));
      q.setFromEuler(new THREE.Euler(hang, splay, 0, 'YXZ'));
      paws[leg.side].setMatrixAt(
        i >> 1,
        m.compose(a.copy(ankle).add(b.set(0, -ANKLE, 0).applyQuaternion(q)), q, size),
      );
      placed[i].at = [ankle.x, ankle.y - ANKLE, ankle.z];
      placed[i].down = step.down && g.air < 0.3;
    });
    // The head holds itself nearly level at the end of the neck, and looks into the turn.
    frame(PLAN.neck, g);
    face.group.position.copy(at);
    const yaw = Math.atan2(ahead.x, ahead.z) * 0.45 + Math.max(-0.5, Math.min(0.5, g.bend * 7));
    const nod = 0.12 * (1 - g.pace) + 0.05 * Math.sin(g.t * 1.1) * (1 - g.pace) - g.air * 0.25;
    face.group.rotation.set(nod, yaw + 0.22 * Math.sin(g.t * 0.5) * (1 - g.pace), 0, 'YXZ');
    face.jaw.rotation.x = 0.04 + jaw * 0.42;
    frame(PLAN.seat, g);
    seat.position.copy(at).addScaledVector(up, girth(PLAN.seat)[1] + 0.12);
    seat.quaternion.copy(q);
    // The reins: from the bits, slack, to the grip.
    face.group.updateMatrix();
    seat.updateMatrix();
    const hold = sad.grip.position.clone().applyMatrix4(seat.matrix);
    face.bits.forEach((bit, k) => {
      const from = bit.position.clone().applyMatrix4(face.group.matrix);
      const p = (u: number) =>
        from
          .clone()
          .lerp(hold, u)
          .add(V((k ? -1 : 1) * 0.5 * Math.sin(u * Math.PI), -0.16 * Math.sin(u * Math.PI), 0));
      for (let j = 0; j < CORD; j++) {
        const c0 = p(j / CORD);
        const c1 = p((j + 1) / CORD);
        between(c0, c1, V(0, 0, 1));
        const long = c0.distanceTo(c1) * 1.06;
        cords.setMatrixAt(
          k * CORD + j,
          m.compose(c0.add(c1).multiplyScalar(0.5), q, size.set(1, long, 1)),
        );
      }
    });
    for (const x of [
      shells,
      fins,
      glows,
      rims,
      panes,
      thighs,
      shins,
      knees,
      paws[1],
      paws[-1],
      caps,
      cords,
    ])
      x.instanceMatrix.needsUpdate = true;
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
  };
  update({ phase: 0, pace: 0, bend: 0, air: 0, t: 0 });

  return {
    group,
    seat,
    grip: sad.grip.position,
    feet: placed,
    update,
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      for (const x of [skin, eyes, seam, line]) x.dispose();
    },
  };
}
