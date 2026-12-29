/**
 * The old racers' saloon at the start of the Canyon Race (docs/specs/drive-canyon-race.md, "The
 * start"): a bar cut into the side of a great lying tank, a hut of wavy iron on top of it, a rusty
 * tower behind, and everything else leaned against them over the years. Asked 2026-12-28, with
 * pictures: "More vibes develop saloon like image I gave u last"; before that "worn helmets on the
 * wall, faded race posters, bikes parked outside". Its front looks toward -x.
 */

import * as THREE from 'three';
import { SALOON } from '@/lib/art/space-canyon-start';
import { type CampForge, parked } from './canyon-camp';
import { rail, V, words } from './canyon-mine';
import { chance } from './mars-land';
import { barrel, crate } from './town-kit';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
/** The colours of old racing teams, long in the sun. */
const TEAMS = ['#8c2f22', '#c08a3a', '#d8c7a2', '#4a5a56', '#2c2320', '#b5562a', '#6d6a4c'];

/** A racer's helmet `r` big, looking toward -x: shell, stripe, and a dark or a lit visor. */
export function helmet(f: CampForge, r: number, team: number, lit = false) {
  f.dyed(TEAMS[team % TEAMS.length], () => {
    f.turned(shellOf(r), [0, 0, 0], 'copper', { seg: 22, plate: r * 2 });
    f.shaft([r * 0.98, r, r * 0.55], [0, -r * 0.55, 0], 'copper', { seg: 22, plate: r * 2 });
  });
  f.dyed(TEAMS[(team + 2) % TEAMS.length], () =>
    f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () =>
      f.hoop(r * 1.0, r * 0.075, 0, 'copper', 0, Math.PI * 2, 24),
    ),
  );
  // The visor bends round the front.
  for (let i = -3; i <= 3; i++) {
    const a = Math.PI + i * 0.24;
    f.at(Math.cos(a) * r * 0.98, -r * 0.1, Math.sin(a) * r * 0.98, -a, () =>
      f.box([r * 0.12, r * 0.42, r * 0.26], [0, 0, 0], lit ? 'window' : 'iron'),
    );
  }
  f.hoop(r * 1.02, r * 0.07, -r * 0.55, 'iron', 0, Math.PI * 2, 22);
}
const shellOf = (r: number): [number, number][] =>
  Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * HALF;
    return [Math.max(0.01, Math.cos(a) * r), Math.sin(a) * r * 0.95];
  });

/** A race poster pasted on boards, its colours nearly gone, a corner hanging. */
function poster(f: CampForge, w: number, h: number, seed: number) {
  const c = chance(seed);
  f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.12 * (c() - 0.5)), () => {
    f.dyed('#cdb88e', () => f.box([0.08, h, w], [0, 0, 0], 'sand', { plate: 40 }));
    f.dyed(TEAMS[seed % TEAMS.length], () => {
      f.box([0.12, h * 0.42, w * 0.84], [0, h * 0.34, 0], 'sand', { plate: 40 });
      f.box([0.12, h * 0.09, w * 0.84], [0, h * 0.84, 0], 'sand', { plate: 40 });
    });
    // A rider leaning into a bend, in three strokes, and the sun behind.
    f.at(-0.08, h * 0.55, w * 0.1, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF), () =>
      f.dyed('#d9b16a', () => f.shaft([w * 0.17, w * 0.17, 0.05], [0, 0, 0], 'sand', { seg: 16 })),
    );
    f.bar(V(-0.12, h * 0.42, -w * 0.3), V(-0.12, h * 0.52, w * 0.3), 0.14, 'iron');
    f.bar(V(-0.12, h * 0.47, -w * 0.05), V(-0.12, h * 0.64, w * 0.12), 0.13, 'iron');
    for (const y of [0.24, 0.16, 0.08])
      f.box([0.12, h * 0.035, w * (0.4 + 0.35 * c())], [0, h * y, 0], 'burnt');
  });
}

/** Turns what stands up so that it lies along the way, its top toward +z. */
const LYING = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
/** Turns what stands up so that it lies across the way, its top toward the riders. */
const TOWARD = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF);
/** Old paint: the tanks, the hut, the tower, the shed. */
const PAINT = {
  tank: '#6b6a45',
  drum: '#7a4128',
  hut: '#b98c3c',
  tower: '#8b4c2d',
  shed: '#a06d3c',
};

/** The tank the bar is in: how thick, where its middle is, and the bar's two ends. */
const TANK = { r: 4.9, x: 5.2, y: 4.1, from: -9, to: 9.5, bar: [-6.4, 6.2] as const };

/** The lying tank with the bar cut out of its side: lit inside, bottles, a counter, stools. */
function bar(f: CampForge) {
  const {
    r,
    x,
    y,
    from,
    to,
    bar: [b0, b1],
  } = TANK;
  const c = chance(12);
  f.dyed(PAINT.tank, () =>
    f.at(x, y, 0, LYING, () => {
      for (const [a, b] of [
        [from, b0],
        [b1, to],
      ])
        f.turned(
          [
            [r, a],
            [r, b],
          ],
          [0, 0, 0],
          'copper',
          { seg: 34, plate: 3 },
        );
      // Round the bar the shell is open from the counter up to over your head.
      f.turned(
        [
          [r, b0],
          [r, b1],
        ],
        [0, 0, 0],
        'copper',
        { seg: 28, plate: 3, from: Math.PI + 0.8, arc: TAU - 1.03 },
      );
      f.turned(
        [
          [r, to],
          [r * 0.93, to + 0.8],
          [r * 0.6, to + 1.5],
          [0.01, to + 1.8],
        ],
        [0, 0, 0],
        'copper',
        { seg: 34, plate: 3 },
      );
      f.turned(
        [
          [0.01, from - 1.8],
          [r * 0.6, from - 1.5],
          [r * 0.93, from - 0.8],
          [r, from],
        ],
        [0, 0, 0],
        'copper',
        { seg: 34, plate: 3 },
      );
    }),
  );
  f.at(x, y, 0, LYING, () => {
    for (const z of [from, b0 - 0.2, b1 + 0.2, to]) f.hoop(r + 0.08, 0.24, z, 'burnt', 0, TAU, 34);
  });
  // Cradles under it, half in the sand.
  for (const z of [from + 1.4, b0 + 1, b1 - 1, to - 1.4])
    f.box([7.4, 7.2, 1], [x, -6.4, z], 'iron');
  // Inside: a lit wall, shelves of bottles and cups won long ago, lamps over the counter.
  const [mid, wide] = [(b0 + b1) / 2, b1 - b0];
  f.box([0.2, 4.6, wide - 0.4], [x + 1.6, 2.6, mid], 'window');
  f.box([5, 0.3, wide - 0.2], [x - 1, 2.2, mid], 'burnt');
  for (let j = 0; j < 3; j++) {
    const h = 3.4 + j * 1.35;
    f.box([0.9, 0.14, wide - 0.8], [x + 1, h, mid], 'iron');
    for (let i = 0; i < 22; i++) {
      if (c() < 0.2) continue;
      const k = 0.2 + 0.14 * c();
      f.dyed(['#5b6b3c', '#8a4a24', '#c79a5a', '#3d2a20', '#7d2f22'][Math.floor(c() * 5)], () =>
        f.shaft(
          [k, k * 0.5, 0.6 + 0.5 * c()],
          [x + 0.9, h + 0.14, b0 + 0.8 + (i * (wide - 1.6)) / 21],
          'copper',
          { seg: 7 },
        ),
      );
    }
  }
  const front = x - r;
  f.box([1.7, 0.24, wide + 0.6], [front - 0.1, 3.1, mid], 'sand', { plate: 1.4 });
  f.box([0.4, 2.7, wide], [front + 0.4, 0.4, mid], 'burnt', { plate: 1.2 });
  for (let i = 0; i < 5; i++) {
    const z = b0 + 1.4 + (i * (wide - 2.8)) / 4;
    f.shaft([0.13, 0.13, 1.7], [front - 1.7, 0.6, z], 'iron', { seg: 7 });
    f.dyed('#7d2f22', () =>
      f.shaft([0.55, 0.5, 0.3], [front - 1.7, 2.2, z], 'copper', { seg: 12 }),
    );
    f.shaft([0.2, 0.42, 0.45], [front + 0.6, 6.1, z], 'neon', { seg: 9 });
  }
  f.lamp(front + 0.6, 5.2, mid - 3, 25, 2.6, 6);
  f.lamp(front + 0.6, 5.2, mid + 3, 25, 2.6, 6);
  f.lamp(front - 2, 2.6, mid, 20, 1.6, 0);
  // The porch before it, a patched awning over half, and tin over the other half.
  f.sail(
    [
      V(front + 0.7, 7.5, b0 - 0.4),
      V(front + 0.7, 7.5, mid + 0.6),
      V(-5.2, 6, mid + 1),
      V(-5.4, 5.7, b0 - 0.8),
    ],
    0.8,
    'beige',
    { fine: 0.5, torn: 0.3 },
  );
  f.at(
    front - 2,
    6.6,
    (mid + b1) / 2 + 0.6,
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.03, Math.PI, 1.29, 'YXZ')),
    () => f.dyed(PAINT.drum, () => f.sheet(b1 - mid, 5.4, [0, -2.7, 0], 'copper', 0.8)),
  );
  for (const z of [b0 - 0.7, mid + 0.9, b1 + 0.6]) f.bar(V(-5, 0.2, z), V(-5, 6, z), 0.2, 'iron');
}

/** The deck over the tank, the hut of wavy iron on it, and its helmets. */
function hut(f: CampForge) {
  const y = SALOON.floor + SALOON.up;
  const [z0, z1] = [-10, 18];
  f.box([13, 0.5, z1 - z0], [6, y - 0.5, (z0 + z1) / 2], 'burnt', { plate: 1.6 });
  f.truss(V(-0.3, y - 1.4, z0), V(-0.3, y - 1.4, z1), 1.6, 0.26, 'iron');
  rail(f, -0.3, y, z0, z1);
  f.dyed(PAINT.hut, () => {
    f.box([8, 6.6, 13.6], [8, y, 4.6], 'copper', { plate: 3 });
    f.at(3.9, y, 4.6, Math.PI, () => f.sheet(13.6, 6.4, [0, 0, 0], 'copper', 0.9));
    f.at(8, y, -2.25, HALF, () => f.sheet(8, 6.4, [0, 0, 0], 'copper', 0.9));
  });
  // A roof a little too big for it, with a turned-up edge.
  f.at(7.4, y + 6.5, 4.6, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.07), () => {
    f.dyed(PAINT.drum, () => f.box([10.6, 0.3, 15], [0, 0, 0], 'copper', { plate: 2 }));
    f.box([0.35, 0.8, 15], [-5.3, -0.1, 0], 'burnt', { plate: 2 });
  });
  for (const [z, w, lit] of [
    [-0.2, 2.6, 1],
    [4.2, 3, 1],
    [9, 2.2, 0],
  ] as const) {
    f.box([0.3, 1.9, w], [3.7, y + 2.4, z], lit ? 'window' : 'iron');
    f.box([0.4, 2.2, 0.16], [3.6, y + 2.3, z], 'burnt');
    // Its shutter stands open on a stick.
    f.at(3.1, y + 4.5, z, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.5), () =>
      f.box([1.7, 0.14, w + 0.5], [0, 0, 0], 'burnt', { plate: 1 }),
    );
  }
  f.box([1.3, 1.5, 2.2], [3, y + 0.6, 11.2], 'sand', { plate: 1 });
  f.pipe(
    [
      [4.2, y + 5, 12.4],
      [2.8, y + 5, 12.8],
      [2.6, y + 2, 12.9],
      [2.6, y - 6, 12.8],
    ],
    0.28,
    'iron',
    7,
  );
  // Helmets of those who no longer ride, on hooks along the deck.
  for (let i = 0; i < 9; i++) {
    const z = -9 + i * 2.15;
    f.at(-1, y - 1.2, z, 0.5 * Math.sin(i * 2.1), () => helmet(f, 0.86, i));
    f.bar(V(-0.3, y - 0.4, z), V(-1, y - 0.4, z), 0.12, 'iron');
  }
  // One as big as a room on the hut, its visor lit.
  f.at(7.6, y + 9.4, 0.4, 0.35, () => helmet(f, 3.4, 0, true));
  for (const k of [-1, 1])
    f.bar(V(7.6 + k * 2, y + 6.4, 0.4 - k), V(7.6 + k * 1.4, y + 8.4, 0.4), 0.4, 'iron');
  f.lamp(3, y + 8.6, 0.6, 18, 1.2, 5);
  f.lamp(1.4, y + 5, 2, 22, 1.7, 4);
  f.lamp(1.4, y + 5, 9, 18, 1.3, 4);
  // A ladder leans against the deck.
  const [a, b] = [V(-4.4, 0, 13.6), V(-0.6, y + 1.2, 14.4)];
  for (const k of [-0.6, 0.6]) f.bar(V(a.x, a.y, a.z + k), V(b.x, b.y, b.z + k), 0.16, 'sand');
  for (let i = 1; i < 11; i++) {
    const p = a.clone().lerp(b, i / 11);
    f.bar(V(p.x, p.y, p.z - 0.6), V(p.x, p.y, p.z + 0.6), 0.13, 'sand');
  }
}

/** The rusty tower behind it, a walk round its head, a great bent pipe over it and one down its side. */
function tower(f: CampForge) {
  const [x, z, r, h] = [15, 11.5, 5.2, 31];
  f.at(x, 0, z, 0, () => {
    f.dyed(PAINT.tower, () => {
      f.turned(
        [
          [r * 1.12, -8],
          [r * 1.06, 6],
          [r, 14],
          [r, h - 5],
          [r * 1.16, h - 4],
          [r * 1.16, h],
          [r * 1.02, h + 0.7],
          [r * 0.8, h + 1.5],
          [0.01, h + 2.1],
        ],
        [0, 0, 0],
        'copper',
        { seg: 34, plate: 3 },
      );
    });
    for (const y of [6, 11.5, 17, 21.4, h - 4.4, h])
      f.hoop(r * (y > h - 5 ? 1.18 : 1.05), 0.24, y, 'burnt', 0, TAU, 34);
    // The walk, its brackets and rail.
    f.shaft([r + 2.4, r + 2.4, 0.4], [0, h - 8.4, 0], 'burnt', { seg: 28, plate: 1.6 });
    for (const y of [1.3, 2.4]) f.hoop(r + 2.2, 0.09, h - 8 + y - 0.2, 'iron', 0, TAU, 32);
    f.round(14, (i) => {
      f.bar(V(r + 2.2, h - 8, 0), V(r + 2.2, h - 5.8, 0), 0.13, 'iron');
      f.bar(V(r + 2.1, h - 8.4, 0), V(r, h - 11, 0), 0.2, 'iron');
      if (i % 2) f.box([0.3, 1.2, 0.8], [r + 0.02, h - 7, 0], 'neon');
      if (i % 3 === 0) f.box([0.3, 1.5, 1], [r * 1.02, 14.5, 0], 'window');
    });
    for (const a of [2.4, 3.6])
      f.lamp(Math.cos(a) * (r + 2), h - 6, -Math.sin(a) * (r + 2), 20, 1.4, 5);
    f.pipe(
      [
        [1, h + 1, 1],
        [1, h + 4.2, 1],
        [-1.2, h + 5.8, 0],
        [-4.2, h + 5, -1],
        [-5, h + 2.4, -1.4],
      ],
      0.8,
      'iron',
      11,
    );
    f.pipe(
      [
        [-1.4, h - 13, r - 0.6],
        [-1.8, h - 12, r + 1.8],
        [-2, h - 15, r + 2.4],
        [-2.2, 8, r + 2.5],
        [-2.4, -2, r + 2.6],
      ],
      0.85,
      'copper',
      11,
    );
    for (const y of [9, 14])
      f.at(-2.1, y, r + 2.45, 0, () => f.hoop(0.95, 0.2, 0, 'burnt', 0, TAU, 12));
    // An arm holds the best of the bikes, turning slowly rusty.
    f.truss(V(-r, h - 11.5, -2), V(-r - 13, h - 9.4, -4), 1.2, 0.2, 'iron');
  });
  f.at(-2.6, h - 15.4, 7.5, 0.5, () => parked(f, TEAMS[0], 3));
  for (const k of [-1, 1])
    f.bar(V(-2.6, h - 13.6, 7.5 + k * 1.3), V(-2.4, h - 9.4, 7.5), 0.09, 'iron');
}

/** The second tank, end on to the way, with its hatch and its great bent pipe. */
function drum(f: CampForge) {
  const r = 5.1;
  f.at(15, 4.2, 18.6, TOWARD, () => {
    f.dyed(PAINT.drum, () => {
      f.turned(
        [
          [r, -4],
          [r, 13],
        ],
        [0, 0, 0],
        'copper',
        { seg: 32, plate: 3 },
      );
      f.turned(
        [
          [r, 13],
          [r * 0.93, 13.8],
          [r * 0.6, 14.5],
          [0.01, 14.8],
        ],
        [0, 0, 0],
        'copper',
        { seg: 32, plate: 3 },
      );
    });
    for (const y of [1, 7, 12.8]) f.hoop(r + 0.08, 0.26, y, 'burnt', 0, TAU, 32);
    f.shaft([1.9, 1.9, 0.6], [0.4, 14.4, 0.4], 'iron', { seg: 18 });
    f.hoop(1.5, 0.16, 15.05, 'sand', 0, TAU, 18);
  });
  f.pipe(
    [
      [2, 5.6, 21],
      [-0.8, 5.8, 21.6],
      [-1.8, 4, 22],
      [-1.8, -6, 22.2],
    ],
    0.7,
    'copper',
    10,
  );
  for (const [z, s, y] of [
    [15.6, 1.7, 0],
    [17.4, 1.4, 0],
    [16.2, 1.2, 1.7],
  ])
    crate(f, -2, z, s, z, y);
  // Worn round floats off old bikes, stacked.
  for (const [z, y] of [
    [19.4, 0.3],
    [19.5, 1.05],
    [21, 0.3],
  ])
    f.at(-3.2, y, z, 0, () => f.hoop(1, 0.38, 0, 'iron', 0, TAU, 16));
}

/** The shed on its left under a ribbed barrel roof: posters, a sofa outside, the great sign over it. */
function lean(f: CampForge) {
  const [z0, z1] = [-22, -11];
  const mid = (z0 + z1) / 2;
  f.dyed(PAINT.shed, () => {
    f.box([9, 11.6, z1 - z0], [5.6, -6, mid], 'copper', { plate: 1.8 });
    f.at(5.6, 5.4, 0, LYING, () =>
      f.turned(
        [
          [4.9, z0 - 0.4],
          [4.9, z1 + 0.4],
        ],
        [0, 0, 0],
        'copper',
        { seg: 20, plate: 2, from: Math.PI, arc: Math.PI },
      ),
    );
  });
  for (let i = 0; i <= 6; i++)
    f.at(5.6, 5.4, z0 + (i * (z1 - z0)) / 6, LYING, () =>
      f.hoop(5, 0.2, 0, 'burnt', Math.PI, Math.PI, 20),
    );
  f.box([0.3, 4, 2.4], [1, 0.3, mid + 2.6], 'window');
  f.box([0.4, 4.3, 0.3], [0.9, 0.3, mid + 1.2], 'burnt');
  f.box([0.4, 1.7, 2.6], [1, 2.4, mid - 2.6], 'window');
  f.at(0.95, 5.8, mid, 0, () => f.sheet(z1 - z0, 0.9, [0, 0, 0], 'burnt', 0.8));
  // Tin over its door, on two crooked posts.
  f.at(-1.4, 5.3, mid, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.2), () =>
    f.dyed('#8c3426', () => f.box([5.4, 0.2, z1 - z0 + 0.8], [0, 0, 0], 'copper', { plate: 1.4 })),
  );
  for (const z of [z0 + 0.6, z1 - 0.8]) f.bar(V(-3.8, 0.4, z), V(-3.7, 4.7, z + 0.2), 0.22, 'iron');
  f.lamp(-1.6, 4, mid + 2, 22, 2, 4.5);
  // The sofa they sit on all day.
  f.dyed('#7d3b22', () => {
    f.box([1.8, 1, 5], [-1.6, 0.2, mid - 2.4], 'copper');
    f.box([0.7, 1.7, 5.2], [-0.6, 0.8, mid - 2.4], 'copper');
    for (const k of [-1, 1]) f.box([1.9, 1.5, 0.7], [-1.6, 0.2, mid - 2.4 + k * 2.7], 'copper');
  });
  f.box([1.5, 0.5, 1.5], [-4, 0, mid + 0.6], 'burnt');
  for (const [x, z] of [
    [-3.4, z1 + 0.6],
    [-2.2, z1 + 1.4],
  ])
    barrel(f, x, z, 0.3);
  for (const [z, s] of [
    [mid - 4.7, 41],
    [mid + 0.2, 43],
  ])
    f.at(0.86, 1.4, z, 0, () => poster(f, 1.6, 2.6, s));
  sign(f, mid);
  // Posters down its near side, where the riders come from.
  for (let i = 0; i < 3; i++)
    f.at(2.8 + i * 2.8, 0.9 + 0.4 * (i % 2), z0 - 0.15, -HALF, () => poster(f, 2.2, 3.4, 31 + i));
}

/** "Saloon", and under it "old racers". */
export const SALOON_NAME = 'САЛУН';
export const SALOON_LINE = 'СТАРЫЕ ГОНЩИКИ';
/** The colour of gas in old tubes. */
const GAS = '#e4f07a';
/** Its name: tall letters of old gas tubes along the edge of the roof, each on its own legs, one of
 * them hanging, one dying. Asked 2026-12-28: "Saloon good . Just the pancarte". */
function sign(f: CampForge, mid: number) {
  const [x, y, h] = [1.4, 11.1, 3.6];
  const middle = mid + 3.9;
  const name = SALOON_NAME;
  const step = (1.42 * h) / 1.5;
  const from = middle - ((name.length - 1) * step) / 2;
  const [z0, z1] = [from - step * 0.6, from + step * (name.length - 0.4)];
  // Two rails the letters are clamped to, and legs down to the roof behind.
  for (const u of [-0.3, h * 0.5])
    f.bar(V(x + 0.7, y + u, z0), V(x + 0.7, y + u, z1), 0.18, 'iron');
  for (let i = 0; i <= 4; i++) {
    const z = z0 + ((z1 - z0) * i) / 4;
    f.bar(V(x + 1, 6, z), V(x + 0.7, y + h * 0.6, z), 0.24, 'iron');
    f.bar(V(x + 6, 8.6, z), V(x + 0.7, y + h * 0.5, z), 0.18, 'iron');
  }
  [...name].forEach((c, i) => {
    const hung = new THREE.Quaternion().setFromAxisAngle(
      V(1, 0, 0),
      [0.02, -0.03, 0, 0.03, 0.15][i],
    );
    f.at(x, y - (i === 4 ? 0.35 : 0), from + i * step, hung, () => {
      // The dark tin the tubes sit in, then the tubes, doubled.
      f.at(0.5, 0, 0, 0, () =>
        f.dyed('#3c3426', () => words(f, c, h, 0, 0, 'copper', { grow: 0.07 })),
      );
      f.glowing(i === 3 ? '#77803c' : GAS, () => words(f, c, h, 0, 0, 'neon', { deep: 0.03 }));
      if (i !== 3)
        f.glowing('#fbffd8', () => words(f, c, h, -0.13, 0, 'neon', { grow: -0.07, deep: 0.02 }));
      f.cable([0.5, 0, 0], [0.8, -0.4, step * 0.5], 0.4, 0.06);
    });
  });
  f.at(x + 0.2, 9.4, middle, 0, () => f.glowing(GAS, () => words(f, SALOON_LINE, 1.1, 0, 0)));
  f.bar(V(x + 0.5, 9.3, z0), V(x + 0.5, 9.3, z1), 0.16, 'iron');
  // Its light on the roof and the wall under it.
  f.glowing(GAS, () => {
    for (const k of [-1, 0, 1]) f.lamp(x - 1.6, y + 1.6, middle + k * step * 2, 20, 1.3, 6);
  });
}

/** The boards all along its front, on short legs, and the steps down to the sand. */
function porch(f: CampForge) {
  f.box([6.6, 0.5, 45], [-2.1, 0.1, 0], 'burnt', { plate: 1.3 });
  for (let i = 0; i <= 9; i++) f.box([0.6, 7, 0.6], [-4.9, -6.9, -22 + i * 4.9], 'iron');
  for (let i = 0; i < 6; i++)
    f.box([1, 0.3, 6.4], [-5.9 - i * 0.85, -0.35 - i * 0.6, -0.4], 'sand', { plate: 1.2 });
  rail(f, -5.1, 0.6, -22, -5);
}

export function saloon(f: CampForge) {
  porch(f);
  bar(f);
  hut(f);
  tower(f);
  drum(f);
  lean(f);
}
