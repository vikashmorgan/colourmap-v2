/**
 * Pieces of old planes and spaceships, to live in (docs/specs/drive-towns.md, "The Rebel town"; asked
 * 2026-12-27: "make the town even more like plane pieces, hangar … wings on the roofs or like fins …
 * the réacteurs d'avion as some of the elements"). A smooth skin of plates over any shape, and the
 * three things a plane is made of: a body, a wing and a jet engine.
 */

import * as THREE from 'three';
import type { Glow } from './copper';
import { HALF, TAU, type TownForge, V } from './town-kit';

export const STEEL = ['#cbc3b7', '#c4bbae', '#d1c9bc'] as const;
/** The one colour of paint left on them. */
export const PAINTED = '#8f2d1f';
/** The inside of a skin. */
export const LINING = '#8a6148';

/** A plate's colour, or null where it is gone. `i` runs along the piece, `j` round it. */
export type Plates = (i: number, j: number) => string | null;
/** Steel plates that are never quite the same. */
export const steel = (i: number, j: number): string => STEEL[(i * 7 + j * 5 + ((i * j) % 4)) % 3];

export interface Skin {
  /** A place on it: `u` along it, `v` round it, both 0 to 1. */
  at: (u: number, v: number) => THREE.Vector3;
  /** The middle of it at `u`: its outside looks away from there. */
  mid: (u: number) => THREE.Vector3;
  /** How many plates along it, and round it. */
  plates: readonly [number, number];
  dye: Plates;
  /** The part of the way round that is there. */
  from?: number;
  to?: number;
  /** Seen from inside too, in this colour. */
  lining?: string;
  /** Lit glass, not steel. */
  glow?: Glow;
}

/** A skin of plates, smooth across every seam. */
export function skin(f: TownForge, s: Skin) {
  const { from = 0, to = 1 } = s;
  const [nu, nv] = s.plates;
  const E = 0.003;
  const c = new THREE.Color();
  for (const inside of s.lining ? [false, true] : [false]) {
    const [pos, nor, uv, col, idx]: number[][] = [[], [], [], [], []];
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const dye = s.dye(i, j);
        if (!dye) continue;
        c.set(inside && s.lining ? s.lining : dye);
        const k = pos.length / 3;
        const quad: THREE.Vector3[] = [];
        let look = V(0, 1, 0);
        for (const b of [0, 0.5, 1])
          for (const a of [0, 1]) {
            const u = (i + a) / nu;
            const v = from + ((to - from) * (j + b)) / nv;
            const on = Math.min(1 - E, Math.max(E, u));
            const p = s.at(u, v);
            const mid = s.mid(u);
            const n = s
              .at(on + E, v)
              .sub(s.at(on - E, v))
              .cross(s.at(on, v + E).sub(s.at(on, v - E)))
              .normalize();
            if (n.dot(p.clone().sub(mid)) < 0 !== inside) n.negate();
            if (inside) p.lerp(mid, 0.02);
            quad.push(p);
            look = n;
            pos.push(p.x, p.y, p.z);
            nor.push(n.x, n.y, n.z);
            uv.push(i + a, j + b);
            col.push(c.r, c.g, c.b);
          }
        const flat = quad[1].clone().sub(quad[0]).cross(quad[2].clone().sub(quad[0]));
        for (const m of [k, k + 2])
          idx.push(
            ...(flat.dot(look) < 0
              ? [m, m + 2, m + 1, m + 1, m + 2, m + 3]
              : [m, m + 1, m + 2, m + 1, m + 3, m + 2]),
          );
      }
    if (!idx.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    if (s.glow) f.add(g, s.glow);
    else f.add(g, 'sand', new Float32Array(col));
  }
}

/** A round body from a to b, `rad(u)` wide along it. Round it, 0 is its top and 0.5 its belly. */
export function body(
  f: TownForge,
  a: THREE.Vector3,
  b: THREE.Vector3,
  rad: (u: number) => number,
  plates: readonly [number, number],
  look: Partial<Pick<Skin, 'dye' | 'lining' | 'from' | 'to'>> = {},
): Pick<Skin, 'at' | 'mid'> {
  const along = b.clone().sub(a).normalize();
  const side = along
    .clone()
    .cross(V(0, 1, 0))
    .normalize();
  const up = side.clone().cross(along);
  const mid = (u: number) => a.clone().lerp(b, u);
  const at = (u: number, v: number) =>
    mid(u)
      .addScaledVector(up, Math.cos(v * TAU) * rad(u))
      .addScaledVector(side, Math.sin(v * TAU) * rad(u));
  skin(f, { at, mid, plates, dye: steel, ...look });
  return { at, mid };
}

/** Where a wing starts: its leading corner, the way back from there to its trailing edge, how thick. */
export interface Edge {
  at: THREE.Vector3;
  back: THREE.Vector3;
  thick: number;
}

/** A wing, or a fin: rounded in front, sharp behind, red along its leading edge and at its tip.
 * `snapped`: it broke there, and ends in torn plates and bare spars. */
export function wing(
  f: TownForge,
  root: Edge,
  tip: Edge,
  plates: readonly [number, number],
  snapped = false,
) {
  const up = tip.at.clone().sub(root.at).cross(root.back).normalize();
  const on = (u: number, c: number) =>
    root.at.clone().lerp(tip.at, u).add(root.back.clone().lerp(tip.back, u).multiplyScalar(c));
  const thick = (u: number) => root.thick + (tip.thick - root.thick) * u;
  const [nu, nv] = plates;
  const at = (u: number, v: number) => {
    const c = 0.5 - 0.5 * Math.cos(v * TAU);
    return on(u, c).addScaledVector(up, Math.sin(v * TAU) * thick(u) * (1 - 0.55 * c));
  };
  skin(f, {
    at,
    mid: (u) => on(u, 0.45),
    plates,
    dye: (i, j) => {
      if (snapped && i === nu - 1 && (j * 5) % 7 < 3) return null;
      return j === 0 || j === nv - 1 || (i === nu - 1 && !snapped) ? PAINTED : steel(i, j);
    },
    lining: snapped ? LINING : undefined,
  });
  if (snapped) {
    for (let k = 1; k < 8; k++) {
      const [a, b] = [on(1 - 1.4 / nu, k / 8), on(1 + (0.12 + 0.1 * ((k * 3) % 4)) / nu, k / 8)];
      f.bar(a, b, thick(1) * 0.16, k % 2 ? 'iron' : 'burnt');
    }
    return;
  }
  // Its tip is closed.
  const cap = new THREE.BufferGeometry();
  const ring = Array.from({ length: 16 }, (_, k) => at(1, k / 16));
  const [pos, idx]: number[][] = [on(1, 0.45).toArray(), []];
  const out = tip.at.clone().sub(root.at).normalize();
  const turns = ring[4].clone().sub(ring[0]).cross(ring[8].clone().sub(ring[0])).dot(out) > 0;
  ring.forEach((p, k) => {
    pos.push(p.x, p.y, p.z);
    const [a, b] = [k + 1, ((k + 1) % 16) + 1];
    idx.push(0, ...(turns ? [a, b] : [b, a]));
  });
  cap.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cap.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(34).fill(0.5), 2));
  cap.setIndex(idx);
  cap.computeVertexNormals();
  f.dyed(PAINTED, () => f.add(cap, 'sand'));
}

/** A jet engine: its mouth at `at`, looking along `dir`. `gate` leaves out the blades you would walk
 * into, so that somebody can live behind the others. */
export function engine(
  f: TownForge,
  at: THREE.Vector3,
  dir: THREE.Vector3,
  rad: number,
  long: number,
  { gate = false, lit = true }: { gate?: boolean; lit?: boolean } = {},
) {
  const way = dir.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way);
  // Which way is down, on the engine's own axes.
  const down = V(0, -1, 0).applyQuaternion(q.clone().invert());
  const plate = Math.max(1.4, rad * 0.5);
  const seg = rad > 3 ? 40 : 26;
  f.at(at.x, at.y, at.z, q, () => {
    f.dyed(STEEL[0], () =>
      f.turned(
        [
          [rad * 0.6, -long],
          [rad * 0.84, -long * 0.75],
          [rad, -long * 0.4],
          [rad * 1.05, -long * 0.12],
        ],
        [0, 0, 0],
        'sand',
        { seg, plate },
      ),
    );
    f.dyed(PAINTED, () =>
      f.turned(
        [
          [rad * 1.05, -long * 0.12],
          [rad * 1.07, -rad * 0.05],
          [rad, rad * 0.06],
          [rad * 0.92, 0],
        ],
        [0, 0, 0],
        'sand',
        { seg, plate },
      ),
    );
    f.dyed(LINING, () =>
      f.turned(
        [
          [rad * 0.92, 0],
          [rad * 0.88, -long * 0.3],
          [rad * 0.84, -long * 0.5],
        ],
        [0, 0, 0],
        'sand',
        { seg, plate },
      ),
    );
    const deep = -Math.min(long * 0.34, rad * 0.8);
    f.shaft([rad * 0.9, rad * 0.9, 0.1], [0, deep - 0.45, 0], lit ? 'deep' : 'burnt', { seg });
    const blades = rad > 3 ? 20 : 14;
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * TAU;
      const low = V(Math.cos(a), 0, -Math.sin(a)).dot(down);
      if (gate && low > 0.62) continue;
      f.at(0, deep, 0, a, () =>
        f.at(rad * 0.54, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.7), () =>
          f.box([rad * 0.66, 0.1, rad * 0.22], [0, 0, 0], 'iron'),
        ),
      );
    }
    f.dyed(PAINTED, () =>
      f.turned(
        [
          [rad * 0.24, deep],
          [rad * 0.17, deep + rad * 0.26],
          [0.04, deep + rad * 0.42],
        ],
        [0, 0, 0],
        'copper',
        { seg: 20 },
      ),
    );
    // The nozzle behind, black with soot.
    f.turned(
      [
        [rad * 0.3, -long * 1.16],
        [rad * 0.5, -long * 0.98],
      ],
      [0, 0, 0],
      'iron',
      { seg: 20 },
    );
  });
}

/** A round window in a body, looking out of it. */
export function pane(
  f: TownForge,
  on: Pick<Skin, 'at' | 'mid'>,
  u: number,
  v: number,
  rad: number,
) {
  const p = on.at(u, v);
  const q = new THREE.Quaternion().setFromUnitVectors(
    V(0, 1, 0),
    p.clone().sub(on.mid(u)).normalize(),
  );
  f.at(p.x, p.y, p.z, q, () => {
    f.shaft([rad * 1.3, rad * 1.24, 0.16], [0, 0, 0], 'burnt', { seg: 20 });
    f.shaft([rad, rad, 0.2], [0, 0, 0], 'window', { seg: 20 });
  });
}

/** A tail fin standing on y = 0 at (x, z), its leading edge toward +x. */
export function fin(f: TownForge, x: number, y: number, z: number, high: number, turn = 0) {
  f.at(x, y, z, turn, () =>
    wing(
      f,
      { at: V(high * 0.45, -0.6, 0), back: V(-high * 0.95, 0, 0), thick: high * 0.055 },
      { at: V(-high * 0.42, high, 0), back: V(-high * 0.42, 0, 0), thick: high * 0.02 },
      [5, 6],
    ),
  );
}

/** Half round, for a front wall. */
export const halfRound = (rad: number, squash = 1): THREE.ShapeGeometry => {
  const s = new THREE.Shape(
    Array.from({ length: 29 }, (_, i) => {
      const a = Math.PI * (i / 28);
      return new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad * squash);
    }),
  );
  return new THREE.ShapeGeometry(s).rotateY(HALF) as THREE.ShapeGeometry;
};
