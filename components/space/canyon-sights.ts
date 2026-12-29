/**
 * The sights along the canyon, drawn (docs/specs/drive-canyon-race.md, "Sights along the way"): scaffolds
 * and a windmill on the red pillars, the headframe in its dune, the old rocket at the end of the street,
 * the cracked double dome and the camp in the wreck. Asked 2026-12-28, with ten pictures; the mood and
 * the shapes are theirs, the things are our own. Where they are: lib/art/space-canyon-sights.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { besideCanyon, canyonEdge, canyonProfile, type Spot3 } from '@/lib/art/space-canyon-land';
import {
  DOUBLE_DOME,
  HEADFRAME,
  MILL,
  ROCKET,
  SCAFFOLDS,
  WRECK_CAMP,
} from '@/lib/art/space-canyon-sights';
import { CampForge, GOODS, settleCamp, shop, tent } from './canyon-camp';
import { beside, RUST, rail, stairs, V } from './canyon-mine';
import { type Forge, halos } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';
import { barrel, crate, fireBowl } from './town-kit';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const LYING = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);

/** A place over the desert floor. */
const spot = (s: number, off: number, up: number) => {
  const [x, z] = besideCanyon(s, off);
  return V(x, canyonProfile(s, 0) + up, z);
};
const outOf = (p: { s: number; side: number; out: number }) => p.side * (canyonEdge(p.s) + p.out);

/* ── The red pillars ───────────────────────────────────────── */

/** Crooked decks of planks round a pillar, one over another, on poles that lean every way. */
function scaffold(f: CampForge, i: number) {
  const p = SCAFFOLDS[i];
  const c = chance(60 + i);
  const floors = Math.max(2, Math.round((p.high - p.low - 4) / 10));
  beside(
    f,
    p.s,
    p.off,
    0,
    0,
    () => {
      const w = p.r + 3.4;
      let last: THREE.Vector3[] | null = null;
      for (let j = 0; j <= floors; j++) {
        const y = p.low + ((p.high - p.low - 3) * j) / floors;
        const k = w * (1 - 0.32 * (j / floors));
        const jog = [0, 1, 2, 3].map(() => 0.8 + 0.5 * c());
        const at = [
          V(-k * jog[0], y + c() * 1.4, -k),
          V(k * jog[1], y - c(), -k * jog[2]),
          V(k, y + c() * 1.2, k * jog[3]),
          V(-k, y - c() * 0.8, k),
        ];
        at.forEach((a, q) => {
          const b = at[(q + 1) % 4];
          f.bar(a, b, 0.5, 'burnt');
          if (last) {
            f.bar(last[q], a, 0.46, 'copper');
            if (c() < 0.75) f.bar(last[q], b, 0.24, 'burnt');
          } else {
            // The lowest is held up by struts out of the stone.
            f.bar(a, V(a.x * 0.35, y - 9, a.z * 0.35), 0.5, 'burnt');
            f.cable(a.toArray(), b.toArray(), 3 + 3 * c(), 0.1);
          }
          // Planks on some of its sides, some missing, some hanging.
          if ((q + j + i) % 4 === 3) return;
          const n = Math.round(a.distanceTo(b) / 1.3);
          for (let m = 0; m < n; m++) {
            if (c() < 0.18) continue;
            const o = a.clone().lerp(b, (m + 0.5) / n);
            const into = 1.8 / Math.hypot(o.x, o.z);
            f.at(o.x * (1 - into), o.y + 0.4, o.z * (1 - into), Math.atan2(o.x, o.z), () =>
              f.box([1.05, 0.2, 4.4 + c()], [0, 0, 0], m % 3 ? 'burnt' : 'copper', { plate: 1.4 }),
            );
          }
          if (c() < 0.6)
            f.bar(a.clone().add(V(0, 2.2, 0)), b.clone().add(V(0, 2.4, 0)), 0.16, 'iron');
        });
        // A hut of tin on one deck, with a lit window.
        if (j === 1 + (i % 2)) {
          const [x, z] = [-k * 0.98, 0];
          f.at(x, y + 0.6, z, 0.12, () => {
            f.dyed('#7d3f2a', () => f.box([4.4, 4.6, 6], [0, 0, 0], 'copper', { plate: 1.2 }));
            f.box([6, 0.3, 7.4], [-0.3, 4.6, 0], 'burnt', { plate: 1.6 });
            f.box([0.2, 1.4, 1.4], [-2.25, 1.8, 0.8], 'window');
            f.lamp(-3.4, 2.6, 0.8, 18, 1.5, 6);
          });
        }
        if (c() < 0.7) {
          const o = at[Math.floor(c() * 4)];
          f.shaft([0.4, 0.3, 0.7], [o.x, o.y - 1.6, o.z], 'neon', { seg: 7 });
          f.lamp(o.x, o.y - 1.4, o.z, 18, 1.1, 6, j % 2 ? 1.9 : 0);
        }
        last = at;
      }
      // Bare poles standing up past its top.
      for (const q of last ?? [])
        f.bar(q, q.clone().add(V((c() - 0.5) * 3, 5 + 7 * c(), (c() - 0.5) * 3)), 0.3, 'burnt');
      // A rope with a basket, and a long torn cloth.
      const y = p.low + 6;
      f.cable([w, y, 0], [w, p.low - 7, 0], 0, 0.1);
      f.box([1.6, 1.4, 1.6], [w, p.low - 8.4, 0], 'copper');
      f.sail(
        [
          V(-w, p.high - 12, -2),
          V(-w, p.high - 12, 2),
          V(-w - 1, p.low + 4, 2.4),
          V(-w - 1.4, p.low + 6, -1),
        ],
        0.6,
        i % 2 ? 'madder' : 'umber',
        { fine: 0.8, torn: 0.5 },
      );
    },
    true,
  );
}

/** Steep crooked bridges from pillar to pillar. */
function catwalks(f: CampForge) {
  const c = chance(71);
  for (const [i, j, u, v] of [
    [0, 1, 0.55, 0.95],
    [1, 2, 0.6, 0.3],
  ]) {
    const [p, q] = [SCAFFOLDS[i], SCAFFOLDS[j]];
    const at = (o: typeof p, k: number) => spot(o.s, o.off, o.low + (o.high - o.low) * k);
    const [a, b] = [at(p, u), at(q, v)];
    f.truss(a, b, 2.6, 0.42, 'burnt');
    const n = Math.round(a.distanceTo(b) / 1.8);
    const way = b.clone().sub(a);
    const lie = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        -Math.atan2(way.y, Math.hypot(way.x, way.z)),
        Math.atan2(way.x, way.z),
        0,
        'YXZ',
      ),
    );
    for (let k = 1; k < n; k++) {
      if (c() < 0.15) continue;
      const o = a.clone().lerp(b, k / n);
      f.at(o.x, o.y + 1.6, o.z, lie, () =>
        f.box([3.4 + c(), 0.22, 1.2], [0, 0, 0], k % 3 ? 'burnt' : 'copper', { plate: 1.4 }),
      );
    }
    f.cable([a.x, a.y - 1, a.z], [b.x, b.y - 2, b.z], 8, 0.14);
  }
}

/** The windmill's wheel: crooked blades of cloth and tin round a hub. It turns about its own z. */
function wheel(f: CampForge) {
  const r = MILL.r;
  f.at(0, 0, 0, LYING, () => {
    f.shaft([1.2, 0.9, 2.4], [0, -1.2, 0], 'iron', { seg: 12 });
    f.hoop(r * 0.55, 0.14, 0, 'iron', 0, TAU, 30);
    f.round(9, (i) => {
      const long = r * [1, 0.94, 1, 0.55, 0.97, 1, 0.88, 1, 0.7][i];
      f.bar(V(0.8, 0, 0), V(long, 0, 0), 0.24, 'burnt');
      if (i === 3) return;
      f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.4), () =>
        f.box([long * 0.55, 0.16, 2.1], [long * 0.7, 0, 1], i % 3 ? 'copper' : 'sand', {
          plate: 1.6,
        }),
      );
    });
  });
}

/* ── The headframe ─────────────────────────────────────────── */

/** The dune it stands in, blown up against its back legs. */
function dune(r: number, high: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(r * 2, r * 2, 28, 28).rotateX(-HALF);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // Round, not square.
    const far = Math.max(1, Math.hypot(p.getX(i), p.getZ(i)) / r);
    p.setX(i, p.getX(i) / far).setZ(i, p.getZ(i) / far);
    const [x, z] = [p.getX(i) / r, p.getZ(i) / r];
    const d = Math.min(1, Math.hypot(x * 1.1, z * 0.8));
    // Long on the side the wind comes from, steep behind its crest.
    const crest = 0.5 + 0.5 * Math.tanh((x + 0.25 + 0.12 * Math.sin(z * 5)) * 5);
    const k = (1 - d * d) ** 2;
    p.setY(i, high * k * (0.45 + 0.55 * crest) - 7 * d * d - 0.2);
    g.attributes.uv.setXY(i, 0.5, 0.5);
  }
  g.computeVertexNormals();
  return g;
}

function headframe(f: CampForge) {
  const h = HEADFRAME.high;
  f.dyed('#b17a4a', () => f.at(3, -1, -15, 1.2, () => f.add(dune(36, 21), 'sand')));
  // Four splayed legs with crosses, and a tall raking pair behind.
  const leg = (x: number, z: number, y: number) =>
    V(x * (1 - (0.45 * y) / h), y, z * (1 - (0.45 * y) / h));
  const feet = [
    [-9, -9],
    [9, -9],
    [9, 9],
    [-9, 9],
  ];
  feet.forEach(([x, z], i) => {
    const [x1, z1] = feet[(i + 1) % 4];
    f.bar(leg(x, z, -8), leg(x, z, h), 1.1, 'copper');
    for (let j = 0; j < 4; j++) {
      const [y0, y1] = [(j * h) / 4, ((j + 1) * h) / 4];
      f.bar(leg(x, z, y0), leg(x1, z1, y1), 0.42, 'burnt');
      f.bar(leg(x1, z1, y0), leg(x, z, y1), 0.42, 'burnt');
      f.bar(leg(x, z, y1), leg(x1, z1, y1), 0.6, 'iron');
    }
  });
  for (const z of [-6, 6]) f.truss(V(30, 2, z * 1.4), V(4, h * 0.93, z * 0.6), 2.2, 0.5, 'copper');
  // The great house of plates halfway up, painted once, with a lit window and a chute.
  f.at(-1, h * 0.4, 0, 0, () => {
    f.dyed('#a85a34', () => {
      f.box([16, 12, 19], [0, 0, 0], 'copper', { plate: 3 });
      f.box([12, 5, 15], [1, 12, 0], 'copper', { plate: 3, taper: 0.8 });
    });
    f.dyed('#c9a06a', () => f.box([0.3, 3, 19.2], [-8.05, 6.6, 0], 'sand', { plate: 3 }));
    f.box([18.4, 0.7, 21], [0, -0.4, 0], 'iron', { plate: 3 });
    for (const z of [-6, -2.6, 0.8])
      f.box([0.3, 2, 2.2], [-8.1, 2.6, z], z < 0 ? 'window' : 'iron');
    rail(f, -9, 0.3, -10, 10);
    f.lamp(-10, 4, -4, 26, 1.8, 8);
    f.at(-9, 1, 6, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.75), () =>
      f.box([13, 1.6, 3.6], [-5, 0, 0], 'burnt', { plate: 2 }),
    );
  });
  // Two winding wheels at its head, one over the other, and their ropes down into the shaft.
  for (const [y, z, r] of [
    [h + 2, -2.4, 5.2],
    [h - 3, 2.6, 4.4],
  ])
    f.at(0, y, z, LYING, () => {
      f.hoop(r, 0.42, 0, 'iron', 0, TAU, 36);
      f.hoop(r * 0.9, 0.2, 0, 'burnt', 0, TAU, 36);
      f.round(8, () => f.bar(V(0.4, 0, 0), V(r, 0, 0), 0.22, 'copper'));
      f.shaft([0.7, 0.7, 2.4], [0, -1.2, 0], 'iron', { seg: 10 });
    });
  f.box([14, 0.8, 12], [0, h - 7.6, 0], 'burnt', { plate: 2 });
  f.cable([-5, h + 2, -2.4], [-5, 0, -2.4], 0, 0.16);
  f.cable([5.2, h + 2, -2.4], [34, 3, -2.4], 3, 0.16);
  f.shaft([0.6, 0.5, 1], [0, h + 9, 0], 'neon', { seg: 8 });
  f.bar(V(0, h, 0), V(0, h + 9, 0), 0.24, 'iron');
  f.lamp(0, h + 9.4, 0, 20, 1.2, 9, 2.2);
}

/** Rails out of the headframe down toward the way, bent, their sleepers half in the sand, and a cart. */
function rails(f: CampForge) {
  const { s, side } = HEADFRAME;
  const from = canyonEdge(s) + HEADFRAME.out;
  for (const [bend, k0] of [
    [26, 0],
    [-20, 3],
  ]) {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const u = i / 8;
      const at = s + k0 + bend * u * u;
      const off = side * (from - 6 - 26 * u);
      const [x, z] = besideCanyon(at, off);
      return V(x, canyonProfile(at, off) + 0.6 - (i === 8 ? 1.4 : 0), z);
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    const across = (u: number) => {
      const t = curve.getTangentAt(u);
      return V(t.z, 0, -t.x).normalize();
    };
    for (const k of [-1.1, 1.1])
      f.pipe(
        Array.from({ length: 12 }, (_, i): Spot3 => {
          const u = i / 11;
          const p = curve.getPointAt(u).addScaledVector(across(u), k);
          return [p.x, p.y + 0.15, p.z];
        }),
        0.17,
        'iron',
        5,
      );
    const n = Math.round(curve.getLength() / 1.7);
    for (let i = 1; i < n; i++) {
      const p = curve.getPointAt(i / n);
      const a = across(i / n);
      f.at(p.x, p.y - 0.2, p.z, Math.atan2(-a.z, a.x) + 0.05 * Math.sin(i * 7), () =>
        f.box([3.8, 0.34, 0.6], [0, 0, 0], 'burnt'),
      );
    }
    if (k0) continue;
    const p = curve.getPointAt(0.55);
    const t = curve.getTangentAt(0.55);
    f.at(p.x, p.y + 0.3, p.z, Math.atan2(t.x, t.z), () => {
      f.dyed('#8a4a2c', () =>
        f.box([3, 2.3, 4.4], [0, 0.9, 0], 'copper', { taper: 1.18, plate: 1.4 }),
      );
      for (const x of [-1.2, 1.2])
        for (const z of [-1.3, 1.3])
          f.at(x, 0.5, z, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF), () =>
            f.shaft([0.55, 0.55, 0.3], [0, 0, 0], 'iron', { seg: 12 }),
          );
      f.dyed('#6b4630', () => f.add(dune(1.6, 1.2).translate(0, 3, 0), 'sand'));
    });
  }
}

/* ── The rocket ────────────────────────────────────────────── */

function rocket(f: CampForge) {
  const { r, high: h } = ROCKET;
  // Settled a hand's width out of true.
  f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0.4).normalize(), 0.045), () => {
    f.dyed('#b9a582', () =>
      f.turned(
        [
          [r * 0.7, 3],
          [r * 0.98, 10],
          [r * 1.08, h * 0.34],
          [r, h * 0.6],
          [r * 0.78, h * 0.78],
          [r * 0.42, h * 0.92],
          [0.01, h],
        ],
        [0, 0, 0],
        'sand',
        { seg: 36, plate: 3.4 },
      ),
    );
    // Two faded bands of red, rust under each joint.
    for (const [y, w, t] of [
      [h * 0.62, 0.99, 5],
      [h * 0.16, 1.045, 3],
    ])
      f.dyed('#93402c', () =>
        f.turned(
          [
            [r * w * 1.012, y],
            [r * w * (y > h / 2 ? 0.95 : 1.025), y + t],
          ],
          [0, 0, 0],
          'copper',
          { seg: 36, plate: 3.4 },
        ),
      );
    for (const u of [0.12, 0.34, 0.5, 0.6])
      f.hoop(
        r * (u < 0.3 ? 1.03 : u < 0.4 ? 1.09 : 1.035 - (u - 0.4) * 0.1),
        0.24,
        h * u,
        'burnt',
        0,
        TAU,
        36,
      );
    // Fins like long feet.
    f.round(
      4,
      () => {
        f.dyed('#93402c', () => {
          f.at(r * 0.9, 0, 0, 0, () => {
            f.box([1.2, 25, 1], [0.4, 4, 0], 'copper', { plate: 2.4 });
            f.bar(V(0, 27, 0), V(5.6, 9, 0), 1.3, 'copper', 4);
            f.bar(V(5.6, 9, 0), V(6.6, -7, 0), 1.5, 'copper', 4);
            f.bar(V(0.6, 10, 0), V(5.8, 6, 0), 1.1, 'copper', 4);
          });
        });
        f.box([0.3, 1.2, 1.2], [r * 1.05, h * 0.44, 0], 'window');
        f.hoop(0.01, 0.01, 0, 'iron');
      },
      0.5,
    );
    f.turned(
      [
        [r * 0.34, 4],
        [r * 0.62, -1.5],
        [r * 0.66, -1.5],
        [r * 0.4, 4],
      ],
      [0, 0, 0],
      'iron',
      { seg: 24 },
    );
  });
  // Somebody lives in it: a ladder tower, decks round it, washing, lamps.
  f.at(-r - 5.5, 0, 0, 0, () => {
    for (const [x, z] of [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ])
      f.bar(V(x, -8, z), V(x, h * 0.5, z), 0.34, 'iron');
    for (let y = 2, i = 0; y < h * 0.5; y += 5, i++) {
      f.bar(V(-2, y, -2), V(-2, y + 5, 2), 0.2, 'burnt');
      f.bar(V(2, y, 2), V(2, y + 5, -2), 0.2, 'burnt');
      f.box([4.4, 0.26, 4.4], [0, y, 0], 'burnt', { plate: 1.4 });
      if (i % 2) {
        f.shaft([0.3, 0.24, 0.6], [-2.3, y + 2, 0], 'neon', { seg: 7 });
        f.lamp(-3, y + 2.3, 0, 17, 1.1, 5);
      }
    }
  });
  for (const u of [0.28, 0.47]) {
    f.shaft([r + 3.4, r + 3.2, 0.5], [0, h * u, 0], 'burnt', { seg: 26, plate: 1.6 });
    f.hoop(r + 3.2, 0.1, h * u + 2.4, 'iron', 0, TAU, 28);
    f.round(12, () => f.bar(V(r + 3.2, h * u, 0), V(r + 3.2, h * u + 2.4, 0), 0.13, 'iron'));
  }
  // The end of the street under it: two shops with long sloping awnings, and cables away to the roofs.
  f.at(-13, 0, -13, 0.15, () => shop(f, 10, 'БОЛТЫ', 'madder', 27));
  f.at(-14, 0, 12, -0.1, () => shop(f, 9, 'ПРОВОДА', 'linen', 28));
  f.cable([0, h * 0.47, 0], [-6, 20, -46], 7, 0.16);
  f.cable([0, h * 0.28, -4], [-8, 15, -40], 5, 0.12);
}

/* ── The double dome ───────────────────────────────────────── */

function doubleDome(f: CampForge) {
  const { r } = DOUBLE_DOME;
  f.dyed('#b98655', () => f.at(3, 0, 0, 0.8, () => f.add(dune(r * 1.75, 8), 'sand')));
  f.at(0, 4.4, 0, 0, () => {
    const c = chance(8);
    const plaster = '#b4936a';
    // The lower house with its arches, a terrace round it, and the lower dome.
    f.dyed(plaster, () => {
      f.turned(
        [
          [r * 0.98, -9],
          [r * 0.94, 0],
          [r * 0.9, 9],
          [r * 0.97, 9.4],
          [r * 0.97, 10.4],
          [r * 0.86, 10.6],
        ],
        [0, 0, 0],
        'sand',
        { seg: 44, plate: 4 },
      );
      f.turned(
        Array.from({ length: 9 }, (_, i): [number, number] => {
          const a = (i / 8) * HALF;
          return [Math.max(0.01, Math.cos(a) * r * 0.76), 10.4 + Math.sin(a) * r * 0.62];
        }),
        [0, 0, 0],
        'sand',
        // A piece of it has fallen in.
        { seg: 40, plate: 3, from: 2.4, arc: TAU - 0.75 },
      );
    });
    f.shaft([r * 0.62, r * 0.7, 9], [0, 10.4, 0], 'deep', { seg: 26 });
    for (let i = 0; i < 9; i++) {
      const a = 2.4 - 0.75 * (i / 8);
      const h = 2 + 5 * c();
      f.bar(
        V(Math.cos(a) * r * 0.75, 10, -Math.sin(a) * r * 0.75),
        V(Math.cos(a) * r * 0.66, 10 + h, -Math.sin(a) * r * 0.66),
        0.3,
        'iron',
      );
    }
    // The little dome on top, cracked, a band of windows under it.
    const top = 10.4 + r * 0.55;
    f.shaft([r * 0.36, r * 0.38, 3.4], [0, top, 0], 'burnt', { seg: 30 });
    f.round(10, (i) => f.box([0.3, 1.5, 1.3], [r * 0.37, top + 1, 0], i % 3 ? 'window' : 'iron'));
    f.dyed('#a9835a', () =>
      f.turned(
        Array.from({ length: 8 }, (_, i): [number, number] => {
          const a = (i / 7) * HALF;
          return [Math.max(0.01, Math.cos(a) * r * 0.4), top + 3.4 + Math.sin(a) * r * 0.36];
        }),
        [0, 0, 0],
        'sand',
        { seg: 34, plate: 2.4 },
      ),
    );
    f.hoop(r * 0.41, 0.3, top + 3.4, 'burnt', 0, TAU, 34);
    f.bar(V(0, top + r * 0.38, 0), V(0.4, top + r * 0.38 + 9, 0), 0.18, 'iron');
    // Cracks run down them, dark and forked.
    for (const a0 of [2.9, 3.7, 4.4]) {
      let [a, u] = [a0, 1.25];
      while (u > 0.1) {
        const [b, v] = [a + 0.16 * (c() - 0.5), u - 0.12 - 0.14 * c()];
        const at = (q: number, w: number) =>
          V(
            Math.cos(w) * Math.cos(q) * r * 0.765,
            10.4 + Math.sin(w) * r * 0.625,
            -Math.cos(w) * Math.sin(q) * r * 0.765,
          );
        f.bar(at(a, u), at(b, Math.max(0, v)), 0.2 + 0.12 * u, 'iron', 4);
        [a, u] = [b, v];
      }
    }
    // Arched doors all round, dark or lit, and a gallery of posts with a torn roof before them.
    f.round(11, (i) => {
      f.box([1.2, 5, 3.1], [r * 0.9, 0, 0], i % 3 === 0 ? 'window' : 'iron');
      f.at(r * 0.945, 5, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF), () => {
        f.shaft([1.55, 1.55, 1], [0, -0.5, 0], i % 3 === 0 ? 'window' : 'iron', { seg: 18 });
        f.hoop(1.8, 0.26, -0.45, 'sand', 0, TAU, 20);
      });
      if (i % 4 === 2) return;
      f.bar(V(r * 1.24, -8, 0), V(r * 1.22, 6.4, 0), 0.4, 'burnt');
      f.bar(V(r * 1.23, 6.3, 0), V(r * 0.94, 8, 0), 0.3, 'burnt');
      f.box([0.3, 0.3, r * 0.72], [r * 1.22, 6.3, 0], 'burnt');
    });
    f.shaft([r * 1.3, r * 1.34, 0.7], [0, -0.6, 0], 'burnt', { seg: 40, plate: 2 });
    for (const a of [2.6, 3.14, 3.7])
      f.lamp(Math.cos(a) * r * 1.15, 5, -Math.sin(a) * r * 1.15, 22, 1.7, 6);
    for (const [a, dye] of [
      [2.75, 'madder'],
      [3.5, 'beige'],
    ] as const) {
      const at = (da: number, q: number, y: number) =>
        V(Math.cos(a + da) * r * q, y, -Math.sin(a + da) * r * q);
      f.sail(
        [at(-0.24, 0.96, 8), at(0.24, 0.96, 8), at(0.2, 1.34, 5.6), at(-0.24, 1.34, 5.9)],
        0.7,
        dye,
        {
          fine: 0.7,
          torn: 0.4,
        },
      );
    }
    // The long steps of planks down its dune, and what stands by them.
    stairs(f, -r * 1.28, -0.2, 0, 6.4, -13);
    barrel(f, -r * 1.1, 6, 0);
    crate(f, -r * 1.12, -6.4, 1.8, 0.4, 0);
  });
}

/* ── The camp in the wreck ─────────────────────────────────── */

function camp(f: CampForge) {
  const { r, long } = WRECK_CAMP;
  const c = chance(91);
  // Half a hull on its side, open to the way, green gone to rust, ribs bare where the plates went.
  for (let k = 0; k < 6; k++) {
    const [z0, z1] = [-long / 2 + (k * long) / 6, -long / 2 + ((k + 1) * long) / 6];
    f.dyed(['#6d7256', '#7d4632', '#646a52', '#84503a', '#6d7256', '#7a4a34'][k], () =>
      f.at(4, 3, 0, LYING, () =>
        f.turned(
          [
            [r - 0.6, z0 + 0.06],
            [r - 0.6, z1 - 0.06],
            [r, z1 - 0.06],
            [r, z1 - 0.06],
            [r, z0 + 0.06],
          ],
          [0, 0, 0],
          'copper',
          // Open toward -x: over its back and under its floor.
          { seg: 30, plate: 3, from: 0.3 + 0.3 * c(), arc: Math.PI * (0.98 + 0.1 * c()) },
        ),
      ),
    );
    f.at(4, 3, z0, LYING, () => {
      f.hoop(r - 0.5, 0.5, 0, 'burnt', -0.9, HALF + 1.6, 34);
      f.hoop(r - 1.3, 0.18, 0, 'iron', -0.9, HALF + 1.6, 34);
    });
  }
  // A floor of its own plates, warm light far in.
  f.box([15, 0.5, long * 0.92], [4, 0, 0], 'burnt', { plate: 2.4 });
  f.box([0.3, 4.4, long * 0.6], [r * 0.86 + 2, 3, 0], 'deep');
  for (const z of [-14, -5, 4, 13]) {
    f.box([2.6, 3.4, 5.4], [11, 0.4, z], z % 2 ? 'copper' : 'burnt', { plate: 1.6 });
    f.box([0.2, 1.2, 1.2], [9.6, 1.6, z + 0.8], 'window');
    f.shaft([0.3, 0.24, 0.6], [5, 9.5, z + 3], 'neon', { seg: 7 });
    f.cable([5, 14, z + 3], [5, 10, z + 3], 0, 0.07);
    f.lamp(5, 9, z + 3, 24, 2, 5);
  }
  // Its roof goes on in cloth, three-cornered, out to leaning poles.
  const dyes = ['beige', 'madder', 'linen', 'umber'] as const;
  for (let i = 0; i < 4; i++) {
    const [z0, z1] = [-long / 2 + 2 + i * 10.5, -long / 2 + 13 + i * 10.5];
    const tip = V(-12 - 2.6 * c(), 6 + 2 * c(), (z0 + z1) / 2 + 3 * (c() - 0.5));
    f.sail([V(-1, 15.4, z0), V(-1, 15.4, z1), tip], 1.2, dyes[i], { fine: 0.8, torn: 0.25 });
    f.bar(tip.clone().setY(-3), tip.clone().add(V(-0.4, 0.8, 0)), 0.26, 'burnt');
    f.bar(tip, tip.clone().add(V(-5, -7.4, 0)), 0.07, 'sand', 3);
  }
  // Fires in bowls before it, seats round them, a pot over one.
  for (const [x, z, k] of [
    [-10, -9, 1],
    [-12, 8, 0.85],
    [-4, 19, 0.7],
  ]) {
    fireBowl(f, x, z, 0, z * 0.3, { r: 1.7 * k });
    f.lamp(x, 3.4, z, 34 * k, 3 * k, 0);
    for (let i = 0; i < 4; i++) {
      const a = 0.5 + i * 1.5;
      f.at(x + Math.cos(a) * 5, 0, z + Math.sin(a) * 5, -a, () =>
        i % 2
          ? f.box([1.1, 0.9, 2.6], [0, 0, 0], 'burnt')
          : f.dyed(GOODS[i], () => f.shaft([0.9, 0.8, 1], [0, 0, 0], 'copper', { seg: 12 })),
      );
    }
  }
  // The flag on what was its mast.
  f.bar(V(3, 14, -long / 2 + 3), V(1.4, 36, -long / 2), 0.4, 'iron');
  f.sail(
    [
      V(1.5, 35, -long / 2),
      V(1.8, 28.4, -long / 2 + 0.6),
      V(1, 29.6, -long / 2 - 11),
      V(1, 34, -long / 2 - 10),
    ],
    0.4,
    'madder',
    { fine: 0.6, loose: 1.6, torn: 0.35 },
  );
  for (const [z, side] of [
    [-long / 2 - 9, 1],
    [long / 2 + 9, 2],
  ])
    f.at(-3, 0, z, 0.2, () => tent(f, 4.4, 6.4, 40 + side));
  for (let i = 0; i < 7; i++) barrel(f, -1 + 2 * c(), -18 + i * 6.2, 0.3);
  crate(f, -6, -16, 1.8, 0.7, 0);
  crate(f, -6.4, 14, 1.5, 0.2, 0);
}

export interface SightsView {
  group: THREE.Group;
  update(gale: number, dt: number): void;
}

export function sightsView(): SightsView {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const lot = (name: string, build: (f: CampForge) => void) =>
    later(() => {
      const f = new CampForge(RUST);
      build(f);
      spills.push(...settleCamp(group, f, name));
    });
  SCAFFOLDS.forEach((_, i) => {
    lot('scaffold', (f) => scaffold(f, i));
  });
  lot('catwalks', catwalks);
  lot('headframe', (f) => beside(f, HEADFRAME.s, outOf(HEADFRAME), 0, 0, () => headframe(f)));
  lot('rails', rails);
  lot('rocket', (f) => beside(f, ROCKET.s, outOf(ROCKET), 0, 0, () => rocket(f)));
  lot('double dome', (f) =>
    beside(f, DOUBLE_DOME.s, outOf(DOUBLE_DOME), 0, 0, () => doubleDome(f)),
  );
  lot('wreck camp', (f) => beside(f, WRECK_CAMP.s, outOf(WRECK_CAMP), 0.6, 0, () => camp(f)));
  // The windmill on the tallest pillar: its mast stands, its wheel turns.
  const turning = new THREE.Group();
  later(() => {
    const p = SCAFFOLDS[MILL.on];
    const at = spot(p.s, p.off, p.high);
    const mast = new CampForge(RUST);
    mast.at(at.x, at.y, at.z, 0, () => {
      for (const [x, z] of [
        [-3, -3],
        [3, -3],
        [3, 3],
        [-3, 3],
      ])
        mast.bar(V(x, -6, z), V(x * 0.2, 13, z * 0.2), 0.4, 'burnt');
      mast.bar(V(-2, 4, -2), V(2, 9, 2), 0.2, 'iron');
      mast.bar(V(0, 13.4, -2), V(0, 13.4, 7), 0.6, 'iron');
      mast.box([0.2, 4.6, 5], [0, 11.6, 7], 'copper', { plate: 1.6 });
    });
    settleCamp(group, mast, 'mill');
    const f = new CampForge(RUST);
    wheel(f);
    settleCamp(turning, f, 'mill wheel');
    turning.position.set(at.x, at.y + 13.4, at.z - 2.6);
    group.add(turning);
  });
  later(() => group.add(halos(spills, AIR.uAirT)));
  return {
    group,
    update(gale, dt) {
      turning.rotation.z += dt * (0.7 + 2.6 * gale);
    },
  };
}
