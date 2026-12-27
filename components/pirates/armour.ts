/**
 * Breastplates and belts (docs/specs/drive-pirates.md). Asked 2026-12-26: the captain's "needs to look
 * more like a breastplate, like an armor breastplate without the orange line in the middle"; "different
 * versions of the breastplate I want as well"; "I don't like that belt". Nothing on them glows: they
 * are plate, rivets, straps and leather. The chest stands at its place in `frame.ts`, facing +z.
 */

import * as THREE from 'three';
import { type Solid, sheet, skinOf, smooth, V } from '@/components/dali/solids';
import { box, C, cut, mesh, type Paint } from './paint';

export const PLATES = ['cuirass', 'bands', 'twin', 'hull'] as const;
export type PlateKind = (typeof PLATES)[number];
export const BELTS = ['buckle', 'crossed', 'links', 'pouches'] as const;
export type BeltKind = (typeof BELTS)[number];

/** How far out a body is, straight ahead of x, y. */
function front(f: Solid, x: number, y: number) {
  let z = 0.25;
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

/** The outline every breastplate is cut to: the neck, the armholes, the sides. */
const outline = (x: number, y: number, z: number, low: number) => {
  const ax = Math.abs(x);
  const neck = y - 1.545 + 0.06 * smooth(0.075, 0.0, ax);
  const arm = 0.088 - Math.hypot(ax - 0.262, (y - 1.49) * 0.72);
  return Math.max(neck, arm, low - y, -0.005 - z);
};

function rivets(
  p: Paint,
  g: THREE.Group,
  on: Solid,
  at: [number, number][],
  tone: string,
  r = 0.0055,
) {
  for (const [x, y] of at) {
    const o = mesh(new THREE.SphereGeometry(r, 12, 8), p.metal(tone, 1, 0.25), g);
    o.position.set(x, y, front(on, x, y));
    o.scale.z = 0.7;
  }
}

/** A strap that lies on a body along x, y points. */
function strap(
  p: Paint,
  g: THREE.Group,
  on: Solid,
  line: [number, number][],
  wide: number,
  color: string,
) {
  const N = 28;
  const c = new THREE.CatmullRomCurve3(line.map(([x, y]) => V(x, y, 0)));
  const rows = [-1, -0.8, 0, 0.8, 1].map((u) =>
    Array.from({ length: N + 1 }, (_, i) => {
      const q = c.getPoint(i / N);
      const t = c.getTangent(i / N);
      const [x, y] = [q.x - t.y * u * wide, q.y + t.x * u * wide];
      return V(x, y, front(on, x, y) + (Math.abs(u) === 1 ? 0 : 0.007));
    }),
  );
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    envMap: p.env,
    side: THREE.DoubleSide,
  });
  mesh(sheet(rows), m, g);
}

/** Puts a breastplate over a body: `on` is the body under it. */
export function breastplate(
  g: THREE.Group,
  p: Paint,
  kind: PlateKind,
  on: Solid,
  tone: string,
  trim: string,
) {
  const plate = C(tone);
  const dark = C('#1b1715');
  const metal = p.plates();
  const add = (f: Solid, edge: Solid, low: number, tint = plate) =>
    mesh(
      skinOf(f, [-0.25, low - 0.03, -0.02], [0.25, 1.6, 0.22], p.cell(0.0045, 2.2), (x, y, z) =>
        tint.clone().lerp(dark, 0.5 * smooth(-0.004, 0.004, edge(x, y, z))),
      ),
      metal,
      g,
    );
  // A deep chest, drawn out to a keel that runs down to a point over the belly.
  const chest: Solid = (x, y, z) => {
    const ax = Math.abs(x);
    const swell = 0.02 * Math.exp(-(((ax - 0.075) / 0.07) ** 2) - ((y - 1.43) / 0.085) ** 2);
    const keel = 0.016 * smooth(0.055, 0, ax) * smooth(1.53, 1.4, y);
    return on(x, y, z) - 0.016 - swell - keel;
  };
  const waist = (x: number) => 1.2 + 0.42 * Math.abs(x);
  const bandMetal = new THREE.MeshStandardMaterial({
    metalness: 0.92,
    roughness: 0.36,
    envMap: p.env,
    side: THREE.DoubleSide,
  });
  /** Bands round the front that slide over each other: each stands off more at its lower edge. */
  const hoops = (from: number, n: number, dip: number, high: number, tint: number) => {
    const m = bandMetal.clone();
    m.color.copy(plate).multiplyScalar(tint);
    const N = p.fine ? 48 : 24;
    for (let k = 0; k < n; k++) {
      const rows = [
        [-0.12, 0.004],
        [0, 0.007],
        [0.35, 0.012],
        [0.7, 0.0145],
        [0.95, 0.016],
        [1.02, 0.0145],
        [1.03, 0.004],
      ].map(([h, off]) =>
        Array.from({ length: N + 1 }, (_, i) => {
          const a = ((i / N) * 2 - 1) * 1.5;
          // Straight ahead in the middle, sideways at the ends.
          let r = 0.27;
          const y0 = from - (k + h) * high;
          const y = (q: number) => y0 + dip * Math.abs(Math.sin(a) * q);
          const f = (q: number) => on(Math.sin(a) * q, y(q), Math.cos(a) * q) - off;
          while (f(r) > 0 && r > 0.02) r -= 0.002;
          let step = 0.001;
          for (let t = 0; t < 7; t++, step /= 2) r += f(r + step) > 0 ? 0 : step;
          return V(Math.sin(a) * r, y(r), Math.cos(a) * r);
        }).filter((q) => dip > 0 || outline(q.x, q.y, 0.1, 0) < 0.004),
      );
      const least = Math.min(...rows.map((r) => r.length));
      const even = rows.map((r) => {
        const c = new THREE.CatmullRomCurve3(r);
        return least < N + 1 ? c.getPoints(least - 1) : r;
      });
      mesh(sheet(even), m, g);
    }
  };
  /** A round edge on every rim, as on beaten armour. */
  const rims = (f: Solid, low: ((x: number) => number) | null) => {
    const tube = (at: [number, number][]) =>
      mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            at.map(([x, y]) => V(x, y, Math.max(0, front(f, x, y)) - 0.002)),
          ),
          p.fine ? 80 : 32,
          0.0062,
          p.fine ? 10 : 6,
        ),
        p.metal(trim, 1, 0.25),
        g,
      );
    const neck: [number, number][] = [];
    for (let i = -20; i <= 20; i++) {
      const x = (i / 20) * 0.183;
      neck.push([x, 1.545 - 0.06 * smooth(0.075, 0, Math.abs(x))]);
    }
    tube(neck);
    for (const s of [-1, 1])
      tube(
        Array.from({ length: 16 }, (_, i) => {
          const y = 1.545 - (i / 15) * 0.15;
          return [s * (0.262 - 0.088 * Math.sqrt(1 - ((y - 1.49) / 0.1222) ** 2)), y];
        }),
      );
    if (low)
      tube(Array.from({ length: 33 }, (_, i) => [(i / 16 - 1) * 0.185, low((i / 16 - 1) * 0.185)]));
  };
  if (kind === 'cuirass') {
    const e: Solid = (x, y, z) => outline(x, y, z, waist(x));
    const f: Solid = (x, y, z) => Math.max(chest(x, y, z), e(x, y, z));
    hoops(1.22, 3, 0.42, 0.052, 0.55);
    rims(chest, waist);
    add(f, e, 1.2);
    rivets(
      p,
      g,
      f,
      [0.09, 0.13].flatMap((x) => [
        [x, 1.515 + 0.1 * (x - 0.09)],
        [-x, 1.515 + 0.1 * (x - 0.09)],
      ]) as [number, number][],
      trim,
    );
  }
  if (kind === 'bands') {
    // Broad bands from the collar to the waist, each over the next, held by a row of rivets a side.
    const [step, dip] = [0.074, -0.25];
    hoops(1.53, 6, dip, step, 0.95);
    const dots: [number, number][] = [];
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) dots.push([s * 0.062, 1.53 - (i + 0.55) * step + dip * 0.062]);
    rivets(p, g, (x, y, z) => on(x, y, z) - 0.013, dots, trim, 0.006);
  }
  if (kind === 'twin') {
    // Two plates that lap over each other off the middle, held by straps and buckles.
    const seam = (x: number, y: number) => x + 0.035 - 0.12 * (y - 1.4);
    const under: Solid = (x, y, z) => Math.max(outline(x, y, z, waist(x)), seam(x, y) - 0.03);
    const over: Solid = (x, y, z) => Math.max(outline(x, y, z, waist(x)), -seam(x, y));
    hoops(1.22, 3, 0.42, 0.052, 0.55);
    add(
      (x, y, z) => Math.max(on(x, y, z) - 0.013, under(x, y, z)),
      under,
      1.2,
      plate.clone().multiplyScalar(0.75),
    );
    const lap: Solid = (x, y, z) =>
      on(x, y, z) -
      0.013 -
      (0.011 + 0.01 * smooth(0.12, 0.02, Math.abs(x - 0.06))) * smooth(-0.045, -0.034, x);
    const f: Solid = (x, y, z) => Math.max(lap(x, y, z), over(x, y, z));
    rims(lap, waist);
    add(f, over, 1.2);
    const whole: Solid = (x, y, z) => on(x, y, z) - 0.028;
    for (const y of [1.47, 1.37, 1.28]) {
      strap(
        p,
        g,
        whole,
        [
          [-0.105, y - 0.012],
          [-0.03, y],
          [0.045, y + 0.006],
        ],
        0.011,
        '#2a1812',
      );
      const b = mesh(new THREE.TorusGeometry(0.0165, 0.0032, 8, 4), p.metal(trim, 1, 0.25), g);
      b.rotation.z = Math.PI / 4;
      b.position.set(0.012, y + 0.004, front(whole, 0.012, y) + 0.01);
    }
  }
  if (kind === 'hull') {
    // Cut from a ship: odd plates riveted over each other, the colours they came with.
    const e: Solid = (x, y, z) => outline(x, y, z, 1.17 + 0.2 * Math.abs(x));
    hoops(1.19, 3, 0.2, 0.05, 0.6);
    const parts: [(x: number, y: number) => number, number, string][] = [
      [() => -1, 0.01, tone],
      [(x, y) => Math.max(y - 1.41 - 0.2 * x, -0.06 - x), 0.017, '#5a1f18'],
      [(x, y) => Math.max(x - 0.02 + 0.3 * (y - 1.4), 1.35 + 0.15 * x - y), 0.021, tone],
    ];
    for (const [cutTo, thick, color] of parts) {
      const all: Solid = (x, y, z) => Math.max(e(x, y, z), cutTo(x, y));
      add((x, y, z) => Math.max(on(x, y, z) - thick, all(x, y, z)), all, 1.15, C(color));
    }
    const top: Solid = (x, y, z) => on(x, y, z) - 0.021;
    const dots: [number, number][] = [];
    for (let i = 0; i < 5; i++) {
      dots.push([-0.115 + i * 0.03, 1.372 - 0.003 * i]);
      dots.push([-0.035 + i * 0.036, 1.392 + 0.0072 * i - 0.007]);
      if (i < 4) dots.push([0.002 - 0.009 * (i - 1), 1.405 + i * 0.03]);
    }
    rivets(p, g, top, dots, trim, 0.005);
    rims((x, y, z) => on(x, y, z) - 0.017, null);
  }
}

/** A belt round the hips at `y`: a band `high`, `off` the body, dipping by `dip` on one side. */
function band(
  p: Paint,
  g: THREE.Group,
  y: number,
  high: number,
  off: number,
  m: THREE.Material,
  dip = 0,
) {
  const N = p.fine ? 96 : 48;
  const at = (a: number, h: number, o: number) =>
    V(Math.sin(a) * (0.172 + o), y + h - dip * Math.sin(a + 0.5), Math.cos(a) * (0.128 + o));
  mesh(
    sheet(
      [
        [-1, 0],
        [-0.86, 1],
        [0.86, 1],
        [1, 0],
      ].map(([h, o]) =>
        Array.from({ length: N + 1 }, (_, i) =>
          at((i / N) * Math.PI * 2, (h * high) / 2, off + o * 0.007),
        ),
      ),
    ),
    m,
    g,
  );
  return at;
}

export function belt(g: THREE.Group, p: Paint, kind: BeltKind, tone: string, trim: string) {
  const leather = (c: string) =>
    new THREE.MeshStandardMaterial({
      color: c,
      roughness: 0.55,
      envMap: p.env,
      side: THREE.DoubleSide,
    });
  const iron = p.metal(tone, 0.95, 0.34);
  const bright = p.metal(trim, 1, 0.25);
  /** A square frame buckle with its tongue. */
  const frameOf = (at: THREE.Vector3, yaw: number, w: number, h: number, roll = 0) => {
    const o = new THREE.Group();
    o.position.copy(at);
    o.rotation.set(0, yaw, roll);
    g.add(o);
    const ring: Solid = (x, y, z) =>
      Math.max(
        box([0, 0, 0], [w, h, 0.006], 0.005)(x, y, z),
        -box([0, 0, 0], [w - 0.012, h - 0.011, 0.05], 0.003)(x, y, z),
      );
    mesh(
      skinOf(
        ring,
        [-w - 0.01, -h - 0.01, -0.012],
        [w + 0.01, h + 0.01, 0.012],
        p.cell(0.0026, 2.2),
      ),
      bright,
      o,
    );
    const t = mesh(new THREE.CapsuleGeometry(0.0035, w * 1.5, 4, 10), bright, o);
    t.rotation.z = Math.PI / 2;
    t.position.z = 0.006;
  };
  if (kind === 'buckle') {
    // Broad and plain, with a heavy square buckle and its end hanging down.
    const at = band(p, g, 1.0, 0.062, 0.012, leather('#24150f'));
    frameOf(at(0, 0, 0.026), 0, 0.044, 0.04);
    const end = sheet(
      [-1, 1].map((u) =>
        Array.from({ length: 12 }, (_, i) =>
          V(
            0.066 + u * 0.017 + 0.012 * (i / 11),
            1.0 - 0.17 * (i / 11),
            0.146 + 0.012 * Math.sin((i / 11) * 3),
          ),
        ),
      ),
    );
    mesh(end, leather('#24150f'), g);
  }
  if (kind === 'crossed') {
    // Two worn belts slung low over each other.
    const a = band(p, g, 1.012, 0.04, 0.012, leather('#2b1911'), 0.028);
    const b = band(p, g, 0.985, 0.04, 0.021, leather('#4a2216'), -0.034);
    frameOf(a(-0.3, 0, 0.024), -0.3, 0.026, 0.026, -0.1);
    frameOf(b(0.32, 0, 0.026), 0.32, 0.026, 0.026, -0.2);
    for (let i = 0; i < 26; i++) {
      const s = mesh(new THREE.SphereGeometry(0.0045, 10, 6), bright, g);
      s.position.copy(b((i / 26) * Math.PI * 2 + 0.6, 0, 0.0295));
    }
  }
  if (kind === 'links') {
    // Plates of iron hinged together, a taller one in front.
    band(p, g, 1.0, 0.046, 0.008, leather('#1c120d'));
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const big = i === 0;
      const [w, h] = big ? [0.047, 0.046] : [0.031, 0.029];
      const q: Solid = (x, y, z) =>
        cut(
          box([0, 0, 0], [w, h, 0.007], 0.006)(x, y, z),
          Math.abs(Math.max(Math.abs(x) - w, Math.abs(y) - h) + 0.011) - 0.0014,
          0.003,
        );
      const o = mesh(
        skinOf(q, [-0.055, -0.055, -0.012], [0.055, 0.055, 0.012], p.cell(0.003, 2.6)),
        big ? bright : iron,
        g,
      );
      o.position.set(Math.sin(a) * 0.192, 1.0, Math.cos(a) * 0.15 + (big ? 0.003 : 0));
      o.rotation.y = Math.atan2(Math.sin(a) / 0.172, Math.cos(a) / 0.128);
    }
  }
  if (kind === 'pouches') {
    const skin = leather('#33200f');
    const at = band(p, g, 1.0, 0.05, 0.012, skin);
    frameOf(at(0, 0, 0.024), 0, 0.03, 0.033);
    for (const a of [-1.15, -0.62, 0.62, 1.15]) {
      const o = new THREE.Group();
      o.position.copy(at(a, -0.028, 0.034));
      o.rotation.y = a * 0.95;
      g.add(o);
      const bag: Solid = (x, y, z) =>
        cut(
          box([0, 0, 0], [0.03, 0.043, 0.021], 0.012)(x, y, z),
          Math.abs(y - 0.004 + 0.14 * Math.abs(x)) - 0.0016,
          0.004,
        );
      mesh(skinOf(bag, [-0.04, -0.055, -0.03], [0.04, 0.055, 0.03], p.cell(0.004, 1.6)), skin, o);
      const stud = mesh(new THREE.SphereGeometry(0.0055, 12, 8), bright, o);
      stud.position.set(0, 0.012, 0.021);
    }
  }
}
