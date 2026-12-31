/**
 * Number Nine's machine (docs/specs/drive-bike-racers.md, "The six"): no motorbike but a low red racer of the
 * fifties without wheels, all curves. Our own drawing, nobody's make.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import {
  type BikeView,
  block,
  finish,
  lamp,
  nozzle,
  pane,
  stuff,
  V,
} from '@/components/ride/bike-kit';
import { hang, pipe, ring, turned } from '@/components/robots/kit';
import { OWN_COAT } from '@/lib/art/bikes';

const { PI } = Math;
type Keys = [number, number][];
const [TAIL, NOSE] = [-2.1, 2.4];
/** A smooth line through its keys. */
function line(k: Keys) {
  const m = k.map((_, i) => {
    const a = k[Math.max(0, i - 1)],
      b = k[Math.min(k.length - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (z: number) => {
    if (z <= k[0][0]) return k[0][1];
    let i = 0;
    while (i < k.length - 2 && z > k[i + 1][0]) i++;
    const [a, b] = [k[i], k[i + 1]];
    const h = b[0] - a[0],
      t = Math.min(1, (z - a[0]) / h),
      t2 = t * t,
      t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * a[1] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (3 * t2 - 2 * t3) * b[1] +
      (t3 - t2) * h * m[i + 1]
    );
  };
}
const WIDE = line([
  [TAIL, 0.6],
  [-1.6, 0.74],
  [-1.1, 0.78],
  [-0.2, 0.655],
  [0.5, 0.65],
  [1.3, 0.735],
  [1.8, 0.68],
  [2.15, 0.52],
  [NOSE, 0.36],
]);
const CROWN = line([
  [TAIL, 0.76],
  [-1.5, 0.8],
  [-0.9, 0.79],
  [-0.2, 0.74],
  [0.5, 0.75],
  [1.1, 0.69],
  [1.7, 0.575],
  [2.1, 0.485],
  [NOSE, 0.43],
]);
const WAIST = line([
  [TAIL, 0.5],
  [-1.2, 0.5],
  [-0.2, 0.42],
  [0.6, 0.42],
  [1.6, 0.41],
  [NOSE, 0.35],
]);
const FLOOR = line([
  [TAIL, 0.3],
  [-1.6, 0.2],
  [0, 0.17],
  [1.7, 0.19],
  [NOSE, 0.27],
]);
const bell = (v: number, at: number, w: number) => Math.exp(-(((v - at) / w) ** 2));
const ease = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const HOLE = { z: -0.2, long: 0.6, wide: 0.4 };
/** k: -1 to 1 over the top from waist to waist, on to -2 and 2 under the belly. */
function skin(z: number, k: number): THREE.Vector3 {
  const end = z > NOSE - 0.16 ? Math.sqrt(Math.max(0, 1 - ((z - NOSE + 0.16) / 0.16) ** 2)) : 1;
  const w = WIDE(z) * (0.35 + 0.65 * end),
    y0 = WAIST(z),
    side = Math.sign(k),
    a = Math.abs(k);
  if (a <= 1) {
    const s = Math.sin((a * PI) / 2),
      x = s * w,
      c = (1 - s ** 2.6) ** 0.5;
    const f =
      0.2 * bell(z, 1.35, 0.48) * bell(x, 0.5, 0.17) +
      0.24 * bell(z, -1.2, 0.52) * bell(x, 0.52, 0.18);
    const hump = 0.2 * bell(x, 0, 0.17) * ease(-2.0, -0.95, z) * (1 - ease(-0.8, -0.74, z));
    return V(side * x, y0 + ((CROWN(z) - y0) * c + f * (1 - s ** 6) ** 0.5 + hump) * end, z);
  }
  const v = a - 1;
  return V(side * w * (1 - 0.26 * v ** 2.2), y0 + (FLOOR(z) - y0) * end * v, z);
}
const out = (z: number, k: number, lift: number) => {
  const p = skin(z, k);
  if (!lift) return p;
  const e = 0.004;
  const n = skin(z + e, k)
    .sub(skin(z - e, k))
    .cross(skin(z, k + e).sub(skin(z, k - e)))
    .normalize();
  if (n.dot(V(p.x, p.y - WAIST(z) + 0.1, 0)) < 0) n.negate();
  return p.addScaledVector(n, lift);
};
const kOf = (z: number, x: number) => (Math.asin(Math.max(-1, Math.min(1, x / WIDE(z)))) * 2) / PI;
function grid(
  n: number,
  m: number,
  at: (i: number, j: number) => THREE.Vector3,
  drop?: (p: THREE.Vector3) => boolean,
) {
  const pts: THREE.Vector3[] = [],
    ix: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) pts.push(at(i / n, j / m));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j,
        b = a + m + 1;
      if (
        drop?.(
          pts[a]
            .clone()
            .add(pts[b + 1])
            .multiplyScalar(0.5),
        )
      )
        continue;
      ix.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
export function redSpeeder(env: THREE.Texture | null, fine: boolean): BikeView {
  const m = stuff(
    env,
    fine,
    {
      paint: '#a3100c',
      second: '#e2d3b0',
      mark: '#e2d3b0',
      pad: '#a5683a',
      steel: '#cfc6b8',
      trim: '#d8cdb8',
      light: '#ffd9a0',
      lamp: 'bulb',
      clean: true,
    },
    { ...OWN_COAT, light: 'warm', lamp: 'bulb', core: 'neon' },
  );
  const { s, g } = m,
    p = s.p;
  const red = new THREE.MeshPhysicalMaterial({
    color: '#a50b08',
    metalness: 0.25,
    roughness: 0.34,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMap: env,
    envMapIntensity: 1.25,
    side: THREE.DoubleSide,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: '#e6ddd0',
    metalness: 1,
    roughness: 0.14,
    envMap: env,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  const wood = new THREE.MeshPhysicalMaterial({
    color: '#6b3517',
    roughness: 0.35,
    clearcoat: 1,
    envMap: env,
  });
  const q = fine ? 1 : 0.5;
  const inHole = (v: THREE.Vector3, k = 1) =>
    v.y > 0.55 &&
    Math.abs(v.x / (HOLE.wide * k)) ** 2.6 + Math.abs((v.z - HOLE.z) / (HOLE.long * k)) ** 2.6 < 1;
  // The body in one piece.
  const zAt = (i: number) =>
    TAIL +
    (NOSE - TAIL) *
      (i < 0.85 ? (i / 0.85) * 0.93 : 0.93 + 0.07 * Math.sin((((i - 0.85) / 0.15) * PI) / 2));
  mesh(
    grid(
      Math.round(230 * q),
      Math.round(150 * q),
      (i, j) => skin(zAt(i), -2 + 4 * j),
      (v) => inHole(v),
    ),
    red,
    g,
  );
  mesh(
    grid(60, 8, (i, j) => {
      const z = zAt(i),
        a = skin(z, 2);
      return V(a.x * (1 - 2 * j), a.y, z);
    }),
    m.dark,
    g,
  );
  const patch = (
    z0: number,
    z1: number,
    k0: (z: number) => number,
    k1: (z: number) => number,
    lift: number,
    mat: THREE.Material,
    n = 24,
    r = 10,
  ) =>
    mesh(
      grid(n, r, (i, j) => {
        const z = z0 + (z1 - z0) * i;
        const a = k0(z),
          b = k1(z);
        const e = Math.min(i, 1 - i, j, 1 - j) < 0.001 ? -0.006 : lift;
        return out(z, a + (b - a) * j, e);
      }),
      mat,
      g,
    );
  const along = (
    z0: number,
    z1: number,
    k: (z: number) => number,
    lift: number,
    r: number,
    mat: THREE.Material,
    n = 40,
  ) =>
    pipe(
      s,
      g,
      Array.from({ length: n + 1 }, (_, i) => {
        const z = z0 + ((z1 - z0) * i) / n;
        return out(z, k(z), lift);
      }),
      r,
      mat,
    );
  // The cockpit: a rolled leather rim, tan walls, a dark floor.
  const rim = (k: number, a: number) => {
    const c = Math.cos(a),
      d = Math.sin(a),
      f = 2 / 2.6;
    const x = Math.sign(c) * Math.abs(c) ** f * HOLE.wide * k,
      z = HOLE.z + Math.sign(d) * Math.abs(d) ** f * HOLE.long * k;
    return V(x, skin(z, kOf(z, x)).y, z);
  };
  pipe(
    s,
    g,
    Array.from({ length: 72 }, (_, i) => rim(1.0, (i / 72) * PI * 2).add(V(0, 0.004, 0))),
    0.024,
    m.pad,
    true,
  );
  mesh(
    grid(72, 6, (i, j) => {
      const a = i * PI * 2,
        t = rim(1, a);
      const w = 1 - 0.1 * j;
      return V(t.x * w, t.y + (0.3 - t.y) * j, HOLE.z + (t.z - HOLE.z) * w);
    }),
    m.pad,
    g,
  );
  mesh(
    grid(48, 4, (i, j) => {
      const t = rim(0.92 * j, i * PI * 2);
      return V(t.x, 0.3, t.z);
    }),
    m.dark,
    g,
  );
  // The seat: a pan, and a ribbed back that comes up to the hump behind it.
  block(g, [0.5, 0.12, 0.5], V(0, 0.33, -0.42), m.pad, 0.05);
  for (let i = 0; i < 6; i++) {
    const y = 0.5 + i * 0.075;
    const c = new THREE.CapsuleGeometry(0.05, 0.4 - i * i * 0.007, 5, 14);
    c.rotateZ(PI / 2);
    mesh(c, m.pad, g).position.set(0, y, -0.68 - i * 0.02);
  }
  // The dash, in wood, three dials.
  block(g, [0.62, 0.13, 0.05], V(0, 0.68, 0.32), wood, 0.02);
  for (const x of [-0.2, 0, 0.2]) {
    const d = hang(g, V(x, 0.69, 0.293), V(0, 0, -1));
    ring(s, d, 0.045, 0.007, 0, chrome);
    mesh(new THREE.CircleGeometry(0.043, 24), p.glow('#ffc27a', 0.5), d);
  }
  // Its mouth: an oval, chrome round it, thin bars in it.
  const oval = (rx: number, ry: number, z: number) =>
    Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * PI * 2;
      return V(
        Math.cos(a) * rx,
        0.352 + Math.sin(a) * ry,
        z + 0.012 - 0.2 * (Math.cos(a) * rx) ** 2,
      );
    });
  mesh(
    grid(48, 5, (i, j) => {
      const a = i * PI * 2;
      const x = Math.cos(a) * 0.235 * j;
      return V(x, 0.352 + Math.sin(a) * 0.075 * j, 2.41 - 0.2 * x * x);
    }),
    p.worn('#0d0908', false, 0.5),
    g,
  );
  pipe(s, g, oval(0.235, 0.075, 2.402), 0.014, chrome, true);
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.036,
      h = 0.075 * Math.sqrt(1 - (x / 0.235) ** 2);
    pipe(
      s,
      g,
      [V(x, 0.352 - h, 2.414 - 0.2 * x * x), V(x, 0.352 + h, 2.414 - 0.2 * x * x)],
      0.0042,
      chrome,
    );
  }
  const lamps = [],
    jets = [];
  for (const x of [1, -1]) {
    // Round lamps let into the front wings.
    const lz = 1.77,
      ly = skin(lz, kOf(lz, x * 0.485)).y;
    const at = V(x * 0.485, ly - 0.015, lz + 0.05);
    lamp(m, g, at, 0.085, chrome);
    lamps.push({ at, r: 0.085 });
    const small = V(x * 0.35, 0.415, 2.24);
    lamp(m, g, small, 0.036, chrome);
    lamps.push({ at: small, r: 0.036 });
    // A drop-shaped scoop before the back wing, a chrome blade in it.
    patch(
      -0.98,
      -0.28,
      (z) => x * (0.98 - 0.36 * Math.sin(PI * ease(-0.28, -1.15, z) ** 1.0) ** 0.8 * 0.5),
      (z) => x * (1.02 + 0.42 * Math.sin(PI * ease(-0.28, -1.15, z)) ** 0.8),
      0.007,
      m.dark,
      30,
      10,
    );
    along(-0.95, -0.3, () => x * 1.08, 0.02, 0.008, chrome, 20);
    // Gills behind the front wing.
    for (let i = 0; i < 3; i++) {
      const z = 0.86 - i * 0.09;
      patch(
        z - 0.026,
        z + 0.026,
        (v) => x * (1.12 - (v - z) * 1.2),
        (v) => x * (1.5 - (v - z) * 1.2),
        0.006,
        m.dark,
        5,
        12,
      );
    }
    // Panel lines: hood, door, engine lid.
    along(0.62, 2.12, (z) => kOf(z, x * (0.3 - 0.06 * ease(1.2, 2.12, z))), 0.0, 0.0035, m.dark);
    along(-1.95, -0.86, (z) => kOf(z, x * 0.4), 0.0, 0.0035, m.dark);
    for (const z of [0.42, -0.24])
      pipe(
        s,
        g,
        Array.from({ length: 20 }, (_, i) =>
          out(z + 0.03 * Math.sin(i / 6), x * (0.86 + (0.86 * i) / 19), 0),
        ),
        0.0035,
        m.dark,
      );
    pipe(
      s,
      g,
      [
        out(-0.02, x * 1.0, 0.005),
        out(-0.04, x * 1.0, 0.022),
        out(-0.14, x * 1.0, 0.022),
        out(-0.16, x * 1.0, 0.005),
      ],
      0.007,
      chrome,
    );
    // Slits over the engine.
    for (let i = 0; i < 7; i++) {
      const z = -1.12 - i * 0.095;
      patch(
        z - 0.02,
        z + 0.02,
        (v) => kOf(v, x * 0.19),
        (v) => kOf(v, x * 0.36),
        0.006,
        m.dark,
        5,
        10,
      );
    }
    along(-1.75, 1.75, () => x * 1.8, 0.006, 0.014, chrome, 60);
    // A little mirror on the wing.
    const root = skin(0.62, kOf(0.62, x * 0.46));
    pipe(s, g, [root, root.clone().add(V(x * 0.03, 0.1, -0.02))], 0.007, chrome);
    turned(
      s,
      hang(g, root.clone().add(V(x * 0.03, 0.12, -0.02)), V(0, 0, 1)),
      [
        [0.048, -0.01],
        [0.05, 0.005],
        [0.035, 0.04],
        [0, 0.055],
      ],
      chrome,
      24,
    );
    // Behind: a big mouth of fire, two trumpets, a round red light.
    nozzle(m, hang(g, V(x * 0.25, 0.545, TAIL - 0.05)), 0.155);
    ring(s, hang(g, V(x * 0.25, 0.545, TAIL - 0.05)), 0.172, 0.014, 0, chrome);
    jets.push({ at: V(x * 0.25, 0.545, TAIL - 0.06), r: 0.15, long: 1.7, core: 0.145 });
    for (const d of [0.09, 0.2]) {
      turned(
        s,
        hang(g, V(x * d, 0.33, TAIL - 0.1), V(0, 0, -1)),
        [
          [0.03, -0.3],
          [0.031, -0.06],
          [0.045, 0],
          [0.04, 0],
          [0.026, -0.05],
          [0, -0.06],
        ],
        chrome,
        24,
      );
      jets.push({ at: V(x * d, 0.33, TAIL - 0.1), r: 0.03, long: 0.7 });
    }
    const l = hang(g, V(x * 0.505, 0.6, TAIL + 0.005), V(0, 0, -1));
    ring(s, l, 0.052, 0.009, 0, chrome);
    mesh(new THREE.CircleGeometry(0.05, 28), p.glow('#ff2a14', 2.2), l);
  }
  // The cut-off tail: a dark panel in a red lip.
  const cut = (k: number, dz: number) => (i: number) => {
    const v = skin(TAIL, -2 + 4 * i);
    return V(v.x * k, 0.52 + (v.y - 0.52) * k, TAIL + dz);
  };
  mesh(
    grid(90, 6, (i, j) => cut(j * 0.99, 0.02)(i)),
    m.dark,
    g,
  );
  pipe(
    s,
    g,
    Array.from({ length: 90 }, (_, i) => cut(0.985, 0)(i / 89)),
    0.017,
    red,
    true,
  );
  // A round cap for the fuel on the hump's shoulder.
  {
    const c = out(-1.0, kOf(-1.0, 0.3), 0.004),
      n = out(-1.0, kOf(-1.0, 0.3), 0.1).sub(c);
    turned(
      s,
      hang(g, c, n),
      [
        [0.05, -0.01],
        [0.05, 0.012],
        [0.04, 0.02],
        [0, 0.022],
      ],
      chrome,
      28,
    );
  }
  // A real steering wheel, wood on three spokes.
  const w = new THREE.Group(),
    middle = V(0, 0.93, 0.1),
    tilt = hang(w, V(0, 0, 0), V(0, 0.42, -0.9));
  mesh(new THREE.TorusGeometry(0.18, 0.0135, 12, 48), wood, tilt);
  for (const a of [PI / 2, PI / 2 + 2.09, PI / 2 - 2.09])
    pipe(
      s,
      tilt as THREE.Group,
      [V(0, 0, -0.02), V(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0)],
      0.0085,
      chrome,
    );
  turned(
    s,
    tilt,
    [
      [0.045, -0.03],
      [0.045, 0],
      [0.03, 0.01],
      [0, 0.012],
    ],
    chrome,
    24,
  );
  pipe(s, w, [V(0, 0, 0.01), V(0, -0.2, 0.28)], 0.018, m.dark);
  return finish(m, {
    fit: {
      seat: V(0, 0.46, -0.46),
      grip: V(0.175, 0.95, 0.085),
      peg: V(0.13, 0.4, 0.62),
      back: -0.42,
    },
    wheel: { g: w, middle },
    glass: [
      pane(m, { wide: 0.46, low: 0.78, high: 0.24, front: 0.6, back: 0.26, tint: '#b8a88a' }),
    ],
    jets,
    lamps,
    tails: [],
    pads: [1.35, -1.25].flatMap((z) => [1, -1].map((x) => ({ at: V(x * 0.5, 0.17, z), r: 0.13 }))),
  });
}
