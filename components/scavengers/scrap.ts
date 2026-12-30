/**
 * What the Scavengers tear off machines and carry (docs/specs/drive-scavengers.md): tyres, a circular
 * saw, chains, a ship's hatch, and the weapons made of them. In metres; turned pieces look along +z.
 */

import * as THREE from 'three';
import type { Mats } from '@/components/mothership/metals';
import { mix, noise, sheet } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { bar, bolts, hang, pipe, ring, type Site, slab, turned } from '@/components/robots/kit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;

/** A tyre, or `arc` of one: `r` to the middle of its rubber, `fat` half as wide. Its axle is +z. */
export function tyre(
  { p }: Pick<Site, 'p'>,
  mats: Mats,
  g: THREE.Object3D,
  r: number,
  fat: number,
  arc = TURN,
) {
  const whole = arc >= TURN;
  const lugs = Math.round((r * arc) / 0.034);
  const at = (u: number, v: number) => {
    const a = u * arc;
    const b = v * TURN;
    // Square shoulders, and a tread of blocks set like a herringbone.
    const [c, s] = [Math.cos(b), Math.sin(b)].map((q) => Math.sign(q) * Math.abs(q) ** 0.62);
    const tread = Math.max(0, Math.min(1, (c - 0.62) * 9));
    const cut = Math.sin(u * lugs * TURN + Math.abs(s) * 2.6) > -0.25 ? 1 : 0;
    const groove = Math.abs(s) < 0.09 ? 0 : 1;
    const out = r + c * fat * 0.92 + tread * 0.17 * fat * cut * groove;
    return V(Math.cos(a) * out, Math.sin(a) * out, s * fat);
  };
  const dust = (u: number, v: number) => {
    const n = noise(u * 26, v * 7, 3) * 0.5 + 0.5;
    const side = Math.abs(Math.sin(v * TURN));
    return `#${new THREE.Color('#1f1b18')
      .lerp(new THREE.Color('#8a6244'), 0.1 + 0.42 * n * mix(0.5, 1, side))
      .getHexString()}`;
  };
  return mesh(
    sheet(
      at,
      [p.n(lugs * 8), p.n(44)],
      { base: '#1f1b18', worn: '#5c4a3c', deep: '#0c0a09', dye: dust },
      whole,
    ),
    mats.soft,
    g,
  );
}

/** A circular saw, flat across +z; `arc` of it is there, and a few teeth are gone. */
export function saw(s: Site, g: THREE.Object3D, r: number, arc = TURN) {
  const { p } = s;
  const teeth = Math.round((r * arc) / 0.026);
  const f = new THREE.Shape();
  if (arc < TURN) f.moveTo(0, 0);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * arc;
    const step = arc / teeth;
    const long = i % 11 === 4 ? 0.1 : 1;
    const put = (q: number, k: number) => {
      const [x, y] = [Math.cos(q) * r * k, Math.sin(q) * r * k];
      if (i === 0 && k < 1 && arc >= TURN && q === a) f.moveTo(x, y);
      else f.lineTo(x, y);
    };
    put(a, 0.89);
    put(a + step * 0.82, 0.89 + 0.13 * long);
    put(a + step * 0.98, 0.87);
  }
  f.closePath();
  if (arc >= TURN) f.holes.push(new THREE.Path().absarc(0, 0, r * 0.1, 0, TURN, true));
  const o = hang(g, V(0, 0, -0.0025));
  slab(s, o, f, 0.005, p.worn('#9a8f82', false, 0.42), 0.001);
  return o;
}

/** Links along a line. */
export function chain(s: Site, g: THREE.Object3D, line: THREE.Vector3[], link = 0.03) {
  const c = new THREE.CatmullRomCurve3(line);
  const n = Math.max(2, Math.round(c.getLength() / (link * 0.72)));
  const iron = s.p.worn('#6a5d52', false, 0.45);
  const geo = new THREE.TorusGeometry(link * 0.34, link * 0.12, s.p.n(8), s.p.n(16));
  geo.scale(1.5, 1, 1);
  for (let i = 0; i <= n; i++) {
    const o = mesh(geo.clone(), iron, g);
    o.position.copy(c.getPointAt(i / n));
    o.quaternion.setFromUnitVectors(V(1, 0, 0), c.getTangentAt(i / n));
    if (i % 2) o.rotateX(Math.PI / 2);
  }
  geo.dispose();
}

/** Rag wound round a pole. */
export function wrap(s: Site, g: THREE.Object3D, r: number, from: number, to: number, dye: string) {
  const n = Math.round((to - from) / 0.015);
  for (let i = 0; i <= n; i++)
    ring(s, g, r + 0.0015 * (i % 2), 0.009, mix(from, to, i / n), s.p.pad(dye)).rotation.set(
      0.14 * Math.sin(i * 2.1),
      0.12 * Math.cos(i * 1.3),
      0,
    );
}

/** A weapon's own space: 0, 0, 0 is its foot, it goes up along +z, and its edge is along +x. */
type Make = (s: Site, g: THREE.Group) => void;

export const WEAPONS = {
  /** A pipe with a circular saw bolted across its end. */
  saw(s, g) {
    const { p, t } = s;
    bar(s, g, 0.017, 0, 1.18, p.worn('#5b4c40', false, 0.5), 18);
    ring(s, g, 0.02, 0.008, 0.01, p.worn(t.dark));
    wrap(s, g, 0.018, 0.12, 0.36, '#5e332a');
    wrap(s, g, 0.018, 0.72, 0.86, '#4b3a2a');
    const at = hang(g, V(0.03, 0, 1.16), V(0, 1, 0));
    saw(s, at, 0.19);
    for (const q of [0.006, -0.024]) bar(s, at, 0.042, q, q + 0.018, p.worn(t.trim), 6);
    bar(s, at, 0.016, -0.04, 0.042, p.worn(t.dark), 6);
  },
  /** An engine's cylinder on a drive shaft. */
  maul(s, g) {
    const { p, t } = s;
    bar(s, g, 0.022, 0, 1.16, p.worn('#4d423a', false, 0.5), 20);
    wrap(s, g, 0.023, 0.1, 0.4, '#4b3a2a');
    const at = hang(g, V(-0.17, 0, 1.12), V(1, 0, 0));
    const iron = p.worn('#6b5f55', false, 0.5);
    const block: [number, number][] = [
      [0, 0],
      [0.086, 0.002],
      [0.086, 0.05],
    ];
    for (let i = 0; i < 6; i++) {
      const z = 0.062 + i * 0.026;
      block.push(
        [0.07, z],
        [0.07, z + 0.008],
        [0.104, z + 0.009],
        [0.104, z + 0.017],
        [0.07, z + 0.018],
      );
    }
    block.push([0.07, 0.226], [0.09, 0.23], [0.09, 0.27], [0, 0.272]);
    turned(s, at, block, iron, 44);
    bolts(s, at, 6, 0.072, 0.274, 0.0095, p.worn(t.trim));
    // The piston stands out at the other end.
    bar(s, at, 0.03, -0.07, 0.004, p.worn('#9a8f82', false, 0.3), 24);
    bar(s, at, 0.058, -0.13, -0.06, p.worn('#9a8f82', false, 0.35), 36);
    for (const z of [-0.115, -0.1]) ring(s, at, 0.058, 0.0035, z, p.worn(t.dark));
  },
  /** A blade cut out of a ship's hull. */
  cleaver(s, g) {
    const { p, t } = s;
    bar(s, g, 0.016, 0, 0.22, p.pad('#4b3a2a'), 14);
    wrap(s, g, 0.015, 0.03, 0.19, '#5e332a');
    const f = new THREE.Shape();
    const edge: [number, number][] = [
      [-0.035, 0],
      [-0.045, 0.52],
      [0.02, 0.63],
      [0.1, 0.55],
      [0.088, 0.46],
      [0.105, 0.42],
      [0.092, 0.3],
      [0.074, 0.27],
      [0.086, 0.21],
      [0.05, 0.05],
      [0.02, 0],
    ];
    edge.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y)));
    f.closePath();
    f.holes.push(new THREE.Path().absarc(0.0, 0.47, 0.018, 0, TURN, true));
    f.holes.push(new THREE.Path().absarc(-0.006, 0.39, 0.011, 0, TURN, true));
    const at = hang(g, V(0, 0, 0.2));
    // The sheet stands along the handle, its edge to +x.
    at.rotation.x = Math.PI / 2;
    slab(s, at, f, 0.007, p.worn(t.second, true, 0.5), 0.002);
    const bright = new THREE.Shape();
    const rim = edge.slice(2, 10);
    rim.forEach(([x, y], i) => (i ? bright.lineTo(x + 0.004, y) : bright.moveTo(x, y)));
    for (const [x, y] of [...rim].reverse()) bright.lineTo(x - 0.016, y);
    bright.closePath();
    slab(s, at, bright, 0.0095, p.worn('#b5a999', false, 0.3), 0.001).position.z = -0.00125;
  },
  /** Two metres of rod with a barbed point, and the rag that shows the wind. */
  harpoon(s, g) {
    const { p, t } = s;
    bar(s, g, 0.013, 0, 1.72, p.worn('#6b5f55', false, 0.45), 16);
    wrap(s, g, 0.0135, 0.7, 0.98, '#4b3a2a');
    wrap(s, g, 0.0135, 1.5, 1.6, '#5e332a');
    turned(
      s,
      g,
      [
        [0.013, 1.66],
        [0.024, 1.68],
        [0.024, 1.72],
        [0.016, 1.74],
        [0.013, 1.84],
        [0.02, 1.86],
        [0, 2.02],
      ],
      p.worn('#b5a999', false, 0.3),
      20,
    );
    for (const x of [-1, 1])
      pipe(
        s,
        g,
        [V(x * 0.012, 0, 1.9), V(x * 0.045, 0, 1.85), V(x * 0.066, 0, 1.77)],
        0.0055,
        p.worn(t.trim),
      );
  },
  /** A baseball bat, with nails through the end that hits. */
  bat(s, g) {
    const { p } = s;
    const wood = p.worn('#a9713d', true, 0.7);
    turned(
      s,
      g,
      [
        [0, 0],
        [0.026, 0.002],
        [0.027, 0.016],
        [0.0155, 0.03],
        [0.0145, 0.2],
        [0.019, 0.38],
        [0.03, 0.56],
        [0.036, 0.72],
        [0.0355, 0.84],
        [0.028, 0.875],
        [0, 0.885],
      ],
      wood,
      28,
    );
    wrap(s, g, 0.0155, 0.04, 0.24, '#2c2420');
    ring(s, g, 0.0325, 0.0035, 0.6, p.worn('#6b5f55', false, 0.45));
    const steel = p.worn('#9a8f82', false, 0.35);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const nail = hang(g, V(0, 0, 0.64 + (i % 5) * 0.045), V(Math.cos(a), Math.sin(a), 0.16));
      bar(s, nail, 0.0036, 0.02, 0.078, steel, 6);
      bar(s, nail, 0.0085, 0.076, 0.081, steel, 8);
    }
  },
  /** A wrench as long as an arm, for bolts nobody makes any more. */
  wrench(s, g) {
    const { p, t } = s;
    const iron = p.worn('#7d5236', true, 0.5);
    const at = hang(g, V(0, 0.009, 0));
    at.rotation.x = Math.PI / 2;
    const f = new THREE.Shape();
    const line: [number, number][] = [
      [-0.018, 0],
      [-0.022, 0.6],
      [-0.075, 0.68],
      [-0.082, 0.78],
      [-0.05, 0.85],
      [-0.03, 0.83],
      [-0.034, 0.745],
      [0.03, 0.745],
      [0.034, 0.85],
      [0.062, 0.86],
      [0.088, 0.78],
      [0.075, 0.67],
      [0.022, 0.6],
      [0.018, 0],
    ];
    line.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y)));
    f.closePath();
    slab(s, at, f, 0.018, iron, 0.003);
    ring(s, g, 0.022, 0.008, 0.004, iron).rotation.x = Math.PI / 2;
    wrap(s, g, 0.021, 0.05, 0.25, '#5e332a');
    bar(s, hang(g, V(0, -0.02, 0.655), V(0, 1, 0)), 0.02, 0, 0.04, p.worn(t.trim), 6);
  },
} satisfies Record<string, Make>;
export type Weapon = keyof typeof WEAPONS;

/**
 * A hand cannon out of a ship's pump: its grip is at 0, 0, 0, it points along +z and its top is +y.
 * Gives back the end of its barrel.
 */
export function cannon(s: Site, g: THREE.Object3D): THREE.Vector3 {
  const { p, t } = s;
  const iron = p.worn('#5b4c40', false, 0.45);
  const brass = p.worn('#a5743a', false, 0.35);
  const up = 0.085;
  const barrel = hang(g, V(0, up, 0));
  turned(
    s,
    barrel,
    [
      [0, 0.06],
      [0.03, 0.06],
      [0.03, 0.2],
      [0.026, 0.21],
      [0.026, 0.42],
      [0.036, 0.43],
      [0.04, 0.49],
      [0.026, 0.49],
      [0.024, 0.3],
      [0, 0.3],
    ],
    iron,
    28,
  );
  for (const z of [0.23, 0.29, 0.35]) ring(s, barrel, 0.028, 0.0045, z, brass);
  // The drum with its five shells, and the body behind it.
  bar(s, barrel, 0.054, -0.045, 0.066, brass, 28);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TURN + 0.3;
    bar(
      s,
      hang(barrel, V(Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0)),
      0.013,
      0.05,
      0.074,
      iron,
      12,
    );
  }
  bar(s, barrel, 0.03, -0.12, -0.04, iron, 20);
  pipe(
    s,
    g,
    [V(0, up - 0.02, -0.1), V(0, 0.02, -0.02), V(0, -0.075, -0.035)],
    0.02,
    p.pad('#4b3a2a'),
  );
  pipe(s, g, [V(0, 0.045, 0.01), V(0, 0.005, 0.03), V(0, 0.03, 0.075)], 0.005, iron);
  pipe(
    s,
    g,
    [V(0, up + 0.02, -0.115), V(0, up + 0.055, -0.13), V(0, up + 0.05, -0.15)],
    0.008,
    iron,
  );
  bar(s, hang(barrel, V(0, 0.036, 0.46), V(0, 1, 0)), 0.005, 0, 0.018, p.worn(t.trim), 8);
  return V(0, up, 0.49);
}

/** The round hatch of a ship, for a shield: its wheel is on the outside. */
export function hatch(s: Site, g: THREE.Object3D, r = 0.31) {
  const { p, t } = s;
  const paint = p.worn('#5e2f25', true);
  turned(
    s,
    g,
    [
      [0, -0.012],
      [r * 0.9, -0.03],
      [r, -0.034],
      [r, -0.008],
      [r * 0.95, 0.004],
      [r * 0.86, 0.004],
      [r * 0.83, -0.008],
      [0, 0.018],
    ],
    paint,
    80,
  );
  bolts(s, g, 14, r * 0.905, 0.006, 0.0095, p.worn(t.trim));
  const iron = p.worn('#6b5f55', false, 0.4);
  ring(s, g, r * 0.4, 0.013, 0.062, iron);
  for (let i = 0; i < 3; i++) {
    const a = 0.4 + (i / 3) * TURN;
    pipe(
      s,
      g,
      [V(0, 0, 0.05), V(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, 0.062)],
      0.009,
      iron,
    );
  }
  bar(s, g, 0.032, 0, 0.07, iron, 24);
  // Where somebody hit it, and it was shut again with a plate.
  const f = new THREE.Shape();
  f.moveTo(-0.06, -0.035);
  f.lineTo(0.06, -0.03);
  f.lineTo(0.052, 0.036);
  f.lineTo(-0.055, 0.032);
  const at = hang(g, V(r * 0.43, r * 0.5, 0.006), V(0.03, 0.04, 1));
  at.rotateZ(0.5);
  slab(s, at, f, 0.005, iron, 0.001);
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      bar(s, hang(at, V(x * 0.044, y * 0.022, 0)), 0.006, 0, 0.011, p.worn(t.trim), 10);
}
