/**
 * The Dust Riders' bar (docs/specs/drive-biker-bar.md): a 60s roadhouse in the torn engine room of the
 * wreck in the Rebel town. "Badass biker bar. For shipwreck rebel town" and "vintage badass real a
 * touch of 60s Americana n rocknroll" (2026-12-29). The ship lies as it fell, so its ribs and its
 * windows lean and only the bar is level: a wing, polished by a thousand elbows.
 */

import * as THREE from 'three';
import type { Bar, CellarOpts } from '@/components/jazz/cellar';
import { ball, bottles, box, inAt, LOOKS, lathe, tumbler } from '@/components/jazz/furniture';
import { lit, neonSkin } from '@/components/jazz/neon';
import { PHOTOS as ALL, type Hung, hang } from '@/components/jazz/photos';
import { beam, haze } from '@/components/jazz/skins';
import {
  bend,
  hoop,
  Kit,
  place,
  STUFF,
  type Stuff,
  skin,
  TAU,
  tube,
  V,
} from '@/components/lake/kit';
import { BAR, CARD_LAMP, HOLE, HULL, LAMP, POKER, SPOTS, STOOLS, WALL } from '@/lib/art/biker-bar';
import { CHROME, IRON, pokerTable, poolTable, pot } from './games';
import { jukebox } from './jukebox';
import { deck, evening, leather, plates } from './skins';

export const SEAT = 0.76;
const SATURN = { y: 2.95, z: -7.35, r: 1.42 } as const;
const PAINT: Stuff = { colour: '#a89274', metal: 0.7, rough: 0.34 };
const RED: Stuff = { colour: '#7c1c10', metal: 0.3, rough: 0.4 };
const RIB: Stuff = { colour: '#5c3f2d', metal: 0.7, rough: 0.5 };
const PLANK: Stuff = { colour: '#4a2c18', metal: 0, rough: 0.6, wood: 1 };

/** A place on the hull: `a` round it (0 at the left, over the top to the right), and how far in. */
const on = (a: number, z: number, inn = 0) =>
  V(-Math.cos(a) * (HULL.r - inn), HULL.y + Math.sin(a) * (HULL.r - inn), z);
/** Turned so that +y looks into the room there. */
const facing = (a: number, z: number, inn = 0) =>
  new THREE.Matrix4().makeRotationZ(-(Math.PI / 2 + a) + Math.PI).setPosition(on(a, z, inn));
const noise = (t: number) =>
  Math.sin(t * 3 + 1) * 0.09 +
  Math.sin(t * 7 + 2.4) * 0.07 +
  Math.sin(t * 17) * 0.05 +
  Math.sin(t * 31) * 0.03;
/** How far the hole reaches from its middle, looking that way. */
const torn = (t: number) => 1 + noise(t);
const FOOT = Math.asin(-HULL.y / HULL.r) - 0.05;

/** The hull with its hole: a net over the barrel, whose cells by the hole are pulled to its edge. */
function hull(): THREE.BufferGeometry {
  const [n, m] = [150, 190];
  const [p, uv, idx]: [number[], number[], number[]] = [[], [], []];
  const gone: number[] = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      let a = FOOT + (i / n) * (Math.PI - FOOT * 2);
      let z = HULL.from + (j / m) * (HULL.to - HULL.from);
      const [u, v] = [(z - HOLE.z) / HOLE.wide, (a - HOLE.a) / HOLE.high];
      const [d, t] = [Math.hypot(u, v), Math.atan2(v, u)];
      const edge = torn(t);
      gone.push(d < edge ? 1 : 0);
      if (d < edge && d > edge - 0.12) {
        z = HOLE.z + Math.cos(t) * edge * HOLE.wide;
        a = HOLE.a + Math.sin(t) * edge * HOLE.high;
        gone[gone.length - 1] = 0;
      }
      const q = on(a, z);
      p.push(q.x, q.y, q.z);
      uv.push(a * HULL.r, z);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const q = j * (n + 1) + i;
      for (const tri of [
        [q, q + n + 1, q + 1],
        [q + 1, q + n + 1, q + n + 2],
      ])
        if (!tri.some((c) => gone[c])) idx.push(...tri);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Whether a place on the hull is in the hole, or within `more` of it. */
const inHole = (a: number, z: number, more = 0.12) => {
  const [u, v] = [(z - HOLE.z) / HOLE.wide, (a - HOLE.a) / HOLE.high];
  return Math.hypot(u, v) < torn(Math.atan2(v, u)) + more;
};

/** Leaves of the hull bent out where it tore. */
function leaves(): THREE.BufferGeometry {
  const [p, uv]: [number[], number[]] = [[], []];
  for (let i = 0; i < 17; i++) {
    const t = -0.35 + (i / 16) * (Math.PI + 0.7);
    const wide = 0.1 + 0.05 * Math.sin(i * 5.3);
    const at = (w: number, d: number, out: number) => {
      const a = HOLE.a + Math.sin(w) * d * HOLE.high;
      const z = HOLE.z + Math.cos(w) * d * HOLE.wide;
      uv.push(a * HULL.r, z);
      return on(a, z, -out);
    };
    const [l, r] = [t - wide, t + wide];
    const long = 0.2 + 0.13 * Math.sin(i * 3.7 + 1);
    const pts = [
      at(l, torn(l) + 0.02, 0),
      at(r, torn(r) + 0.02, 0),
      at(t + 0.03 * Math.sin(i * 9), torn(t) - long, 0.25 + long * 1.3),
    ];
    for (const q of pts) p.push(q.x, q.y, q.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Both ends, closed. */
function bulkhead(z: number): THREE.BufferGeometry {
  const g = new THREE.CircleGeometry(HULL.r + 0.02, 72).translate(0, HULL.y, z);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 30, p.getY(i));
  return g;
}

function bones(k: Kit, glass: Kit) {
  // Ribs: a web with two flanges, holes punched to save weight; broken off where the hole is.
  for (let z = HULL.from + 0.6; z < HULL.to; z += 1.72) {
    const n = 72;
    let run: THREE.Vector3[][] = [[]];
    for (let i = 0; i <= n; i++) {
      const a = FOOT + (i / n) * (Math.PI - FOOT * 2);
      if (inHole(a, z, 0.04 + 0.1 * Math.abs(Math.sin(z * 5)))) run = [...run, []];
      else run[run.length - 1].push(V(a, 0, z));
    }
    for (const piece of run.filter((r) => r.length > 3)) {
      const strip = (from: number, to: number, w: number) => {
        const s: number[] = [];
        const idx: number[] = [];
        piece.forEach(({ x: a }, i) => {
          for (const [inn, dz] of [
            [from, -w],
            [to, -w],
            [to, w],
            [from, w],
          ]) {
            const q = on(a, z + dz, inn);
            s.push(q.x, q.y, q.z);
          }
          if (i)
            for (let c = 0; c < 4; c++) {
              const [b0, b1] = [(i - 1) * 4, i * 4];
              const d = (c + 1) % 4;
              idx.push(b0 + c, b1 + c, b0 + d, b0 + d, b1 + c, b1 + d);
            }
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(s, 3));
        g.setIndex(idx);
        const flat = g.toNonIndexed();
        flat.computeVertexNormals();
        k.add(flat, RIB);
      };
      strip(0, 0.24, 0.018);
      strip(0.22, 0.25, 0.075);
      strip(0.0, 0.03, 0.09);
    }
  }
  // Stringers and pipes along it, none of them level any more.
  for (const a of [0.98, 1.36, 1.74, 2.12, 2.5])
    k.add(box(0.05, 0.11, HULL.to - HULL.from), RIB, facing(a, (HULL.from + HULL.to) / 2, 0.06));
  const pipe = (a: number, r: number, stuff: Stuff, turn: number) => {
    const pts = Array.from({ length: 6 }, (_, i) =>
      on(a + turn * (i / 5), HULL.from + (i / 5) * (HULL.to - HULL.from), 0.36 + r),
    );
    k.add(bend(pts, r, 0.4, 16), stuff);
    for (let i = 1; i < 5; i++) {
      const at = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(pts[i]);
      k.add(tube(r * 1.35, r * 1.35, 0.09, 18), STUFF.dark, at);
    }
  };
  pipe(1.2, 0.11, { colour: '#6e3a20', metal: 0.9, rough: 0.4 }, 0.1);
  pipe(1.31, 0.045, STUFF.dark, 0.1);
  pipe(2.0, 0.08, RIB, -0.12);
  // Portholes, in a row that has rolled over with the ship: the evening stands in them.
  for (let z = -6.3; z < 8.6; z += 1.72)
    for (const a of [0.86, 2.32]) {
      if (inHole(a, z, 0.3)) continue;
      const at = facing(a, z, 0.02);
      k.add(new THREE.TorusGeometry(0.27, 0.045, 12, 40).rotateX(Math.PI / 2), STUFF.dark, at);
      for (let i = 0; i < 10; i++)
        k.add(
          ball(0.014, 8),
          STUFF.brass,
          at
            .clone()
            .multiply(
              place(Math.cos((i / 10) * TAU) * 0.27, 0.045, Math.sin((i / 10) * TAU) * 0.27),
            ),
        );
      glass.add(tube(0.25, 0.25, 0.006, 36), lit(a < 1.5 ? '#6e2c0e' : '#22100a'), at);
    }
}

/** The bar: a wing laid over three engine pots, its red tip out in the room. */
function wing(k: Kit, glass: Kit) {
  const { z, high, half } = BAR;
  const n = 26;
  const cut = (t: number): [number, number][] => {
    // The chord shrinks to the tip; the top stays level.
    const chord = THREE.MathUtils.lerp(1.02, 0.66, t);
    const thick = THREE.MathUtils.lerp(0.2, 0.11, t);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      const c = (Math.cos(a) + 1) / 2;
      const y =
        5 *
        (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
      return Math.sin(a) >= 0 ? [0.5 - c * 1, y * 0.18] : [0.5 - c * 1, -y];
    }).map(([c, y]) => [z + c * chord, high - 0.035 + y * thick]);
  };
  const skinOf = (x0: number, x1: number, stuff: Stuff) => {
    const m = 14;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= m; j++) {
      const x = THREE.MathUtils.lerp(x0, x1, j / m);
      for (const [cz, cy] of cut((x + half) / (half * 2))) pos.push(x, cy, cz);
      if (j < m)
        for (let i = 0; i < n; i++) {
          const [a, b] = [j * n + i, j * n + ((i + 1) % n)];
          idx.push(a, a + n, b, b, a + n, b + n);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    k.add(g, stuff);
  };
  const top: Stuff = { colour: '#c0a686', metal: 1, rough: 0.2, wood: -1 };
  skinOf(-half, half - 0.75, top);
  skinOf(half - 0.75, half, RED);
  // A row of rivets along each spar.
  for (let x = -half + 0.05; x < half - 0.05; x += 0.075)
    for (const dz of [0.27, -0.22])
      k.add(ball(0.006, 6).scale(1, 0.4, 1), IRON, place(x, high + 0.001, z + dz));
  for (const [i, x] of [-2.75, -1.0, 0.75, 2.45].entries()) {
    pot(k, place(x, 0.06, z), 0.36, high - 0.24, 10);
    k.add(tube(0.43, 0.46, 0.06, 32), RIB, place(x, 0.03, z));
    k.add(tube(0.2, 0.3, 0.12, 24), CHROME, place(x, high - 0.16, z));
    if (i % 2) k.add(hoop(0.45, 0.012, 32), STUFF.brass, place(x, 0.06, z));
  }
  // Red light along under its nose, and a rail for boots.
  const under = V(-half + 0.1, high - 0.17, z + 0.36);
  glass.add(bend([under, V(half - 1, high - 0.15, z + 0.27)], 0.011, 0.4, 8), lit('#ff3b14'));
  k.add(
    bend([V(-half + 0.1, 0.24, z + 0.62), V(half - 0.7, 0.24, z + 0.62)], 0.026, 0.5, 12),
    CHROME,
  );
  for (const x of [-3, -1.3, 0.4, 2.1])
    k.add(
      bend([V(x, 0.24, z + 0.62), V(x, 0.12, z + 0.5), V(x, 0, z + 0.48)], 0.016, 0.1, 8),
      CHROME,
    );
  for (const [x, dz] of [
    [-2.35, 0.1],
    [-1.2, 0.18],
    [0.1, 0.12],
    [0.95, 0.2],
    [2.2, 0.05],
  ] as const)
    tumbler(k, place(x, high, z + dz), 0, 0, 0);
  bottles(k, place(1.55, high, z - 0.05), 0.42, 0, 311, 0.4);
  // Two taps out of a fuel pump's head.
  const p = inAt(k, place(-1.95, high, z - 0.12));
  p.add(tube(0.07, 0.09, 0.05, 24), CHROME, 0, 0.025);
  p.add(tube(0.045, 0.045, 0.32, 20), CHROME, 0, 0.2);
  p.add(tube(0.05, 0.05, 0.42, 20).rotateZ(Math.PI / 2), CHROME, 0, 0.37);
  for (const x of [-0.14, 0, 0.14]) {
    p.add(bend([V(x, 0.37, 0.03), V(x, 0.37, 0.12), V(x, 0.3, 0.14)], 0.012, 0.03, 8), STUFF.brass);
    p.add(tube(0.018, 0.011, 0.15, 12), x ? RED : LOOKS.ivory, x, 0.49, 0.03);
  }
}

/** Bike seats on old pistons. */
function stools(k: Kit, soft: Kit) {
  STOOLS.forEach((x, i) => {
    const at = place(x, 0, BAR.z + 1.05, Math.PI + 0.25 * Math.sin(i * 4));
    const a = inAt(k, at);
    a.add(
      lathe(
        [
          [0, 0.07],
          [0.09, 0.07],
          [0.11, 0.05],
          [0.21, 0.02],
          [0.22, 0],
          [0, 0],
        ],
        32,
      ),
      IRON,
    );
    a.add(tube(0.055, 0.055, 0.34, 20), IRON, 0, 0.22);
    a.add(tube(0.028, 0.028, 0.36, 16), CHROME, 0, 0.52);
    a.add(hoop(0.06, 0.012, 24), CHROME, 0, 0.39);
    a.add(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          Array.from({ length: 50 }, (_, q) =>
            V(Math.cos(q * 0.8) * 0.062, 0.4 + q * 0.0056, Math.sin(q * 0.8) * 0.062),
          ),
        ),
        160,
        0.008,
        6,
      ),
      CHROME,
    );
    const pan = new THREE.SphereGeometry(1, 32, 18);
    const p = pan.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const [px, py, pz] = [p.getX(v), p.getY(v), p.getZ(v)];
      // Broad behind, narrow at the nose, turned up at the back.
      const w = 0.2 - 0.085 * THREE.MathUtils.smoothstep(pz, -0.2, 0.9);
      p.setXYZ(
        v,
        px * w,
        SEAT - 0.035 + py * 0.045 + 0.11 * Math.max(0, -pz - 0.35) ** 1.5 + 0.012 * px * px,
        pz * 0.235,
      );
    }
    pan.computeVertexNormals();
    inAt(soft, at).add(pan, LOOKS.oxblood);
  });
}

/** Behind the bar: the mouth of the dead engine, Saturn in it, and bottles on two chrome steps. */
function back(k: Kit, glass: Kit) {
  const { y, z, r } = SATURN;
  k.add(
    lathe(
      [
        [r + 0.02, 0],
        [r + 0.1, 0.16],
        [r + 0.2, 0.2],
        [r + 0.27, 0.1],
        [r + 0.29, -0.1],
        [r + 0.29, -0.6],
      ],
      80,
    ).rotateX(Math.PI / 2),
    PAINT,
    place(0, y, z),
  );
  k.add(new THREE.TorusGeometry(r + 0.29, 0.03, 8, 80), RED, place(0, y, z - 0.1));
  glass.add(new THREE.RingGeometry(0.4, r + 0.06, 80), lit('#8a2c08'), place(0, y, z - 0.42));
  const n = 26;
  for (let i = 0; i < n; i++) {
    if ([4, 5, 17].includes(i)) continue;
    const g = new THREE.BoxGeometry(0.21, r - 0.46, 0.014, 1, 8, 1);
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const t = p.getY(v) / (r - 0.46) + 0.5;
      const w = 0.95 - t * 0.55;
      const [x, d] = [p.getX(v), p.getZ(v)];
      p.setX(v, x * (0.6 + 0.6 * t) * Math.cos(w) - d * Math.sin(w));
      p.setZ(v, x * Math.sin(w) + d * Math.cos(w));
    }
    g.computeVertexNormals();
    k.add(
      g,
      { colour: '#5a4231', metal: 1, rough: 0.3 },
      new THREE.Matrix4()
        .makeRotationZ((i / n) * TAU)
        .multiply(new THREE.Matrix4().makeTranslation(0, 0.46 + (r - 0.46) / 2, -0.14))
        .premultiply(place(0, y, z)),
    );
  }
  k.add(tube(0.52, 0.56, 0.2, 48).rotateX(Math.PI / 2), IRON, place(0, y, z - 0.05));
  // Saturn: a planet drawn as one tube with two bands, and its ring that passes behind it.
  const at = place(0, y, z + 0.2);
  const tilt = new THREE.Matrix4().makeRotationZ(0.25);
  const round = (rr: number, from: number, to: number, flat = 1, dz = 0) =>
    Array.from({ length: 40 }, (_, i) => {
      const a = from + ((to - from) * i) / 39;
      return V(Math.cos(a) * rr, Math.sin(a) * rr * flat, dz).applyMatrix4(tilt);
    });
  const run = (pts: THREE.Vector3[], w: number, c: string) => {
    glass.add(bend(pts, w, 0.03, 10), lit(c), at);
    k.add(
      bend(
        pts.map((q) => q.clone().setZ(q.z - 0.07)),
        w * 0.6,
        0.06,
        6,
      ),
      IRON,
      at,
    );
  };
  const lap = 0.3;
  run(round(0.5, lap, Math.PI - lap), 0.02, '#ff9a34');
  run(round(0.5, Math.PI + lap + 0.24, TAU - lap - 0.24), 0.02, '#ff9a34');
  run(round(1.12, Math.PI - 1.04, TAU + 1.04, 0.27, 0.05), 0.024, '#ff3b14');
  run(round(0.92, Math.PI - 0.92, TAU + 0.92, 0.23, 0.05), 0.012, '#ff3b14');
  for (const [w, h] of [
    [0.36, 0.2],
    [0.27, 0.31],
  ])
    run(
      [V(-w, h, 0), V(0, h - 0.02, 0), V(w, h, 0)].map((q) => q.applyMatrix4(tilt)),
      0.009,
      '#ff9a34',
    );
  // The steps, round at both ends like a diner's.
  for (const [h, half, d] of [
    [0.95, 3.3, 0.5],
    [1.32, 2.7, 0.34],
  ] as const) {
    const s = new THREE.Shape();
    s.absarc(half, 0, d / 2, -Math.PI / 2, Math.PI / 2);
    s.absarc(-half, 0, d / 2, Math.PI / 2, (Math.PI * 3) / 2);
    const slab = new THREE.ExtrudeGeometry(s, {
      depth: 0.05,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
      curveSegments: 16,
    }).rotateX(-Math.PI / 2);
    k.add(slab, CHROME, place(0, h - 0.055, -6.95 - (h - 0.95) * 0.35));
    bottles(
      k,
      place(-half / 2 - 0.12, h, -6.95 - (h - 0.95) * 0.35),
      half - 0.35,
      0,
      51 + Math.round(h * 9),
      0.55,
    );
    bottles(
      k,
      place(half / 2 + 0.12, h, -6.95 - (h - 0.95) * 0.35),
      half - 0.35,
      0,
      87 + Math.round(h * 9),
      0.55,
    );
    glass.add(
      box(half * 2, 0.012, 0.012),
      lit('#ff7a24'),
      place(0, h - 0.075, -6.95 - (h - 0.95) * 0.35 + d / 2 - 0.02),
    );
  }
  k.add(box(6.6, 0.88, 0.4), { colour: '#4a1a10', metal: 0.2, rough: 0.3 }, place(0, 0.44, -6.95));
  for (let i = 0; i < 15; i++)
    k.add(box(0.03, 0.84, 0.02), CHROME, place(-3.2 + i * 0.457, 0.44, -6.74));
}

/** A corner of red leather, long sat through: two benches and a table with a ribbed chrome edge. */
function booth(k: Kit, soft: Kit) {
  const at = place(...(SPOTS.booth.slice(0, 3) as [number, number, number]));
  const [a, s] = [inAt(k, at), inAt(soft, at)];
  const wide = 1.5;
  for (const f of [-1, 1]) {
    const z = f * 0.86;
    a.add(box(wide, 0.36, 0.56), IRON, 0, 0.18, z);
    a.add(box(wide + 0.01, 0.05, 0.57), CHROME, 0, 0.1, z);
    a.add(
      box(wide, 0.78, 0.08),
      { colour: '#3a1008', metal: 0.1, rough: 0.35 },
      0,
      0.76,
      z + f * 0.27,
    );
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = -wide / 2 + ((i + 0.5) * wide) / n;
      s.add(
        new THREE.CapsuleGeometry(wide / n / 2 + 0.004, 0.5, 6, 14).scale(1, 1, 0.9),
        LOOKS.oxblood,
        x,
        0.79,
        z + f * 0.2,
      );
      s.add(
        new THREE.CapsuleGeometry(wide / n / 2 + 0.004, 0.36, 6, 14)
          .rotateX(Math.PI / 2)
          .scale(1, 0.8, 1),
        LOOKS.oxblood,
        x,
        0.4,
        z - f * 0.02,
      );
    }
    s.add(
      new THREE.CapsuleGeometry(0.075, wide - 0.12, 8, 18).rotateZ(Math.PI / 2),
      LOOKS.oxblood,
      0,
      1.14,
      z + f * 0.235,
    );
    a.add(box(wide, 0.012, 0.012), LOOKS.ivory, 0, 1.075, z + f * 0.165);
  }
  a.add(
    box(1.36, 0.045, 0.66),
    { colour: '#b7a27c', metal: 0, rough: 0.22, wood: -1 },
    0.05,
    0.735,
  );
  for (const y of [0.718, 0.735, 0.752]) a.add(box(1.375, 0.009, 0.675), CHROME, 0.05, y);
  a.add(tube(0.045, 0.045, 0.7, 18), CHROME, 0.1, 0.36);
  a.add(
    lathe(
      [
        [0.045, 0.1],
        [0.24, 0.03],
        [0.25, 0],
        [0, 0],
      ],
      30,
    ),
    CHROME,
    0.1,
    0,
  );
  tumbler(k, at, -0.42, 0.757, -0.1);
  bottles(k, at.clone().multiply(place(0.45, 0, 0.12)), 0.3, 0.757, 1207, 0.3);
}

/** Those who never came back: their pictures, and their helmets on nails. */
const LOST: Hung[] = (
  [
    [0, -1.35, 1.95, 0.92, 0.02],
    [6, 1.12, 1.98, 0.8, -0.03],
    [1, -0.32, 2.12, 0.56, -0.02],
    [11, -0.3, 1.58, 0.5, 0.04],
    [7, 0.38, 2.14, 0.42, 0.03],
    [10, 0.36, 1.68, 0.52, -0.03],
    [2, 2.02, 2.1, 0.5, 0.02],
    [14, 1.98, 1.64, 0.46, -0.02],
  ] as const
).map(([nr, x, y, wide, tilt], i) => ({
  // The sheet has other pictures than the jazz bars' own; only the number counts.
  of: ALL[nr],
  x,
  y,
  wide,
  tilt,
  wood: i % 3 ? LOOKS.lacquer : LOOKS.mahogany,
}));
function lost(k: Kit): THREE.BufferGeometry {
  const { x } = WALL;
  for (let i = 0; i < 8; i++)
    k.add(
      box(0.04, 0.222, 5.0 + 0.12 * Math.sin(i * 7)),
      i % 3 ? PLANK : { ...PLANK, colour: '#382112' },
      place(x + 0.03, 0.72 + i * 0.232, 3.2),
    );
  for (const z of [0.8, 3.2, 5.6]) k.add(box(0.07, 2.5, 0.09), RIB, place(x + 0.09, 1.25, z));
  const wall = place(x, 0, 3.2, -Math.PI / 2);
  const paints = ['#8a2412', '#c4ae86', '#a5772c', '#2f5a63', '#1d1814'];
  for (let i = 0; i < 5; i++) {
    const h = inAt(
      k,
      wall.clone().multiply(place(-1.95 + i * 0.98, 1.13, 0.17, 0.5 * Math.sin(i * 4))),
    );
    const paint: Stuff = { colour: paints[i], metal: 0.2, rough: 0.3 };
    h.add(
      new THREE.SphereGeometry(0.145, 30, 18, 0, TAU, 0, Math.PI * 0.56).scale(0.92, 1, 1.08),
      paint,
    );
    h.add(hoop(0.143, 0.009, 36).scale(0.92, 1, 1.08), CHROME, 0, -0.026);
    h.add(
      new THREE.TorusGeometry(0.146, 0.012, 6, 30, Math.PI).rotateY(Math.PI / 2).scale(1, 1, 1.08),
      i % 2 ? RED : LOOKS.ivory,
      0,
      0.002,
    );
    h.add(
      new THREE.TorusGeometry(0.147, 0.02, 8, 30, 2.6)
        .rotateX(Math.PI / 2)
        .rotateY(1.3 - Math.PI)
        .scale(0.95, 1, 1.1),
      LOOKS.lacquer,
      0,
      0.03,
    );
    for (const s of [-1, 1])
      h.add(
        tube(0.047, 0.047, 0.014, 22).rotateX(Math.PI / 2),
        { colour: '#c86a1c', metal: 0.4, rough: 0.08, glow: 0.12 },
        s * 0.055,
        0.035,
        0.148,
      );
  }
  return hang(k, wall, LOST);
}

/** The sign outside, by the hole: a boomerang on a mast, the planet, and an arrow to the way in. */
export const SIGN = [-7.4, 0, 8.9] as const;
function sign(k: Kit, glass: Kit) {
  const at = place(SIGN[0], 0, SIGN[2], -Math.PI / 2 + 0.55);
  const [a, g] = [inAt(k, at), inAt(glass, at)];
  a.add(tube(0.07, 0.1, 4.6, 18), IRON, -0.55, 2.3, -0.12);
  a.add(tube(0.05, 0.07, 4.2, 18), IRON, 0.35, 2.1, -0.12);
  const s = new THREE.Shape();
  s.moveTo(-1.35, 0.75);
  s.quadraticCurveTo(-0.1, 1.05, 1.15, 0.6);
  s.quadraticCurveTo(1.35, 0.45, 1.2, 0.2);
  s.quadraticCurveTo(0.85, -0.55, -0.1, -0.75);
  s.quadraticCurveTo(-1.2, -0.72, -1.45, 0.05);
  s.quadraticCurveTo(-1.6, 0.6, -1.35, 0.75);
  const board = (big: number, deep: number, stuff: Stuff, z: number) =>
    a.add(
      new THREE.ExtrudeGeometry(s, {
        depth: deep,
        bevelSize: 0.01,
        bevelThickness: 0.01,
        bevelSegments: 2,
        curveSegments: 24,
      }).scale(big, big, 1),
      stuff,
      0,
      3.6,
      z,
    );
  board(1.05, 0.16, CHROME, -0.04);
  board(1, 0.05, { ...RED, colour: '#4a120a' }, 0.12);
  const rim = s.getPoints(24).map((q) => V(q.x * 0.93, q.y * 0.91 + 3.6, 0.24));
  g.add(bend(rim, 0.014, 0.04, 8), lit('#ff9a34'));
  const tilt = new THREE.Matrix4().makeRotationZ(0.25).setPosition(-0.2, 3.68, 0.25);
  const oval = (rr: number, from: number, to: number, flat = 1) =>
    Array.from({ length: 40 }, (_, i) =>
      V(
        Math.cos(from + ((to - from) * i) / 39) * rr,
        Math.sin(from + ((to - from) * i) / 39) * rr * flat,
        0,
      ).applyMatrix4(tilt),
    );
  g.add(bend(oval(0.4, 0.3, Math.PI - 0.3), 0.017, 0.03, 8), lit('#ffb04a'));
  g.add(bend(oval(0.4, Math.PI + 0.55, TAU - 0.55), 0.017, 0.03, 8), lit('#ffb04a'));
  g.add(bend(oval(0.86, Math.PI - 1.04, TAU + 1.04, 0.27), 0.02, 0.03, 8), lit('#ff3b14'));
  // The arrow goes over the top and down to the hole.
  const way = [
    V(1.1, 2.75, 0.12),
    V(0.5, 2.5, 0.14),
    V(-0.5, 2.6, 0.14),
    V(-1.4, 2.35, 0.12),
    V(-1.9, 1.85, 0.1),
  ];
  a.add(
    bend(
      way.map((q) => q.clone().setZ(q.z - 0.1)),
      0.07,
      0.06,
      10,
    ),
    PAINT,
  );
  g.add(bend(way, 0.02, 0.05, 8), lit('#58c9a4'));
  for (const q of [V(-1.52, 1.95, 0.1), V(-1.98, 2.2, 0.1)])
    g.add(bend([q, V(-1.93, 1.78, 0.1)], 0.02, 0.05, 8), lit('#58c9a4'));
}

/** A chain from one place to another. */
export function chain(k: Kit, from: THREE.Vector3, to: THREE.Vector3, size = 0.034) {
  const way = to.clone().sub(from);
  const n = Math.round(way.length() / (size * 1.75));
  const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize());
  const link = new THREE.TorusGeometry(size * 0.62, size * 0.2, 6, 14).scale(1, 1.55, 1);
  for (let i = 0; i < n; i++)
    k.add(
      link,
      IRON,
      new THREE.Matrix4().compose(
        from.clone().addScaledVector(way, (i + 0.5) / n),
        turn
          .clone()
          .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), i % 2 ? Math.PI / 2 : 0)),
        V(1, 1, 1),
      ),
    );
}

export interface BikerBar extends Bar {
  /** Where the hanging bike goes, with the lamp under it. */
  lamp: THREE.Group;
}

export function bikerBar(
  photos: THREE.Texture | null,
  { fine = true, size = 1, lamps = 'all' }: CellarOpts = {},
): BikerBar {
  const few = lamps === 'few';
  const group = new THREE.Group();
  group.scale.setScalar(size);
  const clock = { value: 0 };
  const mats: THREE.MeshStandardMaterial[] = [];
  const worn = <M extends THREE.MeshStandardMaterial>(m: M) => {
    mats.push(m);
    return m;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shade = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = shade;
    group.add(o);
    return o;
  };
  const [k, glass, soft] = [new Kit(fine), new Kit(fine), new Kit(fine)];
  const steel = worn(plates());
  mesh(hull(), steel);
  mesh(leaves(), steel);
  mesh(bulkhead(HULL.from), steel);
  mesh(bulkhead(HULL.to), steel);
  mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), worn(deck())).castShadow = false;
  group.add(evening());

  bones(k, glass);
  wing(k, glass);
  stools(k, soft);
  back(k, glass);
  booth(k, soft);
  sign(k, glass);
  const spot4 = (s: readonly [number, number, number, number]) => place(...s);
  jukebox(k, glass, spot4(SPOTS.juke));
  poolTable(k, spot4(SPOTS.pool));
  pokerTable(k, soft, spot4(SPOTS.poker));
  const pictures = worn(new THREE.MeshStandardMaterial({ map: photos, roughness: 0.42 }));
  mesh(lost(k), pictures);
  // Four kegs to sit on round the cards.
  for (let i = 0; i < 4; i++) {
    const t = i * (TAU / 4) + 0.5;
    const at = place(
      SPOTS.poker[0] + Math.sin(t) * (POKER.seat + 0.02),
      0,
      SPOTS.poker[2] + Math.cos(t) * (POKER.seat + 0.02),
    );
    const b = inAt(k, at);
    b.add(
      lathe(
        [
          [0, 0.44],
          [0.2, 0.44],
          [0.215, 0.42],
          [0.235, 0.22],
          [0.215, 0.02],
          [0.2, 0],
          [0, 0],
        ],
        30,
      ),
      i % 2 ? { ...RED, colour: '#56170d' } : { colour: '#5d5236', metal: 0.4, rough: 0.5 },
    );
    for (const y of [0.13, 0.31]) b.add(hoop(0.232, 0.01, 30), IRON, 0, y);
  }
  // The card lamp: a jet's cone, hung low.
  const [px, , pz] = SPOTS.poker;
  const lampAt = place(px, CARD_LAMP, pz);
  const l = inAt(k, lampAt);
  l.add(
    lathe(
      [
        [0.4, 0],
        [0.37, 0.05],
        [0.2, 0.2],
        [0.13, 0.3],
        [0.12, 0.38],
        [0.03, 0.4],
        [0, 0.4],
      ],
      44,
    ),
    RED,
  );
  l.add(
    lathe(
      [
        [0.392, 0.004],
        [0.36, 0.045],
        [0.19, 0.19],
        [0.05, 0.25],
      ],
      44,
    ),
    { colour: '#e8c890', metal: 0, rough: 0.5, glow: 0.14, wood: -1 },
  );
  l.add(hoop(0.4, 0.01, 44), CHROME);
  l.add(ball(0.05, 18), { ...STUFF.bulb, glow: 3 }, 0, 0.09);
  k.add(tube(0.007, 0.007, 2.4, 6), IRON, place(px, 3.57, pz));

  mesh(k.done(), worn(skin(null, fine)));
  mesh(soft.done(), worn(leather()));
  mesh(glass.done(), neonSkin(), false);

  // A bigger room needs more light for the same look: as much as it thins out on its way.
  const spot = (
    c: string,
    power: number,
    from: THREE.Vector3,
    to: THREE.Vector3,
    angle: number,
    soft1: number,
    shade: number,
  ) => {
    const s = new THREE.SpotLight(c, power * size ** 1.6, 0, angle, soft1, 1.6);
    s.position.copy(from);
    s.target.position.copy(to);
    if (shade && !few) {
      s.castShadow = true;
      s.shadow.mapSize.set(shade, shade);
      s.shadow.bias = -0.0006;
      s.shadow.normalBias = 0.02 * size;
      s.shadow.radius = 4;
      s.shadow.camera.near = 0.15 * size;
    }
    group.add(s, s.target);
  };
  const point = (c: string, power: number, x: number, y: number, z: number, reach: number) => {
    const p = new THREE.PointLight(c, power * size ** 1.7, reach * size, 1.7);
    p.position.set(x, y, z);
    group.add(p);
    return p;
  };
  // The sun, low, through the hole and right across the floor. Without shadows it would be everywhere,
  // so there it is a lamp of the hole's own width.
  if (few) spot('#ff9a4e', 900, V(-13, 5.2, 8.6), V(-0.6, 0.2, 3.4), 0.16, 0.35, 0);
  else {
    const sun = new THREE.DirectionalLight('#ff9a4e', 5);
    sun.position.set(-26, 8.6, 15);
    sun.target.position.set(0, 0.2, 2.4);
    sun.castShadow = true;
    const map = lamps === 'all' ? 4096 : 2048;
    sun.shadow.mapSize.set(map, map);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03 * size;
    const wide = 10 * size;
    Object.assign(sun.shadow.camera, {
      left: -wide,
      right: wide,
      top: wide,
      bottom: -wide,
      near: 2 * size,
      far: 60 * size,
    });
    group.add(sun, sun.target);
  }
  const { x: lx, y: ly, z: lz } = LAMP;
  spot('#ffe0b8', 62, V(lx, ly - 0.05, lz), V(lx, 0, lz), 1.05, 0.8, 2048);
  spot('#ffe2bc', 46, V(px, 2.03, pz), V(px, 0, pz), 1.1, 0.7, lamps === 'all' ? 2048 : 1024);
  const cone = beam(0.34, 1.25, 1.75, '#ffb878', 0.12, clock);
  cone.position.set(px, CARD_LAMP, pz);
  group.add(cone);
  point('#ff5a1c', 11, 0, SATURN.y, SATURN.z + 1.1, 8);
  const [jx, , jz, jt] = SPOTS.juke;
  const front = V(0, 0.95, 0.95).applyMatrix4(place(jx, 0, jz, jt));
  const juke = point('#ff8c3c', 9, front.x, front.y, front.z, 6.5);
  const steady = juke.intensity;
  if (few) point('#ffd2a0', 22, 1.2, 3.1, -3.6, 8);
  else {
    point('#ffd6a4', 11, 0.6, 2.2, -6.1, 5);
    point('#ffd6a8', 9, 3.9, 2.3, -1.9, 5);
    // On the bike that hangs, the two at the bar, and the one who rides in.
    point('#ffdcb4', 8, lx + 0.9, ly + 0.5, lz + 1.9, 4);
    point('#ffd2a0', 14, 1.2, 3.1, -3.3, 6);
    point('#ffb070', 6, -2.9, 2.3, 4.4, 4);
    spot('#ffd8a8', 20, V(2.3, 3.7, 3.4), V(4.42, 1.7, 3.2), 0.95, 0.8, lamps === 'all' ? 1024 : 0);
  }
  group.add(new THREE.HemisphereLight('#a98a70', '#4a3224', few ? 1.15 : 0.75));
  group.add(
    haze(
      [
        { at: [0, 2.6, -5.6], wide: 8, high: 2.6, k: 0.12 },
        { at: [-2.6, 1.6, 3.4], wide: 6, high: 3, k: 0.16 },
        { at: [-0.5, 2.3, 0.8], wide: 6, high: 1.8, k: 0.08 },
        { at: [3, 2.2, 2.6], wide: 4, high: 1.6, k: 0.08 },
        { at: [-3.8, 1.8, -2.2], wide: 4, high: 2.6, k: 0.1 },
      ],
      '#ff9a60',
      clock,
      size,
    ),
  );
  const lamp = new THREE.Group();
  lamp.position.set(LAMP.x, LAMP.y, LAMP.z);
  group.add(lamp);
  return {
    group,
    lamp,
    dress(env) {
      for (const m of mats) {
        m.envMap = env;
        m.envMapIntensity = 0.75;
        m.needsUpdate = true;
      }
    },
    update(t) {
      clock.value = t;
      juke.intensity = steady * (1 + 0.13 * Math.sin(t * 5.1) * Math.sin(t * 2.3));
    },
  };
}
