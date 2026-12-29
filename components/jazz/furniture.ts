/** Bottles, glasses, stools, a piano, a double bass and drums (docs/specs/drive-jazz-bars.md). Each piece
 * stands on the floor at its own middle and looks along +z. */

import * as THREE from 'three';
import {
  bend,
  hoop,
  type Kit,
  place,
  STUFF,
  type Stuff,
  TAU,
  tube,
  V,
} from '@/components/lake/kit';

export type At = THREE.Matrix4;
export const LOOKS = {
  mahogany: { colour: '#4a1a0c', metal: 0, rough: 0.28, wood: 1 },
  walnut: { colour: '#6b3a1c', metal: 0, rough: 0.34, wood: 1 },
  oxblood: { colour: '#5a1410', metal: 0, rough: 0.42, wood: -1 },
  lacquer: { colour: '#080605', metal: 0.1, rough: 0.07, wood: -1 },
  cream: { colour: '#c4ae86', metal: 0, rough: 0.4, wood: -1 },
  shell: { colour: '#c9b48f', metal: 0, rough: 0.16, wood: -1 },
  orange: { colour: '#c2450f', metal: 0, rough: 0.7, wood: -1 },
  rust: { colour: '#7a2c10', metal: 0, rough: 0.75, wood: -1 },
  chrome: { colour: '#c9b99f', metal: 1, rough: 0.12, wood: -1 },
  ivory: { colour: '#e6d9bd', metal: 0, rough: 0.3, wood: -1 },
  iron: { colour: '#1d1612', metal: 0.8, rough: 0.55 },
  string: { colour: '#c8a878', metal: 1, rough: 0.3 },
} as const satisfies Record<string, Stuff>;

export const lathe = (line: readonly (readonly [number, number])[], n = 24) =>
  new THREE.LatheGeometry(
    line.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const ball = (r: number, n = 20) =>
  new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.6)));

/** Adds pieces in the space of `at`. */
export const inAt = (k: Kit, at: At) => ({
  add: (g: THREE.BufferGeometry, s: Stuff, x = 0, y = 0, z = 0, a = 0, big = 1) =>
    k.add(g, s, at.clone().multiply(place(x, y, z, a, big))),
  put: (g: THREE.BufferGeometry, s: Stuff, m: THREE.Matrix4) => k.add(g, s, at.clone().multiply(m)),
});

const BOTTLES: [number, number][][] = [
  [
    [0, 0],
    [0.04, 0],
    [0.042, 0.02],
    [0.042, 0.19],
    [0.03, 0.235],
    [0.014, 0.26],
    [0.013, 0.33],
    [0.017, 0.335],
    [0.017, 0.35],
    [0, 0.35],
  ],
  [
    [0, 0],
    [0.05, 0],
    [0.052, 0.03],
    [0.05, 0.13],
    [0.02, 0.19],
    [0.015, 0.25],
    [0.02, 0.255],
    [0.02, 0.275],
    [0, 0.275],
  ],
  [
    [0, 0],
    [0.034, 0],
    [0.035, 0.27],
    [0.013, 0.31],
    [0.012, 0.4],
    [0.016, 0.405],
    [0, 0.42],
  ],
  [
    [0, 0],
    [0.03, 0],
    [0.058, 0.06],
    [0.058, 0.1],
    [0.018, 0.17],
    [0.014, 0.23],
    [0.024, 0.25],
    [0.02, 0.28],
    [0, 0.29],
  ],
];
const GLASSES = [
  '#7a3208',
  '#a04a08',
  '#4a1206',
  '#1c3018',
  '#b06a14',
  '#2a1408',
  '#6a1408',
  '#8a5a20',
];

/** A row of bottles, `long` wide, on a shelf at `y`. Light stands in them. */
export function bottles(k: Kit, at: At, long: number, y: number, seed: number, glow = 0.22) {
  const a = inAt(k, at);
  let s = seed;
  const lot = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  lot();
  for (let x = -long / 2 + 0.06; x < long / 2 - 0.05; x += 0.1 + lot() * 0.055) {
    if (lot() < 0.08) continue;
    const c = GLASSES[Math.floor(lot() * GLASSES.length)];
    const line = BOTTLES[Math.floor(lot() * BOTTLES.length)];
    a.add(
      lathe(line, 12),
      { colour: c, metal: 0, rough: 0.08, glow: glow * (0.5 + lot()), wood: -1 },
      x,
      y,
      (lot() - 0.5) * 0.07,
      0,
      0.9 + lot() * 0.35,
    );
  }
}

/** A low glass with something amber in it. */
export function tumbler(k: Kit, at: At, x: number, y: number, z: number) {
  const a = inAt(k, at);
  a.add(
    lathe(
      [
        [0, 0],
        [0.034, 0],
        [0.038, 0.05],
        [0, 0.05],
      ],
      14,
    ),
    { colour: '#c05a0c', metal: 0, rough: 0.06, glow: 0.7, wood: -1 },
    x,
    y + 0.008,
    z,
  );
  a.add(
    new THREE.TorusGeometry(0.041, 0.0028, 5, 18).rotateX(Math.PI / 2),
    LOOKS.chrome,
    x,
    y + 0.088,
    z,
  );
  a.add(tube(0.036, 0.035, 0.009, 14), LOOKS.chrome, x, y + 0.004, z);
}

export function stool(k: Kit, at: At, high = 0.78, seat: Stuff = LOOKS.oxblood) {
  const a = inAt(k, at);
  a.add(
    lathe(
      [
        [0, high],
        [0.17, high],
        [0.2, high - 0.03],
        [0.19, high - 0.075],
        [0, high - 0.08],
      ],
      28,
    ),
    seat,
  );
  a.add(hoop(0.192, 0.012, 28), STUFF.brass, 0, high - 0.075);
  a.add(tube(0.03, 0.03, high - 0.08, 10), STUFF.brass, 0, (high - 0.08) / 2);
  a.add(hoop(0.17, 0.011, 28), STUFF.brass, 0, 0.28);
  a.add(
    lathe(
      [
        [0, 0.05],
        [0.05, 0.05],
        [0.2, 0.02],
        [0.21, 0],
        [0, 0],
      ],
      28,
    ),
    STUFF.brass,
  );
}

/** A bentwood chair: a round seat, two bows for a back. */
export function chair(
  k: Kit,
  at: At,
  high = 0.46,
  wood: Stuff = LOOKS.mahogany,
  seat: Stuff = LOOKS.oxblood,
) {
  const a = inAt(k, at);
  a.add(tube(0.205, 0.2, 0.035, 28), wood, 0, high - 0.018);
  a.add(tube(0.17, 0.17, 0.02, 24), seat, 0, high + 0.004);
  for (const [r, up] of [
    [0.185, 0.46],
    [0.11, 0.34],
  ] as const)
    a.add(
      bend(
        [
          V(-r, high, -0.14),
          V(-r * 1.02, high + up * 0.6, -0.2),
          V(0, high + up, -0.24),
          V(r * 1.02, high + up * 0.6, -0.2),
          V(r, high, -0.14),
        ],
        0.0135,
        0.05,
        8,
      ),
      wood,
    );
  for (const [x, z] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ])
    a.add(
      bend(
        [
          V(x * 0.14, high - 0.03, z * 0.13),
          V(x * 0.165, high / 2, z * 0.16),
          V(x * 0.2, 0, z * 0.2),
        ],
        0.015,
        0.1,
        8,
      ),
      wood,
    );
  a.add(hoop(0.155, 0.009, 28), wood, 0, 0.2);
}

/** A small round table on an iron foot; its lamp has a pleated shade, lit from in it. */
export function table(k: Kit, at: At, { r = 0.36, high = 0.72, lamp = true } = {}) {
  const a = inAt(k, at);
  a.add(tube(r, r, 0.03, 40), LOOKS.mahogany, 0, high - 0.015);
  a.add(hoop(r, 0.013, 40), STUFF.brass, 0, high - 0.015);
  a.add(
    lathe(
      [
        [0.03, high - 0.03],
        [0.05, high - 0.08],
        [0.025, high - 0.16],
        [0.03, 0.3],
        [0.05, 0.16],
        [0.21, 0.03],
        [0.22, 0],
        [0, 0],
      ],
      24,
    ),
    LOOKS.iron,
  );
  if (!lamp) return;
  tableLamp(k, at.clone().multiply(place(0, high, 0)));
}

export function tableLamp(k: Kit, at: At, big = 1) {
  const a = inAt(k, at.clone().multiply(place(0, 0, 0, 0, big)));
  a.add(
    lathe(
      [
        [0, 0.014],
        [0.05, 0.012],
        [0.055, 0],
        [0, 0],
      ],
      20,
    ),
    STUFF.brass,
  );
  a.add(
    lathe(
      [
        [0.012, 0.01],
        [0.022, 0.05],
        [0.01, 0.09],
        [0.008, 0.15],
      ],
      14,
    ),
    STUFF.brass,
  );
  // Pleats: a star drawn up into a cone.
  const n = 28;
  const g = new THREE.CylinderGeometry(0.05, 0.095, 0.1, n * 2, 1, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const w = i % 2 ? 0.94 : 1.03;
    p.setX(i, p.getX(i) * w);
    p.setZ(i, p.getZ(i) * w);
  }
  g.computeVertexNormals();
  a.add(g, { colour: '#d2571a', metal: 0, rough: 0.9, glow: 1.15, wood: -1 }, 0, 0.19);
  a.add(hoop(0.096, 0.003, 30), STUFF.brass, 0, 0.14);
}

/** An upright piano, its keys toward +z, lid open and its works to be seen. */
export function piano(k: Kit, at: At) {
  const a = inAt(k, at);
  const b = LOOKS.lacquer;
  a.add(box(1.5, 1.2, 0.3), b, 0, 0.62, -0.18);
  a.add(box(1.54, 0.04, 0.38), b, 0, 1.24, -0.16);
  a.add(box(1.5, 0.12, 0.34), b, 0, 0.64, 0.13);
  for (const s of [-1, 1]) {
    a.add(box(0.07, 0.3, 0.34), b, s * 0.72, 0.76, 0.12);
    a.add(
      lathe(
        [
          [0.04, 0.58],
          [0.055, 0.5],
          [0.03, 0.4],
          [0.045, 0.1],
          [0.05, 0],
          [0, 0],
        ],
        14,
      ),
      b,
      s * 0.68,
      0,
      0.24,
    );
    a.add(
      bend([V(s * 0.4, 1.02, -0.02), V(s * 0.4, 1.0, 0.1), V(s * 0.4, 1.06, 0.13)], 0.009, 0.03, 6),
      STUFF.brass,
    );
    a.add(tube(0.012, 0.012, 0.1, 10), LOOKS.ivory, s * 0.4, 1.11, 0.13);
    a.add(ball(0.014, 10), STUFF.bulb, s * 0.4, 1.175, 0.13);
  }
  a.add(box(1.36, 0.022, 0.15), LOOKS.ivory, 0, 0.712, 0.215);
  for (let i = 0; i < 52; i++) {
    const x = -0.67 + (i + 0.5) * (1.34 / 52);
    a.add(box(0.0016, 0.024, 0.15), b, x + 0.0129, 0.7125, 0.215);
    if (![0, 3].includes(i % 7)) a.add(box(0.013, 0.014, 0.09), b, x - 0.0129, 0.73, 0.186);
  }
  a.add(box(0.8, 0.02, 0.26), { ...LOOKS.oxblood }, 0, 0.5, 0.72);
  a.add(box(0.8, 0.05, 0.28), b, 0, 0.465, 0.72);
  for (const s of [-1, 1])
    for (const z of [0.62, 0.82]) a.add(box(0.035, 0.45, 0.035), b, s * 0.36, 0.22, z);
}

/** Drums: one great one, one small, two on stands, three cymbals. */
export function drums(k: Kit, at: At, shell: Stuff) {
  const a = inAt(k, at);
  const drum = (r: number, h: number, m: THREE.Matrix4) => {
    a.put(tube(r, r, h, 36), shell, m);
    for (const s of [-1, 1]) {
      a.put(
        tube(r * 0.96, r * 0.96, 0.01, 36),
        LOOKS.cream,
        m.clone().multiply(place(0, s * (h / 2 + 0.004), 0)),
      );
      a.put(hoop(r + 0.006, 0.012, 36), STUFF.brass, m.clone().multiply(place(0, s * h * 0.5, 0)));
    }
    for (let i = 0; i < 8; i++) {
      const w = (i / 8) * TAU;
      a.put(
        tube(0.005, 0.005, h, 5),
        LOOKS.chrome,
        m.clone().multiply(place(Math.cos(w) * (r + 0.012), 0, Math.sin(w) * (r + 0.012))),
      );
    }
  };
  const lie = (x: number, y: number, z: number, tilt: number) =>
    new THREE.Matrix4().makeRotationX(tilt).setPosition(x, y, z);
  drum(0.29, 0.36, lie(0, 0.31, 0.12, Math.PI / 2));
  drum(0.165, 0.22, lie(0.2, 0.74, 0.1, 0.35));
  drum(0.165, 0.22, lie(-0.2, 0.74, 0.1, 0.35));
  drum(0.21, 0.36, lie(-0.56, 0.4, -0.12, 0));
  drum(0.18, 0.13, lie(0.44, 0.62, -0.2, 0.08));
  const cymbal = (x: number, y: number, z: number, r: number, t: number) => {
    a.put(
      lathe(
        [
          [0.012, 0.03],
          [0.04, 0.026],
          [0.07, 0.006],
          [r, -0.018],
          [r, -0.02],
          [0.02, 0],
        ],
        40,
      ),
      { colour: '#c8963c', metal: 1, rough: 0.24, wood: -1 },
      new THREE.Matrix4().makeRotationX(t).setPosition(x, y, z),
    );
    a.add(tube(0.009, 0.012, y, 8), LOOKS.chrome, x, y / 2, z);
    for (let i = 0; i < 3; i++) {
      const w = (i / 3) * TAU;
      a.put(
        bend([V(0, 0.32, 0), V(Math.cos(w) * 0.2, 0, Math.sin(w) * 0.2)], 0.008, 0.2, 5),
        LOOKS.chrome,
        place(x, 0, z),
      );
    }
  };
  cymbal(0.72, 1.2, 0.05, 0.24, 0.22);
  cymbal(-0.72, 1.12, 0.12, 0.27, 0.25);
  cymbal(0.78, 0.86, -0.32, 0.17, 0.04);
}

/** A standing microphone of the old kind: a ribbed capsule in a ring. */
export function microphone(k: Kit, at: At, high = 1.5) {
  const a = inAt(k, at);
  a.add(
    lathe(
      [
        [0, 0.03],
        [0.04, 0.03],
        [0.14, 0.012],
        [0.15, 0],
        [0, 0],
      ],
      28,
    ),
    LOOKS.iron,
  );
  a.add(tube(0.009, 0.012, high, 10), LOOKS.chrome, 0, high / 2);
  a.add(ball(0.052, 22).scale(0.9, 1.25, 0.8), LOOKS.chrome, 0, high);
  for (let i = -3; i <= 3; i++)
    a.add(
      box(0.1 * Math.sqrt(1 - (i / 4.4) ** 2), 0.006, 0.09 * Math.sqrt(1 - (i / 4.4) ** 2)),
      LOOKS.lacquer,
      0,
      high + i * 0.016,
      0,
    );
  a.add(new THREE.TorusGeometry(0.075, 0.005, 6, 28), STUFF.brass, 0, high);
}

/** A trumpet's bell looking down: the shade of a lamp. */
export function horn(k: Kit, at: At, r = 0.17) {
  const a = inAt(k, at);
  a.add(
    lathe(
      [
        [r, 0],
        [r * 0.72, 0.05],
        [r * 0.42, 0.13],
        [r * 0.24, 0.25],
        [r * 0.14, 0.42],
        [r * 0.12, 0.6],
      ],
      32,
    ),
    STUFF.brass,
  );
  a.add(new THREE.TorusGeometry(r, 0.006, 6, 32).rotateX(Math.PI / 2), STUFF.brass);
  a.add(ball(r * 0.36, 16), { ...STUFF.bulb, glow: 2.6 }, 0, 0.055);
}
