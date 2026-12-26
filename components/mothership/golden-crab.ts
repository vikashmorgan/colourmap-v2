/**
 * The golden crab (docs/specs/drive-mothership.md, "Golden crabs"): a rare one, and a real animal.
 * Asked 2026-12-26: "I want golden crabs that really look like crabs, because the ones we have are
 * a bit robot crabs … rare real crabs that are not robot crabs. And that walk like real crabs. And
 * a few more gestures".
 *
 * Built like a shore crab: a fan-shaped shell with a toothed edge and the grooves over its organs,
 * a pale belly, eyes on short stalks in their notches, feelers, mouth plates, two arms of four
 * parts and eight jointed legs. No bubble, no jets, no lights. Its feet stay where they are put
 * (lib/art/crab-gait.ts), so the body can dip, rear and lunge over them.
 *
 * +z is the way it faces.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { disposeAll, noise, paint } from '@/components/drive/delta-rig';
import { bendLeg, footAt, LEGS, stepRate } from '@/lib/art/crab-gait';
import { type CrabPose, type Limb, poseOf } from '@/lib/art/crab-moves';
import type { Crab } from '@/lib/art/space-crabs';

/** Bigger than the small crabs: a prize to spot across the sand. */
export const GOLDEN_SIZE = 1.2;
/** Height of the shell's edge over the ground. */
const RIDE = 0.8;
/** How much of its gold is its own light. */
const OWN_LIGHT = 0.13;
const UPPER = 1.0;
const LOWER = 1.32;

const GOLD = new THREE.Color('#f2a51c');
const DEEP = new THREE.Color('#a85a12');
const PALE = new THREE.Color('#fbd06a');
const CREAM = new THREE.Color('#f2dcae');
const BONE = new THREE.Color('#e3c07a');
const TIP = new THREE.Color('#5a2c0e');

const mix = (a: THREE.Color, b: THREE.Color, k: number) =>
  a.clone().lerp(b, Math.max(0, Math.min(1, k)));
const smooth = (a: number, b: number, v: number) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Soft noise, for mottling. */
function mottle(x: number, y: number) {
  const at = (u: number, v: number) => {
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [f, g] = [smooth(0, 1, u - i), smooth(0, 1, v - j)];
    const top = noise(i, j) * (1 - f) + noise(i + 1, j) * f;
    const low = noise(i, j + 1) * (1 - f) + noise(i + 1, j + 1) * f;
    return top * (1 - g) + low * g;
  };
  return at(x, y) * 0.65 + at(x * 2.7 + 9, y * 2.7) * 0.35;
}

type Paint = (along: number, round: number) => THREE.Color;

/**
 * A limb along a curve, oval across: `r` gives its [up, side] radii at each point, and the ends
 * close to a point.
 */
function limb(points: [number, number, number][], r: [number, number][], colour: Paint, seg = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const steps = points.length * 5;
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const up = new THREE.Vector3();
  const side = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const c = curve.getPoint(u);
    const along = curve.getTangent(u);
    side.crossVectors(along, new THREE.Vector3(0, 1, 0)).normalize();
    up.crossVectors(side, along).normalize();
    const f = u * (r.length - 1);
    const n = Math.min(r.length - 2, Math.floor(f));
    const k = smooth(0, 1, f - n);
    const cap =
      Math.sqrt(Math.min(1, u * 14 + 0.002)) * Math.sqrt(Math.min(1, (1 - u) * 14 + 0.002));
    const a = (r[n][0] + (r[n + 1][0] - r[n][0]) * k) * cap;
    const b = (r[n][1] + (r[n + 1][1] - r[n][1]) * k) * cap;
    for (let j = 0; j <= seg; j++) {
      const q = (j / seg) * Math.PI * 2;
      const [s, t] = [Math.sin(q), Math.cos(q)];
      pos.push(
        c.x + up.x * t * a + side.x * s * b,
        c.y + up.y * t * a + side.y * s * b,
        c.z + up.z * t * a + side.z * s * b,
      );
      const shade = colour(u, t);
      col.push(shade.r, shade.g, shade.b);
      uv.push(u * 1.5 + points[0][2], (j / seg) * 0.8);
      if (i < steps && j < seg) {
        const o = i * (seg + 1) + j;
        idx.push(o, o + 1, o + seg + 1, o + 1, o + seg + 2, o + seg + 1);
      }
    }
  }
  return shape(pos, col, uv, idx);
}

function shape(pos: number[], col: number[], uv: number[], idx: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** An egg, coloured all over, in the same make-up as a limb. */
function egg(
  at: [number, number, number],
  r: [number, number, number],
  colour: THREE.Color,
  seg = 12,
) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  g.scale(...r);
  g.translate(...at);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colour.toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function join(list: THREE.BufferGeometry[], mat: THREE.Material) {
  const mesh = new THREE.Mesh(mergeGeometries(list), mat);
  for (const g of list) g.dispose();
  return mesh;
}

/* ── The shell ─────────────────────────────────────────────── */

/** Half the shell's edge from the middle of the front round to the back: [out, ahead]. Three
 * lobes between the eyes, the eye's notch, five teeth, then the long narrowing back. */
const EDGE: [number, number][] = [
  [0, 0.84],
  [0.07, 0.8],
  [0.15, 0.85],
  [0.23, 0.79],
  [0.31, 0.82],
  [0.36, 0.7],
  [0.46, 0.68],
  [0.54, 0.83],
  [0.62, 0.68],
  [0.76, 0.72],
  [0.83, 0.56],
  [0.98, 0.56],
  [1.02, 0.41],
  [1.16, 0.37],
  [1.16, 0.23],
  [1.33, 0.13],
  [1.19, 0.0],
  [1.06, -0.26],
  [0.88, -0.53],
  [0.68, -0.72],
  [0.46, -0.8],
  [0.22, -0.8],
  [0, -0.8],
];
/** The same edge with the teeth worn off: what the shell swells from. */
const ROUND: [number, number][] = [
  [0, 0.76],
  [0.34, 0.75],
  [0.62, 0.68],
  [0.86, 0.54],
  [1.04, 0.35],
  [1.14, 0.13],
  [1.14, -0.02],
  [1.03, -0.27],
  [0.86, -0.52],
  [0.66, -0.7],
  [0.42, -0.77],
  [0, -0.78],
];

/** A point `u` (0 to 1) of the way along a line of points. */
function walk(line: [number, number][], u: number): [number, number] {
  const len = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
  let left = u * len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < len.length; i++) {
    if (left <= len[i] || i === len.length - 1) {
      const k = Math.min(1, left / len[i]);
      return [
        line[i][0] + (line[i + 1][0] - line[i][0]) * k,
        line[i][1] + (line[i + 1][1] - line[i][1]) * k,
      ];
    }
    left -= len[i];
  }
  return line[line.length - 1];
}

const bump = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) =>
  Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);

/** The swellings over its stomach, heart and gills, and the grooves between them. */
export function relief(x: number, z: number) {
  const ax = Math.abs(x);
  const lobes =
    0.075 * bump(ax, z, 0.2, 0.3, 0.2, 0.24) +
    0.06 * bump(ax, z, 0, -0.34, 0.24, 0.17) +
    0.07 * bump(ax, z, 0.68, -0.1, 0.27, 0.34) +
    0.045 * bump(ax, z, 0.72, 0.36, 0.2, 0.14);
  // The neck groove curves out from the middle toward the front corners; two short ones hug the heart.
  const neck = z - (0.02 + ax * ax * 0.55);
  const groove =
    0.06 * Math.exp(-((neck / 0.045) ** 2)) * smooth(0.95, 0.5, ax) +
    0.05 * Math.exp(-(((ax - 0.3 - (z + 0.3) * 0.25) / 0.04) ** 2)) * bump(0, z, 0, -0.3, 1, 0.26);
  return lobes - groove;
}

/** The shell's top and belly, as two pieces with a sharp edge between. */
function carapace(): { top: THREE.BufferGeometry; belly: THREE.BufferGeometry } {
  const half = 72;
  const n = half * 2;
  const edge: { sharp: [number, number]; round: [number, number] }[] = [];
  for (let i = 0; i < n; i++) {
    const u = i <= half ? i / half : (n - i) / half;
    const s = i <= half ? 1 : -1;
    const [a, b] = walk(EDGE, u);
    // Line the worn edge up with the toothed one by where it points, not by how far along it is.
    let best: [number, number] = [0, 0];
    let near = 9;
    for (let q = 0; q <= 60; q++) {
      const p = walk(ROUND, q / 60);
      const d = Math.abs(Math.atan2(p[0], p[1] + 0.02) - Math.atan2(a, b + 0.02));
      if (d < near) [near, best] = [d, p];
    }
    edge.push({ sharp: [a * s, b], round: [best[0] * s, best[1]] });
  }
  const make = (
    rings: number,
    lift: (u: number, x: number, z: number) => number,
    shade: Paint2,
    flip: boolean,
  ) => {
    const pos: number[] = [];
    const col: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let r = 0; r <= rings; r++) {
      const u = Math.sin(((r / rings) * Math.PI) / 2) ** 0.9;
      const k = smooth(0.8, 1, u);
      for (let i = 0; i <= n; i++) {
        const { sharp, round } = edge[i % n];
        const x = (round[0] + (sharp[0] - round[0]) * k) * u;
        const z = (round[1] + (sharp[1] - round[1]) * k) * u;
        pos.push(x, lift(u, x, z), z);
        const c = shade(u, x, z);
        col.push(c.r, c.g, c.b);
        uv.push(x * 0.9, z * 0.9);
        if (r < rings && i < n) {
          const o = r * (n + 1) + i;
          const w = o + n + 1;
          if (flip) idx.push(o, o + 1, w, o + 1, w + 1, w);
          else idx.push(o, w, o + 1, o + 1, w, w + 1);
        }
      }
    }
    return shape(pos, col, uv, idx);
  };
  type Paint2 = (u: number, x: number, z: number) => THREE.Color;
  const top = make(
    30,
    (u, x, z) => 0.47 * (1 - u ** 2.7) ** 0.72 + relief(x, z) * smooth(1, 0.8, u) + 0.02 * z,
    (u, x, z) => {
      const m = mottle(x * 5 + 20, z * 5 + 20);
      const deep = smooth(0.015, -0.035, relief(x, z)) * 0.75 + smooth(0.55, 0.8, m) * 0.5;
      const rim = smooth(0.84, 0.99, u);
      return mix(mix(mix(GOLD, PALE, smooth(0.5, 0.2, m) * 0.55), DEEP, deep), PALE, rim * 0.7);
    },
    false,
  );
  const belly = make(
    9,
    (u, _x, z) => -0.36 * (1 - u ** 2.4) ** 0.6 + (z > 0.4 ? 0 : 0),
    (u, x, z) => mix(CREAM, GOLD, smooth(0.7, 1, u) * 0.8 + mottle(x * 6, z * 6) * 0.25),
    true,
  );
  return { top, belly };
}

/* ── Arms, legs, face ──────────────────────────────────────── */

/** Gold on top, paler beneath, deeper toward its joints. */
const skin =
  (seed: number, tip = 0): Paint =>
  (u, t) => {
    const m = mottle(u * 6 + seed * 7, t * 2 + seed);
    const c = mix(mix(GOLD, DEEP, smooth(0.5, 0.85, m) * 0.7), CREAM, smooth(-0.2, -0.9, t) * 0.75);
    const joint = mix(c, DEEP, (smooth(0.14, 0, u) + smooth(0.88, 1, u)) * 0.6);
    return tip > 0 ? mix(joint, TIP, smooth(tip, tip + 0.12, u)) : joint;
  };

interface ArmView {
  side: number;
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  jaw: THREE.Group;
}

/** An arm: upper arm, a knuckle of an elbow, and the claw with its one moving finger. */
function arm(side: number, k: number, mat: THREE.Material): ArmView {
  const shoulder = new THREE.Group();
  shoulder.rotation.order = 'YXZ';
  shoulder.add(
    join(
      [
        limb(
          [
            [0, 0, -0.08],
            [0, 0.03, 0.2],
            [0, 0, 0.5],
          ],
          [
            [0.11, 0.1],
            [0.17, 0.13],
            [0.13, 0.12],
          ],
          skin(side + 2),
        ),
      ],
      mat,
    ),
  );
  const elbow = new THREE.Group();
  elbow.rotation.order = 'YXZ';
  elbow.position.z = 0.47;
  // The elbow, with the spine real ones carry on its inner side.
  elbow.add(
    join(
      [
        limb(
          [
            [0, 0, -0.1],
            [0, 0.03, 0.1],
            [0, 0, 0.28],
          ],
          [
            [0.11, 0.11],
            [0.19, 0.18],
            [0.12, 0.12],
          ],
          skin(side + 5),
        ),
        limb(
          [
            [-side * 0.12, 0.04, 0.16],
            [-side * 0.24, 0.05, 0.22],
            [-side * 0.32, 0.05, 0.29],
          ],
          [
            [0.05, 0.05],
            [0.03, 0.03],
            [0.01, 0.01],
          ],
          skin(1),
          8,
        ),
      ],
      mat,
    ),
  );
  const wrist = new THREE.Group();
  wrist.rotation.order = 'YXZ';
  wrist.position.z = 0.24;
  elbow.add(wrist);
  shoulder.add(elbow);
  const teeth = (y: (u: number) => number, z0: number, z1: number, n: number, up: number) =>
    Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1);
      const r = 0.05 * (1 - u * 0.55);
      // Low worn teeth, sunk in the finger.
      return egg([0, y(u) - up * r * 0.45, z0 + (z1 - z0) * u], [r * 1.1, r, r * 1.25], BONE, 8);
    });
  const palm = join(
    [
      // The palm, deep and swollen, running on into the finger that does not move.
      limb(
        [
          [0, 0, -0.04],
          [side * 0.03, 0.02, 0.22],
          [side * 0.03, 0, 0.5],
          [0, -0.05, 0.66],
        ],
        [
          [0.1, 0.09],
          [0.27, 0.19],
          [0.3, 0.2],
          [0.12, 0.1],
        ],
        skin(side + 9),
        18,
      ),
      limb(
        [
          [0, -0.13, 0.42],
          [0, -0.18, 0.68],
          [0, -0.15, 0.92],
          [0, -0.03, 1.12],
        ],
        [
          [0.14, 0.12],
          [0.12, 0.09],
          [0.08, 0.06],
          [0.02, 0.02],
        ],
        skin(side + 11, 0.7),
        12,
      ),
      ...teeth((u) => -0.075 + u * 0.03, 0.66, 0.98, 6, 1),
    ],
    mat,
  );
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.13, 0.55);
  jaw.add(
    join(
      [
        limb(
          [
            [0, 0, -0.06],
            [0, 0.1, 0.16],
            [0, 0.07, 0.38],
            [0, -0.1, 0.58],
          ],
          [
            [0.11, 0.1],
            [0.105, 0.085],
            [0.075, 0.06],
            [0.02, 0.02],
          ],
          skin(side + 13, 0.68),
          12,
        ),
        ...teeth((u) => 0.0 - u * 0.03, 0.14, 0.42, 5, -1),
      ],
      mat,
    ),
  );
  wrist.add(palm, jaw);
  wrist.scale.setScalar(k);
  return { side, shoulder, elbow, wrist, jaw };
}

/** One walking leg along +x: a long flat upper part, then shin, foot and claw as one. */
function leg(seed: number, mat: THREE.Material) {
  const hip = new THREE.Group();
  hip.rotation.order = 'YZX';
  hip.add(
    join(
      [
        limb(
          [
            [-0.1, 0, 0],
            [UPPER * 0.35, 0.03, 0],
            [UPPER, 0, 0],
          ],
          [
            [0.1, 0.07],
            [0.185, 0.08],
            [0.11, 0.07],
          ],
          skin(seed),
          10,
        ),
      ],
      mat,
    ),
  );
  const knee = new THREE.Group();
  knee.position.x = UPPER;
  const at = (k: number) => LOWER * k;
  knee.add(
    join(
      [
        limb(
          [
            [-0.05, 0, 0],
            [at(0.12), 0.05, 0],
            [at(0.27), 0.05, 0],
          ],
          [
            [0.08, 0.06],
            [0.115, 0.075],
            [0.08, 0.06],
          ],
          skin(seed + 0.4),
          10,
        ),
        limb(
          [
            [at(0.23), 0.05, 0],
            [at(0.42), 0.07, 0],
            [at(0.63), 0.05, 0],
          ],
          [
            [0.075, 0.055],
            [0.105, 0.065],
            [0.065, 0.05],
          ],
          skin(seed + 0.7),
          10,
        ),
        limb(
          [
            [at(0.6), 0.05, 0],
            [at(0.8), 0.045, 0],
            [at(1), 0, 0],
          ],
          [
            [0.06, 0.048],
            [0.045, 0.035],
            [0.006, 0.006],
          ],
          skin(seed + 0.9, 0.62),
          8,
        ),
      ],
      mat,
    ),
  );
  hip.add(knee);
  return { hip, knee };
}

/** The bumps and pores of its shell, for the light to catch. */
function grain() {
  return paint(256, (x, y) => {
    const g =
      150 +
      mottle(x * 40, y * 40) * 70 -
      (noise(Math.floor(x * 90), Math.floor(y * 90)) > 0.9 ? 70 : 0);
    return [g, g, g];
  });
}

export interface GoldenCrabView {
  group: THREE.Group;
  update(t: number, c: Crab): void;
  /** How it glows when hit. */
  flare(k: number): void;
  dispose(): void;
}

export function buildGoldenCrab(env: THREE.Texture | null = null): GoldenCrabView {
  const bumpMap = grain();
  const shell = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.62,
    roughness: 0.3,
    envMap: env,
    envMapIntensity: 1.15,
    bumpMap,
    bumpScale: 0.8,
    // A little gold of its own, so it still shines in the dark of the hangar.
    emissive: '#dc9c14',
    emissiveIntensity: OWN_LIGHT,
  });
  const soft = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.12,
    roughness: 0.6,
    envMap: env,
    envMapIntensity: 0.5,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#160a06',
    metalness: 0.1,
    roughness: 0.08,
    envMap: env,
    envMapIntensity: 1.6,
  });

  const group = new THREE.Group();
  const body = new THREE.Group();
  body.rotation.order = 'YXZ';
  group.add(body);
  const { top, belly } = carapace();
  body.add(new THREE.Mesh(top, shell));

  // Under the front: the belly, and the feelers' roots.
  const mouth: THREE.Group[] = [];
  body.add(
    join(
      [
        belly,
        egg([0, -0.13, 0.62], [0.4, 0.15, 0.12], mix(CREAM, GOLD, 0.4)),
        egg([0.13, 0.0, 0.78], [0.05, 0.04, 0.07], GOLD, 8),
        egg([-0.13, 0.0, 0.78], [0.05, 0.04, 0.07], GOLD, 8),
      ],
      soft,
    ),
  );
  // The mouth plates, like two little doors that are never quite still.
  for (const side of [1, -1]) {
    const door = new THREE.Group();
    door.position.set(side * 0.2, -0.12, 0.7);
    door.add(
      join(
        [
          egg([-side * 0.1, 0, 0.03], [0.095, 0.13, 0.045], mix(CREAM, GOLD, 0.55)),
          egg([-side * 0.05, 0.12, 0.06], [0.03, 0.06, 0.03], GOLD, 8),
        ],
        soft,
      ),
    );
    body.add(door);
    mouth.push(door);
  }

  const eyes: { g: THREE.Group; side: number }[] = [];
  const feelers: { g: THREE.Group; side: number }[] = [];
  for (const side of [1, -1]) {
    const g = new THREE.Group();
    g.position.set(side * 0.4, 0.02, 0.68);
    g.add(
      join(
        [
          limb(
            [
              [0, -0.06, 0],
              [side * 0.03, 0.08, 0.03],
              [side * 0.05, 0.22, 0.06],
            ],
            [
              [0.06, 0.06],
              [0.05, 0.05],
              [0.075, 0.075],
            ],
            (u) => mix(GOLD, DEEP, u * 0.5),
            10,
          ),
        ],
        shell,
      ),
    );
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), eyeMat);
    eye.scale.set(0.95, 1.12, 0.95);
    eye.position.set(side * 0.055, 0.29, 0.075);
    g.add(eye);
    body.add(g);
    eyes.push({ g, side });

    const f = new THREE.Group();
    f.position.set(side * 0.24, 0.0, 0.78);
    f.add(
      join(
        [
          limb(
            [
              [0, 0, 0],
              [side * 0.1, 0.12, 0.2],
              [side * 0.28, 0.2, 0.42],
              [side * 0.5, 0.18, 0.58],
            ],
            [
              [0.026, 0.026],
              [0.014, 0.014],
              [0.009, 0.009],
              [0.003, 0.003],
            ],
            (u) => mix(GOLD, DEEP, u),
            6,
          ),
        ],
        shell,
      ),
    );
    body.add(f);
    feelers.push({ g: f, side });
  }

  // The crusher on its right, the cutter on its left.
  const arms = [arm(1, 0.86, shell), arm(-1, 1.18, shell)];
  for (const a of arms) {
    a.shoulder.position.set(a.side * 0.56, -0.1, 0.44);
    body.add(a.shoulder);
  }
  const legs = LEGS.map((spec, n) => {
    const l = leg(n * 1.7, shell);
    l.hip.position.set(spec.hip[0], spec.hip[1] - RIDE, spec.hip[2]);
    if (spec.i === 3) l.hip.scale.setScalar(0.94);
    body.add(l.hip);
    return { ...l, spec };
  });

  let last: { id: number; t: number; pos: [number, number]; yaw: number } | null = null;
  let phase = 0;
  const v: [number, number] = [0, 0];
  let turn = 0;
  let now: CrabPose | null = null;
  const inv = new THREE.Matrix4();
  const foot = new THREE.Vector3();

  const setLimb = (a: ArmView, l: Limb) => {
    a.shoulder.rotation.set(l.lift, a.side * l.out, a.side * l.roll);
    a.elbow.rotation.set(l.elbowLift, a.side * l.elbow, 0);
    a.wrist.rotation.set(l.wristLift, a.side * l.wrist, a.side * l.twist);
    a.jaw.rotation.x = -l.open;
  };

  return {
    group,
    update(t, c) {
      const fresh = last === null || last.id !== c.id || t < last.t || t - last.t > 0.5;
      const dt = fresh || !last ? 0 : t - last.t;
      if (fresh || !last) {
        v[0] = v[1] = turn = 0;
        phase = c.id * 0.31;
        now = null;
      } else if (dt > 0) {
        const [wx, wz] = [(c.pos[0] - last.pos[0]) / dt, (c.pos[1] - last.pos[1]) / dt].map(
          (n) => n / GOLDEN_SIZE,
        );
        const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
        const ease = 1 - Math.exp(-14 * dt);
        v[0] += (wx * k - wz * s - v[0]) * ease;
        v[1] += (wx * s + wz * k - v[1]) * ease;
        const dy = Math.atan2(Math.sin(c.yaw - last.yaw), Math.cos(c.yaw - last.yaw)) / dt;
        turn += (dy - turn) * ease;
        phase += stepRate(Math.hypot(...v) + Math.abs(turn) * 0.5) * dt;
      }
      last = { id: c.id, t, pos: [...c.pos], yaw: c.yaw };
      const speed = Math.hypot(...v);
      const want = poseOf(t, c, speed, v[0]);
      now = now && dt > 0 ? easePose(now, want, 1 - Math.exp(-want.quick * dt)) : want;

      body.position.set(0, RIDE + now.up, now.ahead);
      body.rotation.set(now.pitch, now.yaw, now.roll);
      body.position.y += Math.abs(Math.sin(phase * Math.PI * 2)) * 0.035 * Math.min(1, speed / 3);
      setLimb(arms[0], now.left);
      setLimb(arms[1], now.right);
      for (const { g, side } of eyes) {
        const e = side > 0 ? now.eyeL : now.eyeR;
        g.rotation.set(
          0.12 + now.look * 0.1 + e * 0.2,
          0,
          -side * (0.08 + e * 1.25) + now.look * 0.3,
        );
      }
      feelers.forEach(({ g, side }, i) => {
        g.rotation.set(
          Math.sin(t * 5.1 + i * 2 + c.id) * 0.16 - 0.1,
          Math.sin(t * 3.3 + i * 1.3) * 0.22 * side,
          0,
        );
      });
      mouth.forEach((d, i) => {
        d.rotation.y =
          (i === 0 ? -1 : 1) * (0.12 + 0.12 * Math.sin(t * 9 + i * 0.6) + (now?.chew ?? 0) * 0.3);
      });

      body.updateMatrix();
      inv.copy(body.matrix).invert();
      const air = c.state === 'drop';
      for (const { hip, knee, spec } of legs) {
        const [x, y, z] = footAt(spec, phase, v, turn);
        foot.set(x, y, z);
        if (air) {
          // Off the ground its legs bicycle.
          const q = t * 13 + spec.i * 1.4 + spec.side;
          foot.set(x * 0.92, 0.12 + 0.16 * Math.sin(q), z + 0.16 * Math.cos(q));
        }
        foot.applyMatrix4(inv);
        const k = hip.scale.x;
        const b = bendLeg(hip.position.toArray(), foot.toArray(), UPPER * k, LOWER * k);
        hip.rotation.set(0, b.yaw, b.hip);
        knee.rotation.z = b.knee;
      }
    },
    flare(k) {
      shell.emissiveIntensity = OWN_LIGHT + k;
    },
    dispose() {
      disposeAll(group);
      bumpMap?.dispose();
    },
  };
}

const ease = (a: number, b: number, k: number) => a + (b - a) * k;
/** One pose part of the way to another. */
export function easePose(a: CrabPose, b: CrabPose, k: number): CrabPose {
  const out = { ...b };
  for (const key of Object.keys(b) as (keyof CrabPose)[]) {
    if (key === 'left' || key === 'right') {
      const l = { ...b[key] };
      for (const q of Object.keys(l) as (keyof Limb)[]) l[q] = ease(a[key][q], b[key][q], k);
      out[key] = l;
    } else out[key] = ease(a[key], b[key], k);
  }
  return out;
}
