/**
 * The Pirate town (docs/specs/drive-towns.md): a breaker's yard on the shore of a
 * lake, where stolen ships are cut up and black ones are built from their bones. Asked 2026-12-26:
 * "maybe the pirate town can be next to one of those lakes and have some a bit of a shipyard. Of
 * ships. Made from old ships". Black iron, red neon, smoke, and pumps that never stop.
 */

import * as THREE from 'three';
import { inTown, PIER, PIERS, PIRATE_SHORE, PIRATE_TOWN, PIT } from '@/lib/art/faction-towns';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { townBeat } from '@/lib/art/town-beat';
import { halos } from './copper';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { fires } from './mars-fire';
import { chance } from './mars-land';
import {
  barrel,
  beating,
  clothOf,
  crate,
  fireBowl,
  HALF,
  pools,
  type Smoke,
  sheetSkin,
  smokes,
  stall,
  TAU,
  TownForge,
  V,
} from './town-kit';

const BLACK = ['#241d1a', '#2d2420', '#1c1714', '#332925'];
const OLD = ['#4a2c20', '#5c3222', '#3b2a24'];
const LOOT = ['#c9bfb0', '#b3a695', '#a5662f'];
/** Their cloth: burgundy gone nearly black, torn at the hem. */
const WINE = ['wine', 'burgundy', 'wine'] as const;
const RED = '#ff3018';
const STREET = 9;

type R = () => number;
const pick = <T>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length)];
interface Out {
  smoke: Smoke[];
  /** Lamps the lake throws back. */
  shine: THREE.Vector3[];
  sparks: THREE.Vector3[];
}

/** A hard-edged hull standing on its stern or lying down: square sections from foot to tip. */
function hullOf(
  f: TownForge,
  sections: { y: number; w: number; d: number; x?: number; cut?: number }[],
  paint: 'sand' | 'copper' | 'burnt' | 'iron' = 'copper',
) {
  const pos: number[] = [];
  const uv: number[] = [];
  const ring = (s: (typeof sections)[number]): [number, number][] => {
    const [a, b, c] = [s.d / 2, s.w / 2, Math.min(s.w, s.d) * (s.cut ?? 0.22)];
    const x = s.x ?? 0;
    return [
      [x + a, -b + c],
      [x + a, b - c],
      [x + a - c, b],
      [x - a + c, b],
      [x - a, b - c],
      [x - a, -b + c],
      [x - a + c, -b],
      [x + a - c, -b],
    ];
  };
  const quad = (p: number[][], w: number, h: number) => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      pos.push(...p[k]);
      uv.push(k === 1 || k === 2 ? w : 0, k > 1 ? h : 0);
    }
  };
  for (let i = 0; i < sections.length - 1; i++) {
    const [s, t] = [sections[i], sections[i + 1]];
    const [a, b] = [ring(s), ring(t)];
    const n = Math.max(1, Math.round((t.y - s.y) / 5));
    for (let j = 0; j < n; j++)
      for (let k = 0; k < 8; k++) {
        const l = (k + 1) % 8;
        const at = (q: number, v: number) => {
          const [x0, z0] = a[q];
          const [x1, z1] = b[q];
          return [x0 + (x1 - x0) * v, s.y + (t.y - s.y) * v, z0 + (z1 - z0) * v];
        };
        const wide = Math.hypot(a[k][0] - a[l][0], a[k][1] - a[l][1]);
        quad(
          [at(k, j / n), at(k, (j + 1) / n), at(l, (j + 1) / n), at(l, j / n)],
          1,
          Math.max(1, Math.round(wide / 3)),
        );
      }
  }
  const top = ring(sections[sections.length - 1]);
  const y = sections[sections.length - 1].y;
  for (let k = 1; k < 7; k++) {
    pos.push(top[0][0], y, top[0][1], top[k + 1][0], y, top[k + 1][1], top[k][0], y, top[k][1]);
    uv.push(0.5, 0.5, 0.5, 0.5, 0.5, 0.5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  f.add(g, paint);
}

/** A tube of red light, and the light it throws. */
function tube(f: TownForge, a: THREE.Vector3, b: THREE.Vector3, t = 0.1, reach = 11, power = 1.6) {
  f.bar(a, b, t, 'neon', 6);
  const n = Math.max(1, Math.round(a.distanceTo(b) / 7));
  for (let i = 0; i < n; i++) {
    const p = a.clone().lerp(b, (i + 0.5) / n);
    f.lamp(p.x + 0.8, p.y, p.z, reach, power, 0);
  }
}

/** A slit of a window, wide and low, like a visor. */
function slit(f: TownForge, x: number, y: number, z: number, w: number, h = 0.7) {
  f.box([0.3, h + 0.5, w + 0.6], [x, y - 0.25, z], 'iron');
  f.box([0.34, h, w], [x + 0.03, y, z], 'window');
  for (let i = 1; i < w / 1.3; i++)
    f.box([0.4, h, 0.14], [x + 0.03, y, z - w / 2 + i * 1.3], 'iron');
}

function chain(f: TownForge, a: THREE.Vector3, b: THREE.Vector3, sag = 0) {
  f.cable([a.x, a.y, a.z], [b.x, b.y, b.z], sag, 0.07);
}

/** A black house made of one stolen ship stood on end, its street side on +x at x 0. */
function tower(f: TownForge, w: number, d: number, h: number, r: R, out: Out) {
  const colour = pick(r, BLACK);
  const lean = 1 + 0.16 * r();
  f.at(-d / 2, 0, 0, 0, () => {
    // It steps out over the street as it climbs, then runs to a hard point.
    f.dyed(colour, () =>
      hullOf(f, [
        { y: -1, w: w * 0.94, d: d * 0.94 },
        { y: h * 0.3, w: w * 0.88, d: d * 0.9 },
        { y: h * 0.34, w: w * 1.04, d: d * 1.12, x: 0.6 },
        { y: h * 0.62, w: w * 0.96 * lean, d: d * 1.06, x: 0.8 },
        { y: h * 0.7, w: w * 0.7, d: d * 0.74, x: 0.2 },
        { y: h, w: w * 0.2, d: d * 0.24, x: -d * 0.12 * r() },
      ]),
    );
    // Fins up its back, and plates of other ships bolted on.
    for (const s of [-1, 1])
      f.at(0, 0, s * w * 0.44, 0, () =>
        f.dyed(pick(r, BLACK), () => {
          const [y0, y1] = [h * (0.4 + 0.1 * r()), h * (0.86 + 0.24 * r())];
          f.at(0, 0, 0, HALF, () =>
            f.cut(
              [
                [-2, y0],
                [1.6, y0 + 1],
                [0.4, y1],
                [-0.5, y1 - 2],
              ],
              0.3,
              0,
              'copper',
            ),
          );
        }),
      );
    for (let i = 0; i < 4; i++)
      f.dyed(r() < 0.3 ? pick(r, LOOT) : pick(r, OLD), () =>
        f.box(
          [0.22, 2 + 3 * r(), 1.6 + 2.4 * r()],
          [
            d * 0.47 + (i > 1 ? 1.6 : 0),
            i > 1 ? h * (0.38 + 0.14 * r()) : 1 + r() * h * 0.12,
            (r() - 0.5) * w * 0.55,
          ],
          'copper',
          { plate: 1.7 },
        ),
      );
  });
  // Red: a line up each front edge, a visor on each floor, a mouth of a door.
  const s = r() < 0.5 ? -1 : 1;
  tube(f, V(1.35, h * 0.36, s * w * 0.4), V(1.6, h * 0.61, s * w * 0.38 * lean), 0.11);
  if (r() < 0.6) tube(f, V(0.05, 1, -s * w * 0.36), V(-0.1, h * 0.28, -s * w * 0.34), 0.08);
  if (r() < 0.7) tube(f, V(0.95, h * 0.325, -w * 0.4), V(0.95, h * 0.325, w * 0.4), 0.09);
  slit(f, 1.25, h * 0.44, 0, w * 0.5);
  if (r() < 0.75) slit(f, 1.3, h * 0.53, w * 0.1, w * 0.3);
  if (r() < 0.6) slit(f, -0.1, h * 0.2, -s * w * 0.1, w * 0.32);
  const z = s * w * 0.14;
  f.at(0.05, 0, z, 0, () => {
    f.cut(
      [
        [-1.9, 0],
        [1.9, 0],
        [1.5, 4.8],
        [-1.5, 4.8],
      ],
      0.3,
      -0.2,
      'iron',
    );
    f.cut(
      [
        [-1.3, 0],
        [1.3, 0],
        [1, 4.2],
        [-1, 4.2],
      ],
      0.3,
      -0.12,
      r() < 0.6 ? 'deep' : 'burnt',
    );
    f.bar(V(0.25, 4.95, -1.7), V(0.25, 4.95, 1.7), 0.09, 'neon', 6);
    f.lamp(1.4, 4.4, 0, 10, 2, 5);
  });
  if (r() < 0.55) {
    const [x, zz] = [-d * 0.7, -s * w * 0.3];
    f.shaft([0.9, 0.7, h * 0.4], [x, h * 0.5, zz], 'burnt', { seg: 10, plate: 2 });
    f.hoop(0.8, 0.14, h * 0.88, 'iron', 0, TAU, 12);
    out.smoke.push({ at: f.where(x, h * 0.92, zz), wide: 2.2, high: 46 });
  }
  // Chains with hooks, hanging where the wind can find them.
  for (let i = 0; i < 3; i++) {
    const q = V(1.9 + r(), h * 0.34, (r() - 0.5) * w * 0.8);
    chain(f, q, q.clone().add(V(0, -2.5 - 3 * r(), 0)));
  }
  for (let i = 0; i < 3; i++)
    if (r() < 0.6)
      r() < 0.5
        ? barrel(f, 1 + r(), -z + i * 1.4 - 1)
        : crate(f, 1.3 + r(), -z + i * 1.7 - 1, 1.2 + r() * 0.7, r() * 3);
}

/** A dead ship lying on its side, propped up and lived in; `chrome` is one that was stolen. */
function carcass(f: TownForge, long: number, w: number, chrome: boolean, r: R) {
  const lie = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
  f.at(0, 0, 0, lie, () =>
    f.dyed(chrome ? LOOT[0] : BLACK[1], () =>
      hullOf(f, [
        { y: -long / 2, w: w * 0.5, d: w * 0.8 },
        { y: -long * 0.42, w: w * 0.7, d: w * 1.1 },
        { y: long * 0.05, w: w * 0.74, d: w * 1.1 },
        { y: long * 0.3, w: w * 0.5, d: w * 0.8 },
        { y: long / 2, w: w * 0.08, d: w * 0.14 },
      ]),
    ),
  );
  for (const s of [-1, 1]) {
    f.at(0, 0, -long * 0.2, 0, () =>
      f.dyed(chrome ? LOOT[1] : BLACK[3], () => {
        const g = new THREE.BoxGeometry(w * 1.3, 0.5, long * 0.28);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++)
          if (p.getX(i) * s > 0) p.setZ(i, p.getZ(i) * 0.4 - long * 0.12);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 3);
        g.computeVertexNormals();
        f.add(g.translate(s * w * 1.05, 0, 0), 'copper');
      }),
    );
    f.shaft([w * 0.2, w * 0.16, 1.6], [s * w * 0.3, -0.6, -long * 0.52], 'iron', { seg: 14 });
  }
  f.box([w * 0.34, 0.5, long * 0.16], [0, w * 0.36, long * 0.12], chrome ? 'iron' : 'window');
}

/** A tall crane with a long arm, a trophy hanging from it. `turn` swings the arm. */
function crane(
  f: TownForge,
  h: number,
  arm: number,
  turn: number,
  trophy: (f: TownForge) => void,
  drop: number,
  out: Out,
) {
  f.box([7, 2, 7], [0, 0, 0], 'burnt', { taper: 0.85, plate: 2 });
  f.truss(V(0, 1, 0), V(0, h, 0), 3, 0.24, 'iron');
  f.at(0, h, 0, turn, () => {
    f.dyed(BLACK[1], () => f.box([5, 4, 4.4], [0, 0, 0], 'copper', { plate: 1.8 }));
    slit(f, 2.6, 1.8, 0, 3);
    f.truss(V(2, 4.4, 0), V(arm, 5.6, 0), 2, 0.16, 'iron');
    f.truss(V(-2, 4.4, 0), V(-arm * 0.4, 4.4, 0), 2, 0.16, 'iron');
    f.dyed(OLD[1], () => f.box([5, 4.4, 4], [-arm * 0.4, 1.8, 0], 'copper', { plate: 1.8 }));
    f.bar(V(0, 4, 0), V(0, 13, 0), 0.4, 'iron');
    f.bar(V(0, 13, 0), V(arm * 0.86, 6.4, 0), 0.09, 'iron');
    f.bar(V(0, 13, 0), V(-arm * 0.36, 5.2, 0), 0.09, 'iron');
    f.lamp(0, 13.4, 0, 8, 1, 5, 2.4);
    f.lamp(arm, 6.6, 0, 8, 1, 5, 2.4);
    for (let x = 6; x < arm; x += 5) {
      f.add(new THREE.SphereGeometry(0.2, 8, 6).translate(x, 4.1, 0), 'neon');
      f.lamp(x, 3.9, 0, 7, 0.8, 2.6);
    }
    out.shine.push(f.where(arm * 0.7, 4, 0));
    const x = arm * 0.82;
    for (const s of [-1, 1]) chain(f, V(x, 4.6, 0), V(x + s * 1.6, 5.6 - drop, s * 1.2));
    f.at(x, 5 - drop, 0, 0.6, () => trophy(f));
  });
}

/** The ship on the slip: black ribs, half its skin on, sparks where the welders are. */
function slipway(f: TownForge, r: R, out: Out) {
  const [x0, x1] = [36, 104];
  const long = x1 - x0;
  // The slip runs down into the lake on heavy beams.
  for (const z of [-6, 0, 6]) f.bar(V(x0 - 6, 1.6, z), V(x1 + 14, -1.5, z), 0.8, 'burnt');
  for (let x = x0 - 4; x < x1 + 8; x += 5)
    f.box([1, 1.2, 20], [x, 0.4 - (x - x0) * 0.02, 0], 'burnt', { plate: 2 });
  // A square stern, full shoulders, and a bow that climbs and closes to one hard edge.
  const shape = (u: number) => {
    const bow = Math.max(0, (u - 0.42) / 0.58);
    return {
      half: 9.5 * (0.72 + 0.28 * Math.min(1, u * 3)) * Math.max(0.015, 1 - bow ** 2.1),
      high: 11.5 + 2.5 * (1 - u) ** 2 + 4 * bow ** 2 - 6 * bow ** 5,
      keel: 8.5 * bow ** 2.6,
      rake: 9 * bow ** 3,
    };
  };
  const point = (u: number, k: number, k2 = 1): THREE.Vector3 => {
    // Round a rib: keel (0), chine, shoulder, deck (1), hard corners.
    const { half, high, keel, rake } = shape(u);
    const P: [number, number][] = [
      [0, 0],
      [0.62, 0.1],
      [1, 0.42],
      [0.86, 0.8],
      [0.45, 1],
    ];
    const s = k * 4;
    const i = Math.min(3, Math.floor(s));
    const [a, b] = [P[i], P[i + 1]];
    const t = s - i;
    const up = a[1] + (b[1] - a[1]) * t;
    return V(
      x0 + u * long * 0.93 + rake * up,
      3.4 + keel + up * high,
      k2 * (a[0] + (b[0] - a[0]) * t) * half,
    );
  };
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        f.bar(point(u, k / 4, s), point(u, (k + 1) / 4, s), 0.42, 'burnt');
    f.bar(point(u, 1, -1), point(u, 1, 1), 0.34, 'burnt');
    if (i % 5 === 2) f.box([1.6, 3.6, 5], [x0 + u * long, 0, 0], 'iron', { plate: 1.6 });
  }
  for (const s of [-1, 1])
    for (const k of [0.25, 0.5, 0.75, 1])
      for (let i = 0; i < 20; i++)
        f.bar(point(i / 20, k, s), point((i + 1) / 20, k, s), 0.24, 'iron');
  // Plates already on: most of the stern, fewer toward the bow, one bright one stolen here and there.
  for (const s of [-1, 1])
    for (let i = 0; i < 20; i++)
      for (let k = 0; k < 4; k++) {
        const c = r();
        if (c < 0.12 + (i / 20) * 0.75 + (k > 1 ? 0.2 : -0.12)) continue;
        const [a, b, c1, d] = [
          point(i / 20, k / 4, s),
          point((i + 0.96) / 20, k / 4, s),
          point((i + 0.96) / 20, (k + 0.97) / 4, s),
          point(i / 20, (k + 0.97) / 4, s),
        ];
        const n = b
          .clone()
          .sub(a)
          .cross(d.clone().sub(a))
          .normalize()
          .multiplyScalar(s * 0.3);
        if (n.z * s < 0) n.negate();
        for (const p of [a, b, c1, d]) p.add(n);
        const g = new THREE.BufferGeometry();
        g.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
            [a, b, c1, d, a, b, c1, d].flatMap((p) => p.toArray()),
            3,
          ),
        );
        g.setAttribute(
          'uv',
          new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2),
        );
        g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
        g.computeVertexNormals();
        f.dyed(c > 0.93 ? pick(r, LOOT) : c > 0.8 ? pick(r, OLD) : pick(r, BLACK), () =>
          f.add(g, 'copper'),
        );
      }
  // Red work lamps inside it, so the ribs show.
  for (let x = x0 + 8; x < x1 - 6; x += 9) {
    f.add(new THREE.SphereGeometry(0.35, 8, 6).translate(x, 9, 0), 'neon');
    f.lamp(x, 9, 0, 19, 3, 9);
    out.shine.push(V(x, 9, 0));
  }
  for (const [u, k, s] of [
    [0.5, 0.6, -1],
    [0.72, 0.95, 1],
    [0.86, 0.45, -1],
    [0.3, 0.99, -1],
  ] as const) {
    const p = point(u, k, s).add(V(0, 0, s * 0.8));
    out.sparks.push(p);
    f.lamp(p.x, p.y, p.z, 14, 3, 0);
  }
  // Scaffolding up one side.
  for (const s of [-1, 1])
    for (let i = 0; i <= 7; i++) {
      const x = x0 + 4 + i * 8;
      f.bar(V(x, 0, s * 13), V(x, 17, s * 13), 0.16, 'iron');
      if (i < 7)
        for (const y of [6, 11.5, 17]) {
          f.bar(V(x, y, s * 13), V(x + 8, y, s * 13), 0.12, 'iron');
          if (r() < 0.7) f.box([8, 0.16, 2.2], [x + 4, y, s * 12], 'burnt', { plate: 1.4 });
        }
      if (i < 7 && i % 2 === 0) f.bar(V(x, 0, s * 13), V(x + 8, 11.5, s * 13), 0.09, 'iron');
    }
}

/** The great gantry over the slip, a red line along its beam. */
function gantry(f: TownForge, x: number, h: number, half: number, out: Out) {
  for (const s of [-1, 1]) {
    f.truss(V(x - 5, 0, s * half), V(x - 1.4, h, s * half * 0.94), 2.4, 0.22, 'iron');
    f.truss(V(x + 5, 0, s * half), V(x + 1.4, h, s * half * 0.94), 2.4, 0.22, 'iron');
    f.box([15, 1.6, 4], [x, 0, s * half], 'burnt', { plate: 2 });
  }
  f.truss(V(x, h + 1.6, -half - 9), V(x, h + 1.6, half + 9), 4, 0.3, 'iron');
  f.dyed(BLACK[1], () => f.box([5.4, 5, 7], [x, h - 1, 8], 'copper', { plate: 1.8 }));
  f.at(x - 2.8, 0, 8, Math.PI, () => slit(f, 0, h + 1, 0, 5));
  for (const d of [-2.3, 2.3])
    f.bar(V(x + d, h - 0.6, -half - 8), V(x + d, h - 0.6, half + 8), 0.13, 'neon', 6);
  for (let z = -half; z <= half; z += 6) {
    f.lamp(x, h - 1.6, z, 17, 1.7, 0);
    out.shine.push(V(x, h - 0.6, z));
  }
}

/** The pump over the well: a nodding beam, a drum, and glass pipes taking the red away. */
function pump(f: TownForge, x: number, z: number, turn: number, tilt: number) {
  f.at(x, 0, z, turn, () => {
    f.box([15, 1.4, 6], [0, 0, 0], 'burnt', { plate: 2 });
    for (const s of [-1, 1]) {
      f.bar(V(-3, 1, s * 2.2), V(0, 12, s * 0.8), 0.5, 'iron');
      f.bar(V(3, 1, s * 2.2), V(0, 12, s * 0.8), 0.5, 'iron');
    }
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), tilt);
    f.at(0, 12.4, 0, q, () => {
      f.dyed(BLACK[3], () => f.box([17, 1.5, 1.5], [0, -0.75, 0], 'copper', { plate: 2 }));
      f.dyed(OLD[1], () =>
        f.cut(
          [
            [-1.2, -4],
            [1.2, -4],
            [1.2, 3],
            [-1.2, 3],
          ],
          2.8,
          7.4,
          'copper',
        ),
      );
      f.dyed(BLACK[1], () => f.box([3, 4, 3.4], [-8, -2.4, 0], 'copper', { plate: 1.8 }));
    });
    f.bar(V(9.4, 1, 0), V(9.4, 9.6 + tilt * 9, 0), 0.12, 'iron');
    f.shaft([2.2, 1.7, 2.4], [9.4, 0, 0], 'iron', { seg: 12 });
    f.hoop(2, 0.12, 2.5, 'neon', 0, TAU, 20);
    f.lamp(9.4, 3.4, 0, 14, 2.4, 9);
  });
}

/** The pit in the middle: a ring of torn plates, a cage of chain over it, one great red ring. */
function pit(f: TownForge, x: number, r: R) {
  f.at(x, 0, 0, 0, () => {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      if (Math.abs(Math.sin(a)) < 0.24) continue;
      f.at(Math.cos(a) * 15, 0, Math.sin(a) * 15, -a, () => {
        const h = 3.4 + 3.6 * r();
        f.dyed(r() < 0.12 ? pick(r, LOOT) : pick(r, r() < 0.5 ? BLACK : OLD), () =>
          f.cut(
            [
              [-1.7, -0.5],
              [1.7, -0.5],
              [1.6, h * (0.7 + 0.3 * r())],
              [0.2, h + 1.4 * r()],
              [-1.6, h * (0.7 + 0.2 * r())],
            ],
            0.3,
            0,
            'copper',
          ),
        );
      });
    }
    f.hoop(12, 0.2, 21, 'neon', 0, TAU, 72);
    f.hoop(12.8, 0.42, 21.5, 'iron', 0, TAU, 60);
    f.round(12, () => f.lamp(12, 20.4, 0, 24, 2.2, 0));
    f.round(
      4,
      () => {
        f.bar(V(19, 0, 0), V(15.5, 30, 0), 0.5, 'iron');
        chain(f, V(15.5, 30, 0), V(12.8, 21.8, 0));
      },
      0.6,
    );
    f.round(4, () => chain(f, V(15.5, 30, 0), V(0, 30, 15.5), 3), 0.6);
  });
}

function gate(f: TownForge, r: R) {
  for (const s of [-1, 1]) {
    f.at(-104, 0, s * 15, 0, () => {
      const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -s * 0.24);
      f.at(0, 0, 0, q, () => {
        f.dyed(BLACK[1], () =>
          hullOf(f, [
            { y: -2, w: 7, d: 9 },
            { y: 12, w: 6.4, d: 8 },
            { y: 24, w: 4, d: 5 },
            { y: 36, w: 0.5, d: 0.6 },
          ]),
        );
        f.bar(V(-4.3, 2, -s * 1.4), V(-2.4, 24, -s * 0.8), 0.13, 'neon', 6);
        for (let y = 4; y < 24; y += 5) f.lamp(-5.5, y, -s * 1.4, 12, 1.8, 0);
      });
    });
    // A mask of black iron slung between them, as tall as a house: two red eyes, and a jaw of vents.
    if (s > 0) {
      f.dyed(BLACK[2], () =>
        f.cut(
          [
            [-6, 12],
            [-2.4, 9.6],
            [2.4, 9.6],
            [6, 12],
            [9.4, 21],
            [8, 27.5],
            [3, 25.6],
            [0, 27],
            [-3, 25.6],
            [-8, 27.5],
            [-9.4, 21],
          ],
          0.6,
          -105,
          'copper',
        ),
      );
      f.dyed(BLACK[3], () => {
        f.cut(
          [
            [-1.1, 14.6],
            [1.1, 14.6],
            [0.7, 26],
            [-0.7, 26],
          ],
          0.5,
          -105.5,
          'copper',
        );
        for (const k of [-1, 1]) {
          const brow: [number, number][] = [
            [k * 1.4, 20.4],
            [k * 8.4, 23.6],
            [k * 8, 26],
            [k * 1.4, 22.4],
          ];
          f.cut(brow, 0.5, -105.5, 'copper');
        }
      });
      for (const k of [-1, 1])
        f.cut(
          [
            [k * 1.9, 18.6],
            [k * 6.9, 20.6],
            [k * 7.3, 22.2],
            [k * 1.9, 19.9],
          ],
          0.2,
          -105.25,
          'neon',
        );
      for (let k = -2; k <= 2; k++)
        f.box(
          [0.3, 2.8 - Math.abs(k) * 0.3, 0.5],
          [-105.1, 11 + Math.abs(k) * 0.5, k * 1.5],
          'deep',
        );
      for (const k of [-4.5, 4.5]) f.lamp(-107.5, 19.5, k, 13, 2, 0);
    }
    for (const y of [25, 14.5])
      chain(f, V(-104.7, y, s * 8.6), V(-104, y + 4, s * (y > 20 ? 9.4 : 12.4)), 0.4);
    // The fence: hull plates driven into the ground, sharp end up.
    for (let i = 0; i < 24; i++) {
      const a = 0.2 + (i / 24) * 1.45;
      const [x, z] = [6 - Math.cos(a) * 116, s * Math.sin(a) * 88];
      f.at(x, 0, z, Math.atan2(z, -x + 6) + Math.PI + 0.2 * (r() - 0.5), () => {
        const h = 3.5 + 13 * r() ** 1.6;
        const [w, tip] = [2 + 1.7 * r(), 3 * (r() - 0.5)];
        const lean = new THREE.Quaternion().setFromEuler(
          new THREE.Euler((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.35),
        );
        f.at(0, 0, 0, lean, () =>
          f.dyed(pick(r, r() < 0.7 ? BLACK : r() < 0.6 ? OLD : LOOT), () =>
            f.cut(
              [
                [-w, -2],
                [w, -2],
                [w * 0.9, h * (0.4 + 0.4 * r())],
                [tip, h + 1],
                [-w * 0.8, h * (0.4 + 0.4 * r())],
              ],
              0.4,
              0,
              'copper',
            ),
          ),
        );
      });
    }
  }
}

/** The tavern: a stolen hull turned keel up, its mouth to the street, red over the bar within. */
function tavern(f: TownForge, w: number, d: number, r: R) {
  const half = w / 2;
  const P: [number, number][] = [
    [-half, 0],
    [-half * 0.96, 5.4],
    [-half * 0.5, 10.4],
    [0, 12.4],
    [half * 0.5, 10.4],
    [half * 0.96, 5.4],
    [half, 0],
  ];
  for (let k = 0; k < 6; k++)
    for (let i = 0; i < 4; i++) {
      const [[z0, y0], [z1, y1]] = [P[k], P[k + 1]];
      const long = Math.hypot(z1 - z0, y1 - y0);
      const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.atan2(z1 - z0, y1 - y0));
      f.at(-((i + 0.5) * d) / 4 + (i ? 0 : 0.4), y0, z0, q, () =>
        f.dyed(r() < 0.2 ? pick(r, LOOT) : pick(r, r() < 0.7 ? BLACK : OLD), () =>
          f.box([d / 4 + 0.1, long + 0.2, 0.4 + 0.2 * r()], [0, 0, 0], 'copper', { plate: 2.4 }),
        ),
      );
    }
  for (let k = 0; k < 6; k++) {
    const [[z0, y0], [z1, y1]] = [P[k], P[k + 1]];
    f.bar(V(0.8, y0, z0), V(0.8, y1, z1), 0.42, 'iron');
    tube(f, V(1.15, y0 * 0.95 + 0.2, z0 * 0.94), V(1.15, y1 * 0.95, z1 * 0.94), 0.1, 9, 1.1);
  }
  f.cut(P, 0.3, -d * 0.62, 'deep');
  f.cut(P, 0.4, -d, 'iron');
  // The bar, its stools, its bottles, and three lamps over it.
  f.box([1.4, 2, w * 0.62], [-4, 0, 0], 'burnt', { plate: 1.4 });
  f.dyed(LOOT[1], () => f.box([1.9, 0.18, w * 0.66], [-4, 2, 0], 'copper', { plate: 1.6 }));
  for (let i = 0; i < 5; i++) barrel(f, -2, (i - 2) * w * 0.13, -0.3);
  for (const y of [3.3, 4.7, 6.1]) {
    f.box([0.6, 0.12, w * 0.6], [-d * 0.62 + 0.9, y, 0], 'iron');
    for (let i = 0; i < 17; i++)
      if (r() < 0.8)
        f.shaft(
          [0.14, 0.1, 0.6 + 0.4 * r()],
          [-d * 0.62 + 0.9, y + 0.1, (i / 16 - 0.5) * w * 0.56],
          r() < 0.6 ? 'window' : 'burnt',
          { seg: 7 },
        );
  }
  for (const k of [-0.24, 0, 0.24]) {
    f.bar(V(-3.4, 9, k * w), V(-3.4, 5.7, k * w), 0.04, 'iron');
    f.shaft([0.7, 0.1, 0.5], [-3.4, 5.4, k * w], 'iron', { seg: 6 });
    f.add(new THREE.SphereGeometry(0.26, 10, 8).translate(-3.4, 5.35, k * w), 'window');
    f.lamp(-3.4, 5, k * w, 12, 2, 4.8);
  }
  // Its sign: three claw marks in red.
  f.dyed(BLACK[2], () =>
    f.cut(
      [
        [-3.6, 12.6],
        [3.6, 12.6],
        [4.4, 17],
        [0, 18.4],
        [-4.4, 17],
      ],
      0.4,
      0.6,
      'copper',
    ),
  );
  for (const k of [-1.7, 0, 1.7])
    f.bar(V(1.2, 17 - Math.abs(k) * 0.3, k + 0.7), V(1.2, 13.4, k - 0.6), 0.14, 'neon', 6);
  f.lamp(2, 15, 0, 14, 1.6, 15);
  for (const [z, x] of [
    [-w * 0.36, 3.4],
    [w * 0.34, 4],
  ]) {
    barrel(f, x, z);
    for (const a of [0.5, 2.6, 4.6]) crate(f, x + Math.cos(a) * 1.8, z + Math.sin(a) * 1.8, 0.9, a);
  }
}

function town(f: TownForge, out: Out) {
  const r = chance(1720);
  gate(f, r);
  const row = (side: 1 | -1, plan: [number, number, number][]) => {
    let x = -92;
    for (const [w, d, h] of plan) {
      f.at(x + w / 2, 0, side * (STREET + 0.5 + r()), side * HALF + (r() - 0.5) * 0.12, () =>
        tower(f, w, d, h, r, out),
      );
      x += w + 1.2 + 2 * r();
    }
  };
  row(1, [
    [12, 11, 26],
    [10, 10, 34],
  ]);
  f.at(-54, 0, STREET + 2, HALF, () => tavern(f, 15, 17, r));
  // Traders: what came off the ships, sold under black cloth.
  for (const [i, [x, s]] of (
    [
      [-83, -1],
      [-62, -1],
      [-73, 1],
      [-46, -1],
    ] as const
  ).entries())
    f.at(x, 0, s * 5.9, s * HALF, () =>
      stall(f, i % 2 ? 'burgundy' : 'wine', [LOOT[0], '#5c3222', '#171210', LOOT[2]], i * 5 + 1),
    );
  row(-1, [
    [11, 10, 32],
    [13, 12, 25],
    [11, 11, 38],
  ]);
  pit(f, -29, r);
  // Round the pit and behind, a crowd of taller ones.
  for (const [x, z, w, h] of [
    [-46, 32, 15, 46],
    [-24, 38, 13, 34],
    [-2, 36, 14, 41],
    [-48, -33, 13, 37],
    [-24, -38, 16, 52],
    [2, -36, 13, 33],
    [-70, 34, 12, 30],
    [-72, -36, 13, 34],
    [20, 44, 14, 36],
    [22, -46, 13, 42],
  ])
    f.at(x, 0, z, Math.atan2(z, -29 - x), () => tower(f, w, w * 0.9, h, r, out));
  slipway(f, r, out);
  gantry(f, 64, 34, 22, out);
  f.at(46, 0, 52, 0, () => crane(f, 36, 42, 0.55, (k) => carcass(k, 26, 7, true, r), 15, out));
  f.at(84, 0, -44, 0, () => crane(f, 28, 34, -0.5, (k) => carcass(k, 18, 5, true, r), 12, out));
  f.at(12, 0, 62, 0, () => crane(f, 44, 32, 1.9, (k) => carcass(k, 21, 6, false, r), 20, out));
  // Wrecks waiting their turn, and what is left of the last ones.
  f.at(34, 3.2, -62, 0.5, () => carcass(f, 34, 9, true, r));
  f.at(6, 2.8, -72, -0.3, () => carcass(f, 26, 8, false, r));
  f.at(76, 2.6, 76, 1.9, () => carcass(f, 30, 8, true, r));
  for (let i = 0; i < 70; i++) {
    const [x, z] = [14 + r() * 62, (r() < 0.5 ? -1 : 1) * (19 + 52 * r())];
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler((r() - 0.5) * 2, r() * 6, (r() - 0.5) * 2),
    );
    f.at(x, 0.4, z, q, () =>
      f.dyed(pick(r, r() < 0.3 ? LOOT : r() < 0.6 ? OLD : BLACK), () =>
        f.box([0.24, 1.4 + 3.4 * r(), 1.6 + 3 * r()], [0, -0.8, 0], 'copper', { plate: 1.7 }),
      ),
    );
  }
  // Piers out over the water, a red lamp on every other post, and a black ship made fast.
  for (const { z, long } of PIERS) {
    f.box([long, 0.4, PIER.wide], [PIRATE_SHORE - 6 + long / 2, PIER.top - 0.4, z], 'burnt', {
      plate: 1.5,
    });
    for (let x = 0; x <= long; x += 6.4)
      for (const s of [-1, 1]) {
        f.shaft([0.34, 0.3, 6.6], [PIRATE_SHORE - 6 + x, -3, z + s * 2.2], 'iron', { seg: 7 });
        if ((x / 6.4) % 2 < 1 && s > 0) {
          f.add(
            new THREE.SphereGeometry(0.28, 8, 6).translate(PIRATE_SHORE - 6 + x, 4, z + s * 2.2),
            'neon',
          );
          f.lamp(PIRATE_SHORE - 6 + x, 4, z + s * 2.2, 9, 1.6, 4.5);
          out.shine.push(V(PIRATE_SHORE - 6 + x, 4, z + s * 2.2));
        }
      }
  }
  f.at(108, 2.6, 49, HALF, () => {
    carcass(f, 44, 11, false, r);
    f.dyed(BLACK[0], () =>
      hullOf(f, [
        { y: 3, w: 9, d: 5 },
        { y: 10, w: 6, d: 4 },
        { y: 17, w: 1.6, d: 1.4 },
      ]),
    );
    tube(f, V(2.7, 4, -4), V(1.6, 13, -1.6));
    f.at(0, 0, 0, HALF, () => slit(f, 4.4, 6.6, 0, 4));
  });
  out.shine.push(V(108, 9, 47), V(108, 6, 52));
  pump(f, 24, 24, 0.5, 0.2);
  pump(f, 26, -26, -0.4, -0.16);
  pump(f, 60, 36, 2.4, 0.08);
  // The red in glass, from the wells to a tank, and on to the ship on the slip.
  const run = (pts: [number, number, number][]) => f.conduit(pts, 0.42, { every: 5 });
  run([
    [34, 1.6, 26],
    [34, 5.4, 18],
    [22, 6.2, 15],
    [2, 6.2, 15.5],
    [-10, 6.2, 12],
  ]);
  run([
    [35, 1.6, -28],
    [34, 5.4, -20],
    [22, 6.4, -15],
    [2, 6.4, -15.5],
    [-10, 6.4, -12],
  ]);
  run([
    [53, 1.6, 43],
    [50, 5, 34],
    [42, 5.4, 16],
    [40, 6, 10],
  ]);
  // Valves on the pipes let a flame out, one after the other: each pump's stroke runs to the pit in
  // fire (asked 2026-12-26: "the pulsing, the pumping, the pipelines").
  for (const [i, x] of [28, 18, 8, -2].entries())
    for (const [y, z] of [
      [6.2, 15.3],
      [6.4, -15.2],
    ]) {
      f.shaft([0.3, 0.42, 0.9], [x, y + 0.2, z], 'iron', { seg: 10 });
      f.burn(x, y + 1, z, 0.5, 3.4, i * 0.7);
    }
  // Bowls of fire outside the gate and by the tavern, and four on high poles round the pit.
  for (const s of [-1, 1]) fireBowl(f, -109, s * 8.6, 0, s * 0.4, { r: 1.75, rim: 2.1, high: 6 });
  fireBowl(f, -63, 7.6, 0, 1, { r: 1 });
  for (const a of [0.6, 2.54, -0.6, -2.54])
    f.at(PIT.x + Math.cos(a) * 16.6, 0, Math.sin(a) * 16.6, 0, () => {
      f.bar(V(0, 0, 0), V(0, 6, 0), 0.2, 'iron');
      fireBowl(f, 0, 0, 0, a, { rim: 6.7, legs: false });
    });
  // Chimneys that burn.
  for (const [x, z, h] of [
    [30, 34, 40],
    [38, -36, 34],
    [-60, 50, 36],
  ]) {
    f.shaft([2.6, 1.5, h], [x, 0, z], 'burnt', { seg: 14, plate: 2.4 });
    for (const u of [0.3, 0.6, 0.97])
      f.at(x, 0, z, 0, () => f.hoop(2.65 - 1.1 * u, 0.24, h * u, 'iron', 0, TAU, 16));
    f.burning.push({ at: [x, h, z], r: 1.7, high: 11, lag: x });
    out.smoke.push({ at: V(x, h + 6, z), wide: 4.4, high: 95 });
    f.lamp(x, h + 4, z, 34, 3, 26);
    out.shine.push(V(x, h + 3, z));
  }
  // Long torn cloths: either side of the gate, under the walkways, at the tavern's mouth.
  for (const s of [-1, 1])
    f.cloth(V(-107.4, 23, s * 11.4), V(-106.4, 23, s * 14.6), 17, WINE[0], s, 0.35);
  for (const [i, x] of [-84, -66].entries())
    for (const z of [-7.4, 5])
      f.cloth(
        V(x - 1.5, 12.2 + i * 2.6, z),
        V(x - 1.5, 12.2 + i * 2.6, z + 2.3),
        5.5 + i * 1.5,
        WINE[(i + (z > 0 ? 1 : 0)) % 3],
        x + z,
        0.5,
      );
  for (const s of [-1, 1])
    f.cloth(
      V(-54 + s * 7, 5.6, STREET + 0.6),
      V(-54 + s * 4.6, 7.6, STREET + 0.6),
      5.4,
      WINE[1],
      s * 2,
      0.3,
    );
  f.sail(
    [V(-97, 10.5, -STREET), V(-86, 10, -STREET), V(-88, 11.4, 0), V(-97, 11, -1)],
    1.4,
    WINE[2],
  );
  // Walkways and chains between the towers, high over the street.
  for (const [x, y] of [
    [-84, 12.4],
    [-66, 15],
  ]) {
    f.box([2.4, 0.3, 2 * STREET + 2], [x, y, 0], 'burnt', { plate: 1.4 });
    for (const d of [-1.2, 1.2])
      f.bar(V(x + d, y + 1.6, -STREET), V(x + d, y + 1.6, STREET), 0.07, 'iron');
    f.bar(V(x - 1.3, y, -STREET), V(x - 1.3, y, STREET), 0.1, 'neon', 6);
    for (const z of [-6, 0, 6]) f.lamp(x - 1.6, y - 0.6, z, 14, 1.8, 0);
  }
  for (let i = 0; i < 9; i++) {
    const x = -94 + i * 6.4;
    if (x > -48) break;
    chain(f, V(x, 13 + 4 * r(), -STREET), V(x + 5 * r(), 13 + 4 * r(), STREET), 2.4);
  }
}

/** Red streaks the lake throws back, each lying under its lamp and drawn toward the eye. */
function shine(lamps: THREE.Vector3[], level: number): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1, 1, 12);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.setAttribute(
    'aAt',
    new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap((p) => [p.x, p.y, p.z])), 3),
  );
  g.instanceCount = lamps.length;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: {
        ...AIR,
        uBeat: { value: 1 },
        uLevel: { value: level },
        uShore: { value: PIRATE_SHORE + 5 },
      },
      vertexShader: `attribute vec3 aAt; uniform float uLevel; varying vec2 vU; varying vec3 vW; varying float vX;
        void main(){ vU = uv;
          vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
          vec2 to = eye.xz - aAt.xz; float d = length(to); to /= d;
          float h = max(aAt.y - uLevel, 0.5); float e = max(eye.y - uLevel, 0.5);
          // Where the mirror puts it, smeared nearer and farther by the ripples.
          float near = d * h / (h + e * 0.55); float far = d * h * 0.62 / (h * 0.62 + e * 1.5);
          float along = mix(far, near, uv.y);
          vec2 p = aAt.xz + to * along + vec2(-to.y, to.x) * position.x * (0.8 + 0.011 * (d - along) + h * 0.05) * 1.5;
          vX = p.x; vec4 w = modelMatrix * vec4(p.x, uLevel + 0.12, p.y, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.0002 * gl_Position.w; }`,
      fragmentShader: `uniform float uBeat; uniform float uShore; varying vec2 vU; varying vec3 vW; varying float vX; ${AIR_GLSL}
        void main(){
          if (vX < uShore) discard;
          float broken = airNoise(vec2(vW.x * 0.35, vW.z * 1.5) + uAirT * vec2(0.2, 0.7));
          float side = pow(max(0.0, 1.0 - abs(vU.x - 0.5 + (broken - 0.5) * 0.3) * 2.0), 1.6);
          float a = smoothstep(uShore, uShore + 26.0, vX) * side * smoothstep(0.0, 0.3, vU.y) * smoothstep(1.0, 0.7, vU.y) * smoothstep(0.24, 0.62, broken);
          gl_FragColor = vec4(mix(vec3(0.75, 0.07, 0.025), vec3(1.0, 0.30, 0.12), side * side) * a * 0.34 * uBeat * (1.0 - marsHaze(vW)), 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

/** Welders' sparks: a hard white-gold point, and a fall of embers under it. */
function sparks(at: THREE.Vector3[]): THREE.Mesh {
  const each = 34;
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  const a: number[] = [];
  at.forEach((p, i) => {
    for (let k = 0; k < each; k++) a.push(p.x, p.y, p.z, k + i * 0.37);
  });
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(a), 4));
  g.instanceCount = a.length / 4;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec4 aAt; uniform float uAirT; varying vec2 vU; varying float vK; varying float vL;
        void main(){ vU = uv - 0.5; float k = floor(aAt.w); float s = fract(aAt.w); vK = k;
          float r1 = fract(sin(aAt.w * 12.9898) * 43758.5); float r2 = fract(sin(aAt.w * 78.233) * 12345.6);
          float u = fract(uAirT * 0.9 + r1); vL = 1.0 - u;
          float on = 0.55 + 0.45 * step(0.35, fract(uAirT * 0.21 + s));
          vec3 v0 = vec3(cos(r2 * 6.283) * (1.5 + 4.0 * r1), 3.0 + 4.0 * r2, sin(r2 * 6.283) * (1.5 + 4.0 * r1));
          float t = u * 1.5; vec3 p = aAt.xyz; vec3 vel = v0;
          if (k > 0.5) { p += v0 * t + vec3(0.0, -5.2, 0.0) * t * t; vel += vec3(0.0, -10.4, 0.0) * t; }
          vec4 q = modelViewMatrix * vec4(p, 1.0);
          if (k > 0.5) { vec2 way = normalize((modelViewMatrix * vec4(vel, 0.0)).xy + 1e-4);
            q.xy += way * position.y * 0.75 + vec2(-way.y, way.x) * position.x * 0.1; }
          else q.xy += position.xy * 7.0 * on;
          gl_Position = projectionMatrix * q; }`,
      fragmentShader: `varying vec2 vU; varying float vK; varying float vL;
        void main(){ float r = length(vU) * 2.0; vec3 c; float a;
          if (vK < 0.5) { a = pow(max(0.0, 1.0 - r), 3.0) * 0.9 + smoothstep(0.1, 0.0, r); c = mix(vec3(1.0, 0.55, 0.25), vec3(1.0, 0.95, 0.85), smoothstep(0.3, 0.0, r)); }
          else { a = smoothstep(1.0, 0.2, r) * vL; c = mix(vec3(1.0, 0.3, 0.08), vec3(1.0, 0.85, 0.5), vL); }
          gl_FragColor = vec4(c * a, 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 7;
  return m;
}

/** The town as built, on the sand `floor` gives (world x, z). */
export function pirateTown(floor: (x: number, z: number) => number) {
  const T = PIRATE_TOWN;
  const base = floor(T.x, T.z);
  const f = new TownForge(
    { sand: '#b3a695', copper: '#241d1a', burnt: '#30231e', iron: '#171210' },
    { neon: [RED, 1.9], window: ['#ff4a1c', 1], deep: ['#8a1408', 1] },
  );
  const out: Out = { smoke: [], shine: [], sparks: [] };
  town(f, out);
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -T.yaw);
  const works = f.finish(sun, [], f.spills, sheetSkin('black', '3.0, 0.36, 0.15'));
  works.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = !o.userData.light;
    let m = o.material as THREE.Material;
    if (m.customProgramCacheKey() === 'conduit') {
      // What runs in their pipes is dark red, not the gold of the cities.
      m.dispose();
      m = new THREE.MeshStandardMaterial({
        color: '#1c0504',
        emissive: '#5a0c05',
        emissiveIntensity: 0.12,
        roughness: 0.25,
      });
      o.material = inAir(m, { key: 'pirate-pipe', ownSand: true });
    }
    if (!m.userData.air) inAir(m, { key: 'pirate-light' });
  });
  const local = (x: number, z: number) => floor(...inTown(T, x, z)) - base;
  const g = new THREE.Group();
  const lights = f.spills
    .filter((s) => s.at.y < 22 && s.at.x < PIRATE_SHORE + 8)
    .map((s) => ({
      x: s.at.x,
      z: s.at.z,
      r: s.reach * 1.15,
      power: (0.075 * s.power) / (1 + s.at.y * 0.08),
    }));
  // Oil and soot trodden into the sand.
  const r = chance(9);
  const oil = Array.from({ length: 60 }, () => ({
    x: -96 + 168 * r(),
    z: (r() - 0.5) * 100 * r() ** 0.5,
    r: 6 + 15 * r(),
    power: 0.5 + 0.35 * r(),
  }));
  g.add(
    works,
    clothOf(f),
    pools(oil, local, '#180d0a', true),
    pools(lights, local, '#ff2410'),
    halos(f.spills, AIR.uAirT, RED),
    fires(f.burning),
    smokes(out.smoke, '#1a1211', '#a82a14', 0.62),
    shine(out.shine, local(PIRATE_SHORE + 40, 20) + 0.4),
    sparks(out.sparks),
  );
  g.position.set(T.x, base, T.z);
  g.rotation.y = T.yaw;
  beating(g, (t) => townBeat('pirate', t));
  return g;
}
