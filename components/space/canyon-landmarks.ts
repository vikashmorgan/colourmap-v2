/**
 * Three crooked landmarks among the shops at the start of the Canyon Race
 * (docs/specs/drive-canyon-race.md, "The start"): a lookout on a rock with wheels and chains, a small
 * rusty round house with its hatch open, and a water tank on stilts over a tea van. Asked 2026-12-28,
 * with pictures: "More vibes". All three look toward -x, the way.
 */

import * as THREE from 'three';
import type { CampForge } from './canyon-camp';
import { rail, V, words } from './canyon-mine';
import { wagon } from './canyon-vans';
import { chance } from './mars-land';
import { barrel, crate } from './town-kit';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
/** Turns what stands up toward the riders. */
const TOWARD = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF);

/** A spoked wheel `r` big with handles past its rim, its flat side toward the way. */
function wheel(f: CampForge, r: number, turn: number) {
  f.at(0, 0, 0, TOWARD, () => {
    f.hoop(r, r * 0.09, 0, 'burnt', 0, TAU, 30);
    f.hoop(r * 0.8, r * 0.04, 0, 'iron', 0, TAU, 26);
    f.shaft([r * 0.2, r * 0.2, r * 0.36], [0, -r * 0.18, 0], 'iron', { seg: 12 });
    f.round(10, () => f.bar(V(r * 0.15, 0, 0), V(r * 1.22, 0, 0), r * 0.07, 'burnt'), turn);
  });
}

/** Links hanging down `long` metres. */
export function chain(f: CampForge, x: number, y: number, z: number, long: number) {
  for (let i = 0; i < long / 0.62; i++)
    f.box(i % 2 ? [0.32, 0.72, 0.1] : [0.1, 0.72, 0.32], [x, y - 0.72 - i * 0.62, z], 'iron');
}

/** A lump of the canyon's own stone, `r` wide and `h` high, standing in the sand. */
function crag(f: CampForge, r: number, h: number, seed: number) {
  const c = chance(seed);
  const rows = 7;
  const g = new THREE.CylinderGeometry(r * 0.62, r, h + 6, 11, rows);
  const p = g.attributes.position;
  const lump = Array.from({ length: 12 * (rows + 1) }, () => 0.8 + 0.42 * c());
  for (let i = 0; i < p.count; i++) {
    const row = Math.round((0.5 - p.getY(i) / (h + 6)) * rows);
    const col = Math.round(((Math.atan2(p.getZ(i), p.getX(i)) + TAU) / TAU) * 11) % 11;
    const k = lump[row * 11 + col];
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + (h - 6) / 2, p.getZ(i) * k);
    // One place on one plate: stone has no seams.
    g.attributes.uv.setXY(i, 0.5, 0.5);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  f.dyed('#9b6844', () => f.add(flat, 'sand'));
}

/** The lookout: a leaning red hut on crossed poles, on a round deck, on a rock with wheels in it. */
export function lookout(f: CampForge) {
  crag(f, 8.5, 13, 5);
  f.at(-5.4, 9.6, -5.4, 0.5, () => wheel(f, 3.6, 0.1));
  f.at(-7.4, 6, 4, -0.35, () => wheel(f, 2.7, 0.3));
  f.at(-6.8, 11.2, 2.2, 0, () => wheel(f, 2, 0));
  // The deck, with a rail, and beams under it out of the rock.
  f.shaft([7.2, 7, 0.7], [-1, 13.6, 0], 'burnt', { seg: 18, plate: 1.4 });
  f.at(-1, 14.3, 0, 0, () => {
    f.hoop(6.7, 0.11, 2.2, 'sand', 0, TAU, 20);
    f.round(14, () => f.bar(V(6.7, -0.4, 0), V(6.8, 2.5, 0), 0.17, 'sand'));
    f.round(8, () => f.bar(V(6.6, -0.6, 0), V(3.6, -5, 0), 0.4, 'iron'));
  });
  for (const [x, z, l] of [
    [-7.4, 2.4, 6.5],
    [-5, 5.4, 9],
    [-6.6, -3.6, 4],
  ])
    chain(f, x, 13.6, z, l);
  f.sail(
    [V(-7.6, 12.6, -2), V(-7.2, 12.4, 0.4), V(-9.6, 5.4, 4.6), V(-9.8, 5.2, 3)],
    4.4,
    'linen',
    { fine: 0.6 },
  );
  // Crossed poles, a little out of true, and the hut on them.
  const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0.3, 0.07));
  f.at(0, 14.2, 0, lean, () => {
    const at = (x: number, z: number, y: number) => V(x * (1 - y * 0.012), y, z * (1 - y * 0.012));
    for (const [x, z] of [
      [-3, -3],
      [3, -3],
      [3, 3],
      [-3, 3],
    ])
      f.bar(at(x, z, 0), at(x, z, 10), 0.42, 'sand');
    for (const [a, b] of [
      [
        [-3, -3],
        [-3, 3],
      ],
      [
        [-3, 3],
        [3, 3],
      ],
      [
        [3, -3],
        [-3, -3],
      ],
    ])
      for (const [y0, y1] of [
        [0.4, 5],
        [5, 9.6],
      ]) {
        f.bar(at(a[0], a[1], y0), at(b[0], b[1], y1), 0.24, 'sand');
        f.bar(at(b[0], b[1], y0), at(a[0], a[1], y1), 0.24, 'sand');
      }
    f.box([7.4, 0.5, 7.4], [0, 9.8, 0], 'burnt', { plate: 1.3 });
    f.dyed('#7d3426', () =>
      f.box([5.8, 5.4, 5.8], [0, 10.3, 0], 'copper', { plate: 1.1, taper: 0.94 }),
    );
    f.box([0.3, 2.2, 1.6], [-2.85, 12, 0], 'window');
    f.box([1.6, 2.2, 0.3], [0, 12, -2.85], 'window');
    f.box([0.4, 0.2, 2.2], [-3, 13, 0], 'burnt');
    rail(f, -3.6, 10.3, -3.5, 3.5);
    // A roof of two skirts, and torn plates standing up round its peak like a crown.
    f.box([8.6, 1.9, 8.6], [0, 15.6, 0], 'burnt', { plate: 1.6, taper: 0.55 });
    f.box([5, 1.7, 5], [0, 17.4, 0], 'iron', { plate: 1.6, taper: 0.6 });
    f.round(6, (i) => {
      const h = 3.4 + 1.8 * Math.sin(i * 2.3) ** 2;
      f.bar(V(1.5, 18.4, 0), V(2.9, 18.4 + h + 1, 0), 0.16, 'iron');
      f.sail(
        [V(1.5, 18.4, -0.8), V(1.5, 18.4, 0.8), V(2.6, 18 + h * 0.8, 1.3), V(2.9, 18.8 + h, 0)],
        0.3,
        'umber',
        { fine: 0.5 },
      );
    });
    f.shaft([0.35, 0.5, 0.8], [-3.7, 14, 2.6], 'neon', { seg: 8 });
    f.lamp(-4, 13.6, 2.4, 24, 1.7, 7);
    f.lamp(-3.6, 12, 0, 16, 1.4, 0);
  });
  // The steep stair up to it.
  const [a, b] = [V(-3.4, 14.3, 6.6), V(-3.2, 24.4, 2.4)];
  for (const k of [-0.9, 0.9])
    f.bar(a.clone().setX(a.x + k), b.clone().setX(b.x + k), 0.22, 'sand');
  for (let i = 1; i < 13; i++) {
    const q = a.clone().lerp(b, i / 13);
    f.bar(V(q.x - 1.2, q.y, q.z), V(q.x + 1.2, q.y, q.z), 0.24, 'burnt');
  }
}

/** A small rusty round house: lids, chimneys like trumpets, its hatch standing open, a lantern and a
 * hoist. A shop's name on it. */
export function roundHouse(f: CampForge, sign: string) {
  const r = 4;
  f.dyed('#6f5b47', () => {
    f.turned(
      [
        [r * 1.25, -4],
        [r * 1.18, 1],
        [r, 2],
        [r, 7.6],
      ],
      [0, 0, 0],
      'copper',
      { seg: 26, plate: 1.8 },
    );
    f.turned(
      [
        [r * 1.08, 10.2],
        [r * 1.1, 14.4],
      ],
      [0, 0, 0],
      'copper',
      { seg: 26, plate: 1.8 },
    );
  });
  // The glazed ring between, and pale lids over and under it.
  f.shaft([r * 0.9, r * 0.9, 2.2], [0, 7.8, 0], 'window', { seg: 24 });
  f.round(14, () => f.box([0.3, 2.3, 0.34], [r * 0.95, 7.7, 0], 'burnt'));
  f.dyed('#cdb48a', () => {
    f.turned(
      [
        [r * 0.9, 9.6],
        [r * 1.34, 9.9],
        [r * 1.32, 10.2],
        [r * 1.05, 10.5],
      ],
      [0, 0, 0],
      'sand',
      { seg: 10, plate: 2 },
    );
    f.turned(
      [
        [r * 1.05, 14.2],
        [r * 1.4, 14.5],
        [r * 1.38, 14.9],
        [0.01, 15.7],
      ],
      [0, 0, 0],
      'sand',
      { seg: 10, plate: 2 },
    );
  });
  f.turned(
    [
      [r * 0.95, 15],
      [r * 1.05, 17],
    ],
    [0, 0, 0],
    'burnt',
    { seg: 20, plate: 1.6, from: 1.6, arc: 3.4 },
  );
  // A cowl looking up the way, and two short stacks.
  f.pipe(
    [
      [0.6, 15, 1],
      [0.6, 18.4, 1],
      [-0.6, 19.6, 0.6],
      [-2.6, 19.7, 0.2],
    ],
    1.15,
    'iron',
    14,
  );
  for (const [x, z, h] of [
    [1.6, -1.6, 2],
    [-0.4, -2, 2.8],
  ])
    f.shaft([0.6, 0.5, h], [x, 15.2, z], 'burnt', { seg: 10 });
  // The way in: an oval hatch, open, warm light behind it.
  f.at(-r * 1.02, 2.5, -1.2, TOWARD, () => {
    f.shaft([1.35, 1.35, 0.3], [0, 0, 0], 'deep', { seg: 18 });
    f.hoop(1.5, 0.24, 0.35, 'sand', 0, TAU, 18);
  });
  f.at(-r * 1.05 - 1.4, 2.5, -3, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () => {
    f.dyed('#cdb48a', () => f.shaft([1.45, 1.35, 0.36], [0, 0, 0], 'sand', { seg: 18 }));
    f.hoop(0.5, 0.1, 0.5, 'iron', 0, TAU, 12);
  });
  // A round grille, trumpets for the smoke, and the hoist with its chains.
  f.at(
    -r * 0.75,
    5.2,
    r * 0.86,
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.8, HALF)),
    () => {
      f.shaft([1.5, 1.5, 0.9], [0, -0.3, 0], 'iron', { seg: 18 });
      for (const k of [-0.7, 0, 0.7]) f.box([0.16, 0.2, 2.6], [k, 0.65, 0], 'sand');
    },
  );
  for (const [x, z, y, k] of [
    [-1.4, 6, 9, 1],
    [0.4, 6.8, 11.4, 1.2],
    [1.8, 5.6, 8, 0.9],
  ]) {
    f.pipe(
      [
        [0, 3 + k, r - 0.4],
        [x * 0.6, 3 + k, z],
        [x, 4.4 + k, z],
        [x, y - 1, z],
      ],
      0.3,
      'iron',
      7,
    );
    f.turned(
      [
        [0.42 * k, y - 1.2],
        [0.5 * k, y + 0.6],
        [1.05 * k, y + 2],
        [1.1 * k, y + 2.3],
      ],
      [x, 0, z],
      'burnt',
      { seg: 12 },
    );
  }
  f.truss(V(-0.5, 16, -1), V(-6.4, 17.6, -6), 0.7, 0.16, 'iron');
  f.shaft([0.7, 0.7, 0.9], [-6.4, 16.2, -6], 'iron', { seg: 12 });
  for (const k of [-0.3, 0.3]) chain(f, -6.4, 16.2, -6 + k, 8.4);
  f.shaft([0.35, 0.35, 1.2], [-r * 1.3, 11.4, -2.6], 'neon', { seg: 8 });
  f.bar(V(-r * 1.3, 12.9, -2.6), V(-r, 13.2, -1.8), 0.16, 'iron');
  f.lamp(-r * 1.4, 11.6, -2.6, 20, 1.6, 5);
  f.lamp(-r * 1.5, 2.8, -1.2, 16, 1, 3);
  // A wooden box of a room leans on it; its name hangs over the hatch.
  f.box([4.6, 4.4, 4.2], [0.4, -1, 5.8], 'burnt', { plate: 0.9 });
  f.dyed('#cdb48a', () => f.box([5.4, 0.4, 5], [0.2, 3.4, 5.8], 'sand', { plate: 2 }));
  const long = sign.length * 1.4 * 1.2 + 1;
  f.box([0.4, 2.4, long], [-r * 1.32, 11, 0.9], 'iron', { plate: 3 });
  f.at(0, 0, 0.9, 0, () => words(f, sign, 1.6, -r * 1.32 - 0.35, 11.4, 'neon'));
  crate(f, -5.4, 3.4, 1.5, 0.4, 0);
  barrel(f, -5.6, 5.4, 0);
}

/** A round-bellied water tank on stilts, a lit name on its deck, and a tea van in its shade. */
export function waterTank(f: CampForge, sign: string) {
  const top = 15;
  const foot = (a: number, y: number) => {
    const r = 6.4 - (2.2 * y) / top;
    return V(Math.cos(a) * r, y, Math.sin(a) * r);
  };
  const legs = [0.4, 1.45, 2.5, 3.8, 4.9, 5.7];
  legs.forEach((a, i) => {
    f.bar(foot(a, -4), foot(a, top), 0.6, 'burnt');
    const b = legs[(i + 1) % 6];
    // Nothing crosses the stall's front.
    if (i !== 2)
      for (const [y0, y1] of [
        [1, 7.5],
        [7.5, 14],
      ]) {
        f.bar(foot(a, y0), foot(b, y1), 0.26, 'iron');
        f.bar(foot(b, y0), foot(a, y1), 0.26, 'iron');
      }
    f.bar(foot(a, 7.5), foot(b, 7.5), 0.34, 'burnt');
  });
  f.dyed('#5c5e52', () =>
    f.shaft([1.5, 1.3, top + 4], [0.6, -4, 0], 'copper', { seg: 16, plate: 2 }),
  );
  // The deck, crooked by a hair.
  f.at(0, top, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.02, 0, 0.03)), () => {
    f.shaft([7, 7, 0.6], [0, 0, 0], 'burnt', { seg: 16, plate: 1.4 });
    f.hoop(6.7, 0.1, 2.5, 'iron', 0, TAU, 20);
    f.round(13, () => f.bar(V(6.7, 0.5, 0), V(6.7, 3, 0), 0.14, 'iron'));
    f.dyed('#66675c', () =>
      f.turned(
        [
          [2.6, 0.4],
          [4.4, 1.5],
          [5.2, 3.6],
          [5.3, 5.4],
          [4.9, 7.4],
          [3.6, 9],
          [0.01, 9.4],
        ],
        [0, 0, 0],
        'copper',
        { seg: 30, plate: 2.4 },
      ),
    );
    for (const [y, r] of [
      [3.6, 5.28],
      [6.4, 5.24],
    ])
      f.hoop(r, 0.18, y, 'burnt', 0, TAU, 30);
    f.at(-4.6, 5, 2.6, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.5, HALF)), () => {
      f.shaft([1.4, 1.4, 0.8], [0, -0.2, 0], 'iron', { seg: 18 });
      f.hoop(1.4, 0.3, 0.6, 'copper', 0, TAU, 18);
      f.pane(1.1, 0.75, 16);
    });
    // Planks, a hatch, vents and rods on its head.
    f.box([9, 0.4, 3], [0, 8.6, 0], 'burnt', { plate: 1.2 });
    f.shaft([1.6, 1.4, 1.8], [0, 9, 0], 'iron', { seg: 14 });
    f.pipe(
      [
        [0.4, 10.6, 0],
        [0.4, 12, 0],
        [2.6, 12.2, 1.2],
        [4.4, 11, 2],
        [5.6, 6, 2.6],
        [5.6, -14, 2.8],
      ],
      0.42,
      'iron',
      8,
    );
    for (const [x, z, h] of [
      [-2.4, -1, 5],
      [2.6, -1.2, 3.8],
      [-1, 1.2, 6.4],
    ])
      f.bar(V(x, 8.8, z), V(x, 9 + h, z), 0.12, 'iron');
    f.lamp(-1, 15.3, 1.2, 10, 0.8, 4, 2.6);
    // Its name on a crooked board, lit in the cold colour of old tubes.
    f.at(-7.3, -1.4, -0.4, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.05), () => {
      f.box([0.4, 3.2, sign.length * 2.1 + 1.6], [0, 0, 0], 'iron', { plate: 3 });
      f.glowing('#ffd9a0', () => words(f, sign, 2.1, -0.35, 0.55, 'neon'));
    });
    f.lamp(-8.4, 0.4, 0, 22, 1.8, 7);
  });
  // An old van between its legs sells the tea, under a sail.
  f.at(-4.4, 0, 0, 0, () => wagon(f, 'van', 3, undefined, true));
  f.sail([V(-3, 6.4, -4.6), V(-3, 6.2, 4.6), V(-8.4, 4.6, 5), V(-8.4, 4.9, -5)], 0.9, 'beige', {
    fine: 0.6,
  });
  for (const z of [-4.9, 4.9]) f.bar(V(-8.4, -2, z), V(-8.4, 5, z), 0.17, 'iron');
  f.lamp(-5.4, 4.4, 0, 22, 2.3, 5);
  barrel(f, -6.6, 5.6, 0);
  barrel(f, -5.2, 6.4, 0);
  crate(f, -6.4, -5.6, 1.6, 0.3, 0);
}
