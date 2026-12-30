/**
 * What lies round the Red Lamp Station (docs/specs/drive-lone-buildings.md, "The scrapyard"). Asked
 * 2026-12-29 by Vikash: "piles of rubber tires", "abandoned wheels", "an old rusty truck", and "an old
 * broken space truck … like one of those old American space trucks, like the trucks you have in Costa
 * Rica and Nicaragua, … half buried in the sand"; the bikes "you can recognize", but "broken and old and
 * rusty"; and "an old broken road" that goes by. All in the station's own plan (SCRAPYARD).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { body, carve, egg, rod, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import { box } from '@/components/pirates/paint';
import type { BikeId } from '@/lib/art/bikes';
import { FORECOURT, OLD_ROAD, SCRAPYARD } from '@/lib/art/lone-buildings';
import { MARS_GROUND } from '@/lib/art/space';
import { parked } from './biker-door';
import { inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';
import { chance } from './mars-land';
import { later } from './slices';

const TAU = Math.PI * 2;
/** People out here are drawn this much bigger than life. */
const BIG = 1.65;
/** From farther than this the small things are drawn plainly, and then not at all (m). */
const NEAR = 75;
const GONE = 420;

/* ── Rust ─────────────────────────────────────────────────── */

const RUST = `
  vec3 rp = vAirP;
  vec3 rn = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
  // Laid on from whichever side it is seen, so nothing is drawn out into streaks.
  vec3 ran = abs(rn);
  vec2 rq = ran.y > max(ran.x, ran.z) ? rp.xz : ran.x > ran.z ? rp.zy : rp.xy;
  float run = airNoise(vec2(rq.x * 2.4, rq.y * 0.6) + 3.0);
  float ra = airNoise(rq * 0.62 + 7.0) * 0.45 + run * 0.3 + airNoise(rq * 5.0) * 0.17 + airNoise(rq * 16.0) * 0.08;
  float gone = smoothstep(0.36, 0.47, ra);
  float fleck = airNoise(rq * 9.0) * 0.6 + airNoise(rq * 31.0) * 0.4;
  vec3 rot = mix(vec3(0.05, 0.022, 0.014), vec3(0.17, 0.066, 0.029), smoothstep(0.2, 0.8, fleck * 0.45 + run * 0.6));
  rot += vec3(0.06, 0.022, 0.005) * (1.0 - smoothstep(0.0, 0.5, abs(gone - 0.5)));
  diffuseColor.rgb = mix(diffuseColor.rgb * (0.5 + 0.4 * fleck), rot, gone * 0.95);
  // Dust on what looks up, and climbing from the ground in smears.
  float lies = smoothstep(0.45, 0.95, abs(rn.y)) * (0.25 + 0.6 * airNoise(rp.xz * 1.3 + 5.0));
  lies = max(lies, smoothstep(1.7, 0.2, rp.y - (${MARS_GROUND.toFixed(1)})) * (0.05 + 0.6 * airNoise(rp.xz * 0.7 + rp.y)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.145, 0.07), min(0.85, lies));`;

/** Old iron: a little of the paint each point brings with it, and rust over the rest. */
export const rustSkin = () =>
  inAir(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.82 }), {
    key: 'scrap-rust',
    ownSand: true,
    colour: RUST,
  });

/** All of it in one paint. */
export function dyed(g: THREE.BufferGeometry, colour: string): THREE.BufferGeometry {
  const c = new THREE.Color(colour);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** Only what can go together: place, facing, paint. */
export function plain(g: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const k of Object.keys(g.attributes))
    if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
export const tube = (
  a: THREE.Vector3,
  b: THREE.Vector3,
  r0: number,
  r1: number,
  seg: number,
  open = false,
) => {
  const way = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, way.length(), seg, 1, open);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.normalize()));
  const mid = a.clone().lerp(b, 0.5);
  return g.translate(mid.x, mid.y, mid.z);
};

/* ── The two trucks ───────────────────────────────────────── */

type Tint = (x: number, y: number, z: number) => THREE.Color;
const PAINT = {
  oxblood: new THREE.Color('#6e2a1c'),
  cream: new THREE.Color('#c0a680'),
  teal: new THREE.Color('#3f625c'),
  red: new THREE.Color('#7a2d1c'),
  chrome: new THREE.Color('#a29486'),
  dark: new THREE.Color('#1d1410'),
};
const cylinder =
  (y0: number, z0: number, r: number, x0: number, wide: number): Solid =>
  (x, y, z) =>
    Math.max(Math.hypot(y - y0, z - z0) - r, Math.abs(Math.abs(x) - x0) - wide);

/** The face both have: a long nose, a split windscreen under a visor, a room to sleep in behind. In a
 * man's own metres, looking to +z, its wheels on y 0. */
const nose: Solid = (() => {
  const all = body([
    // The bonnet, narrower toward the front, with a crease down its middle.
    [(x, y, z) => box([0, 1.7, 1.95], [0.74, 0.5, 1.22], 0.2)(x * (1 + 0.09 * (z - 1)), y, z), 0],
    [rod([0, 2.2, 0.9], [0, 2.16, 3.05], 0.035), 0.06],
    [box([0, 1.6, 3.14], [0.7, 0.68, 0.1], 0.08), 0.04],
    [box([0, 2.12, 0.18], [1.02, 1.0, 0.74], 0.2), 0.08],
    [box([0, 2.16, -1.06], [1.06, 1.1, 0.5], 0.2), 0.04],
    // The visor.
    [(x, y, z) => box([0, 2.93, 1.06], [0.98, 0.03, 0.22], 0.02)(x, y + 0.35 * (z - 1), z), 0.03],
    [(x, y, z) => egg([0.86, 1.46, 3.02], [0.18, 0.18, 0.26])(Math.abs(x), y, z), 0.06],
    [box([0, 0.66, 3.44], [1.2, 0.17, 0.07], 0.05), 0.02],
    // Five little lamps on its brow.
    ...[-0.8, -0.4, 0, 0.4, 0.8].map((x): [Solid, number] => [
      egg([x, 3.14, 0.55], [0.09, 0.08, 0.13]),
      0.03,
    ]),
  ]);
  const holes = body([
    [(x, y, z) => box([0.47, 2.5, 0.96], [0.37, 0.25, 0.22], 0.08)(Math.abs(x), y, z), 0],
    [(x, y, z) => box([1.05, 2.5, 0.24], [0.2, 0.27, 0.38], 0.08)(Math.abs(x), y, z), 0.01],
    // Behind the glass there is a cab, and before the engine a grille.
    [box([0, 2.16, 0.1], [0.87, 0.82, 0.62], 0.1), 0.01],
    [box([0, 1.6, 3.26], [0.55, 0.52, 0.16], 0.05), 0.01],
    [(x, y, z) => egg([0.86, 1.46, 3.3], [0.13, 0.13, 0.12])(Math.abs(x), y, z), 0.01],
    // Louvres in the side of the bonnet.
    ...[1.3, 1.6, 1.9, 2.2].map((z): [Solid, number] => [
      (x, y, q) => box([0.72, 1.7, z], [0.12, 0.24, 0.045], 0.02)(Math.abs(x), y, q),
      0.01,
    ]),
  ]);
  return (x, y, z) => {
    // Nobody drove it gently.
    const dent = 0.022 * Math.sin(x * 5 + z * 2.3) * Math.sin(y * 4.1 - z * 3.1);
    return carve(all(x, y, z) + dent, -holes(x, y, z), 0.02);
  };
})();

/** The rusty one: long fenders over its wheels, tanks at its sides, a bare frame behind. One door is
 * gone. */
const truckSolid: Solid = (() => {
  const more = body([
    [box([0, 0.86, -2.2], [0.5, 0.12, 3.1], 0.03), 0],
    [(x, y, z) => box([1, 0.6, 0.95], [0.25, 0.05, 1.0], 0.04)(Math.abs(x), y, z), 0.05],
    [(x, y, z) => rod([1.0, 0.8, -1.5], [1.0, 0.8, -0.35], 0.32)(Math.abs(x), y, z), 0.03],
    [box([0, 0.95, -5.1], [1.1, 0.08, 0.1], 0.03), 0.03],
  ]);
  const over = cylinder(0.62, 2.45, 0.84, 0.99, 0.26);
  const under = cylinder(0.58, 2.45, 0.72, 0.99, 0.4);
  const door = box([1.02, 1.86, 0.25], [0.24, 0.78, 0.44], 0.06);
  return (x, y, z) => {
    const fender = Math.max(over(x, y, z) - 0.02, 0.55 - y);
    let d = body([
      [nose, 0],
      [more, 0.04],
    ])(x, y, z);
    d = Math.min(d, fender);
    d = carve(d, -under(x, y, z), 0.03);
    return carve(d, -door(x, y, z), 0.02);
  };
})();
const truckTint: Tint = (_x, y, z) =>
  z > 3.02 || (y < 1.1 && z > 3)
    ? PAINT.chrome
    : y > 1.86 && y < 2.04
      ? PAINT.cream
      : y < 0.95 && z < 0
        ? PAINT.dark
        : PAINT.oxblood;

/** The space truck: the same face, engines where the front wheels were, and a long ribbed hold with
 * its side torn open, three great pipes at its end. */
const holdAt = { y: 1.75, z0: -1.4, z1: -8.6, r: 1.42 };
const spaceSolid: Solid = (() => {
  const { y: y0, z0, z1, r } = holdAt;
  const round: Solid = (x, y, z) => {
    const k = smooth(z1 - 0.2, z1 + 2.2, z);
    const q = r * (0.72 + 0.28 * k);
    // Nearly square, as a trailer is, its edges rolled.
    const [a, b] = [Math.abs(x) / q, Math.abs(y - y0) / q];
    return ((a ** 4 + b ** 4) ** 0.25 - 1) * q * 0.86;
  };
  const inLong = (z: number) => Math.max(z - z0, z1 - z);
  const rib = (z: number) => {
    const u = (((z / 0.62) % 1) + 1) % 1;
    return 0.045 * smooth(0.16, 0.08, Math.abs(u - 0.5));
  };
  const engines = body([
    [(x, y, z) => egg([1.22, 0.92, 2.0], [0.42, 0.46, 1.25])(Math.abs(x), y, z), 0],
    [(x, y, z) => box([0.9, 1.1, 1.9], [0.4, 0.12, 0.5], 0.05)(Math.abs(x), y, z), 0.1],
  ]);
  const wings: Solid = (x, y, z) => {
    const a = Math.abs(x);
    const sweep = z + 6.4 + 0.55 * (a - 1.2);
    return Math.max(box([2.1, 1.3, 0], [1.25, 0.07, 0.8], 0.05)(a, y - 0.12 * (a - 1.2), sweep), 0);
  };
  const tail: Solid = (x, y, z) =>
    box([0, 3.75, 0], [0.07, 0.95, 0.62], 0.05)(x, y, z + 7.4 + 0.6 * (y - 3));
  const pipes = [-0.72, 0, 0.72].map((x0): [Solid, Solid] => [
    (x, y, z) => {
      const w = 0.34 + 0.16 * smooth(z1 - 0.1, z1 - 1.1, z);
      return Math.max(Math.hypot(x - x0, y - y0) - w, Math.abs(z - (z1 - 0.45)) - 0.65);
    },
    (x, y, z) => {
      const w = 0.24 + 0.17 * smooth(z1 - 0.1, z1 - 1.1, z);
      return Math.max(Math.hypot(x - x0, y - y0) - w, Math.abs(z - (z1 - 1)) - 0.9);
    },
  ]);
  return (x, y, z) => {
    const skin = Math.max(round(x, y, z) - rib(z), inLong(z));
    let hold = Math.max(skin, -Math.max(round(x, y, z) + 0.13, inLong(z) + 0.14));
    // The tear in its side: the plates are gone and the ribs stand.
    const jag = 0.16 * Math.sin(z * 5.3) + 0.12 * Math.sin(y * 7.1 + z * 3);
    const torn = Math.max(Math.hypot((z + 4.6) / 1.75, (y - 2.2) / 0.95) - 1 + jag, 0.5 - x) * 0.8;
    const bones = Math.max(skin + 0.05, rib(z) > 0.02 ? 0 : 0.05);
    hold = Math.min(carve(hold, -torn, 0.02), Math.max(bones, -(round(x, y, z) + 0.12), torn));
    let d = Math.min(nose(x, y, z), hold, wings(x, y, z), tail(x, y, z));
    const e = engines(x, y, z);
    const mouth = egg([1.22, 0.92, 3.2], [0.3, 0.33, 0.6])(Math.abs(x), y, z);
    d = body([
      [() => d, 0],
      [() => carve(e, -mouth, 0.02), 0.05],
    ])(x, y, z);
    for (const [out, inn] of pipes) d = Math.min(d, carve(out(x, y, z), -inn(x, y, z), 0.02));
    return d;
  };
})();
/** Painted by somebody who loved it: a cream band, a red line that runs up into a point. */
const spaceTint: Tint = (x, y, z) => {
  if (z > 3.02 || z < -8.7) return PAINT.chrome;
  const line = y - 0.09 * (z + 1);
  if (line > 1.62 && line < 1.98) return PAINT.cream;
  if (line > 1.98 && line < 2.1) return PAINT.red;
  if (Math.abs(x) > 1.6 && Math.abs(x) > 2.9) return PAINT.red;
  return y > 3.5 ? PAINT.red : PAINT.teal;
};

/** What is not cast in one piece: the bars of the grille, the two chimneys, the horns. */
function chrome(broken: boolean): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (let i = -4; i <= 4; i++) {
    if (broken && (i === 2 || i === -3)) continue;
    out.push(
      dyed(
        tube(
          V(i * 0.115, 1.1, 3.17),
          V(i * 0.115 + (i === 1 ? 0.07 : 0), 2.1, 3.17),
          0.022,
          0.022,
          6,
        ),
        '#a29486',
      ),
    );
  }
  for (const s of [-1, 1]) {
    const high = broken && s < 0 ? 2.7 : 4.15;
    const x = s * 1.17;
    out.push(dyed(tube(V(x, 0.9, -0.72), V(x, high, -0.72), 0.075, 0.075, 12, true), '#a29486'));
    out.push(dyed(tube(V(x, 1.5, -0.72), V(x, 2.6, -0.72), 0.13, 0.13, 12), '#7d6b5a'));
    out.push(
      dyed(tube(V(s * 0.34, 3.28, 0.1), V(s * 0.34, 3.3, 0.62), 0.03, 0.09, 10, true), '#a29486'),
    );
  }
  return out;
}

/** Leaves out what is under the sand. `put` is how it lies. */
function above(g: THREE.BufferGeometry, put: THREE.Matrix4, low: number): THREE.BufferGeometry {
  const p = g.attributes.position;
  const ys = new Float32Array(p.count);
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) ys[i] = v.fromBufferAttribute(p, i).applyMatrix4(put).y;
  const from = g.index as THREE.BufferAttribute;
  const to: number[] = [];
  for (let i = 0; i < from.count; i += 3) {
    const t = [from.getX(i), from.getX(i + 1), from.getX(i + 2)];
    if (t.some((k) => ys[k] > low)) to.push(...t);
  }
  g.setIndex(to);
  return g;
}

interface Lies {
  x: number;
  z: number;
  turn: number;
  /** How deep it has sunk, how far its nose is up, and how far it leans (m, radians). */
  deep: number;
  up: number;
  lean: number;
  size: number;
}
type Box3 = [lo: [number, number, number], hi: [number, number, number]];
const SLICES = 8;
/** One box as `n` along z, each beginning one cell before the last one ends, so their skins meet. */
export function slicesOf([lo, hi]: Box3, h: number, n: number): Box3[] {
  const cells = Math.ceil((hi[2] - lo[2]) / h);
  const each = Math.ceil(cells / n);
  return Array.from({ length: n }, (_, i) => [
    [lo[0], lo[1], lo[2] + Math.max(0, i * each - 1) * h],
    [hi[0], hi[1], i === n - 1 ? hi[2] : lo[2] + ((i + 1) * each - 0.01) * h],
  ]);
}
function wreck(
  solid: Solid,
  tint: Tint,
  box3: Box3,
  lies: Lies,
  mat: THREE.Material,
  cells: [near: number, far: number],
): THREE.LOD {
  const lod = new THREE.LOD();
  lod.position.set(lies.x, -lies.deep, lies.z);
  lod.rotation.set(-lies.up, lies.turn, lies.lean, 'YXZ');
  lod.scale.setScalar(lies.size);
  lod.updateMatrix();
  cells.forEach((h, i) => {
    // A slice of him at a time: the whole of the near one takes longer than any other piece of Mars.
    const slices = slicesOf(box3, h, i ? 1 : SLICES);
    const cast: THREE.BufferGeometry[] = [];
    for (const [lo, hi] of slices) later(() => cast.push(plain(skinOf(solid, lo, hi, h, tint))));
    later(() => {
      const g = mergeGeometries([...cast, ...(i ? [] : chrome(true).map(plain))]);
      for (const c of cast) c.dispose();
      lod.addLevel(new THREE.Mesh(above(g, lod.matrix, -0.5), mat), i ? NEAR : 0);
    });
  });
  return lod;
}

/* ── Tires and wheels ─────────────────────────────────────── */

/** One big tire lying flat, 1 m from its middle to its tread, its blocks standing proud. */
export function tireShape(seg: number, blocks = true): THREE.BufferGeometry {
  const half = 0.27;
  // Round the section: the inside, one shoulder, over the tread, the other shoulder.
  const ring: [r: number, y: number, tread: number][] = blocks
    ? [
        [0.56, -half * 0.6, 0],
        [0.78, -half, 0],
        [0.93, -half * 0.86, 0.5],
        [1, -half * 0.5, 1],
        [1, 0, -0.6],
        [1, half * 0.5, 1],
        [0.93, half * 0.86, 0.5],
        [0.78, half, 0],
        [0.56, half * 0.6, 0],
      ]
    : [
        [0.56, -half * 0.6, 0],
        [0.9, -half, 0],
        [1, 0, 0],
        [0.9, half, 0],
        [0.56, half * 0.6, 0],
      ];
  const n = ring.length;
  const [pos, index]: number[][] = [[], []];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU;
    ring.forEach(([r, y, tread], j) => {
      const proud = tread * (((i + (y > 0 ? 1 : 0)) % 2 ? 1 : -1) * 0.045);
      pos.push(Math.sin(a) * (r + proud), y, Math.cos(a) * (r + proud));
      if (i === seg || j === n - 1) return;
      const q = i * n + j;
      index.push(q, q + n, q + 1, q + 1, q + n, q + n + 1);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** The iron in the middle of one: a dish with holes, and its hub. */
function rimShape(): THREE.BufferGeometry {
  const shape = new THREE.Shape().absarc(0, 0, 0.6, 0, TAU, false) as THREE.Shape;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    shape.holes.push(
      new THREE.Path().absarc(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.1, 0, TAU, true),
    );
  }
  const dish = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: false,
    curveSegments: 14,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, -0.03, 0);
  const hub = new THREE.CylinderGeometry(0.14, 0.18, 0.26, 10).toNonIndexed();
  return dyed(mergeGeometries([plain(dish), plain(hub)]), '#8a6a4c');
}

interface Thrown {
  at: THREE.Vector3;
  turn: THREE.Quaternion;
  r: number;
}
const Q = (x: number, y: number, z: number) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

/** A pile as a lorry tips it: wide below, each ring lying on the one beneath, some fallen on edge. */
export function heapOf(
  h: { x: number; z: number; wide: number; high: number },
  seed: number,
): Thrown[] {
  const c = chance(seed);
  const out: Thrown[] = [];
  const thick = 0.62;
  const rows = Math.round(h.high / thick);
  for (let k = 0; k < rows; k++) {
    const wide = h.wide * (1 - (k / rows) ** 1.25) - 0.8;
    for (let rad = Math.max(0, wide); rad >= 0; rad -= 1.9) {
      const n = Math.max(1, Math.floor((TAU * rad) / 2.15));
      // What is inside nobody sees.
      if (rad < wide - 2.2 && k < rows - 2) break;
      for (let i = 0; i < n; i++) {
        const a = ((i + c() * 0.5) / n) * TAU + k * 0.7;
        const slope = rad > 1 ? 0.2 + 0.45 * c() : 0.3 * c();
        out.push({
          at: V(
            h.x + Math.sin(a) * rad + (c() - 0.5) * 0.5,
            0.25 + k * thick + (c() - 0.5) * 0.25,
            h.z + Math.cos(a) * rad + (c() - 0.5) * 0.5,
          ),
          turn: Q(slope, a, (c() - 0.5) * 0.5),
          r: 0.92 + 0.42 * c(),
        });
      }
      if (rad < 1) break;
    }
  }
  return out;
}

/** Those that lie about by themselves: where, how big, and which stand or lean (radians over). */
const LOOSE: [x: number, z: number, r: number, over: number, turn: number, wheel: boolean][] = [
  [-18, 41, 1.2, 0, 0, true],
  [-35, 36, 1.3, 1.3, 0.6, true],
  [-37, 33.6, 1.1, 0.1, 0, false],
  [-9, 38, 0.95, 0.06, 0, false],
  [14, 41, 1.35, 1.42, 2.1, true],
  [10.6, 16.4, 1, 0, 0, false],
  [10.8, 16.2, 1, 0.12, 1, false],
  [-15, 15.4, 1.1, 0.04, 0, false],
  [-15.2, 15.6, 1.05, 0.1, 2, false],
  [-17.8, 17.4, 1.15, 1.28, -0.4, true],
  [33, 47, 1.2, 0.08, 0, true],
  [-58, 44, 1.3, 0.14, 0, false],
  [-61, 41, 1.1, 1.36, 1.2, true],
  [-70, 60, 1.25, 0.1, 0, true],
  [-4, 62, 1.1, 0.12, 0, false],
  [-28, 61, 1.2, 1.4, -0.9, true],
  [16, 63, 1.3, 0.05, 0, false],
  [57, 46, 1.2, 0.1, 0, true],
];

/** Rubber that has lain in the sun for forty years. */
const rubber = () =>
  inAir(new THREE.MeshStandardMaterial({ color: '#241d19', roughness: 0.94, metalness: 0 }), {
    key: 'scrap-rubber',
    ownSand: true,
    colour: `diffuseColor.rgb *= 0.75 + 0.7 * airNoise(vAirP.xz * 2.1 + vAirP.y * 1.7);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.115, 0.066), 0.5 * smoothstep(0.45, 0.8, airNoise(vAirP.xz * 0.8 + vAirP.y * 1.1)));`,
  });

function many(geo: THREE.BufferGeometry, mat: THREE.Material, all: Thrown[], wide = 1) {
  const m = new THREE.InstancedMesh(geo, mat, all.length);
  const at = new THREE.Matrix4();
  all.forEach(({ at: p, turn, r }, i) => {
    m.setMatrixAt(i, at.compose(p, turn, V(r, r * wide, r)));
  });
  m.computeBoundingSphere();
  return m;
}

function tires(iron: THREE.Material): THREE.LOD {
  const all = SCRAPYARD.heaps.flatMap((h, i) => heapOf(h, 131 + i * 17));
  const wheels: Thrown[] = [];
  const put = (t: Thrown, wheel: boolean) => {
    all.push(t);
    if (wheel) wheels.push(t);
  };
  // On its edge it has sunk in a little; flat it lies on the sand.
  for (const [x, z, r, over, turn, wheel] of LOOSE)
    put(
      { at: V(x, Math.max(0.16, Math.sin(over) * r * 0.86), z), turn: Q(over, turn, 0), r },
      wheel,
    );
  // Those of the rusty truck: one is still on, one lies under it, behind it stands on its drums.
  const { x, z, turn } = SCRAPYARD.truck;
  const by = (side: number, along: number, y: number, over: number, r: number, wheel = true) =>
    put(
      {
        at: V(
          x + Math.cos(turn) * side + Math.sin(turn) * along,
          y,
          z - Math.sin(turn) * side + Math.cos(turn) * along,
        ),
        turn: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn).multiply(Q(0, 0, over)),
        r,
      },
      wheel,
    );
  by(-1.66, 4.04, 0.72, Math.PI / 2, 0.98);
  by(2.9, 4.6, 0.24, 0.12, 0.98);
  by(1.6, -5.2, 0.7, Math.PI / 2 - 0.1, 1);
  by(-1.6, -5.2, 0.7, Math.PI / 2 + 0.06, 1);
  by(-1.6, -7.4, 0.7, Math.PI / 2, 1);
  const lod = new THREE.LOD();
  lod.name = 'tires';
  const mat = rubber();
  const near = new THREE.Group();
  near.add(many(tireShape(30), mat, all, 1.12), many(rimShape(), iron, wheels));
  lod
    .addLevel(near, 0)
    .addLevel(many(tireShape(9, false), mat, all, 1.12), NEAR)
    .addLevel(new THREE.Object3D(), GONE);
  return lod;
}

/* ── The bikes nobody came back for ───────────────────────── */

interface Fallen {
  id: BikeId;
  /** Along the row and out of it (m), how it is turned, how far it has fallen over, its nose down. */
  at: [number, number];
  turn: number;
  over: number;
  dive: number;
  up: number;
  /** Where it broke in two, along it (−1 back to 1 front), and where the front part lies. */
  broke?: { at: number; to: [number, number, number]; turn: number };
}
export const LEFT_BIKES: readonly Fallen[] = [
  { id: 'bobber', at: [0, 0], turn: 0.42, over: 0.16, dive: 0.1, up: -0.1 },
  { id: 'cruiser', at: [1, 0.7], turn: 0.9, over: 1.32, dive: 0, up: 0.62 },
  {
    id: 'chopper',
    at: [2, -0.4],
    turn: 0.3,
    over: -0.12,
    dive: -0.16,
    up: -0.05,
    broke: { at: 0.34, to: [2.4, 0.25, 4.4], turn: 1.25 },
  },
  { id: 'bagger', at: [3, 0.2], turn: 0.2, over: 0.1, dive: 0.24, up: -0.24 },
  { id: 'nomad', at: [4, 0.8], turn: -0.5, over: -1.36, dive: 0, up: 0.6 },
];
const BIKES_FAR = 130;

/** A bike of the game after forty years outside: what shone is dead, what was painted is rust. */
export function rustyBike(id: BikeId): THREE.BufferGeometry {
  const g = parked(id, 0, 0, 0, 1);
  g.position.set(0, 0, 0);
  g.updateMatrixWorld(true);
  const all: THREE.BufferGeometry[] = [];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.MeshStandardMaterial;
    const own = o.geometry.attributes.color as THREE.BufferAttribute | undefined;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrixWorld);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const lit = !m.emissive || m.emissive.getHex() !== 0 || !m.isMeshStandardMaterial;
    const tint = lit ? new THREE.Color('#2a211b') : m.color;
    if (own && !lit) {
      const c = geo.attributes.color;
      for (let i = 0; i < c.count; i++)
        c.setXYZ(i, c.getX(i) * tint.r, c.getY(i) * tint.g, c.getZ(i) * tint.b);
    } else dyed(geo, `#${tint.getHexString()}`);
    all.push(plain(geo));
    o.geometry.dispose();
    m.dispose();
  });
  const out = mergeGeometries(all);
  for (const a of all) a.dispose();
  return out;
}
/** Tears it in two across its length: what is behind `z`, and what was before it. */
export function snap(
  g: THREE.BufferGeometry,
  z: number,
): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const p = g.attributes.position;
  const lots: number[][] = [[], []];
  for (let i = 0; i < p.count; i += 3) {
    const [x, y, q] = [0, 1, 2].map(
      (k) => (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3,
    );
    lots[q + 0.12 * Math.sin(x * 23) * Math.sin(y * 31) > z ? 1 : 0].push(i, i + 1, i + 2);
  }
  return lots.map((lot) => {
    const h = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) {
      const from = g.attributes[k];
      const to = new Float32Array(lot.length * 3);
      lot.forEach((i, j) => {
        to.set([from.getX(i), from.getY(i), from.getZ(i)], j * 3);
      });
      h.setAttribute(k, new THREE.BufferAttribute(to, 3));
    }
    return h;
  }) as [THREE.BufferGeometry, THREE.BufferGeometry];
}

function leftBikes(iron: THREE.Material): THREE.LOD {
  const { x, z, step } = FORECOURT.bikes;
  const row = new THREE.Group();
  const near = new THREE.LOD();
  near.name = 'bikes';
  near.position.set(x + 2 * step, 0, z);
  near.addLevel(row, 0).addLevel(new THREE.Object3D(), BIKES_FAR);
  for (const { id, at, turn, over, dive, up, broke } of LEFT_BIKES)
    later(() => {
      const whole = rustyBike(id);
      const put = (g: THREE.BufferGeometry) => {
        const m = new THREE.Mesh(g, iron);
        m.scale.setScalar(BIG);
        m.position.set((at[0] - 2) * step, up * BIG, at[1] * 2);
        m.rotation.set(dive, turn, over, 'YXZ');
        row.add(m);
        return m;
      };
      if (!broke) {
        put(whole);
        return;
      }
      whole.computeBoundingBox();
      const { min, max } = whole.boundingBox as THREE.Box3;
      const [back, front] = snap(whole, min.z + (max.z - min.z) * (0.5 + broke.at / 2));
      whole.dispose();
      put(back);
      const m = put(front);
      m.position.x += broke.to[0];
      m.position.y = broke.to[1];
      m.position.z += broke.to[2] - 3;
      m.rotation.set(0.1, broke.turn, 1.1, 'YXZ');
    });
  return near;
}

/* ── The road, and the sand over everything ───────────────── */

/** The old road along x, from `from` to `to`: torn at its edges, cracked, holed, half under dust. */
export function oldRoad(from: number, to: number): THREE.Mesh {
  const wide = OLD_ROAD.half * 1.12;
  const g = new THREE.PlaneGeometry(to - from, wide * 2, Math.ceil((to - from) / 12), 2);
  g.rotateX(-Math.PI / 2).translate((from + to) / 2, 0, 0);
  const p = g.attributes.position;
  const own = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) own.set([p.getX(i), p.getZ(i) / OLD_ROAD.half], i * 2);
  g.setAttribute('aRoad', new THREE.BufferAttribute(own, 2));
  const mat = inAir(new THREE.MeshLambertMaterial({ color: '#ffffff' }), {
    key: 'old-road',
    ownSand: true,
    flat: true,
    uniforms: { uDunes: SAND.uDunes },
    pars: `varying vec2 vRoad; ${SAND_GLSL}
      float crack(vec2 q){ return abs(airNoise(q) - 0.5) + 0.35 * abs(airNoise(q * 2.7 + 4.0) - 0.5); }`,
    colour: `
      vec2 rd = vRoad; vec2 m2 = vec2(rd.x, rd.y * ${OLD_ROAD.half.toFixed(1)});
      float away = length(vAirP - cameraPosition);
      float edge = abs(rd.y) + 0.2 * (airNoise(vec2(rd.x * 0.35, rd.y * 2.0 + 7.0)) - 0.5) + 0.1 * (airNoise(m2 * 1.7) - 0.5);
      float hole = airNoise(m2 * vec2(0.16, 0.3) + 31.0) * 0.7 + airNoise(m2 * 0.9) * 0.3;
      if (edge > 0.98 || hole > 0.77) discard;
      vec3 sandy = marsSand(vAirP.xz, away) * 1.06;
      float grit = airNoise(m2 * 9.0) * 0.5 + airNoise(m2 * 31.0) * 0.5 * smoothstep(60.0, 8.0, away);
      vec3 tar = mix(vec3(0.052, 0.042, 0.038), vec3(0.115, 0.088, 0.072), grit);
      // Two pale tracks where they all drove.
      tar *= 1.0 + 0.35 * exp(-pow((abs(rd.y) - 0.44) * 7.0, 2.0));
      // Patches of a darker tar, somebody's last repair.
      tar *= mix(1.0, 0.68, smoothstep(0.62, 0.64, airNoise(floor(m2 * vec2(0.22, 0.45)) * 3.1)));
      // The line down its middle, and what is left of the ones at its sides.
      float worn = smoothstep(0.42, 0.6, airNoise(m2 * vec2(0.7, 2.6) + 12.0));
      float dash = step(fract(rd.x / 9.0), 0.42) * step(abs(rd.y), 0.022) + step(abs(abs(rd.y) - 0.84), 0.014) * 0.6;
      tar = mix(tar, vec3(0.56, 0.42, 0.22), min(1.0, dash) * worn * 0.8);
      float thin = max(0.01, 0.004 * away);
      float line = smoothstep(0.035 + thin, 0.012, crack(m2 * vec2(0.34, 0.5)));
      line = max(line, 0.8 * smoothstep(0.03 + thin, 0.01, crack(m2 * 1.25 + 9.0)) * smoothstep(0.45, 0.6, airNoise(m2 * 0.21)));
      tar *= 1.0 - 0.78 * line * smoothstep(120.0, 30.0, away);
      // Dust in long tongues over it, thickest at its sides and round the holes.
      float lie = airNoise(m2 * vec2(0.055, 0.2) + 3.0) * 0.55 + airNoise(m2 * vec2(0.25, 0.7)) * 0.3 + airNoise(m2 * 2.2) * 0.15;
      float dust = smoothstep(0.5, 0.74, lie + 0.3 * smoothstep(0.55, 1.0, edge) + 0.22 * smoothstep(0.66, 0.77, hole));
      dust = max(0.16 + 0.12 * grit, dust);
      diffuseColor.rgb = mix(tar, sandy, dust) * mix(vec3(1.0), vec3(0.42, 0.32, 0.29), uGloom);`,
  });
  const airs = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    airs.call(mat, s, r);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aRoad; varying vec2 vRoad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad;');
  };
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = mat.polygonOffsetUnits = -2;
  const road = new THREE.Mesh(g, mat);
  road.position.set(0, 0.14, OLD_ROAD.z);
  road.name = 'road';
  road.renderOrder = 1;
  return road;
}

/** Sand the wind has laid against things: where, how far out, how high, and longer down the wind. */
const DRIFTS: [x: number, z: number, r: number, high: number][] = [
  [-46, 26, 11, 1.1],
  [27, 21.6, 8, 0.8],
  [-14, 69, 9, 0.9],
  [44, 40, 6, 0.6],
  [21, 38, 6, 0.75],
  [28, 34, 6, 0.5],
];
function drifts(more: typeof DRIFTS): THREE.Mesh {
  const all = [...DRIFTS, ...more].map(([x, z, r, high], k) => {
    const n = 18;
    const g = new THREE.PlaneGeometry(r * 2, r * 2, n, n).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [a, b] = [p.getX(i) / r, p.getZ(i) / r];
      const d = Math.hypot(a, b) * (1 + 0.16 * Math.sin(Math.atan2(b, a) * 3 + k));
      p.setY(
        i,
        high *
          Math.cos((Math.min(1, d) * Math.PI) / 2) ** 2 *
          (1 + 0.12 * Math.sin(a * 9 + b * 5)) -
          0.12,
      );
    }
    g.computeVertexNormals();
    return plain(g.translate(x, 0, z));
  });
  const mat = inAir(new THREE.MeshLambertMaterial(), {
    key: 'drift',
    ownSand: true,
    flat: true,
    uniforms: { uDunes: SAND.uDunes },
    pars: SAND_GLSL,
    colour: `diffuseColor.rgb = marsSand(vAirP.xz, length(vAirP - cameraPosition)) * mix(vec3(1.0), vec3(0.42, 0.32, 0.29), uGloom);`,
  });
  const m = new THREE.Mesh(mergeGeometries(all), mat);
  for (const g of all) g.dispose();
  m.name = 'drifts';
  return m;
}

/** All of it, in the station's plan; the road runs from `road[0]` to `road[1]` along x. */
export function scrapyard(road: readonly [number, number]): THREE.Group {
  const group = new THREE.Group();
  group.name = 'scrapyard';
  const iron = rustSkin();
  const { truck, space } = SCRAPYARD;
  const old = wreck(
    truckSolid,
    truckTint,
    [
      [-1.5, 0.3, -5.5],
      [1.5, 3.5, 3.75],
    ],
    { ...truck, deep: 0.42, up: -0.025, lean: 0.07, size: BIG },
    iron,
    [0.075, 0.2],
  );
  old.name = 'truck';
  const ship = wreck(
    spaceSolid,
    spaceTint,
    [
      [-3.6, 0.1, -10],
      [3.6, 5, 3.75],
    ],
    { ...space, deep: 2.5, up: 0.12, lean: 0.2, size: BIG * 1.62 },
    iron,
    [0.085, 0.22],
  );
  ship.name = 'space-truck';
  group.add(old, ship, oldRoad(...road), leftBikes(iron));
  later(() => group.add(tires(iron)));
  later(() => {
    const [s, c] = [Math.sin(space.turn), Math.cos(space.turn)];
    const by = (side: number, along: number, r: number, high: number): (typeof DRIFTS)[number] => [
      space.x + c * side + s * along,
      space.z - s * side + c * along,
      r,
      high,
    ];
    group.add(
      drifts([
        by(-3, -20, 13, 3.2),
        by(3, -10, 10, 2.2),
        by(-5, -4, 9, 1.9),
        by(2, 5, 9, 1.4),
        by(-6, -12, 9, 2),
      ]),
    );
  });
  return group;
}
