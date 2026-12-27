/**
 * Heads for the robot pirates (docs/specs/drive-pirates.md), each its own piece so any of them goes on
 * any body. Asked 2026-12-26 about Tamber's: "really, really good. So more heads like that", without
 * "the yellow eye inside": "one big yellow eye in the middle, like a Cyclops version, or more antennas
 * versions", "just the eye"; and for the captain "one more like MF Doom, one more like just black
 * glass". The mask here is ours: a hull plate beaten into a face, not a copy.
 *
 * The middle of a head is at 0, 0, 0 and it faces +z.
 */

import * as THREE from 'three';
import { body, egg, rod, type Solid, sheet, skinOf, smooth, V } from '@/components/dali/solids';
import { box, C, cut, mesh, type Paint } from './paint';

export const HEADS = [
  'visor',
  'cyclops',
  'eye',
  'aerials',
  'crown',
  'glass',
  'mask',
  'warlord',
  'marshal',
  'regent',
] as const;
export type HeadKind = (typeof HEADS)[number];

/** Brass for the shipyard, iron for a captain. */
export interface Tone {
  plate: string;
  dark: string;
  trim: string;
}
export const BRASS: Tone = { plate: '#a9743f', dark: '#3a2a1e', trim: '#b98a52' };
export const IRON: Tone = { plate: '#7d746c', dark: '#2c2725', trim: '#8d8278' };

type Flat = (x: number, y: number) => number;

/** A window with round corners: under 0 inside it. */
const pane =
  (w: number, h: number, y0: number, r: number, bow = 0): Flat =>
  (x, y) => {
    const a = Math.abs(x) - w;
    const b = Math.abs(y - y0 + bow * x * x) - h;
    return Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) + Math.min(0, Math.max(a, b) + r) - r;
  };

/** The smooth bell all of them are built on, and what it is before anything is cut in it. */
const bell = () =>
  body([
    [egg([0, 0.03, -0.012], [0.086, 0.098, 0.1]), 0],
    [box([0, -0.03, 0.03], [0.07, 0.085, 0.064], 0.04), 0.05],
    [rod([-0.02, -0.108, 0.05], [0.02, -0.108, 0.05], 0.022), 0.03],
  ]);

/** How far out the skin of a solid is, straight ahead of x, y. */
function front(f: Solid, x: number, y: number) {
  let z = 0.15;
  while (f(x, y, z) > 0 && z > -0.05) z -= 0.002;
  // Halved down between the last two steps, so what lies on it is smooth.
  let [a, b] = [z, z + 0.002];
  for (let i = 0; i < 7; i++) {
    const m = (a + b) / 2;
    if (f(x, y, m) > 0) b = m;
    else a = m;
  }
  return b;
}

const blackGlass = (p: Paint) =>
  new THREE.MeshPhysicalMaterial({
    color: '#0b0706',
    metalness: 0.2,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMap: p.env,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });

/** A thin welded line that lies on a head through x, y points: smooth, however coarse the skin is. */
function seam(
  p: Paint,
  g: THREE.Group,
  on: Solid,
  at: [number, number][],
  r: number,
  m: THREE.Material,
  closed = false,
  lift = 0,
) {
  const line = at.map(([x, y]) => V(x, y, front(on, x, y) + lift));
  const curve = new THREE.CatmullRomCurve3(line, closed);
  const turns = at.length * (p.fine ? 2 : 1);
  mesh(new THREE.TubeGeometry(curve, turns, r, p.fine ? 10 : 6, closed), m, g);
}

/** Where the skin of a head is, straight out from inside it. */
function outward(f: Solid, way: THREE.Vector3, off = 0) {
  const d = way.clone().normalize();
  let [a, b] = [0.04, 0.18];
  for (let i = 0; i < 16; i++) {
    const m = (a + b) / 2;
    if (f(d.x * m, 0.015 + d.y * m, d.z * m) > 0) b = m;
    else a = m;
  }
  return d.multiplyScalar(b + off).add(V(0, 0.015, 0));
}
/** On the crown: `up` from straight ahead (0) over the top (1.57) to the nape, `side` toward an ear. */
const onCrown = (f: Solid, up: number, side: number, off: number) =>
  outward(f, V(Math.sin(side), Math.cos(side) * Math.sin(up), Math.cos(side) * Math.cos(up)), off);

const tube = (
  p: Paint,
  g: THREE.Group,
  line: THREE.Vector3[],
  r: number,
  m: THREE.Material,
  closed = false,
) =>
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(line, closed),
      p.fine ? line.length * 3 : line.length,
      r,
      p.fine ? 12 : 7,
      closed,
    ),
    m,
    g,
  );

/** The bell with a window in it: a raised frame round it, and black glass inside. */
function windowed(p: Paint, g: THREE.Group, t: Tone, win: Flat, lines = true) {
  const whole = bell();
  const f: Solid = (x, y, z) => {
    let d = whole(x, y, z);
    if (z > 0) {
      const w = win(x, y);
      d -= 0.007 * smooth(0.012, 0.008, w);
      d = cut(d, w, 0.02);
    }
    d = cut(d, Math.abs(z + 0.005) - 0.0016, 0.004);
    return d;
  };
  const [plate, dark, soot] = [C(t.plate), C(t.dark), C('#0d0a08')];
  mesh(
    skinOf(f, [-0.11, -0.145, -0.125], [0.11, 0.17, 0.14], p.cell(0.0026, 2.6), (x, y, z) => {
      const w = z > 0 ? win(x, y) : 1;
      if (w < 0.0005) return soot;
      if (w < 0.011) return dark;
      return z < -0.005 ? dark : plate.clone().lerp(dark, 0.55 * smooth(-0.06, -0.12, y));
    }),
    p.plates(),
    g,
  );
  // A smooth band over the joint between the face and the back of the head.
  tube(
    p,
    g,
    Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      return outward(whole, V(Math.sin(a), Math.cos(a), -0.045));
    }),
    0.0026,
    p.metal(t.dark, 0.8, 0.4),
    true,
  );
  // Two seams from the window over the crown.
  if (lines)
    for (const s of [-1, 1]) {
      const over: [number, number][] = [];
      for (let y = 0.02; y < 0.118; y += 0.007)
        if (win(0.022, y) > 0.006) over.push([s * 0.022, y]);
      seam(p, g, whole, over, 0.0016, p.metal(t.dark, 0.8, 0.4));
    }
  return whole;
}

/** Black glass that lies in a window, a little behind its frame. */
function glaze(
  p: Paint,
  g: THREE.Group,
  whole: Solid,
  w: number,
  h: number,
  y0: number,
  in_ = 0.007,
) {
  const [M, N] = p.fine ? [24, 36] : [12, 18];
  mesh(
    sheet(
      Array.from({ length: M + 1 }, (_, j) =>
        Array.from({ length: N + 1 }, (_, i) => {
          const x = (i / N - 0.5) * 2 * w;
          const y = y0 + (j / M - 0.5) * 2 * h;
          return V(x, y, front(whole, x, y) - in_);
        }),
      ),
    ),
    blackGlass(p),
    g,
  );
}

/** Two breathing cans at the jaw. */
function filters(p: Paint, g: THREE.Group, t: Tone, k = 1) {
  for (const s of [-1, 1]) {
    const can = new THREE.Group();
    can.position.set(s * 0.056, -0.078, 0.066);
    can.rotation.set(Math.PI / 2 - 0.25, 0, -s * 0.75);
    can.scale.setScalar(k);
    g.add(can);
    const a = mesh(
      new THREE.CylinderGeometry(0.025, 0.027, 0.036, 32),
      p.metal(t.dark, 0.8, 0.4),
      can,
    );
    a.position.y = 0.008;
    for (let i = 0; i < 3; i++) {
      const r = mesh(new THREE.TorusGeometry(0.0265, 0.0022, 8, 36), p.metal(t.trim, 1, 0.25), can);
      r.rotation.x = Math.PI / 2;
      r.position.y = -0.004 + i * 0.011;
    }
    const face = mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.004, 28),
      p.metal('#0d0a08', 0.3, 0.7),
      can,
    );
    face.position.y = 0.027;
  }
}

/** The bolts over the ears. */
function bolts(p: Paint, g: THREE.Group, t: Tone, r = 0.02) {
  for (const s of [-1, 1]) {
    const b = mesh(new THREE.CylinderGeometry(r, r * 1.15, 0.018, 28), p.metal(t.trim, 1, 0.25), g);
    b.rotation.z = -s * (Math.PI / 2);
    b.position.set(s * 0.09, 0.02, -0.005);
    const hub = mesh(
      new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.024, 20),
      p.metal(t.dark, 0.8, 0.4),
      g,
    );
    hub.rotation.z = Math.PI / 2;
    hub.position.set(s * 0.092, 0.02, -0.005);
  }
}

/** A round lens in a deep ring: only black glass, or `lit` like a lamp seen from far off. */
function eyeball(
  p: Paint,
  g: THREE.Group,
  t: Tone,
  at: THREE.Vector3,
  r: number,
  lit: boolean,
): THREE.Group {
  const o = new THREE.Group();
  o.position.copy(at);
  g.add(o);
  const line = [
    [1.42, -0.9],
    [1.42, 0.12],
    [1.34, 0.34],
    [1.16, 0.4],
    [1.02, 0.28],
    [1.0, -0.2],
  ].map(([a, b]) => new THREE.Vector2(a * r, b * r));
  const housing = mesh(new THREE.LatheGeometry(line, 48), p.metal(t.dark, 0.9, 0.32), o);
  housing.rotation.x = Math.PI / 2;
  const rim = mesh(
    new THREE.TorusGeometry(r * 1.24, r * 0.06, 10, 56),
    p.metal(t.trim, 1, 0.22),
    o,
  );
  rim.position.z = r * 0.4;
  const lens = mesh(
    new THREE.SphereGeometry(r * 1.25, 40, 20, 0, Math.PI * 2, 0, 0.93),
    blackGlass(p),
    o,
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.z = -r * 0.98;
  if (!lit) return o;
  // Rings of light on the glass, brightest in the middle.
  const on = (a: number) => Math.sqrt(Math.max(0, 1.25 ** 2 - a * a)) * r - r * 0.965;
  for (const [a, w, c, k] of [
    [0.72, 0.085, '#ff8a1e', 1.7],
    [0.43, 0.07, '#ffa53a', 2.3],
  ] as const) {
    const ring = mesh(new THREE.TorusGeometry(a * r, w * r, 8, 56), p.glow(c, k), o);
    ring.position.z = on(a);
  }
  const dot = mesh(new THREE.SphereGeometry(0.17 * r, 20, 14), p.glow('#ffd9a0', 2.6), o);
  dot.position.z = on(0);
  return o;
}

/** One aerial: a rod with a coil at its foot and a knob on top, leaning back. */
function aerial(
  p: Paint,
  g: THREE.Group,
  t: Tone,
  at: THREE.Vector3,
  to: THREE.Vector3,
  lit = false,
) {
  const way = to.clone().sub(at);
  const L = way.length();
  const o = new THREE.Group();
  o.position.copy(at);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), way.normalize());
  g.add(o);
  const part = (geo: THREE.BufferGeometry, y: number, m: THREE.Material) => {
    mesh(geo, m, o).position.y = y;
  };
  part(new THREE.CylinderGeometry(0.0075, 0.0095, 0.026, 20), 0.008, p.metal(t.dark, 0.8, 0.4));
  part(new THREE.CylinderGeometry(0.0014, 0.0028, L, 10), L / 2, p.metal(t.trim, 1, 0.25));
  for (let i = 0; i < 5; i++) {
    const r = mesh(new THREE.TorusGeometry(0.0062, 0.0013, 6, 20), p.metal(t.trim, 1, 0.25), o);
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.026 + i * 0.0052;
  }
  part(
    new THREE.SphereGeometry(0.0042, 14, 10),
    L,
    lit ? p.glow('#ff9a35', 2.4) : p.metal(t.trim, 1, 0.2),
  );
}

const wide = pane(0.056, 0.0235, 0.012, 0.015);

function visor(p: Paint, g: THREE.Group, t: Tone) {
  glaze(p, g, windowed(p, g, t, wide), 0.058, 0.0255, 0.012);
  filters(p, g, t);
  bolts(p, g, t);
}

/** One great round of black glass in the middle, with no light in it. */
function cyclops(p: Paint, g: THREE.Group, t: Tone) {
  const whole = windowed(p, g, t, pane(0.034, 0.034, 0.016, 0.034));
  eyeball(p, g, t, V(0, 0.016, front(whole, 0, 0.016) + 0.004), 0.036, false);
  filters(p, g, t);
  bolts(p, g, t);
}

/** Smooth metal, and a big lit eye. "The eye is too small": it is twice as wide as it was. */
function eye(p: Paint, g: THREE.Group, t: Tone) {
  const whole = windowed(p, g, t, pane(0.031, 0.031, 0.022, 0.031), false);
  eyeball(p, g, t, V(0, 0.022, front(whole, 0, 0.022) + 0.002), 0.0335, true);
  bolts(p, g, t, 0.026);
  // A grille where a mouth would be.
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.0085;
    const m = mesh(
      new THREE.CapsuleGeometry(0.0021, 0.026 - Math.abs(i) * 0.003, 4, 10),
      p.metal('#0d0a08', 0.3, 0.7),
      g,
    );
    m.position.set(x, -0.072, front(whole, x, -0.072) + 0.0004);
  }
}

/** The window, and a pair of tall aerials swept back from the ears. */
function aerials(p: Paint, g: THREE.Group, t: Tone) {
  visor(p, g, t);
  for (const s of [-1, 1]) {
    aerial(p, g, t, V(s * 0.09, 0.034, -0.012), V(s * 0.135, 0.265, -0.1), true);
    aerial(p, g, t, V(s * 0.088, 0.03, -0.035), V(s * 0.115, 0.17, -0.12));
  }
}

/** A lower, narrower window under a fan of aerials: a crown, for somebody who gives orders. */
function crown(p: Paint, g: THREE.Group, t: Tone) {
  const win = pane(0.064, 0.0155, 0.01, 0.012, 1.2);
  glaze(p, g, windowed(p, g, t, win, false), 0.066, 0.021, 0.007);
  filters(p, g, t, 0.9);
  bolts(p, g, t, 0.024);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    const L = 0.13 - 0.013 * Math.abs(i);
    const from = V(Math.sin(a) * 0.083, 0.03 + Math.cos(a) * 0.094, -0.02);
    aerial(p, g, t, from, from.clone().add(V(Math.sin(a) * L, Math.cos(a) * L, -0.05)), i === 0);
  }
}

/** All of the face one piece of black glass, from the brow to under the chin, in a thin iron rim. */
function glass(p: Paint, g: THREE.Group, t: Tone) {
  const whole = bell();
  // Where the glass ends: an egg seen from the front, on the front half.
  const rim: Solid = (x, y, z) =>
    Math.max((Math.hypot(x / 0.079, (y + 0.012) / 0.103) - 1) * 0.079, 0.012 - z);
  const f: Solid = (x, y, z) => {
    let d = whole(x, y, z);
    const w = rim(x, y, z);
    d -= 0.006 * smooth(0.011, 0.007, w);
    d = cut(d, w, 0.012);
    d = cut(d, Math.abs(z + 0.03) - 0.0016, 0.004);
    return d;
  };
  const [plate, dark] = [C(t.plate), C(t.dark)];
  mesh(
    skinOf(f, [-0.11, -0.145, -0.125], [0.11, 0.15, 0.13], p.cell(0.0026, 1.5), (x, y, z) => {
      const w = rim(x, y, z);
      return w < 0.0005 ? C('#0d0a08') : w < 0.01 ? plate : z < -0.03 ? dark : plate;
    }),
    p.plates(),
    g,
  );
  // One smooth pane, bulging a little out of its rim.
  const pan: Solid = (x, y, z) => Math.max(whole(x, y, z) - 0.0035, rim(x, y, z) - 0.0005);
  mesh(
    skinOf(pan, [-0.09, -0.125, 0.0], [0.09, 0.11, 0.12], p.cell(0.0034, 1.5)),
    blackGlass(p),
    g,
  );
  // A round bead closes the joint between the two.
  seam(
    p,
    g,
    whole,
    Array.from({ length: 48 }, (_, i): [number, number] => {
      const a = (i / 48) * Math.PI * 2;
      return [Math.sin(a) * 0.079, Math.cos(a) * 0.103 - 0.012];
    }),
    0.0056,
    p.metal(t.trim, 1, 0.25),
    true,
    0.0035,
  );
  bolts(p, g, t, 0.024);
}

/** A face beaten out of a hull plate: a hard brow, two square holes with black glass behind, broad
 * cheeks that end over a bare dark jaw. */
function face(p: Paint, g: THREE.Group, t: Tone, tall = 0) {
  const skull = body([
    [egg([0, 0.03, -0.014], [0.082, 0.094, 0.098]), 0],
    [box([0, -0.05, 0.018], [0.054, 0.066, 0.058], 0.034), 0.04],
  ]);
  const shape = body([
    [egg([0, 0.03, -0.004], [0.087, 0.098, 0.1]), 0],
    [box([0, -0.035, 0.03], [0.064, 0.05, 0.062], 0.03), 0.05],
    // The brow, heavy and straight, and a long nose with a flat back.
    [rod([-0.06, 0.047, 0.066], [0.06, 0.047, 0.066], 0.016), 0.012],
    [rod([0, 0.045, 0.088], [0, -0.028, 0.112], 0.008, 0.0125), 0.01],
    // Cheekbones.
    [rod([-0.04, -0.018, 0.078], [-0.072, 0.0, 0.03], 0.013), 0.016],
    [rod([0.04, -0.018, 0.078], [0.072, 0.0, 0.03], 0.013), 0.016],
  ]);
  const hole: Flat = (x, y) => {
    const ax = Math.abs(x) - 0.0375;
    const v = y - 0.0175 - ax * 0.1;
    return Math.max(Math.abs(v) - 0.0118, Math.abs(ax) - 0.0215 - v * 0.35);
  };
  // The plate's own edge: round the brow, down the cheeks to a point each, open over the mouth.
  const edge: Solid = (x, y, z) => {
    const ax = Math.abs(x);
    const low = -0.048 - 0.055 * smooth(0.012, 0.045, ax) + 0.075 * smooth(0.05, 0.085, ax);
    const high = 0.092 + tall * smooth(0.05, 0.0, ax) - 0.12 * ax;
    return Math.max(low - y, y - high, 0.012 + 0.2 * Math.abs(y) - z);
  };
  const f: Solid = (x, y, z) => {
    const e = edge(x, y, z);
    // Hammered: shallow blows all over it.
    const blow =
      0.0011 *
      Math.sin(x * 88 + 1.7 * Math.sin(y * 61 + z * 40)) *
      Math.sin(y * 97 + 1.3 * Math.sin(x * 73 - z * 52));
    let d = Math.max(shape(x, y, z) - 0.004 - 0.0035 * smooth(-0.011, -0.007, e) + blow, e);
    d = Math.max(d, -(skull(x, y, z) - 0.001));
    d = Math.max(d, -hole(x, y));
    return cut(d, y > 0.06 ? Math.abs(x) - 0.0011 : 1, 0.003);
  };
  const [plate, dark] = [C(t.plate), C('#171311')];
  mesh(
    skinOf(f, [-0.11, -0.13, 0], [0.11, 0.13 + tall, 0.14], p.cell(0.0024, 2.1), (x, y, z) =>
      plate
        .clone()
        .lerp(
          dark,
          0.45 * smooth(-0.006, 0.0, edge(x, y, z)) + 0.3 * smooth(0.006, 0.001, hole(x, y)),
        ),
    ),
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.95,
      roughness: 0.4,
      envMap: p.env,
      clearcoat: 0.15,
    }),
    g,
  );
  // The head behind it, and glass in the holes.
  const jaw: Solid = (x, y, z) => {
    let d = skull(x, y, z);
    if (z > 0.02 && y < -0.05)
      for (const q of [-0.072, -0.084, -0.096])
        d = cut(d, Math.max(Math.abs(y - q) - 0.002, Math.abs(x) - 0.03), 0.006);
    return cut(d, Math.abs(z + 0.02) - 0.0016, 0.004);
  };
  mesh(
    skinOf(jaw, [-0.1, -0.13, -0.125], [0.1, 0.135, 0.1], p.cell(0.0032, 2), () => C(t.dark)),
    p.plates(),
    g,
  );
  for (const s of [-1, 1]) {
    const [M, N] = [8, 12];
    mesh(
      sheet(
        Array.from({ length: M + 1 }, (_, j) =>
          Array.from({ length: N + 1 }, (_, i) => {
            const x = s * 0.0375 + (i / N - 0.5) * 0.054;
            const y = 0.0175 + (j / M - 0.5) * 0.034;
            return V(x, y, front(shape, x, y) - 0.006);
          }),
        ),
      ),
      blackGlass(p),
      g,
    );
    // Rivets along the brow and down the cheek.
    for (const [x, y] of [
      [0.022, 0.074],
      [0.048, 0.07],
      [0.068, 0.052],
      [0.058, -0.045],
      [0.052, -0.068],
    ]) {
      const r = mesh(new THREE.SphereGeometry(0.0034, 12, 8), p.metal(t.trim, 1, 0.25), g);
      r.position.set(s * x, y, front(shape, s * x, y) + 0.004);
      r.scale.z = 0.7;
    }
  }
  bolts(p, g, t, 0.026);
  return shape;
}

const mask = (p: Paint, g: THREE.Group, t: Tone) => {
  face(p, g, t);
};

/** The beaten mask with a high crest and two rows of aerials laid back: the biggest boss. */
function warlord(p: Paint, g: THREE.Group, t: Tone) {
  face(p, g, t, 0.05);
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const from = V(s * (0.05 + 0.017 * i), 0.108 - 0.022 * i, -0.02);
      aerial(p, g, t, from, from.clone().add(V(s * (0.03 + 0.03 * i), 0.13 - 0.025 * i, -0.1)));
    }
}

/** Ribbed hoses from the breathing cans round the jaw to the back of the head. */
function hoses(p: Paint, g: THREE.Group, t: Tone) {
  for (const s of [-1, 1]) {
    const line = [
      V(s * 0.068, -0.094, 0.052),
      V(s * 0.09, -0.108, 0.024),
      V(s * 0.094, -0.098, -0.022),
      V(s * 0.082, -0.07, -0.056),
      V(s * 0.066, -0.036, -0.074),
      V(s * 0.044, -0.012, -0.072),
    ];
    tube(p, g, line, 0.0085, p.metal(t.dark, 0.7, 0.5));
    const c = new THREE.CatmullRomCurve3(line);
    const n = p.fine ? 17 : 11;
    for (let i = 1; i < n; i++) {
      const o = mesh(new THREE.TorusGeometry(0.0098, 0.0022, 7, 18), p.metal(t.trim, 1, 0.3), g);
      o.position.copy(c.getPointAt(i / n));
      o.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(i / n));
    }
  }
}

/**
 * The one-eyed head for somebody who gives orders ("the head of the general needs to be more
 * interesting … 2 more variations of that one-eyed copper one"). A heavy lid and a hood make its eye
 * stern; plates slide over each other from the brow to the nape under one low ridge.
 */
function marshal(p: Paint, g: THREE.Group, t: Tone, crest: boolean) {
  const at = V(0, 0.012, 0);
  const whole = windowed(p, g, t, pane(0.035, 0.035, at.y, 0.035), false);
  const r = 0.037;
  const e = eyeball(p, g, t, at.setZ(front(whole, 0, at.y) + 0.004), r, false);
  const trim = p.metal(t.trim, 1, 0.25);
  const plate = new THREE.MeshStandardMaterial({
    color: t.plate,
    metalness: 0.92,
    roughness: 0.32,
    envMap: p.env,
    side: THREE.DoubleSide,
  });
  // The hood: a broad brow of metal that stands out over the ring.
  const [N, half] = [p.fine ? 48 : 24, 1.5];
  const hood = (u: number, [a, z]: [number, number]) => {
    const w = (u * 2 - 1) * half;
    const tip = 1 - Math.abs(w / half) ** 3;
    return V(Math.sin(w) * a * r, Math.cos(w) * a * r, z * r * (0.35 + 0.65 * tip));
  };
  const edge: [number, number][] = [
    [1.78, -0.5],
    [1.62, 0.3],
    [1.5, 0.95],
    [1.44, 1.0],
    [1.4, 0.92],
    [1.42, 0.2],
  ];
  mesh(sheet(edge.map((q) => Array.from({ length: N + 1 }, (_, i) => hood(i / N, q)))), plate, e);
  tube(
    p,
    e,
    Array.from({ length: 21 }, (_, i) => hood(i / 20, [1.45, 1.0])),
    0.0022,
    trim,
  );
  // The lid, down over the top of the glass.
  const ball = 1.29 * r;
  const lidAt = (u: number, v: number) => {
    const y0 = r * (0.3 + 0.1 * (u * 2 - 1) ** 2);
    const y = y0 + (r * 1.0 - y0) * v;
    const x = (u * 2 - 1) * Math.sqrt(Math.max(0, (1.03 * r) ** 2 - y * y));
    return V(x, y, Math.sqrt(Math.max(0, ball * ball - x * x - y * y)) - r * 0.98);
  };
  mesh(
    sheet(
      Array.from({ length: 11 }, (_, j) =>
        Array.from({ length: 25 }, (_, i) => lidAt(i / 24, j / 10)),
      ),
    ),
    plate,
    e,
  );
  tube(
    p,
    e,
    Array.from({ length: 17 }, (_, i) => lidAt(i / 16, 0)),
    0.0019,
    trim,
  );
  // Five plates over the crown, each lifted where the next one slides under it.
  const M = p.fine ? 40 : 22;
  const from = 0.7;
  const wide = 0.47;
  for (let k = 0; k < 5; k++) {
    const line = (v: number, off: number) =>
      Array.from({ length: M + 1 }, (_, i) => {
        const s = (i / M) * 2 - 1;
        // They run back toward the ears.
        return onCrown(whole, from + (k + v) * wide + 0.3 * s * s, s * 1.12, off);
      });
    mesh(
      sheet([
        line(1.12, 0.001),
        line(0.7, 0.0045),
        line(0.25, 0.008),
        line(0.02, 0.0098),
        line(0, 0.002),
      ]),
      plate,
      g,
    );
    tube(
      p,
      g,
      line(0.02, 0.0095).filter((_, i) => i % 2 === 0),
      0.0017,
      trim,
    );
    for (const s of [-1, 1]) {
      const b = mesh(new THREE.SphereGeometry(0.0034, 12, 8), trim, g);
      b.position.copy(onCrown(whole, from + (k + 0.45) * wide + 0.3 * 0.72, s * 0.95, 0.0065));
    }
  }
  // One low ridge over all of them, dark along its top.
  const ridge = (v: number, off: number) => onCrown(whole, 0.66 + v * 2.4, 0, off);
  const rows = (
    [
      [-0.0085, 0.004],
      [-0.0075, 0.017],
      [-0.004, 0.0205],
      [0.004, 0.0205],
      [0.0075, 0.017],
      [0.0085, 0.004],
    ] as const
  ).map(([x, h]) =>
    Array.from({ length: M + 1 }, (_, i) => {
      const end = Math.sin(Math.PI * Math.min(1, Math.min(i, M - i) / 5) * 0.5);
      return ridge(i / M, 0.003 + h * end).setX(x * (0.45 + 0.55 * end));
    }),
  );
  if (crest) mesh(sheet(rows), plate, g);
  if (crest)
    tube(
      p,
      g,
      Array.from({ length: 24 }, (_, i) => ridge(0.13 + (i / 23) * 0.74, 0.0232)),
      0.0024,
      p.metal(t.dark, 0.8, 0.4),
    );
  filters(p, g, t, 1.1);
  hoses(p, g, t);
  bolts(p, g, t, 0.026);
}

/**
 * The other one: a bigger eye in a ring of bolts, lines that run out from it over the whole face like
 * rays, and a comb of metal fins from the brow to the nape.
 */
function regent(p: Paint, g: THREE.Group, t: Tone, crest: boolean) {
  const y0 = 0.016;
  const r = 0.041;
  const whole = windowed(p, g, t, pane(0.039, 0.039, y0, 0.039), false);
  const at = V(0, y0, front(whole, 0, y0) + 0.004);
  const e = eyeball(p, g, t, at, r, false);
  const [trim, dark] = [p.metal(t.trim, 1, 0.22), p.metal(t.dark, 0.8, 0.4)];
  // A flange round the ring, with its bolts.
  const flange = mesh(
    new THREE.LatheGeometry(
      [
        [1.4, -0.75],
        [1.74, -0.7],
        [1.78, -0.5],
        [1.7, -0.36],
        [1.4, -0.24],
      ].map(([a, z]) => new THREE.Vector2(a * r, z * r)),
      p.fine ? 64 : 32,
    ),
    p.metal(t.plate, 0.95, 0.3),
    e,
  );
  flange.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const b = mesh(new THREE.CylinderGeometry(0.0034, 0.0038, 0.005, 6), trim, e);
    b.rotation.x = Math.PI / 2;
    b.position.set(Math.sin(a) * r * 1.59, Math.cos(a) * r * 1.59, -0.27 * r);
  }
  // Rays: raised lines from the eye over the face.
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.5) / 18) * Math.PI * 2;
    // None where the breathing cans sit.
    if (Math.cos(a) < -0.35 && Math.abs(Math.sin(a)) > 0.3) continue;
    const line: THREE.Vector3[] = [];
    for (let q = 1.72 * r; q < 0.15; q += 0.007) {
      const [x, y] = [Math.sin(a) * q, y0 + Math.cos(a) * q];
      if (whole(x, y, 0.012) > -0.004 || y < -0.1) break;
      line.push(V(x, y, front(whole, x, y) + 0.0004));
    }
    if (line.length > 2) tube(p, g, line, i % 2 ? 0.0019 : 0.0013, i % 2 ? trim : dark);
  }
  // The comb: five thin fins side by side, the middle one the highest.
  for (let k = -2; k <= 2 && crest; k++) {
    const x = k * 0.0135;
    const high = 0.04 - 0.008 * Math.abs(k);
    const [a0, a1] = [0.92 + 0.05 * Math.abs(k), 2.95 - 0.08 * Math.abs(k)];
    const M = p.fine ? 44 : 22;
    const rim = (off: number, wave: boolean) =>
      Array.from({ length: M + 1 }, (_, i) => {
        const v = i / M;
        const h = wave ? off * Math.sin(Math.PI * Math.min(1, v * 1.02)) ** 0.55 : off;
        const q = onCrown(whole, a0 + (a1 - a0) * v, Math.asin(x / 0.115), h);
        return new THREE.Vector2(q.z, q.y);
      });
    const shape = new THREE.Shape([...rim(-0.012, false), ...rim(high, true).reverse()]);
    const fin = mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.0036,
        bevelThickness: 0.0009,
        bevelSize: 0.0009,
        bevelSegments: 2,
      }),
      k % 2 ? dark : p.metal(t.plate, 0.95, 0.28),
      g,
    );
    fin.rotation.y = -Math.PI / 2;
    fin.position.x = x + 0.0018;
  }
  // A bar through them, front and back.
  for (const up of crest ? [1.25, 1.9, 2.55] : []) {
    const q = onCrown(whole, up, 0, 0.0105);
    const bar = mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.064, 14), trim, g);
    bar.rotation.z = Math.PI / 2;
    bar.position.copy(q);
  }
  filters(p, g, t, 1.2);
  // A copper pipe from each can up to the ear.
  for (const s of [-1, 1])
    tube(
      p,
      g,
      [
        V(s * 0.072, -0.082, 0.062),
        V(s * 0.093, -0.074, 0.044),
        V(s * 0.099, -0.045, 0.022),
        V(s * 0.099, -0.01, 0.002),
        V(s * 0.095, 0.016, -0.005),
      ],
      0.0062,
      trim,
    );
  bolts(p, g, t, 0.027);
}

const MAKE: Record<HeadKind, (p: Paint, g: THREE.Group, t: Tone, crest: boolean) => void> = {
  visor,
  cyclops,
  eye,
  aerials,
  crown,
  glass,
  mask,
  warlord,
  marshal,
  regent,
};

/** `crest` off leaves the middle of the crown bare, for something else to stand on it. */
export function buildHead(kind: HeadKind, p: Paint, tone: Tone = BRASS, crest = true): THREE.Group {
  const g = new THREE.Group();
  g.userData.head = kind;
  MAKE[kind](p, g, tone, crest);
  return g;
}
