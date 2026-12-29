/**
 * Crocodile Jack (docs/specs/drive-crocodile-jack.md), the other great boss of Mars beside the Robot
 * Mafia's Don: fat, strong and pleased about it. Taken from Billy the Pineapple's comic, page "Jack
 * Before The Day Begins": the black fur, the flowered shirt, the gold on its chain, the cigar.
 * Asked 2026-12-27: "a fat crocodile gangster with golden chain", "that's exactly the guy I want".
 *
 * He stands on the same bones as the gang (components/tower/robots.ts), so whatever moves them moves
 * him.
 */

import * as THREE from 'three';
import { furOn } from '@/components/dali/fur';
import {
  ball,
  body,
  carve,
  egg,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
} from '@/components/dali/solids';
import { box } from '@/components/pirates/paint';
import {
  type Body,
  CHEST,
  type Frame,
  HEAD,
  HIPS,
  LIMBS,
  type Reach,
  type TowerPose,
  TowerRobot,
} from '@/components/tower/robots';
import { type Coat, PI, type Smith, V } from '@/components/tower/smith';
import { hide, jackHead, leaves, scute } from './head';
import { JACK, jackSkin } from './skin';

const LEGS = LIMBS + 6;
const sides = [1, -1] as const;
const C = (c: string) => new THREE.Color(c);
const [BACK, GREEN, PALE] = [C('#26350f'), C('#4c6220'), C('#8a8a48')];

const FRAME: Frame = {
  scale: 2.6,
  waist: 0.17,
  neck: V(0, 0.6, 0.08),
  arms: sides.map((s) => ({ at: V(s * 0.42, 0.44, 0), upper: 0.36, fore: 0.37 })),
  hip: V(0.18, -0.04, 0),
  thigh: 0.41,
  shin: 0.42,
  heel: 0,
};

/* ── Fur ──────────────────────────────────────────────────── */

const [ROOT, TIP] = [C('#040404'), C('#15100d')];
/** How richly he is made: for a phone, for a computer, or for a picture of him alone. */
type Grade = 0 | 1 | 2;
const FULL = 2;
/** A coat of hair on a solid, over a skin already as dark as its roots. */
function fur(
  m: Smith,
  f: Solid,
  [lo, hi]: [P3, P3],
  h: number,
  hairs: number,
  long: number,
  way: (p: THREE.Vector3) => THREE.Vector3,
  grade: Grade,
) {
  const skin = skinOf(f, lo, hi, h * 1.6);
  const coat = furOn(
    skin,
    {
      count: hairs * [0.45, 1.9, 1][grade],
      long: (_, r) => long * (0.55 + 0.75 * r),
      // Black, with one hair in six gone brown at the tip so the light finds it.
      tint: (_, u, r) => ROOT.clone().lerp(TIP, u * u * (r > 0.83 ? 1.5 : 0.42)),
      lay: (p) => way(p),
      wide: [0.0052, 0.003, 0.0034][grade],
      lift: 0.75,
      seed: 7 + hairs,
    },
    grade === FULL,
  );
  m.add(coat, JACK.fur, undefined, 1, coat.attributes.color.array as Float32Array);
  m.add(skin, { colour: '#0a0807', paint: JACK.wool.paint });
}

/* ── His body ─────────────────────────────────────────────── */

/** From the shoulders to under the belly, which goes out ahead of him over his belt. */
const TORSO = body([
  [egg([0, 0.08, 0.13], [0.485, 0.375, 0.5]), 0],
  [egg([0, 0.36, 0.05], [0.4, 0.25, 0.27]), 0.12],
  [rod([-0.33, 0.44, -0.01], [0.33, 0.44, -0.01], 0.15), 0.1],
  [egg([0, 0.54, 0.02], [0.23, 0.13, 0.19]), 0.1],
]);
/** Half the width of his open collar at height y. */
const open = (y: number) => 0.012 + 0.42 * Math.max(0, y - 0.33);
const SHIRT: Solid = (x, y, z) =>
  carve(
    // It pulls between the buttons.
    TORSO(x, y, z) - 0.004 * Math.max(0, Math.sin(y * 46)) * Math.exp(-((x / 0.09) ** 2)),
    -Math.max(Math.abs(x) - open(y), 0.33 - y, -z),
    0.01,
  );

export function shirt(m: Smith, h: number, cloth: Coat = JACK.shirt) {
  const box3: [P3, P3] = [
    [-0.62, -0.34, -0.44],
    [0.62, 0.7, 0.72],
  ];
  hide(
    m,
    (x, y, z) => Math.max(TORSO(x, y, z) + 0.014, 0.2 - y),
    [-0.4, 0.18, -0.3],
    [0.4, 0.7, 0.4],
    h,
    (_, y) => GREEN.clone().lerp(PALE, 0.75 - 0.3 * smooth(0.45, 0.65, y)),
    () => 0.5,
  );
  m.add(skinOf(SHIRT, ...box3, h * 1.3), cloth);
  const on = (x: number, y: number, out: number) =>
    leaves(TORSO, V(x, y, 0), V(0, 0, 1), 0.8).add(V(0, 0, out));
  // The strip it buttons on, and small gold buttons.
  const strip = [0.33, 0.24, 0.14, 0.04, -0.05, -0.13].map((y) => on(0.012, y, 0.001));
  m.tube(strip, 0.005, JACK.shade, { seg: 30, sides: 6 });
  for (const y of [0.28, 0.17, 0.06, -0.05])
    m.ball(0.0105, JACK.gold, on(0, y, 0.006), V(1, 1, 0.5));
  // The collar: two long points laid open on his chest.
  m.both((s) => {
    const edge = (y: number, u: number) => {
      const x = s * (open(y) + 0.004 + u * 0.15 * smooth(0.34, 0.56, y) * smooth(0.72, 0.5, y));
      return on(x, y - 0.07 * u, 0.012 + 0.016 * Math.sin(u * PI));
    };
    const [nu, nv] = [10, 16];
    const top: THREE.Vector3[] = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) top.push(edge(0.345 + (j / nv) * 0.25, i / nu));
    const g = new THREE.BufferGeometry().setFromPoints(top);
    const index: number[] = [];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        const quad = [a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1];
        index.push(...(s > 0 ? quad : quad.reverse()));
      }
    g.setIndex(index);
    g.computeVertexNormals();
    m.add(g, cloth);
  });
}

/** Thick gold on his chest: one plain chain, and one with a coin. */
export function gold(m: Smith) {
  const chain = (wide: number, low: number, link: number, out: number) => {
    const pts = Array.from({ length: 23 }, (_, i) => {
      const t = (i / 22) * 2 - 1;
      const x = t * wide;
      const y = low + (0.585 - low) * Math.abs(t) ** 1.7;
      return leaves(TORSO, V(x, y, 0), V(0, 0, 1), 0.8).add(V(0, 0, out));
    });
    m.chain(pts, link, JACK.gold);
  };
  chain(0.165, 0.37, 0.017, 0.014);
  chain(0.2, 0.235, 0.0265, 0.022);
  const at = leaves(TORSO, V(0, 0.13, 0), V(0, 0, 1), 0.8);
  m.at(at.add(V(0, 0, 0.03)), [-0.12, 0, 0], () => {
    m.at(V(0, 0.082, -0.002), [0, PI / 2, 0], () => m.ring(0.02, 0.0065, JACK.gold));
    // One heavy coin: a raised rim and a ring of pearls round a plain, rounded field.
    m.at(V(0, 0, 0), [PI / 2, 0, 0], () => {
      m.turned(
        [
          [0, -0.011],
          [0.082, -0.011],
          [0.088, -0.006],
          [0.088, 0.008],
          [0.084, 0.013],
          [0.076, 0.013],
          [0.072, 0.004],
          [0.05, 0.012],
          [0.025, 0.0165],
          [0, 0.018],
        ],
        JACK.gold,
        48,
      );
    });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * PI * 2;
      m.ball(0.0034, JACK.gold, V(Math.cos(a) * 0.064, Math.sin(a) * 0.064, 0.008));
    }
  });
}

/* ── The coat ─────────────────────────────────────────────── */

/** Half of how far it hangs open at height y on his chest. */
const ajar = (y: number) => 0.275 + 0.09 * smooth(0.3, -0.1, y) - 0.06 * smooth(0.35, 0.6, y);
const COAT_BACK: Solid = (x, y, z) => {
  const d = TORSO(x, y, z);
  return Math.max(d - 0.05, -(d - 0.012), z > -0.02 ? ajar(y) - Math.abs(x) : -1, -0.2 - y);
};
/** The great collar: up from the hem, over the shoulders and round behind his neck. */
const COLLAR = (() => {
  const half: P3[] = [
    [0.42, -0.22, 0.37],
    [0.41, -0.02, 0.475],
    [0.365, 0.16, 0.455],
    [0.302, 0.32, 0.335],
    [0.262, 0.47, 0.2],
    [0.25, 0.6, 0.06],
    [0.19, 0.67, -0.1],
    [0, 0.69, -0.17],
  ];
  const thick = [0.06, 0.075, 0.088, 0.1, 0.108, 0.108, 0.105, 0.105];
  return body(
    sides.flatMap((s) =>
      half
        .slice(1)
        .map((p, i): [Solid, number] => [
          rod(
            [half[i][0] * s, half[i][1], half[i][2]],
            [p[0] * s, p[1], p[2]],
            thick[i],
            thick[i + 1],
          ),
          0.05,
        ]),
    ),
  );
})();
/** Below the waist, on his hips: open ahead, longer behind, in a few deep folds. */
const SKIRT: Solid = (x, y, z) => {
  const u = smooth(0.2, -0.62, y);
  const a = Math.atan2(x, z + 0.02);
  const fold = 1 + 0.055 * u * Math.sin(a * 7 + 1) + 0.03 * u * Math.sin(a * 12);
  const [rx, rz] = [(0.44 + 0.13 * u) * fold, (0.355 + 0.15 * u) * fold];
  const k = Math.hypot(x / rx, (z - 0.02) / rz);
  const d = (k - 1) * Math.min(rx, rz);
  const front = 0.86 + 0.2 * u;
  return Math.max(Math.abs(d) - 0.022, y - 0.2, -0.64 - y, (front - Math.abs(a)) * 0.35);
};
const down = (p: THREE.Vector3) => V(p.x * 0.25, -1, p.z * 0.2);

function coat(m: Smith, h: number, grade: Grade) {
  m.on(CHEST, () => {
    fur(
      m,
      COAT_BACK,
      [
        [-0.66, -0.3, -0.42],
        [0.66, 0.76, 0.72],
      ],
      h * 1.3,
      26000,
      0.05,
      down,
      grade,
    );
    fur(
      m,
      COLLAR,
      [
        [-0.56, -0.34, -0.36],
        [0.6, 0.86, 0.64],
      ],
      h * 1.3,
      30000,
      0.082,
      // Out from the opening, and down.
      (p) => V(Math.sign(p.x) * 0.75, -0.7, p.z > 0.1 ? 0.25 : -0.6),
      grade,
    );
  });
  m.on(HIPS, () =>
    fur(
      m,
      SKIRT,
      [
        [-0.66, -0.7, -0.62],
        [0.66, 0.26, 0.6],
      ],
      h * 1.3,
      34000,
      0.055,
      down,
      grade,
    ),
  );
}

/* ── Arms and hands ───────────────────────────────────────── */

/** How bent each finger is, and what he does with the hand. */
type Grip = 'glass' | 'cigar';

/** A thick green hand: fingers down -y, thumb ahead (+z), the palm looking in. */
function paw(m: Smith, s: number, grip: Grip, h: number) {
  // The palm looks along -x * s.
  const at = (inward: number, y: number, z: number): P3 => [-s * inward, y, z];
  const parts: [Solid, number][] = [
    [rod([0, 0.05, 0], [0, -0.03, 0], 0.06, 0.056), 0],
    [box([0, -0.085, 0.002], [0.034, 0.058, 0.066], 0.032), 0.05],
  ];
  const nails: [P3, P3][] = [];
  const rings: [P3, P3][] = [];
  for (let i = 0; i < 4; i++) {
    const z = 0.054 - i * 0.036;
    const long = [0.95, 1.06, 1, 0.82][i];
    const held = grip === 'glass' || i > 1;
    // Round the glass, or two straight for the cigar and two folded away.
    const line: P3[] =
      grip === 'glass'
        ? [at(0, -0.135, z), at(0.045, -0.214, z), at(0.1, -0.231, z), at(0.15, -0.208, z)]
        : held
          ? [
              at(0, -0.135, z),
              at(0.03, -0.185 * long, z),
              at(0.082, -0.178 * long, z),
              at(0.108, -0.14, z),
            ]
          : [
              at(0, -0.135, z),
              at(0.008, -0.19 * long, z * 1.12),
              at(0.026, -0.236 * long, z * 1.15),
              at(0.048, -0.262 * long, z * 1.15),
            ];
    for (let k = 0; k < 3; k++)
      parts.push([
        rod(line[k], line[k + 1], 0.0225 - k * 0.002, 0.0205 - k * 0.002),
        k ? 0.008 : 0.016,
      ]);
    nails.push([line[2], line[3]]);
    if (i === 0 || i === 2) rings.push([line[0], line[1]]);
  }
  const thumb: P3[] =
    grip === 'glass'
      ? [at(0.0, -0.06, 0.05), at(0.07, -0.069, 0.08), at(0.125, -0.077, 0.074)]
      : [at(0.0, -0.06, 0.05), at(0.035, -0.115, 0.09), at(0.05, -0.17, 0.075)];
  parts.push(
    [rod(thumb[0], thumb[1], 0.03, 0.025), 0.03],
    [rod(thumb[1], thumb[2], 0.025, 0.018), 0.01],
  );
  nails.push([thumb[1], thumb[2]]);
  hide(
    m,
    body(parts),
    [-0.21, -0.31, -0.13],
    [0.21, 0.12, 0.15],
    h * 0.7,
    (x) =>
      GREEN.clone()
        .lerp(PALE, 0.75 * smooth(-0.005, 0.03, -s * x))
        .lerp(BACK, 0.5 * smooth(0.005, 0.03, s * x)),
    () => 0.05,
  );
  // Short dark claws, and rings.
  for (const [a, b] of nails) {
    const [p, q] = [V(...a), V(...b)];
    const way = q.clone().sub(p).normalize();
    m.bar(
      q.clone().addScaledVector(way, 0.004),
      q.clone().addScaledVector(way, 0.036),
      0.0125,
      0.003,
      JACK.shade,
      9,
    );
  }
  for (const [a, b] of rings) {
    const [p, q] = [V(...a), V(...b)];
    const way = q.clone().sub(p).normalize();
    const turn = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), way),
      'YXZ',
    );
    const mid = p.lerp(q, 0.5);
    m.at(mid, [turn.x, turn.y, turn.z], () => {
      m.ring(0.0225, 0.0058, JACK.gold);
      m.ring(0.0225, 0.0045, JACK.gold);
    });
    m.ball(0.011, JACK.gold, mid.clone().add(V(s * 0.025, 0, 0)), V(0.6, 1, 1));
  }
  if (grip === 'glass') drink(m, V(-s * 0.095, -0.15, 0));
  else cigar(m, V(-s * 0.012, -0.213, 0.041), -s);
}

/** A heavy cut glass of golden juice, standing along +z in his hand. */
function drink(m: Smith, at: THREE.Vector3) {
  m.at(at, [PI / 2, 0, 0], () => {
    const [r, tall] = [0.057, 0.205];
    m.at(V(0, -0.05, 0), [0, 0, 0], () => {
      m.add(
        new THREE.CylinderGeometry(r * 0.93, r * 0.86, 0.15, 28).translate(0, 0.089, 0),
        JACK.juice,
      );
      const ice = new THREE.BoxGeometry(0.034, 0.034, 0.034).rotateX(0.5).rotateZ(0.6);
      m.add(ice.toNonIndexed().translate(0.012, 0.163, 0.01), {
        colour: '#ffd98a',
        paint: JACK.juice.paint,
      });
      const wall = new THREE.LatheGeometry(
        [
          [0.001, 0],
          [r * 0.95, 0],
          [r, 0.012],
          [r * 1.06, tall],
          [r * 0.99, tall],
          [r * 0.94, 0.016],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        20,
      );
      m.dome(wall, null, '#8a6228');
      m.at(V(0, tall, 0), [PI / 2, 0, 0], () => m.ring(r * 1.03, 0.0032, JACK.gold));
    });
  });
}

/** Between two fingers, lit. `way` is the side its end looks out of. */
function cigar(m: Smith, at: THREE.Vector3, way: number) {
  m.at(at, [0, 0, 0], () => {
    const [a, b] = [V(-way * 0.075, 0.012, 0), V(way * 0.115, -0.012, 0)];
    const g = skinOf(
      rod([a.x, a.y, a.z], [b.x, b.y, b.z], 0.0155, 0.0185),
      [-0.15, -0.04, -0.03],
      [0.15, 0.04, 0.03],
      0.0055,
    );
    m.add(g, JACK.leaf);
    m.bar(a.clone().lerp(b, 0.24), a.clone().lerp(b, 0.36), 0.0185, 0.0188, JACK.gold, 16);
    m.ball(0.0182, { colour: '#8a8078', paint: JACK.wool.paint }, b, V(0.75, 1, 1));
    m.ball(0.0155, JACK.ember, b.clone().add(V(way * 0.007, 0, 0)), V(0.8, 1, 1));
    m.halo(b.clone().add(V(way * 0.02, 0, 0)), 0.16, '#ff6a20');
  });
}

function sleeve(m: Smith, i: number, h: number, grade: Grade) {
  const s = sides[i];
  const { upper, fore } = FRAME.arms[i];
  const bone = LIMBS + i * 3;
  m.on(bone, () => {
    const f = body([
      [rod([-s * 0.02, 0.0, 0], [0, -upper, 0], 0.165, 0.128), 0],
      [ball([0, -upper * 0.45, 0.01], 0.15), 0.08],
    ]);
    fur(
      m,
      f,
      [
        [-0.24, -0.56, -0.24],
        [0.24, 0.24, 0.24],
      ],
      h * 1.3,
      15000,
      0.045,
      () => V(0, -1, 0),
      grade,
    );
  });
  m.on(bone + 1, () => {
    const f = body([
      [rod([0, 0, 0], [0, -fore * 0.68, 0], 0.13, 0.113), 0],
      // The deep cuff.
      [rod([0, -fore * 0.7, 0], [0, -fore * 0.76, 0], 0.112, 0.114), 0.03],
    ]);
    fur(
      m,
      f,
      [
        [-0.2, -0.46, -0.2],
        [0.2, 0.19, 0.2],
      ],
      h * 1.3,
      14000,
      0.05,
      () => V(0, -1, 0),
      grade,
    );
    // The wrist: a flowered cuff, and a watch on the left or a bracelet on the right.
    m.bar(V(0, -fore * 0.7, 0), V(0, -fore * 0.9, 0), 0.08, 0.077, JACK.shirt, 24);
    m.at(V(0, -fore * 0.95, 0), [PI / 2, 0, 0], () => {
      if (s > 0) {
        for (const z of [-0.016, 0, 0.016])
          m.at(V(0, 0, z), [0, 0, 0], () => m.ring(0.064, 0.0105, JACK.gold));
      } else {
        const loop = Array.from({ length: 14 }, (_, k) =>
          V(Math.cos((k / 14) * PI * 2) * 0.069, Math.sin((k / 14) * PI * 2) * 0.069, 0),
        );
        m.chain(loop, 0.0175, JACK.gold, true);
      }
    });
    if (s > 0)
      m.at(V(0.07, -fore * 0.95, 0), [0, PI / 2, 0], () => {
        m.at(V(), [PI / 2, 0, 0], () =>
          m.turned(
            [
              [0, -0.008],
              [0.04, -0.008],
              [0.045, 0.004],
              [0.04, 0.015],
              [0.033, 0.015],
              [0.031, 0.01],
              [0, 0.01],
            ],
            JACK.gold,
            32,
          ),
        );
        m.ball(0.031, JACK.shade, V(0, 0, 0.011), V(1, 1, 0.12));
        m.bar(V(0, 0, 0.016), V(0.0, 0.021, 0.016), 0.002, 0.0015, JACK.gold, 6);
        m.bar(V(0, 0, 0.016), V(0.014, -0.005, 0.016), 0.002, 0.0015, JACK.gold, 6);
      });
  });
  m.on(bone + 2, () => paw(m, s, s > 0 ? 'glass' : 'cigar', h));
}

/* ── From the belt down ───────────────────────────────────── */

const SEAT = body([
  [egg([0, 0.0, 0.01], [0.39, 0.2, 0.36]), 0],
  [rod([-0.18, -0.06, 0], [0.18, -0.06, 0], 0.19), 0.08],
]);

function trousers(m: Smith, h: number) {
  const wool = (f: Solid, lo: P3, hi: P3) => m.add(skinOf(f, lo, hi, h * 1.7), JACK.wool);
  m.on(HIPS, () => {
    wool(SEAT, [-0.45, -0.32, -0.4], [0.45, 0.26, 0.4]);
    // The belt goes under the belly, and the buckle carries the weight.
    const round = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * PI * 2;
      const y = -0.035 - 0.045 * Math.cos(a);
      return leaves(SEAT, V(0, y, 0), V(Math.sin(a), 0, Math.cos(a)), 0.7).multiply(
        V(1.012, 1, 1.012),
      );
    });
    for (const y of [-0.021, 0, 0.021])
      m.add(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            round.map((p) => p.clone().add(V(0, y, 0))),
            true,
          ),
          90,
          0.0165,
          7,
          true,
        ),
        JACK.boot,
      );
    m.at(round[0].clone().add(V(0, 0, 0.02)), [0.12, 0, 0], () => {
      const frame: Solid = (x, y, z) =>
        Math.max(
          box([0, 0, 0], [0.066, 0.05, 0.012], 0.01)(x, y, z),
          -box([0, 0, 0], [0.047, 0.031, 0.05], 0.006)(x, y, z),
        );
      m.add(
        skinOf(frame, [-0.08, -0.065, -0.025], [0.08, 0.065, 0.025], Math.min(h, 0.01) * 0.7),
        JACK.gold,
      );
      m.bar(V(-0.055, 0, 0.008), V(0.045, 0, 0.012), 0.0075, 0.0065, JACK.gold, 10);
    });
  });
  sides.forEach((s, i) => {
    const bone = LEGS + i * 3;
    m.on(bone, () =>
      wool(
        rod([-s * 0.01, 0.02, 0], [0, -FRAME.thigh, 0], 0.195, 0.142),
        [-0.24, -0.6, -0.24],
        [0.24, 0.26, 0.24],
      ),
    );
    m.on(bone + 1, () => {
      // Two folds stand on the boot.
      const f = body([
        [rod([0, 0, 0], [0, -FRAME.shin * 0.78, 0.0], 0.142, 0.122), 0],
        [rod([0, -FRAME.shin * 0.6, 0.015], [0, -FRAME.shin * 0.62, 0.015], 0.13), 0.02],
        [rod([0, -FRAME.shin * 0.8, 0.012], [0, -FRAME.shin * 0.82, 0.012], 0.131), 0.02],
      ]);
      wool(
        (x, y, z) => Math.max(f(x, y, z), -FRAME.shin * 0.93 - y),
        [-0.2, -0.45, -0.2],
        [0.2, 0.19, 0.2],
      );
    });
    m.on(LEGS + 6 + i, () => boot(m, s, h));
  });
}

function boot(m: Smith, s: number, h: number) {
  const f = body([
    [rod([0, 0.14, -0.01], [0, 0.0, -0.01], 0.088, 0.09), 0],
    [egg([s * 0.008, 0.008, 0.11], [0.098, 0.07, 0.16]), 0.08],
    [egg([s * 0.012, 0.0, 0.215], [0.085, 0.054, 0.085]), 0.05],
    [egg([0, 0.0, -0.05], [0.085, 0.07, 0.08]), 0.05],
  ]);
  m.add(
    skinOf(
      (x, y, z) => Math.max(f(x, y, z), -0.024 - y),
      [-0.14, -0.05, -0.17],
      [0.15, 0.26, 0.34],
      h * 1.1,
    ),
    JACK.boot,
  );
  // The sole and its heel, and a gold plate on the toe.
  const sole: Solid = (x, y, z) => Math.max(f(x, 0, z) - 0.012, Math.abs(y + 0.033) - 0.011);
  m.add(skinOf(sole, [-0.15, -0.06, -0.18], [0.16, 0.0, 0.35], h * 0.9), JACK.shade);
  m.block([0.15, 0.026, 0.11], V(0, -0.037, -0.06), JACK.shade, 0.2);
  for (let i = 0; i < 5; i++) {
    const y = 0.1 - i * 0.02;
    const z = leaves(f, V(0, y, 0.02), V(0, 0.25 + 0.16 * i, 1), 0.4);
    m.bar(
      z.clone().add(V(-0.03, 0, 0)),
      z.clone().add(V(0.03, 0.004, 0)),
      0.0055,
      0.0055,
      JACK.leaf,
      7,
    );
    m.both((q) => m.ball(0.007, JACK.gold, z.clone().add(V(q * 0.034, 0, -0.004))));
  }
}

/** A thick tail out from under the coat, lying on the floor behind him and round to his left. */
function tail(m: Smith, h: number) {
  const floor = -0.8;
  const line: P3[] = [
    [0, -0.08, -0.2],
    [0.02, -0.34, -0.36],
    [0.07, -0.6, -0.52],
    [0.2, floor + 0.06, -0.7],
    [0.42, floor + 0.05, -0.76],
    [0.64, floor + 0.04, -0.66],
    [0.8, floor + 0.03, -0.46],
    [0.86, floor + 0.02, -0.26],
  ];
  const curve = new THREE.CatmullRomCurve3(line.map((p) => V(...p)));
  const n = 18;
  const thick = (u: number) => 0.155 * (1 - u) ** 0.8 + 0.014;
  const parts = Array.from({ length: n }, (_, i): [Solid, number] => {
    const [a, b] = [curve.getPoint(i / n), curve.getPoint((i + 1) / n)];
    return [rod([a.x, a.y, a.z], [b.x, b.y, b.z], thick(i / n), thick((i + 1) / n)), 0.03];
  });
  m.on(HIPS, () => {
    hide(
      m,
      body(parts),
      [-0.25, -1.0, -1.0],
      [1.0, 0.16, 0.05],
      h * 1.5,
      (_, y) => GREEN.clone().lerp(BACK, 0.4 + 0.5 * smooth(floor, floor + 0.2, y)),
      () => 0.55,
    );
    for (let i = 5; i < 25; i++) {
      const u = i / 26;
      const p = curve.getPoint(u);
      const way = curve.getTangent(u);
      const out = V(0, 1, -0.55 * (1 - smooth(0.2, 0.5, u)))
        .addScaledVector(way, -way.y)
        .normalize();
      const side = way.clone().cross(out);
      const r = thick(u);
      for (const q of u < 0.62 ? [-0.5, 0.5] : [0]) {
        const o = out.clone().addScaledVector(side, q).normalize();
        scute(m, p.clone().addScaledVector(o, r * 0.97), o, way, 0.022 + r * 0.24);
      }
    }
  });
}

function jack(m: Smith) {
  const grade: Grade = m.fine > 0.8 ? FULL : m.fine > 0.6 ? 1 : 0;

  /** A cell of his skin (m, in a man's size). */
  const h = [0.036, 0.02, 0.0085][grade];
  m.on(HEAD, () => jackHead(m, [0.024, 0.0135, 0.007][grade]));
  m.on(CHEST, () => {
    shirt(m, h);
    gold(m);
  });
  coat(m, h, grade);
  sides.forEach((_, i) => {
    sleeve(m, i, h, grade);
  });
  trousers(m, h);
  tail(m, h);
}

export const JACK_BODY: Body = { frame: FRAME, build: jack, skin: jackSkin };

/* ── How he stands ────────────────────────────────────────── */

const hand = (at: P3, pole: P3, grip?: P3): Reach => ({
  at: V(...at),
  pole: V(...pole),
  ...(grip && { grip: V(...grip).normalize() }),
});

export type JackPose = 'toast' | 'pleased';
export const JACK_POSES: Record<JackPose, TowerPose> = {
  /** The juice held out to you, the cigar up beside his grin. */
  toast: {
    hips: V(0.02, 0.88, 0),
    turn: [0, 0.1, -0.02],
    chest: [-0.05, 0.06, 0.02],
    head: [0.02, -0.72, 0.05],
    hands: [
      hand([0.5, 1.17, 0.5], [1, -0.7, -0.3], [0.1, 1, 0.0]),
      hand([-0.68, 1.36, 0.36], [-0.9, -0.9, -0.2]),
    ],
    feet: [hand([0.27, 0.05, 0.12], [0.4, 0, 1]), hand([-0.25, 0.05, -0.04], [-0.45, 0, 1])],
  },
  /** At his ease, both hands low. */
  pleased: {
    hips: V(-0.02, 0.88, 0),
    turn: [0, -0.08, 0.02],
    chest: [-0.03, 0, -0.02],
    head: [0.06, 0.35, -0.03],
    hands: [
      hand([0.46, 1.0, 0.44], [1, -0.4, -0.4], [0.05, 1, 0.05]),
      hand([-0.62, 0.92, 0.3], [-1, -0.2, -0.4]),
    ],
    feet: [hand([0.26, 0.05, 0.0], [0.45, 0, 1]), hand([-0.26, 0.05, 0.12], [-0.4, 0, 1])],
  },
};

/** Jack, ready to stand in a scene: feet on y 0, facing +z, metres. */
export function crocodileJack(env: THREE.Texture | null = null, fine = 1): TowerRobot {
  const r = new TowerRobot(JACK_BODY, env, fine);
  r.pose(JACK_POSES.toast);
  return r;
}

/** Breathing: a pose a moment later, his belly and his glass going slowly up and down. */
export function idle(pose: TowerPose, t: number): TowerPose {
  const b = Math.sin(t * 1.3);
  const look = Math.sin(t * 0.37) * 0.09;
  const add = (a: [number, number, number] | undefined, x: number, y: number, z: number) =>
    [(a?.[0] ?? 0) + x, (a?.[1] ?? 0) + y, (a?.[2] ?? 0) + z] as [number, number, number];
  return {
    ...pose,
    hips: pose.hips.clone().add(V(Math.sin(t * 0.5) * 0.012, -0.004 + 0.004 * b, 0)),
    chest: add(pose.chest, -0.018 * b, 0.02 * Math.sin(t * 0.5), 0),
    head: add(pose.head, 0.012 * b, look, 0),
    hands: pose.hands.map((r, i) => ({
      ...r,
      at: r.at.clone().add(V(0, 0.01 * Math.sin(t * 1.3 - 0.5 - i), 0.008 * b)),
    })),
  };
}
