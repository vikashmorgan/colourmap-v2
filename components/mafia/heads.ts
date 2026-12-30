/**
 * The heads of the two mafiosi (docs/specs/drive-mafia-made-men.md): a smooth skull of
 * black iron, sunglasses, and a hat that sits straight. A plain machine's face: no nose, no brow, no
 * mouth, only the ribs of a loudspeaker over a jaw plate edged with brass.
 *
 * The origin is where the neck starts; the face looks along +z.
 */

import type * as THREE from 'three';
import { leaves } from '@/components/croc/head';
import { body, carve, egg, type P3, type Solid, skinOf, smooth } from '@/components/dali/solids';
import { box } from '@/components/pirates/paint';
import { type Coat, type Form, PI, type Smith, V } from '@/components/tower/smith';
import { M } from './skin';

export interface Face {
  skull: Solid;
  /** How high his eyes and the band of his hat are. */
  eyes: number;
  band: number;
  /** Half the width and half the depth of his head under the band. */
  head: [number, number];
  neck: number;
}

/** The big one: a jaw like an anvil. */
export const BOSS_FACE: Face = {
  skull: body([
    [egg([0, 0.285, 0], [0.132, 0.15, 0.15]), 0],
    [box([0, 0.165, 0.028], [0.106, 0.07, 0.096], 0.05), 0.06],
    [box([0, 0.112, 0.098], [0.058, 0.03, 0.036], 0.026), 0.04],
  ]),
  eyes: 0.257,
  band: 0.317,
  head: [0.135, 0.158],
  neck: 0.09,
};

/** The gunman: long and narrow. */
export const GUNMAN_FACE: Face = {
  skull: body([
    [egg([0, 0.26, 0], [0.098, 0.135, 0.12]), 0],
    [egg([0, 0.16, 0.03], [0.072, 0.09, 0.085]), 0.06],
    [box([0, 0.098, 0.075], [0.03, 0.022, 0.026], 0.018), 0.04],
  ]),
  eyes: 0.242,
  band: 0.28,
  head: [0.103, 0.127],
  neck: 0.058,
};

function neck(m: Smith, r: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 14; i++) pts.push([r * (i % 2 ? 1 : 0.86), -0.1 + i * 0.0165]);
  m.turned(pts, M.rubber, 30);
  for (const y of [-0.03, 0.055])
    m.at(V(0, y, 0), [PI / 2, 0, 0], () => m.ring(r * 1.02, r * 0.07, M.brass));
}

/** A small loudspeaker for each ear. */
function ears(m: Smith, f: Face, r: number) {
  m.both((s) => {
    const y = f.eyes - 0.025;
    const at = leaves(f.skull, V(0, y, -0.012), V(s, 0, 0), 0.3);
    m.at(at, [0, 0, (-s * PI) / 2], () => {
      m.turned(
        [
          [0, -0.02],
          [r * 0.86, -0.016],
          [r, 0.004],
          [r, 0.013],
          [r * 0.9, 0.018],
          [r * 0.8, 0.012],
          [r * 0.4, 0.003],
          [r * 0.34, 0.01],
          [0, 0.013],
        ],
        M.iron,
        36,
      );
      m.at(V(0, 0.0165, 0), [PI / 2, 0, 0], () => m.ring(r * 0.9, r * 0.075, M.brass));
    });
  });
}

/** Where the loudspeaker of his ear looks out, on the side `s`. */
export const earOf = (f: Face, s: 1 | -1) =>
  leaves(f.skull, V(0, f.eyes - 0.025, -0.012), V(s, 0, 0), 0.3).add(V(s * 0.018, 0, 0));

/** A line of brass let into the lacquer, through points looked at from `from`. */
function inlay(m: Smith, f: Solid, ways: P3[], from: THREE.Vector3, r = 0.0026) {
  const pts = ways.map((w) => leaves(f, from, V(...w), 0.35));
  m.tube(pts, r, M.brass, { seg: 40, sides: 7 });
}

/** The skull, the jaw plate let into it, and the ribs he speaks through. */
function head(
  m: Smith,
  f: Face,
  ribs: { y: number; wide: number; coat?: Coat },
  metal: Coat = M.iron,
) {
  const h = m.fine > 0.6 ? 0.0055 : 0.016;
  m.add(skinOf(f.skull, [-0.18, 0.02, -0.19], [0.18, 0.46, 0.21], h), metal);
  const from = V(0, 0.19, 0);
  // From one ear down round the chin to the other.
  const half: P3[] = [
    [1, 0.1, -0.1],
    [1, -0.12, 0.03],
    [1, -0.32, 0.3],
    [0.8, -0.5, 0.66],
    [0.4, -0.58, 0.95],
    [0, -0.6, 1],
  ];
  inlay(
    m,
    f.skull,
    [
      ...half,
      ...half
        .slice(0, -1)
        .reverse()
        .map(([x, y, z]): P3 => [-x, y, z]),
    ],
    from,
  );
  for (let i = 0; i < 4; i++) {
    const y = ribs.y + 0.021 - i * 0.0125;
    const wide = ribs.wide * (1 - i * 0.13);
    const line = Array.from({ length: 9 }, (_, j) =>
      leaves(f.skull, V((j / 4 - 1) * wide, y, 0), V(0, 0, 1), 0.4),
    );
    m.tube(line, 0.0036, ribs.coat ?? M.steel, { seg: 24, sides: 8 });
  }
  // Two bolts hold the plate.
  m.both((s) => m.ball(0.0062, M.brass, leaves(f.skull, from, V(s * 0.86, -0.2, 0.62), 0.35)));
}

/* ── Sunglasses ───────────────────────────────────────────── */

export type Shape = 'round' | 'square' | 'aviator';

export function glasses(m: Smith, f: Face, shape: Shape, w: number, rim: Coat) {
  const z = leaves(f.skull, V(0, f.eyes + 0.004, 0), V(0, 0, 1), 0.4).z + 0.012;
  m.at(V(0, f.eyes, z), [0, 0, 0], () => {
    if (shape === 'round') {
      m.both((s) =>
        m.at(V(s * (w + 0.0125), 0, -0.012), [0.03, s * 0.2, 0], () => {
          m.ball(w * 0.985, M.glass, V(), V(1, 1, 0.14));
          m.ring(w, 0.0052, rim);
        }),
      );
      m.tube([V(-0.016, 0.012, -0.004), V(0, 0.02, 0.006), V(0.016, 0.012, -0.004)], 0.0045, rim, {
        seg: 14,
        sides: 8,
      });
    } else {
      // Wider above than below, with round corners; a pilot's hang down and outward like drops.
      const drop = shape === 'aviator';
      m.both((s) =>
        m.at(V(s * (w + 0.0095), 0, -0.006), [0.02, s * 0.2, 0], () => {
          const edge = Array.from({ length: 32 }, (_, i): [number, number] => {
            const t = (i / 32) * PI * 2;
            const [c, u] = [Math.cos(t), Math.sin(t)];
            const p = drop ? 2.6 : 4.5;
            const k = (Math.abs(c) ** p + Math.abs(u) ** p) ** (-1 / p);
            const y = u * k * w * (drop ? (u < 0 ? 0.98 : 0.62) : 0.72);
            return drop
              ? [c * k * w * (1 + y * 5) - s * y * 0.28, y]
              : [c * k * w * (1 + y * 3.2), y];
          });
          m.cut(edge, 0.006, M.glass);
          m.tube(
            edge.map(([x, y]) => V(x, y, 0)),
            drop ? 0.0036 : 0.0062,
            rim,
            { seg: 96, sides: 8, closed: true },
          );
        }),
      );
      m.bar(V(-0.013, 0.012, 0), V(0.013, 0.012, 0), 0.005, 0.005, rim, 10);
      if (drop) m.bar(V(-0.026, 0.024, 0), V(0.026, 0.024, 0), 0.0034, 0.0034, rim, 10);
    }
  });
}

/* ── The hat ──────────────────────────────────────────────── */

/** A plain black fedora pulled down to his glasses. `tip` is how far it leans, and it is never much. */
export function fedora(m: Smith, f: Face, tip: number) {
  const [rx, rz] = [f.head[0] + 0.012, f.head[1] + 0.012];
  const tall = 0.152;
  const h = m.fine > 0.6 ? 0.0062 : 0.015;
  const wall = (y: number) => 1 - 0.14 * smooth(0.0, tall, y);
  const crown: Solid = (x, y, z) => {
    const t = wall(y);
    const side = (Math.hypot(x / (rx * t), z / (rz * t)) - 1) * rx * 0.95;
    // One soft crease along the top.
    const top = tall + 0.05 * z - 0.02 * Math.exp(-((x / 0.04) ** 2));
    return Math.max(carve(side, y - top, 0.045), -0.004 - y);
  };
  m.at(V(0, f.band, -0.004), [0.05, 0, tip], () => {
    m.add(
      skinOf(crown, [-rx - 0.03, -0.02, -rz - 0.03], [rx + 0.03, tall + 0.05, rz + 0.03], h),
      M.black,
    );
    const ribbon: Form = (a, y) => {
      const t = wall(y) * 1.018;
      return V(Math.sin(a) * rx * t, y, Math.cos(a) * rz * t);
    };
    m.plate(ribbon, [-PI, PI], [0.004, 0.036], 0.004, M.ribbon, { nu: 72, nv: 6 });
    // The brim: nearly flat, down a little ahead.
    const brim: Form = (a, u) => {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const wide = 0.98 + 0.78 * u;
      const y = 0.002 - 0.026 * u * u * smooth(-0.1, 1, c) + 0.014 * u * u * smooth(0, 1, -c);
      // Height 1 above its own zero, so that the plate knows which way is up.
      return V(s * rx * wide, 1 + y, c * rz * wide);
    };
    m.at(V(0, -1, 0), [0, 0, 0], () =>
      m.plate(brim, [-PI, PI], [0, 1], 0.01, M.black, { nu: 96, nv: 16 }),
    );
  });
}

export function bossHead(m: Smith, ribs: Coat = M.steel) {
  const f = BOSS_FACE;
  neck(m, f.neck);
  head(m, f, { y: 0.166, wide: 0.05, coat: ribs });
  ears(m, f, 0.05);
  glasses(m, f, 'round', 0.0485, M.gold);
  fedora(m, f, -0.02);
}

/** The Boss's kind of head, bare and in square glasses. */
export function broadHead(m: Smith) {
  const f = BOSS_FACE;
  neck(m, f.neck);
  head(m, f, { y: 0.166, wide: 0.05, coat: M.blued });
  ears(m, f, 0.05);
  glasses(m, f, 'square', 0.052, M.blued);
}

export interface Guise {
  hat: boolean;
  shape: Shape;
  rim: Coat;
  /** Of his face, and of the ribs he speaks through. */
  metal: Coat;
  ribs: Coat;
  /** Half the width of a square pane; under a hat they may be wider. */
  pane?: number;
}
/** The gunman's head, also as others wear it: without the hat, in round glasses, of paler metal. */
export function guestHead(m: Smith, { hat, shape, rim, metal, ribs, pane = 0.0385 }: Guise) {
  const f = GUNMAN_FACE;
  neck(m, f.neck);
  head(m, f, { y: 0.15, wide: 0.032, coat: ribs }, metal);
  ears(m, f, 0.036);
  glasses(m, f, shape, shape === 'round' ? 0.034 : pane, rim);
  if (hat) fedora(m, f, 0.03);
}

export const gunmanHead = (m: Smith) =>
  guestHead(m, { hat: true, shape: 'square', rim: M.blued, metal: M.iron, ribs: M.steel });
