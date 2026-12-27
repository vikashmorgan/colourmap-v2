/**
 * Torsos to put under any head (docs/specs/drive-mothership.md, "Torsos"). Asked 2026-12-27: "More
 * torso options that are not too complex and nice from behind". Each is one plain solid in two paints,
 * with one thing on its front and one on its back, both flat enough for a coat or a pack to lie on.
 *
 * On Lantern's bones: the waist is at 0, the shoulders at 0.5, the neck hole at 0.6; +z is ahead.
 */

import * as THREE from 'three';
import { body, egg, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import { box, C, join, mesh } from '@/components/pirates/paint';
import { bar, bead, bolts, hang, lamp, meet, pipe, ring, type Site, slab, turned } from './kit';

interface Torso {
  whole: Solid;
  /** Whether a place on it is in the second paint. */
  second?: (x: number, y: number, z: number) => boolean;
  more: (s: Site, on: Skin) => void;
}

/** A point on the skin at (x, y), of the front (side 1) or the back (-1), `off` above it. */
type Skin = (x: number, y: number, side: 1 | -1, off?: number) => THREE.Vector3;

const TURN = Math.PI * 2;
const SEAM = 0.0042;
type XY = [number, number];

const line = (a: XY, b: XY, n = 9): XY[] =>
  Array.from({ length: n }, (_, i) => [
    a[0] + ((b[0] - a[0]) * i) / (n - 1),
    a[1] + ((b[1] - a[1]) * i) / (n - 1),
  ]);

/** A dark seam drawn on the front or the back. */
function seam(s: Site, on: Skin, side: 1 | -1, pts: XY[], closed = false) {
  const at = pts.map(([x, y]) => on(x, y, side));
  pipe(s, s.g, at, SEAM, s.p.worn(s.t.dark), closed);
}

/** A seam all the way round, at one height. */
function hoop(s: Site, f: Solid, y: number, r = SEAM, m = s.p.worn(s.t.dark)) {
  const pts = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * TURN;
    const from = V(Math.sin(a) * 0.32, y, Math.cos(a) * 0.32);
    return meet(f, from, V(-Math.sin(a), 0, -Math.cos(a)), 0.32) ?? V(0, y, 0);
  });
  pipe(s, s.g, pts, r, m, true);
}

const round = (x: number, y: number, r: number, n = 24): XY[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TURN;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });

/** Something flat laid on the skin, looking out of it. */
const laid = (s: Site, on: Skin, x: number, y: number, side: 1 | -1, off = 0) =>
  hang(s.g, on(x, y, side, off), V(0, 0, side));

/** A round of black glass in a ring. */
function glass(s: Site, o: THREE.Object3D, r: number) {
  const lens = mesh(new THREE.SphereGeometry(r, s.p.n(40), s.p.n(20)), s.p.black(), o);
  lens.scale.z = 0.36;
  ring(s, o, r * 1.06, r * 0.15, 0, s.p.worn(s.t.trim));
}

const slot = (w: number, h: number) => {
  const q = new THREE.Shape();
  q.absarc(w - h, 0, h, -Math.PI / 2, Math.PI / 2, false);
  q.absarc(h - w, 0, h, Math.PI / 2, (Math.PI * 3) / 2, false);
  q.closePath();
  return q;
};

/** A round-edged drum standing up: how wide it is at each height, and how deep for its width. */
const barrel =
  (y0: number, y1: number, r: (y: number) => number, deep: number, round: number): Solid =>
  (x, y, z) => {
    const a = (Math.hypot(x, z / deep) - r(y)) * deep + round;
    const b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + round;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)) - round;
  };

/** Two hoops round a barrel; behind, a round hatch with the wheel that shuts it. */
const drum: Torso = {
  whole: barrel(0.2, 0.555, (y) => 0.196 - 0.7 * (y - 0.39) ** 2, 0.78, 0.035),
  second: (_x, y) => y > 0.478 || y < 0.272,
  more: (s, on) => {
    for (const y of [0.272, 0.478]) hoop(s, drum.whole, y, 0.0075, s.p.worn(s.t.trim));
    glass(s, laid(s, on, 0.07, 0.375, 1), 0.026);
    const o = laid(s, on, 0, 0.375, -1, 0.004);
    const [dark, trim] = [s.p.worn(s.t.dark), s.p.worn(s.t.trim)];
    bar(s, o, 0.084, -0.03, 0.006, s.p.worn(s.t.second, s.t.painted), 48);
    ring(s, o, 0.084, 0.0065, 0.002, dark);
    bolts(s, o, 8, 0.07, 0.008, 0.005, trim);
    ring(s, o, 0.042, 0.0062, 0.018, trim);
    for (const a of [0, 1, 2]) {
      const w = (a / 3) * Math.PI;
      const [x, y] = [Math.cos(w) * 0.042, Math.sin(w) * 0.042];
      pipe(s, o, [V(-x, -y, 0.018), V(x, y, 0.018)], 0.0042, trim);
    }
    bar(s, o, 0.012, 0, 0.024, trim, 20);
  },
};

/** A smooth pebble in one paint: a round lid ahead, and a seam down its back from a yoke. */
const pebble: Torso = {
  whole: body([
    [egg([0, 0.4, 0], [0.212, 0.17, 0.152]), 0],
    [egg([0, 0.31, 0.004], [0.158, 0.125, 0.132]), 0.06],
  ]),
  more: (s, on) => {
    seam(s, on, 1, round(0, 0.385, 0.078), true);
    const yoke = line([-0.172, 0], [0.172, 0], 13).map(([x]): XY => [x, 0.425 + 1.9 * x * x]);
    seam(s, on, -1, yoke);
    seam(s, on, -1, line([0, 0.425], [0, 0.225]));
  },
};

/** The first main character's chest: smooth, with a lamp on the breastbone in a dark cup. */
const lit: Torso = {
  whole: body([
    [egg([0, 0.405, 0], [0.216, 0.165, 0.15]), 0],
    [box([0, 0.33, 0], [0.142, 0.1, 0.11], 0.07), 0.06],
  ]),
  more: (s, on) => {
    const { p, t } = s;
    const o = laid(s, on, 0, 0.415, 1, 0);
    bar(s, o, 0.052, -0.02, 0.012, p.worn(t.dark), 40);
    ring(s, o, 0.05, 0.0085, 0.013, p.worn(t.trim, false, 0.16));
    bar(s, o, 0.039, 0.004, 0.0165, lamp(s, 1.7), 36);
    seam(s, on, 1, line([-0.15, 0.3], [0.15, 0.3]));
    const yoke = line([-0.172, 0], [0.172, 0], 13).map(([x]): XY => [x, 0.44 + 1.4 * x * x]);
    seam(s, on, -1, yoke);
    seam(s, on, -1, line([-0.15, 0.3], [0.15, 0.3]));
  },
};

/** A block cut to a V, wide shoulders on a small waist; the V is drawn again on its back. */
const wedge: Torso = {
  whole: (x, y, z) => {
    const k = 0.54 + 0.46 * smooth(0.18, 0.5, y);
    return box([0, 0.378, 0], [0.218, 0.18, 0.138], 0.03)(x / k, y, z / (0.35 + 0.65 * k)) * 0.62;
  },
  second: (x, y, z) => (z < 0 ? y > 0.25 + Math.abs(x) * 1.75 : y > 0.5),
  more: (s, on) => {
    seam(s, on, 1, line([-0.18, 0.5], [0.18, 0.5]));
    const o = laid(s, on, 0, 0.36, 1, 0.001);
    for (const x of [-0.024, 0, 0.024]) {
      const v = hang(o, V(x, 0, 0));
      v.rotation.z = Math.PI / 2;
      slab(s, v, slot(0.036, 0.0052), 0.002, s.p.metal('#0f0b08', 0.3, 0.6));
    }
    const v: XY[] = [
      ...line([-0.158, 0.5265], [0, 0.25], 9),
      ...line([0, 0.25], [0.158, 0.5265], 9).slice(1),
    ];
    seam(s, on, -1, v);
    for (const q of [1, -1]) bead(s, s.g, 0.0085, on(q * 0.09, 0.49, -1), s.p.worn(s.t.trim));
  },
};

/** A thick coin on its edge: a dark rim, and a round lid on both its faces. */
const coin: Torso = {
  whole: (x, y, z) => {
    const soft = 0.05;
    const a = Math.hypot(x, (y - 0.378) * 1.1) - 0.202 + soft;
    const b = Math.abs(z) - 0.126 + soft;
    return (Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)) - soft) * 0.92;
  },
  second: (x, y, z) => Math.abs(z) < 0.052 || (z < 0 && Math.hypot(x, (y - 0.378) * 1.02) < 0.098),
  more: (s, on) => {
    seam(s, on, 1, round(0, 0.378, 0.1), true);
    seam(s, on, -1, round(0, 0.378, 0.1), true);
    for (const y of [0.352, 0.378, 0.404]) {
      const o = laid(s, on, 0, y, -1, 0.001);
      slab(s, o, slot(0.05, 0.0058), 0.002, s.p.metal('#0f0b08', 0.3, 0.6));
    }
  },
};

/** The nose of an old car ahead, and the vents of its engine lid behind. */
const motor: Torso = {
  whole: (x, y, z) => {
    const k = 1 - 0.2 * smooth(0.42, 0.18, y);
    return box([0, 0.378, 0], [0.208, 0.178, 0.138], 0.062)(x / k, y, z / (0.5 + 0.5 * k)) * 0.78;
  },
  second: (x, y, z) => z < 0 && Math.abs(x) < 0.118 && y > 0.255 && y < 0.5,
  more: (s, on) => {
    seam(s, on, 1, line([-0.165, 0.452], [0.165, 0.452]));
    for (let i = 0; i < 4; i++) {
      const o = laid(s, on, 0, 0.36 - i * 0.026, 1, 0.001);
      slab(s, o, slot(0.074 - i * 0.008, 0.006), 0.002, s.p.metal('#0f0b08', 0.3, 0.6));
    }
    const [w, h, r] = [0.118, 0.1225, 0.03];
    const lid: XY[] = [];
    for (const [cx, cy, a0] of [
      [w - r, h - r, 0],
      [r - w, h - r, 1],
      [r - w, r - h, 2],
      [w - r, r - h, 3],
    ])
      for (let i = 0; i <= 4; i++) {
        const a = ((a0 + i / 4) * Math.PI) / 2;
        lid.push([cx + Math.cos(a) * r, 0.3775 + cy + Math.sin(a) * r]);
      }
    seam(s, on, -1, lid, true);
    for (const q of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const o = laid(s, on, q * 0.054, 0.455 - i * 0.03, -1, 0.001);
        slab(s, o, slot(0.04, 0.0058), 0.002, s.p.metal('#0f0b08', 0.3, 0.6));
        const lip = pipe(
          s,
          o,
          [V(-0.037, 0.0075, 0.002), V(0, 0.0085, 0.005), V(0.037, 0.0075, 0.002)],
          0.0034,
          s.p.worn(s.t.second, s.t.painted),
        );
        lip.name = 'vent';
      }
    const knob = laid(s, on, 0, 0.285, -1);
    bar(s, knob, 0.0125, 0, 0.012, s.p.worn(s.t.trim), 24);
  },
};

/** A beetle: a plain front under two wing cases that meet down the back. */
const beetle: Torso = {
  whole: body([
    [egg([0, 0.375, -0.03], [0.212, 0.205, 0.128]), 0],
    [egg([0, 0.385, 0.02], [0.178, 0.17, 0.126]), 0.03],
  ]),
  second: (_x, y) => y > 0.486,
  more: (s, on) => {
    hoop(s, beetle.whole, 0.486);
    seam(s, on, -1, line([0, 0.482], [0, 0.205], 12));
    for (const q of [-1, 1]) {
      const edge = Array.from({ length: 9 }, (_, i): XY => {
        const y = 0.46 - i * 0.026;
        return [q * (0.028 + 0.07 * Math.sin((i / 8) * Math.PI)), y];
      });
      pipe(
        s,
        s.g,
        edge.map(([x, y]) => on(x, y, -1)),
        0.0032,
        s.p.worn(s.t.trim),
      );
    }
    glass(s, laid(s, on, 0, 0.385, 1), 0.036);
  },
};

const tin = barrel(0.2, 0.555, () => 0.106, 1.08, 0.028);

/** Two tins side by side, from the front and from behind. */
const twin: Torso = {
  // Flat at both ends, like tins.
  whole: (x, y, z) => tin(Math.abs(x) - 0.103, y, z),
  second: (_x, y) => y > 0.462,
  more: (s, on) => {
    const [dark, trim] = [s.p.worn(s.t.dark), s.p.worn(s.t.trim)];
    for (const q of [-1, 1])
      for (const y of [0.272, 0.462]) {
        const o = hang(s.g, V(q * 0.103, y, 0), V(0, 1, 0));
        ring(s, o, 0.1065, 0.0062, 0, trim).scale.y = 1.08;
      }
    for (const side of [1, -1] as const) {
      const z = side * 0.066;
      pipe(s, s.g, [V(0, 0.27, z), V(0, 0.48, z)], 0.021, dark);
      if (side > 0) pipe(s, s.g, [V(0, 0.3, 0.084), V(0, 0.45, 0.084)], 0.0055, lamp(s, 1.8));
      else
        for (let i = 0; i < 8; i++) {
          const o = hang(s.g, V(0, 0.285 + i * 0.0255, z), V(0, 1, 0));
          ring(s, o, 0.021, 0.0056, 0, i % 2 ? trim : dark);
        }
    }
    glass(s, laid(s, on, 0.103, 0.38, 1), 0.024);
  },
};

/** A tortoise: a smooth breast, and a back of six-sided plates. */
const tortoise: Torso = {
  whole: body([
    [egg([0, 0.385, -0.02], [0.214, 0.195, 0.14]), 0],
    [box([0, 0.385, 0.055], [0.15, 0.15, 0.075], 0.07), 0.04],
  ]),
  second: (x, y, z) => {
    if (z > -0.02) return z < 0.02;
    return HEX.some(([a, b], i) => i > 0 && Math.hypot(x - a, y - b) < 0.055);
  },
  more: (s, on) => {
    for (const [x, y] of HEX) {
      const corners = Array.from({ length: 7 }, (_, i): XY => {
        const a = (i / 6) * TURN;
        return [x + Math.cos(a) * 0.0585, y + Math.sin(a) * 0.0585];
      });
      const pts = corners.slice(1).flatMap((c, i) => line(corners[i], c, 4).slice(1));
      seam(s, on, -1, pts, true);
    }
    const o = laid(s, on, 0, 0.405, 1, 0.001);
    slab(s, o, slot(0.056, 0.011), 0.002, s.p.black());
    ringed(s, o, 0.056, 0.011);
  },
};
/** One plate in the middle and six about it, side against side. */
const HEX: XY[] = [
  [0, 0.376],
  ...[0, 1, 2, 3, 4, 5].map((i): XY => {
    const a = ((i + 0.5) / 6) * TURN;
    return [Math.cos(a) * 0.1013, 0.376 + Math.sin(a) * 0.1013];
  }),
];

/** A raised lip round a slot. */
function ringed(s: Site, o: THREE.Object3D, w: number, h: number) {
  const pts = slot(w, h)
    .getSpacedPoints(24)
    .slice(0, -1)
    .map((p) => V(p.x, p.y, 0.002));
  pipe(s, o, pts, 0.0036, s.p.worn(s.t.trim), true);
}

export const TORSOS = { drum, pebble, wedge, coin, motor, beetle, twin, tortoise, lit };
export type TorsoKind = keyof typeof TORSOS;
export const TORSO_KINDS = Object.keys(TORSOS) as TorsoKind[];

/** One of them, with the rings of its waist, the axle of its shoulders and the ring of its neck. */
export function robotTorso(kind: TorsoKind, site: Omit<Site, 'g'>): THREE.Group {
  const s: Site = { ...site, g: new THREE.Group() };
  const { p, t } = s;
  const { whole, second, more } = TORSOS[kind];
  const on: Skin = (x, y, side, off = 0) => {
    const q = meet(whole, V(x, y, side * 0.3), V(0, 0, -side), 0.3) ?? V(x, y, 0);
    q.z += side * off;
    return q;
  };
  mesh(
    skinOf(whole, [-0.24, 0.15, -0.2], [0.24, 0.6, 0.2], p.cell(0.0068, 1.7), (x, y, z) =>
      C(second?.(x, y, z) ? t.second : t.plate),
    ),
    p.skin(t.painted),
    s.g,
  );
  more(s, on);
  const [dark, trim] = [p.worn(t.dark), p.worn(t.trim)];
  const up = hang(s.g, V(0, 0, 0), V(0, 1, 0));
  bar(s, up, 0.062, -0.02, 0.26, dark, 28);
  for (let i = 0; i < 7; i++)
    ring(
      s,
      up,
      0.07 - 0.007 * Math.sin((i / 6) * Math.PI),
      0.0125,
      0.02 + i * 0.028,
      i % 2 ? trim : dark,
    );
  // Where the neck stands, on a plain shoulder ring.
  turned(
    s,
    up,
    [
      [0.108, 0.5],
      [0.1, 0.556],
      [0.074, 0.582],
      [0.05, 0.586],
    ],
    dark,
    40,
  );
  ring(s, up, 0.078, 0.0085, 0.58, trim);
  const axle = hang(s.g, V(0, 0.485, 0), V(1, 0, 0));
  bar(s, axle, 0.036, -0.245, 0.245, dark, 28);
  return join(s.g);
}
