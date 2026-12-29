/** Mouths and chins (docs/specs/drive-robot-heads.md), on whatever skull they are given. */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { type Solid, skinOf, V } from '@/components/dali/solids';
import { box, mesh } from '@/components/pirates/paint';
import {
  ahead,
  bar,
  beside,
  bolts,
  hang,
  lamp,
  pierced,
  pipe,
  ring,
  type Site,
  slab,
  turned,
} from './kit';
import type { Window } from './skulls';

type Jaw = (s: Site, on: Solid, y: number) => void;

/** Two breathing cans. */
const cans: Jaw = (s, on, y) => {
  const { p, t } = s;
  for (const q of [-1, 1]) {
    const x = q * 0.04;
    const o = hang(s.g, V(x, y - 0.006, ahead(on, x * 0.8, y) - 0.012), V(q * 0.75, -0.25, 1));
    turned(
      s,
      o,
      [
        [0.024, -0.02],
        [0.027, 0],
        [0.027, 0.034],
        [0.024, 0.037],
        [0.02, 0.037],
        [0.019, 0.032],
        [0, 0.032],
      ],
      p.worn(t.dark),
    );
    for (const z of [0.008, 0.018, 0.028]) ring(s, o, 0.027, 0.0021, z, p.worn(t.trim));
    for (let i = -1; i <= 1; i++) {
      const b = mesh(new THREE.BoxGeometry(0.036, 0.003, 0.003), p.worn(t.trim), o);
      b.position.set(0, i * 0.0095, 0.0335);
    }
  }
};

/** A chin bar that two pistons pull. */
const pistons: Jaw = (s, on, y) => {
  const { p, t } = s;
  const z = ahead(on, 0, y) + 0.006;
  const low = y - 0.034;
  const q = new THREE.Shape();
  q.moveTo(-0.046, 0.013);
  q.lineTo(0.046, 0.013);
  q.lineTo(0.036, -0.014);
  q.lineTo(-0.036, -0.014);
  q.closePath();
  const o = hang(s.g, V(0, low, z - 0.018));
  slab(s, o, q, 0.022, p.worn(t.plate, t.painted), 0.003);
  bolts(s, hang(o, V(0, 0, 0)), 2, 0.03, 0.026, 0.0042, p.worn(t.trim));
  for (const b of o.children.at(-1)?.children ?? [])
    b.position.set(Math.sign(b.position.x) * 0.026, 0, 0.026);
  for (const w of [-1, 1]) {
    const [a, b] = [
      V(w * 0.046, low + 0.002, z - 0.012),
      V(w * (beside(on, w, y + 0.042, 0.012) + 0.004), y + 0.046, 0.014),
    ];
    const way = b.clone().sub(a);
    const c = hang(s.g, a, way);
    const L = way.length();
    bar(s, c, 0.0042, 0, L, p.worn(t.trim, false, 0.16), 16);
    bar(s, c, 0.0082, L * 0.44, L * 0.97, p.worn(t.dark), 20);
    ring(s, c, 0.0082, 0.0016, L * 0.45, p.worn(t.trim));
    for (const e of [a, b])
      bar(
        s,
        hang(s.g, V(e.x - w * 0.007, e.y, e.z), V(w, 0, 0)),
        0.0078,
        0,
        0.014,
        p.worn(t.trim),
        20,
      );
  }
};

/** An engine's grille, square and forward, like a bulldog. */
const muzzle: Jaw = (s, on, y) => {
  const { p, t } = s;
  const z = ahead(on, 0, y);
  const f = box([0, y - 0.004, z - 0.004], [0.041, 0.03, 0.032], 0.011);
  const hole = box([0, y - 0.004, z + 0.03], [0.032, 0.0205, 0.012], 0.005);
  mesh(
    skinOf(
      (a, b, c) => Math.max(f(a, b, c), -hole(a, b, c)),
      [-0.05, y - 0.045, z - 0.045],
      [0.05, y + 0.035, z + 0.04],
      p.cell(0.0026, 1.5),
    ),
    p.worn(t.second, t.painted),
    s.g,
  );
  for (let i = -3; i <= 3; i++) {
    const b = mesh(new THREE.CapsuleGeometry(0.0024, 0.034, 4, p.n(10)), p.worn(t.trim), s.g);
    b.position.set(i * 0.0084, y - 0.004, z + 0.024);
  }
  const glow = mesh(new THREE.PlaneGeometry(0.06, 0.036), lamp(s, 0.7), s.g);
  glow.position.set(0, y - 0.004, z + 0.0185);
};

/** One thick hose from the mouth round to one side and down the back. */
const hose: Jaw = (s, on, y) => {
  const { p, t } = s;
  const z = ahead(on, 0, y);
  const o = hang(s.g, V(0, y, z - 0.012), V(0, -0.35, 1));
  turned(
    s,
    o,
    [
      [0.031, -0.02],
      [0.031, 0.014],
      [0.027, 0.018],
      [0.022, 0.018],
      [0.02, 0.03],
      [0, 0.03],
    ],
    p.worn(t.dark),
  );
  ring(s, o, 0.031, 0.0022, 0.008, p.worn(t.trim));
  const line = [
    V(0, y - 0.004, z + 0.01),
    V(0.006, y - 0.022, z + 0.044),
    V(0.044, y - 0.062, z + 0.036),
    V(0.088, y - 0.076, 0.03),
    V(0.094, y - 0.074, -0.03),
    V(0.06, y - 0.08, -0.075),
    V(0.02, y - 0.09, -0.08),
  ];
  pipe(s, s.g, line, 0.0135, p.pad(t.pad));
  const c = new THREE.CatmullRomCurve3(line);
  const n = p.fine ? 34 : 18;
  for (let i = 1; i < n; i++)
    ring(
      s,
      hang(s.g, c.getPointAt(i / n), c.getTangentAt(i / n)),
      0.0142,
      0.0022,
      0,
      p.pad(t.dark),
    );
};

/** A digger's scoop, thrust out under the face, with teeth. */
const scoop: Jaw = (s, on, y) => {
  const { p, t } = s;
  const z = ahead(on, 0, y);
  const out = box([0, y - 0.02, z - 0.02], [0.062, 0.03, 0.052], 0.024);
  const inn = box([0, y + 0.006, z - 0.02], [0.054, 0.045, 0.044], 0.018);
  mesh(
    skinOf(
      (a, b, c) => Math.max(out(a, b, c), -inn(a, b, c), b - y - 0.004 + 0.25 * Math.max(0, z - c)),
      [-0.07, y - 0.06, z - 0.08],
      [0.07, y + 0.02, z + 0.04],
      p.cell(0.0026, 1.5),
    ),
    p.worn(t.plate, t.painted),
    s.g,
  );
  for (let i = -2; i <= 2; i++) {
    const c = mesh(new THREE.ConeGeometry(0.0075, 0.024, 4), p.worn(t.trim), s.g);
    c.position.set(i * 0.02, y + 0.008, z + 0.024 - Math.abs(i) * 0.0025);
    c.rotation.y = Math.PI / 4;
  }
  for (const w of [-1, 1])
    bar(
      s,
      hang(s.g, V(w * 0.055, y - 0.012, z - 0.045), V(w, 0, 0)),
      0.013,
      0,
      0.018,
      p.worn(t.trim),
      24,
    );
};

/** Organ pipes, longest in the middle: its voice is low. */
const organ: Jaw = (s, on, y) => {
  const { p, t } = s;
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.0128;
    const L = 0.062 - Math.abs(i) * 0.0095;
    const o = hang(s.g, V(x, y + 0.02, ahead(on, x, y) + 0.004), V(0, -1, 0.1));
    turned(
      s,
      o,
      [
        [0, 0],
        [0.0045, 0],
        [0.0062, 0.006],
        [0.0062, L],
        [0.0048, L],
        [0.0046, L - 0.01],
        [0, L - 0.01],
      ],
      p.worn(i % 2 ? t.trim : t.plate, i % 2 === 0 && t.painted, 0.25),
      20,
    );
    const lip = mesh(new THREE.BoxGeometry(0.0085, 0.0045, 0.003), p.metal('#0d0907', 0.4, 0.5), o);
    lip.position.set(0, 0.0055, 0.016);
    lip.rotation.x = Math.PI / 2;
  }
  const at = (x: number) => V(x, y + 0.008, ahead(on, x, y) + 0.009);
  pipe(s, s.g, [at(-0.048), at(-0.024), at(0), at(0.024), at(0.048)], 0.0036, p.worn(t.dark));
};

/** A singer's microphone where the mouth is. */
const mic: Jaw = (s, on, y) => {
  const { p, t } = s;
  const z = ahead(on, 0, y);
  const f = box([0, y - 0.004, z + 0.002], [0.028, 0.037, 0.023], 0.02);
  mesh(
    skinOf(
      (a, b, c) => {
        const d = f(a, b, c);
        const rib = Math.abs(((((b / 0.0088) % 1) + 1) % 1) - 0.5) - 0.24;
        return Math.max(d, -Math.max(rib * 0.0088, -(d + 0.0045), Math.abs(a) - 0.024));
      },
      [-0.034, y - 0.048, z - 0.026],
      [0.034, y + 0.04, z + 0.03],
      p.cell(0.0018, 1.9),
    ),
    p.worn(t.trim, false, 0.22),
    s.g,
  );
  const b = mesh(new THREE.BoxGeometry(0.0075, 0.071, 0.004), p.worn(t.second, t.painted), s.g);
  b.position.set(0, y - 0.004, z + 0.0255);
  for (const w of [-1, 1])
    bar(s, hang(s.g, V(w * 0.026, y - 0.004, z), V(w, 0, 0)), 0.009, 0, 0.011, p.worn(t.dark), 20);
};

/** A plate of small holes, riveted over whatever was there. */
const patch: Jaw = (s, on, y) => {
  const { p, t } = s;
  const o = hang(s.g, V(0, y - 0.004, ahead(on, 0, y) + 0.001));
  o.scale.set(1.35, 0.82, 1);
  const holes: [number, number, number][] = [];
  for (let j = -1; j <= 1; j++)
    for (let i = -2; i <= 2; i++)
      if (Math.abs(i) + Math.abs(j) < 3)
        holes.push([i * 0.0095 + (j % 2 ? 0 : 0), j * 0.0105, 0.0032]);
  pierced(s, o, 0.031, holes, 0.005, p.worn(t.trim));
  bar(s, o, 0.0285, -0.02, 0.002, p.metal('#0d0907', 0.4, 0.6));
  bolts(s, o, 6, 0.0265, 0.007, 0.0028, p.worn(t.dark));
};

/* Asked 2026-12-27: "what we haven't done is elements for the mouth". Six simple ones; four of them are
   openings cut in the skull itself, like the slot of a face. */

/** An opening with round corners, `w` and `h` half its size. */
const slot =
  (w: number, h: number, r: number) =>
  (y0: number): Window =>
  (x, y) => {
    const [a, b] = [Math.abs(x) - w, Math.abs(y - y0) - h];
    return Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) + Math.min(0, Math.max(a, b) + r) - r;
  };
/** A flat place in an opening, `deep` under the skin and leaning as it leans; x is across, y is up. */
function shelf(s: Site, on: Solid, y: number, deep: number) {
  const lean = ahead(on, 0, y - 0.009) - ahead(on, 0, y + 0.009);
  return hang(s.g, V(0, y, ahead(on, 0, y) - deep), V(0, lean / 0.018, 1));
}
function block(g: THREE.Object3D, x: number, y: number, w: number, h: number, m: THREE.Material) {
  const o = mesh(new THREE.BoxGeometry(w, h, 0.01), m, g);
  o.position.set(x, y, -0.005);
}

/** Its voice: seven lines of light, long and short, in a dark slot. */
const voice: Jaw = (s, on, y) => {
  const o = shelf(s, on, y, 0.004);
  [0.4, 0.75, 0.55, 1, 0.65, 0.85, 0.4].forEach((h, i) => {
    block(o, (i - 3) * 0.0098, 0, 0.0036, 0.0205 * h, lamp(s));
  });
};

/** Two rows of square teeth, shut, of the same old paint as the rest. */
const teeth: Jaw = (s, on, y) => {
  const o = shelf(s, on, y, 0.003);
  for (let i = 0; i < 5; i++)
    for (const q of [-1, 1])
      block(o, (i - 2) * 0.0166, q * 0.0066, 0.0152, 0.0118, s.p.worn('#cdbf9f', s.t.painted));
};

/** The same two rows in solid gold, wider, each tooth a small ingot: he paid for all of them. */
const gold: Jaw = (s, on, y) => {
  const { p } = s;
  const metal = p.worn('#e0a23a', false, 0.2);
  const dark = p.metal('#0d0907', 0.4, 0.6);
  for (let i = -3; i <= 2; i++)
    for (const q of [-1, 1]) {
      const x = (i + 0.5) * 0.0158;
      const h = y + q * 0.0077;
      const z = ahead(on, x, h);
      // Turned with the skin it stands in.
      const side = ahead(on, x - 0.006, h) - ahead(on, x + 0.006, h);
      const o = hang(s.g, V(x, h, z - 0.0055), V(side / 0.012, 0, 1));
      const tooth = new RoundedBoxGeometry(0.0149, 0.0144, 0.013, p.fine ? 3 : 1, 0.0032);
      mesh(tooth, metal, o);
      const gum = mesh(new THREE.BoxGeometry(0.0168, 0.017, 0.004), dark, o);
      gum.position.z = -0.006;
    }
};

/** Four upright openings, like the front of an old lorry. */
const vents: Jaw = () => {};

/** A shop's shutter, rolled down over the mouth. */
const shutter: Jaw = (s, on, y) => {
  for (let i = -2; i <= 2; i++) {
    const h = y + i * 0.0076;
    const pts = [-1, -0.5, 0, 0.5, 1].map((x) => V(x * 0.041, h, ahead(on, x * 0.041, h) - 0.007));
    pipe(s, s.g, pts, 0.0036, s.p.worn(s.t.second, s.t.painted));
  }
};

/** One round loudspeaker behind a mesh, in a brass ring. */
const radio: Jaw = (s, on, y) => {
  const { p, t } = s;
  const o = hang(s.g, V(0, y, ahead(on, 0, y) + 0.001));
  turned(
    s,
    o,
    [
      [0.032, -0.024],
      [0.033, 0.004],
      [0.03, 0.009],
      [0.0265, 0.007],
      [0.0265, 0.002],
    ],
    p.worn('#b98a52'),
  );
  const holes: [number, number, number][] = [[0, 0, 0.0026]];
  for (const [n, r] of [
    [6, 0.0085],
    [12, 0.0175],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      holes.push([Math.cos(a) * r, Math.sin(a) * r, 0.0026]);
    }
  pierced(s, o, 0.0262, holes, 0.003, p.worn(t.dark));
  bar(s, o, 0.026, -0.01, -0.001, p.metal('#0d0907', 0.4, 0.6));
};

/** A car's iron bumper for a chin: a straight bar with its ends bent back, and two bolts. */
const bumper: Jaw = (s, on, y) => {
  const { p, t } = s;
  const shape = new THREE.Shape();
  shape.moveTo(-0.082, 0.046);
  for (const [x, z] of [
    [-0.062, -0.012],
    [0.062, -0.012],
    [0.082, 0.046],
    [0.066, 0.046],
    [0.052, 0.008],
    [-0.052, 0.008],
    [-0.066, 0.046],
  ])
    shape.lineTo(x, z);
  shape.closePath();
  const z = ahead(on, 0, y);
  slab(s, hang(s.g, V(0, y - 0.024, z), V(0, 1, 0)), shape, 0.026, p.worn(t.trim), 0.003);
  for (const q of [-1, 1])
    bar(s, hang(s.g, V(q * 0.036, y - 0.011, z + 0.012)), 0.0085, 0, 0.01, p.worn(t.dark), 6);
};

/** What a mouth cuts in the skull it is on, at height `y`. */
export const JAW_WINS: Partial<Record<JawKind, (y: number) => Window>> = {
  voice: slot(0.04, 0.0145, 0.008),
  teeth: slot(0.043, 0.0135, 0.006),
  gold: slot(0.05, 0.0175, 0.008),
  shutter: slot(0.041, 0.0205, 0.008),
  vents: (y) => {
    const one = slot(0.0052, 0.02, 0.005)(y);
    return (x, h) => one(Math.abs(Math.abs(x) - 0.0225) - 0.0115, h);
  },
};

export const JAWS = {
  cans,
  pistons,
  muzzle,
  hose,
  scoop,
  organ,
  mic,
  patch,
  voice,
  teeth,
  gold,
  vents,
  shutter,
  radio,
  bumper,
};
export type JawKind = keyof typeof JAWS;
export const JAW_KINDS = Object.keys(JAWS) as JawKind[];
