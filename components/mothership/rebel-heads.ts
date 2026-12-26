/**
 * The robot heads of the Rebels (docs/specs/drive-mothership.md, "The Rebels"): a dark visor with one
 * warm line of light across it, plates on the jaw, a round piece at each ear. The Hunter's came first,
 * under his hat. Asked 2026-12-26, with a picture of it: "Show me more robot heads like that without
 * the cowboy hat … also with antennas on the side, a bit going back … just to see variations."
 *
 * A head stands round its own origin, the middle of the skull, looking along +z: about 0.09 m to each
 * side, the crown at 0.18, the neck at -0.13, for a body of 1.8 m.
 */

import * as THREE from 'three';
import { BRONZE, DARK, LINE, type Mats } from '@/components/mothership/metals';
import {
  clamp,
  cord,
  ease,
  mix,
  Piece,
  type Point,
  plate,
  put,
  type Stuff,
  sheet,
  through,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type HeadKind = 'plain' | 'swept' | 'fin' | 'tall' | 'lone' | 'blade';
export const HEAD_KINDS: HeadKind[] = ['plain', 'swept', 'fin', 'tall', 'lone', 'blade'];

/** Its metals: the plates, the darker ones between them, and the paint left on its crown. */
interface Tone {
  main: string;
  second: string;
  crown: string;
}
const HUNTER: Tone = { main: BRONZE, second: '#5d4636', crown: BRONZE };
const TONES: Record<HeadKind, Tone> = {
  plain: HUNTER,
  swept: { main: '#8d8074', second: '#4a4038', crown: '#8d8074' },
  fin: { main: '#80583a', second: '#4e3626', crown: '#6b3f35' },
  tall: { main: '#4c4038', second: '#7a5a40', crown: '#3b322c' },
  lone: { main: '#8a6a48', second: '#54402f', crown: '#a87a3c' },
  blade: { main: '#6a5546', second: '#3a2f28', crown: '#574539' },
};

/** The skull under the plates, as half its width at each height, chin to brow. */
const line = through([
  [0.045, -0.135],
  [0.062, -0.12],
  [0.073, -0.08],
  [0.083, -0.02],
  [0.09, 0.04],
  [0.09, 0.09],
  [0.07, 0.14],
  [0.02, 0.16],
]);
const wide = (y: number) => {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (line(m).y < y) lo = m;
    else hi = m;
  }
  return line(lo).x;
};
/** Round the head at one height, `a` from the nose: flat cheeks, a ridge in front, longer than wide. */
const round = (a: number, r: number, y: number, off: number) => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const jut = c > 0 ? 1.28 - 0.1 * ease(y, -0.02, -0.12) : 1.22;
  const k = 1 / (Math.abs(s) ** 2.6 + Math.abs(c) ** 2.6) ** (1 / 2.6);
  const w = r * mix(1, k, 0.55);
  return V(s * (w + off), y, c * (w * jut + off));
};
const on = (a: number, y: number, off: number) => round(a, wide(clamp(y, -0.13, 0.155)), y, off);
const R = 0.1;
const face = (x: number, y: number, off: number) => on(x / R, y, off);
/** The bare crown: `q` climbs from the brow (0) to the very top (1). */
const crown = (a: number, q: number, off: number) => {
  const up = (clamp(q, 0, 1) * Math.PI) / 2;
  return round(a, (0.092 + off) * Math.cos(up), 0.085 + (0.092 + off) * Math.sin(up), 0);
};
/** Over the top along the middle, from the brow (0) to the back of the head (1), `x` to the side. */
const over = (x: number, t: number, off: number) => {
  const up = t * Math.PI;
  const r = 0.092 + off - x * x * 3.5;
  const c = Math.cos(up);
  return V(x, 0.085 + r * Math.sin(up), c * r * (c > 0 ? 1.28 : 1.22));
};
const mirror = (outline: Point[]) => outline.map(([x, y]): Point => [-x, y]);

function both(
  p: Piece,
  outline: Point[],
  bend: { off?: number; thick?: number; bevel?: number; fine?: number; cuts?: number },
  colour: string,
  stuff: Stuff = 'metal',
  surface = face,
) {
  p.add(stuff, plate(outline, surface, bend), colour);
  p.add(stuff, plate(mirror(outline), surface, bend), colour);
}

/** The dark glass, and the one line of light on it, thinner to its ends. */
function visor(p: Piece, outline: Point[], at: (x: number) => number, half = 0.112) {
  p.add(
    'glass',
    plate(outline, face, { off: 0.012, thick: 0.004, bevel: 0.003, fine: 0.022 }),
    '#3a1c0c',
  );
  const beam = (off: number) =>
    Array.from({ length: 25 }, (_, i) => {
      const x = mix(-half, half, i / 24);
      return face(x, at(x / 0.11), off);
    });
  p.add('glow', cord(beam(0.0195), 0.0046, false, 6, 1), LINE, 2);
  p.add('glow', cord(beam(0.0215), 0.0022, false, 6, 1), '#ffe0b0', 1.6);
}
/** The Hunter's visor: one smooth curved glass from ear to ear, down to a blunt point. */
const WIDE: Point[] = [
  [-0.128, 0.078],
  [0.128, 0.078],
  [0.135, 0.05],
  [0.11, 0.004],
  [0.05, -0.022],
  [0, -0.03],
  [-0.05, -0.022],
  [-0.11, 0.004],
  [-0.135, 0.05],
];

function brow(p: Piece, tone: Tone) {
  p.add(
    'metal',
    plate(
      [
        [-0.14, 0.108],
        [0.14, 0.108],
        [0.142, 0.08],
        [0.05, 0.07],
        [0, 0.064],
        [-0.05, 0.07],
        [-0.142, 0.08],
      ],
      face,
      { off: 0.014, thick: 0.007, fine: 0.022, cuts: 9 },
    ),
    tone.main,
  );
}

/** Cheeks, jaw, snout and chin. */
function jaw(p: Piece, tone: Tone) {
  both(
    p,
    [
      [0.108, -0.002],
      [0.142, 0.044],
      [0.168, 0.03],
      [0.158, -0.052],
      [0.1, -0.07],
      [0.078, -0.03],
    ],
    { off: 0.01, thick: 0.008 },
    tone.main,
  );
  both(
    p,
    [
      [0.018, -0.036],
      [0.064, -0.024],
      [0.084, -0.066],
      [0.066, -0.092],
      [0.03, -0.084],
    ],
    { off: 0.01, thick: 0.009 },
    tone.second,
  );
  both(
    p,
    [
      [0.034, -0.094],
      [0.07, -0.1],
      [0.104, -0.078],
      [0.12, -0.1],
      [0.08, -0.128],
      [0.034, -0.13],
    ],
    { off: 0.008, thick: 0.009 },
    tone.main,
  );
  // The snout: a narrow plate, three slots in it, and a chin guard.
  p.add(
    'metal',
    plate(
      [
        [-0.016, -0.034],
        [0.016, -0.034],
        [0.026, -0.086],
        [0.014, -0.098],
        [-0.014, -0.098],
        [-0.026, -0.086],
      ],
      face,
      { off: 0.016, thick: 0.009, fine: 0.012 },
    ),
    tone.main,
  );
  for (const y of [-0.05, -0.063, -0.076])
    p.add(
      'metal',
      plate(
        [
          [-0.011, y + 0.003],
          [0.011, y + 0.003],
          [0.012, y - 0.003],
          [-0.012, y - 0.003],
        ],
        face,
        { off: 0.0285, thick: 0.001, bevel: 0.0005, fine: 0.01 },
      ),
      '#0c0907',
    );
  p.add(
    'metal',
    plate(
      [
        [-0.03, -0.1],
        [0.03, -0.1],
        [0.032, -0.13],
        [0.018, -0.14],
        [-0.018, -0.14],
        [-0.032, -0.13],
      ],
      face,
      { off: 0.014, thick: 0.01 },
    ),
    tone.second,
  );
}

/** Round ear pieces: a wide dish, rings, and a boss. */
function ears(p: Piece, tone: Tone) {
  for (const s of [1, -1]) {
    const ear = new THREE.LatheGeometry(
      (
        [
          [0, 0.036],
          [0.013, 0.036],
          [0.016, 0.03],
          [0.02, 0.028],
          [0.024, 0.034],
          [0.03, 0.034],
          [0.032, 0.024],
          [0.042, 0.022],
          [0.046, 0.028],
          [0.054, 0.026],
          [0.056, 0.012],
          [0.05, 0],
          [0.04, -0.01],
        ] as Point[]
      ).map(([r, y]) => new THREE.Vector2(r, y)),
      30,
    );
    p.add('metal', put(ear, [s * 0.098, 0.03, -0.018], [0, 0, (-s * Math.PI) / 2]), tone.main);
    p.add(
      'glow',
      put(
        new THREE.TorusGeometry(0.0225, 0.0018, 5, 30),
        [s * 0.128, 0.03, -0.018],
        [0, Math.PI / 2, 0],
      ),
      LINE,
      1,
    );
    p.add(
      'metal',
      put(new THREE.CapsuleGeometry(0.011, 0.045, 4, 10), [s * 0.1, -0.045, 0.01], [0.55, 0, 0]),
      DARK,
    );
  }
}

function skull(p: Piece) {
  p.add(
    'metal',
    sheet(
      (u, v) => on(u * Math.PI * 2, line(v).y, -0.004),
      [40, 24],
      { base: DARK, worn: '#5b4738', deep: '#120d0a' },
      true,
    ),
  );
}

/** The Hunter's own head, whose crown is under his hat. */
export function hunterMask(): Piece {
  const p = new Piece();
  skull(p);
  visor(p, WIDE, (x) => 0.034 - 0.006 * x * x);
  brow(p, HUNTER);
  jaw(p, HUNTER);
  ears(p, HUNTER);
  return p;
}

/** The crown without a hat: a dark dome, a plate on each side, one over the middle, one behind. */
function bareCrown(p: Piece, tone: Tone, low = 0.1) {
  p.add(
    'metal',
    sheet(
      (u, v) => crown(u * Math.PI * 2, v, 0.002),
      [44, 14],
      { base: DARK, worn: '#5b4738', deep: '#120d0a' },
      true,
    ),
  );
  // Side plates, drawn as (round the head, up the crown).
  const side = (x: number, y: number, off: number) => crown(x, y, off);
  const cut = (outline: Point[]) =>
    both(
      p,
      outline,
      { off: 0.004, thick: 0.007, bevel: 0.0015, fine: 0.09 },
      tone.crown,
      'metal',
      side,
    );
  cut([
    [0.34, low],
    [1.42, low],
    [1.5, 0.3],
    [1.4, 0.62],
    [0.75, 0.62],
    [0.4, 0.4],
  ]);
  cut([
    [1.62, low],
    [2.72, low],
    [2.72, 0.42],
    [2.3, 0.62],
    [1.58, 0.62],
  ]);
  // The middle, brow to nape.
  p.add(
    'metal',
    plate(
      [
        [-0.021, 0.06],
        [0.021, 0.06],
        [0.03, 0.3],
        [0.03, 0.72],
        [0.022, 0.97],
        [-0.022, 0.97],
        [-0.03, 0.72],
        [-0.03, 0.3],
      ],
      over,
      { off: 0.006, thick: 0.007, bevel: 0.0015, fine: 0.1, cuts: 7 },
    ),
    tone.main,
  );
  // Behind: a plate with cooling slots, and two cables that go down into the neck.
  const back = (x: number, y: number, off: number) => on(Math.PI + x / R, y, off);
  p.add(
    'metal',
    plate(
      [
        [-0.1, 0.082],
        [0.1, 0.082],
        [0.112, 0.02],
        [0.07, -0.07],
        [-0.07, -0.07],
        [-0.112, 0.02],
      ],
      back,
      { off: 0.006, thick: 0.009, fine: 0.022, cuts: 9 },
    ),
    tone.main,
  );
  for (const y of [0.052, 0.036, 0.02, 0.004])
    p.add(
      'metal',
      plate(
        [
          [-0.045, y + 0.0035],
          [0.045, y + 0.0035],
          [0.042, y - 0.0035],
          [-0.042, y - 0.0035],
        ],
        back,
        { off: 0.0195, thick: 0.001, bevel: 0.0005, fine: 0.012 },
      ),
      '#0c0907',
    );
  for (const s of [1, -1])
    p.add(
      'metal',
      cord(
        [
          back(s * 0.045, -0.055, 0.012),
          back(s * 0.055, -0.095, 0.02),
          V(s * 0.04, -0.15, -0.075),
          V(s * 0.03, -0.2, -0.05),
        ],
        0.0085,
        false,
        8,
        5,
      ),
      '#241b15',
    );
}

/** An antenna from the ear piece, going up and leaning back: thick at its foot, a lit bead on top. */
function antenna(
  p: Piece,
  s: number,
  tone: Tone,
  { long = 0.27, back = 0.62, up = 0, lit = true } = {},
) {
  const foot = V(s * 0.124, 0.034 + up, -0.03 - up * 0.4);
  const at = (t: number) =>
    foot
      .clone()
      .add(
        V(
          s * (0.012 + 0.016 * t) * Math.min(1, t * 4),
          long * t * Math.cos(back) * (1 - 0.12 * t),
          -long * t * Math.sin(back) * (1 + 0.35 * t),
        ),
      );
  const run = (a: number, b: number, r: number, colour: string) =>
    p.add(
      'metal',
      cord(
        Array.from({ length: 7 }, (_, i) => at(mix(a, b, i / 6))),
        r,
        false,
        8,
        2,
      ),
      colour,
    );
  run(0, 0.32, 0.0062, tone.main);
  run(0.3, 0.62, 0.0042, tone.second);
  run(0.6, 1, 0.0025, tone.main);
  for (const t of [0.32, 0.62]) {
    const c = at(t);
    p.add(
      'metal',
      put(new THREE.SphereGeometry(t < 0.5 ? 0.0085 : 0.006, 10, 8), [c.x, c.y, c.z]),
      BRONZE,
    );
  }
  const tip = at(1);
  p.add(
    lit ? 'glow' : 'metal',
    put(new THREE.SphereGeometry(0.0055, 10, 8), [tip.x, tip.y, tip.z]),
    lit ? LINE : BRONZE,
    lit ? 1.6 : 1,
  );
}

/** A flat blade standing on the ear piece, or along the crown: drawn as (back, up) in metres. */
function blade(p: Piece, outline: Point[], x: number, lean: number, thick: number, colour: string) {
  p.add(
    'metal',
    plate(outline, (b, y, off) => V(x + Math.sign(x) * (off + y * lean), y, -b), {
      off: 0,
      thick,
      bevel: 0.002,
      fine: 0.05,
    }),
    colour,
  );
}

const BUILD: Record<HeadKind, (p: Piece, tone: Tone) => void> = {
  // The Hunter with his hat off.
  plain(p, tone) {
    visor(p, WIDE, (x) => 0.034 - 0.006 * x * x);
    brow(p, tone);
  },
  // Two thin antennas going back from the ears.
  swept(p, tone) {
    visor(p, WIDE, (x) => 0.03 + 0.012 * x * x);
    brow(p, tone);
    for (const s of [1, -1]) antenna(p, s, tone, { long: 0.3, back: 0.75 });
  },
  // A low fin along the crown, in what is left of its burgundy paint.
  fin(p, tone) {
    visor(p, WIDE, () => 0.04);
    brow(p, tone);
    const rise = (t: number) => 0.052 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) ** 1.4;
    p.add(
      'metal',
      sheet(
        (u, v) => {
          // Up one side, over the edge and down the other.
          const t = mix(0.12, 0.98, v);
          const k = 1 - Math.abs(u * 2 - 1);
          const h = rise(v) * (1 - ease(v, 0.9, 1) * 0.6);
          const c = over(0, t, 0.012 + h * Math.min(1, k * 1.15));
          c.x = (u < 0.5 ? -1 : 1) * 0.0085 * (1 - k * 0.75);
          return c;
        },
        [12, 40],
        { base: '#74423a', worn: '#a87a55', deep: '#34191a', edges: [0, 0.02, 0.02] },
      ),
    );
    for (const s of [1, -1]) antenna(p, s, tone, { long: 0.17, back: 1.05, lit: false });
  },
  // The glass goes up over the forehead; its line lies low.
  tall(p, tone) {
    visor(
      p,
      [
        [-0.095, 0.128],
        [0.095, 0.128],
        [0.132, 0.095],
        [0.136, 0.045],
        [0.112, 0],
        [0.05, -0.024],
        [0, -0.03],
        [-0.05, -0.024],
        [-0.112, 0],
        [-0.136, 0.045],
        [-0.132, 0.095],
      ],
      (x) => 0.012 + 0.01 * x * x,
      0.104,
    );
    for (const s of [1, -1])
      for (const up of [0, 0.022]) antenna(p, s, tone, { long: 0.24 - up * 3, back: 0.85, up });
  },
  // A heavy brow over a narrow visor, and one long antenna.
  lone(p, tone) {
    visor(
      p,
      [
        [-0.132, 0.062],
        [0.132, 0.062],
        [0.13, 0.03],
        [0.09, 0.002],
        [0, -0.012],
        [-0.09, 0.002],
        [-0.13, 0.03],
      ],
      () => 0.028,
    );
    p.add(
      'metal',
      plate(
        [
          [-0.145, 0.116],
          [0.145, 0.116],
          [0.15, 0.062],
          [0.09, 0.05],
          [0.02, 0.056],
          [0, 0.046],
          [-0.02, 0.056],
          [-0.09, 0.05],
          [-0.15, 0.062],
        ],
        face,
        { off: 0.02, thick: 0.013, bevel: 0.004, fine: 0.022, cuts: 9 },
      ),
      tone.crown,
    );
    antenna(p, -1, tone, { long: 0.42, back: 0.6 });
  },
  // Swept blades in place of antennas, and a visor that comes to a point.
  blade(p, tone) {
    visor(
      p,
      [
        [-0.136, 0.09],
        [-0.06, 0.07],
        [0, 0.052],
        [0.06, 0.07],
        [0.136, 0.09],
        [0.135, 0.05],
        [0.1, 0.002],
        [0, -0.034],
        [-0.1, 0.002],
        [-0.135, 0.05],
      ],
      (x) => 0.018 + 0.034 * Math.abs(x) ** 1.3,
    );
    both(
      p,
      [
        [0.002, 0.108],
        [0.14, 0.112],
        [0.146, 0.092],
        [0.06, 0.074],
        [0.002, 0.056],
      ],
      { off: 0.015, thick: 0.009, fine: 0.022, cuts: 9 },
      tone.main,
    );
    for (const x of [0.134, -0.134]) {
      blade(
        p,
        [
          [0, 0.02],
          [0.004, 0.058],
          [0.1, 0.13],
          [0.215, 0.185],
          [0.13, 0.09],
          [0.05, 0.02],
        ],
        x,
        0.16,
        0.004,
        tone.main,
      );
      blade(
        p,
        [
          [0.01, 0],
          [0.05, 0.014],
          [0.15, 0.075],
          [0.075, -0.004],
        ],
        x,
        0.16,
        0.004,
        '#8a4a2a',
      );
    }
  },
};

/** A robot head of this family, without a hat. */
export function rebelHead(kind: HeadKind, mats: Mats): THREE.Group {
  const g = new THREE.Group();
  const tone = TONES[kind];
  const p = new Piece();
  skull(p);
  jaw(p, tone);
  ears(p, tone);
  bareCrown(p, tone, kind === 'tall' ? 0.42 : 0.18);
  BUILD[kind](p, tone);
  p.into(g, mats, 'head');
  return g;
}
