/**
 * The Sump (docs/specs/drive-jazz-bars.md): the vintage jazz bar under the Mars city. It was the room
 * the city was pumped dry from. The pump still turns, one slow stroke to the beat, and the band plays
 * in the mouth of the great pipe, which carries them under every street.
 */

import * as THREE from 'three';
import { bend, hoop, Kit, place, STUFF, skin, TAU, tube, V } from '@/components/lake/kit';
import { TUNE } from '@/lib/art/cellar-band';
import {
  BAR,
  LAMP,
  PIPE,
  ROOM,
  SEAT,
  STAGE,
  STAIR,
  STOOLS,
  TABLES,
  WHEEL,
} from '@/lib/art/jazz-cellar';
import {
  bottles,
  box,
  chair,
  drums,
  horn,
  inAt,
  LOOKS,
  lathe,
  microphone,
  piano,
  stool,
  table,
  tableLamp,
  tumbler,
} from './furniture';
import { lit, NEON, neon, neonSkin } from './neon';
import { type Hung, hang, photoSkin } from './photos';
import { beam, brick, haze, riveted, tiles, velvet } from './skins';

/** The vault's line, from one foot over the crown to the other. */
export function vaultLine(inset = 0): THREE.Vector2[] {
  const { half, wall, crown } = ROOM;
  const h = half - inset;
  const out = [new THREE.Vector2(-h, 0)];
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI - (i / 40) * Math.PI;
    out.push(new THREE.Vector2(Math.cos(a) * h, wall + Math.sin(a) * (crown - wall - inset)));
  }
  out.push(new THREE.Vector2(h, 0));
  return out;
}

/** A strip run between two lines, brick courses along `z`. */
function strip(
  a: THREE.Vector3[],
  b: THREE.Vector3[],
  uv: (p: THREE.Vector3, run: number) => [number, number],
) {
  const g = new THREE.BufferGeometry();
  const [at, st, idx]: [number[], number[], number[]] = [[], [], []];
  let run = 0;
  a.forEach((p, i) => {
    if (i) run += p.distanceTo(a[i - 1]);
    for (const q of [p, b[i]]) {
      at.push(q.x, q.y, q.z);
      st.push(...uv(q, run));
    }
    if (i) {
      const n = i * 2;
      idx.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(st, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function vault(add: (g: THREE.BufferGeometry) => void) {
  const at = (z: number, inset = 0) => vaultLine(inset).map((p) => V(p.x, p.y, z));
  const along = (p: THREE.Vector3, run: number): [number, number] => [p.z, run];
  add(strip(at(ROOM.from), at(ROOM.to), along));
  for (let z = ROOM.from + 0.35; z <= ROOM.to; z += 3.86) {
    const [z0, z1] = [z - 0.3, z + 0.3];
    add(strip(at(z0, 0.28), at(z1, 0.28), along));
    for (const e of [z0, z1])
      add(strip(at(e), at(e, 0.28), (p, run) => [run, Math.hypot(p.x, p.y) * 0.9]));
  }
  // The two ends; the great pipe comes in through one of them.
  for (const z of [ROOM.from, ROOM.to]) {
    const s = new THREE.Shape(vaultLine());
    if (z === ROOM.from) {
      const hole = new THREE.Path();
      hole.absarc(0, PIPE.y, PIPE.r, 0, TAU, true);
      s.holes.push(hole);
    }
    add(new THREE.ShapeGeometry(s, 48).translate(0, 0, z));
  }
}

function greatPipe(k: Kit) {
  const { r, y, long } = PIPE;
  const z = ROOM.from;
  // Its flange, bolted to the wall, and ribs going back into the dark.
  k.add(new THREE.TorusGeometry(r + 0.02, 0.13, 12, 80), STUFF.dark, place(0, y, z + 0.06));
  k.add(
    new THREE.RingGeometry(r, r + 0.52, 80),
    { ...STUFF.dark, colour: '#7a4520' },
    place(0, y, z + 0.1),
  );
  k.add(new THREE.TorusGeometry(r + 0.52, 0.05, 8, 80), STUFF.dark, place(0, y, z + 0.09));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    const [px, py] = [Math.cos(a) * (r + 0.3), y + Math.sin(a) * (r + 0.3)];
    if (py > 0.1)
      k.add(tube(0.065, 0.065, 0.1, 6).rotateX(Math.PI / 2), STUFF.dark, place(px, py, z + 0.14));
  }
  for (let d = 1.6; d < long; d += 1.6)
    k.add(new THREE.TorusGeometry(r - 0.02, 0.07, 8, 64), STUFF.dark, place(0, y, z - d));
}

function stage(k: Kit) {
  const { y, r, z } = STAGE;
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, Math.PI, false);
  const deck = new THREE.ExtrudeGeometry(s, { depth: y, bevelEnabled: false, curveSegments: 40 });
  k.add(deck.rotateX(Math.PI / 2).translate(0, y, z), STUFF.wood);
  // Planks go on inside the pipe.
  k.add(box(4.1, 0.1, PIPE.long).translate(0, y - 0.05, z - PIPE.long / 2), STUFF.wood);
  const rim = new THREE.TorusGeometry(r, 0.035, 8, 60, Math.PI).rotateX(Math.PI / 2);
  k.add(rim, STUFF.brass, place(0, y - 0.02, z));
  // Low shells for the footlights.
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.22 + 0.14 * i);
    const at = place(
      Math.cos(a) * (r - 0.18),
      y,
      z + Math.sin(a) * (r - 0.18),
      Math.atan2(Math.cos(a), Math.sin(a)),
    );
    k.add(new THREE.SphereGeometry(0.12, 18, 10, 0, Math.PI, 0, Math.PI / 2), STUFF.brass, at);
    k.add(
      new THREE.SphereGeometry(0.035, 10, 8),
      { ...STUFF.bulb, glow: 2 },
      at.clone().multiply(place(0, 0.04, -0.03)),
    );
  }
}

function bar(k: Kit) {
  const { x, from, to, high, deep } = BAR;
  const mid = (from + to) / 2;
  const long = to - from;
  const front = x - deep / 2;
  k.add(box(deep, 0.07, long + 0.2), LOOKS.mahogany, place(x, high, mid));
  k.add(box(deep - 0.16, high - 0.06, long), LOOKS.mahogany, place(x + 0.03, high / 2, mid));
  k.add(
    tube(0.03, 0.03, long + 0.2, 12).rotateX(Math.PI / 2),
    STUFF.brass,
    place(front - 0.02, high - 0.02, mid),
  );
  k.add(
    tube(0.026, 0.026, long, 12).rotateX(Math.PI / 2),
    STUFF.brass,
    place(front - 0.16, 0.2, mid),
  );
  // Raised panels in its front, a brass foot under each post.
  const n = 9;
  for (let i = 0; i < n; i++) {
    const z = from + ((i + 0.5) / n) * long;
    k.add(box(0.05, 0.66, long / n - 0.24), STUFF.wall, place(front + 0.06, 0.58, z));
    k.add(
      box(0.09, high - 0.1, 0.1),
      LOOKS.mahogany,
      place(front + 0.06, high / 2, z - long / n / 2),
    );
    k.add(bend([V(front + 0.05, 0.2, z), V(front - 0.16, 0.2, z)], 0.016, 0.1, 6), STUFF.brass);
  }
  for (const z of STOOLS) stool(k, place(front - 0.5, 0, z));
  // Behind it: three arched bays, a mirror in each, shelves of bottles before them.
  const wall = 6.12;
  k.add(box(0.5, 0.95, long), LOOKS.mahogany, place(wall - 0.2, 0.47, mid));
  k.add(box(0.56, 0.05, long + 0.1), LOOKS.mahogany, place(wall - 0.2, 0.96, mid));
  const bay = long / 3;
  for (let i = 0; i < 3; i++) {
    const z = from + (i + 0.5) * bay;
    const w = bay - 0.34;
    const face = place(wall, 0.98, z, -Math.PI / 2);
    const arch = (r: number, up: number) => {
      const s = new THREE.Shape();
      s.moveTo(-r, 0);
      s.lineTo(-r, up);
      s.absellipse(0, up, r, 0.62 * (r / (w / 2)), Math.PI, 0, true);
      s.lineTo(r, 0);
      return s;
    };
    const frame = arch(w / 2 + 0.12, 1.25);
    frame.holes.push(new THREE.Path(arch(w / 2, 1.25).getPoints(24)));
    k.add(
      new THREE.ExtrudeGeometry(frame, {
        depth: 0.12,
        bevelSize: 0.02,
        bevelThickness: 0.02,
        bevelSegments: 2,
        curveSegments: 24,
      }),
      LOOKS.mahogany,
      face,
    );
    k.add(
      new THREE.ShapeGeometry(arch(w / 2, 1.25), 24),
      { colour: '#a87a48', metal: 1, rough: 0.13, wood: -1 },
      face,
    );
    for (let l = 0; l < 3; l++) {
      const y = l * 0.46;
      if (l)
        k.add(box(w, 0.025, 0.16), LOOKS.mahogany, face.clone().multiply(place(0, y - 0.013, 0.1)));
      if (l)
        k.add(
          box(w, 0.012, 0.012),
          { ...STUFF.lamp, glow: 1.6 },
          face.clone().multiply(place(0, y - 0.03, 0.03)),
        );
      bottles(
        k,
        face.clone().multiply(place(0, 0, 0.1)),
        w * (l === 2 ? 0.86 : 0.96),
        y,
        31 + i * 7 + l * 3,
        0.3,
      );
    }
    if (i < 2) {
      const at = place(wall - 0.06, 0.98, z + bay / 2, -Math.PI / 2);
      k.add(
        lathe(
          [
            [0.09, 0],
            [0.06, 0.06],
            [0.055, 1.5],
            [0.1, 1.6],
            [0, 1.62],
          ],
          18,
        ),
        LOOKS.mahogany,
        at,
      );
    }
  }
  // Taps in the shape of valves, glasses upside down, a till.
  for (let i = 0; i < 4; i++) {
    const at = place(x + 0.05, high + 0.035, mid + 0.6 + i * 0.16, -Math.PI / 2);
    inAt(k, at).add(tube(0.022, 0.028, 0.34, 12), STUFF.brass, 0, 0.17);
    inAt(k, at).add(
      bend([V(0, 0.3, 0), V(0, 0.32, -0.12), V(0, 0.24, -0.15)], 0.012, 0.03, 8),
      STUFF.brass,
    );
    inAt(k, at).put(new THREE.TorusGeometry(0.05, 0.009, 6, 20), LOOKS.oxblood, place(0, 0.4, 0));
  }
  for (const [z, a] of [
    [-4.6, 1],
    [-2.45, 2],
    [-0.4, 1],
    [1.5, 1],
    [3.6, 2],
  ] as const)
    for (let i = 0; i < a; i++) tumbler(k, place(x - 0.12, high + 0.035, z + i * 0.17), 0, 0, 0);
  for (const z of [-3.9, -1.5, 3]) tableLamp(k, place(x + 0.12, high + 0.035, z), 1.25);
}

/** The lamp: trumpets' and trombones' bells, hung mouth down from one ring. */
function horns(k: Kit) {
  const { x, y, z } = LAMP;
  const top = ROOM.crown;
  k.add(tube(0.03, 0.03, top - y - 0.5, 10), STUFF.brass, place(x, (top + y + 0.5) / 2, z));
  k.add(
    lathe(
      [
        [0, 0.62],
        [0.05, 0.6],
        [0.16, 0.42],
        [0.1, 0.2],
        [0, 0.16],
      ],
      24,
    ),
    STUFF.brass,
    place(x, y + 0.05, z),
  );
  for (const [n, r, up, size, lean] of [
    [10, 0.92, 0.1, 0.2, 0.3],
    [5, 0.42, -0.24, 0.24, 0.12],
  ] as const) {
    k.add(hoop(r * 0.86, 0.018, 60), STUFF.brass, place(x, y + up + 0.52, z));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + up;
      const big = size * (i % 2 ? 0.86 : 1.08);
      const at = new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(-lean, a, 0, 'YXZ'))
        .setPosition(x + Math.sin(a) * r, y + up, z + Math.cos(a) * r);
      horn(k, at, big);
      const [s, c] = [Math.sin(a), Math.cos(a)];
      k.add(
        bend(
          [
            V(x + s * r * 0.84, y + up + 0.55, z + c * r * 0.84),
            V(x + s * r * 0.4, y + up + 0.72, z + c * r * 0.4),
            V(x + s * 0.06, y + 0.42, z + c * 0.06),
          ],
          0.014,
          0.08,
          6,
        ),
        STUFF.brass,
      );
    }
  }
}

/** Down from the street: an iron stair that winds round one post. */
function stair(k: Kit) {
  const { x, z, r, high } = STAIR;
  const n = 23;
  k.add(tube(0.07, 0.07, high + 1, 12), LOOKS.iron, place(x, (high + 1) / 2, z));
  const rail: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const a = 0.5 + i * 0.36;
    const y = ((i + 1) / n) * high;
    const s = new THREE.Shape();
    s.moveTo(0, -0.05);
    s.lineTo(r, -0.2);
    s.lineTo(r, 0.24);
    s.lineTo(0, 0.05);
    const step = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).rotateX(
      -Math.PI / 2,
    );
    k.add(step, LOOKS.iron, place(x, y, z, a));
    const [ox, oz] = [x + Math.cos(a) * r, z - Math.sin(a) * r];
    k.add(tube(0.012, 0.012, 0.95, 6), LOOKS.iron, place(ox, y + 0.47, oz));
    rail.push(V(ox, y + 0.95, oz));
  }
  k.add(bend(rail, 0.024, 0.08, 8), STUFF.brass);
}

/** The pump: its wheel half in the floor, the rod, the cylinder. What turns comes back by itself. */
function pump(k: Kit, moving: Kit) {
  const { r } = WHEEL;
  const iron = { colour: '#3a2015', metal: 0.8, rough: 0.5 };
  moving.add(new THREE.TorusGeometry(r, 0.12, 12, 90), iron);
  moving.add(new THREE.TorusGeometry(r - 0.02, 0.075, 8, 90).scale(1, 1, 2.2), STUFF.dark);
  moving.add(tube(0.24, 0.24, 0.34, 24).rotateX(Math.PI / 2), STUFF.brass);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    moving.add(
      bend(
        [
          V(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0),
          V(Math.cos(a + 0.16) * r * 0.55, Math.sin(a + 0.16) * r * 0.55, 0),
          V(Math.cos(a) * r, Math.sin(a) * r, 0),
        ],
        0.06,
        0.1,
        8,
      ),
      iron,
    );
  }
  moving.add(tube(0.07, 0.07, 0.34, 14).rotateX(Math.PI / 2), STUFF.brass, place(0.62, 0, 0.2));
  // The bed it stands in, and the two cylinders with their gauges.
  const { x, y, z } = WHEEL;
  k.add(box(0.5, 1.2, 0.5), STUFF.post, place(x - 0.1, 0.6, z));
  for (const s of [-1, 1]) k.add(box(0.14, 1.6, 0.5), iron, place(x + s * 0.28, 0.8, z));
  for (const [dz, h, w] of [
    [-2.55, 2.1, 0.42],
    [2.5, 1.7, 0.5],
  ] as const) {
    k.add(
      lathe(
        [
          [0, h],
          [w * 0.6, h],
          [w, h - 0.12],
          [w, 0.2],
          [w * 1.15, 0.16],
          [w * 1.15, 0],
          [0, 0],
        ],
        36,
      ),
      { ...STUFF.roof, colour: '#8a4a20' },
      place(x, 0, z + dz),
    );
    for (const u of [0.3, 0.6, 0.88])
      k.add(hoop(w + 0.01, 0.028, 36), STUFF.brass, place(x, h * u, z + dz));
    k.add(
      tube(0.15, 0.15, 0.07, 26).rotateZ(Math.PI / 2),
      STUFF.brass,
      place(x + w + 0.04, h * 0.74, z + dz),
    );
    k.add(
      tube(0.125, 0.125, 0.012, 26).rotateZ(Math.PI / 2),
      { ...LOOKS.ivory, glow: 0.35 },
      place(x + w + 0.08, h * 0.74, z + dz),
    );
    k.add(
      box(0.008, 0.1, 0.01).rotateX(0.7),
      LOOKS.lacquer,
      place(x + w + 0.09, h * 0.74 + 0.03, z + dz),
    );
    k.add(
      bend(
        [V(x, h, z + dz), V(x, h + 0.7, z + dz), V(x - 0.4, h + 1.2, z + dz), V(-6.0, 3.2, z + dz)],
        0.11,
        0.1,
        14,
      ),
      STUFF.dark,
    );
  }
  void y;
}

function pipes(k: Kit) {
  for (const [x, y, r, stuff] of [
    [-5.75, 3.45, 0.2, STUFF.dark],
    [-5.35, 3.95, 0.12, STUFF.brass],
    [-5.98, 3.0, 0.09, STUFF.post],
    [5.45, 3.9, 0.15, STUFF.dark],
  ] as const) {
    k.add(tube(r, r, ROOM.to - ROOM.from, 20).rotateX(Math.PI / 2), stuff, place(x, y, 0));
    for (let z = -8.4; z < 10; z += 2.4) {
      k.add(new THREE.TorusGeometry(r + 0.015, 0.03, 8, 24), STUFF.dark, place(x, y, z));
      k.add(new THREE.TorusGeometry(r + 0.015, 0.03, 8, 24), STUFF.dark, place(x, y, z + 0.09));
    }
  }
  for (const [x, y, z] of [
    [-5.35, 3.95, -3.2],
    [5.45, 3.9, 6.2],
  ]) {
    const at = place(x + (x < 0 ? 0.25 : -0.25), y, z, Math.PI / 2);
    k.add(new THREE.TorusGeometry(0.19, 0.02, 8, 30), LOOKS.oxblood, at);
    for (let i = 0; i < 3; i++)
      k.add(box(0.36, 0.022, 0.018).rotateZ((i * Math.PI) / 3), LOOKS.oxblood, at);
  }
}

/** A leather bench along the wall, buttoned. */
function booth(k: Kit, z: number, long: number) {
  const x = -5.75;
  k.add(box(0.72, 0.3, long), LOOKS.mahogany, place(x, 0.15, z));
  k.add(box(0.7, 0.17, long - 0.05), LOOKS.oxblood, place(x + 0.02, 0.38, z));
  const n = Math.round(long / 0.24);
  for (let i = 0; i < n; i++) {
    const at = z - long / 2 + ((i + 0.5) / n) * long;
    k.add(
      new THREE.CapsuleGeometry(long / n / 1.9, 0.62, 6, 12),
      LOOKS.oxblood,
      place(x - 0.28, 0.85, at),
    );
  }
  k.add(box(0.2, 0.07, long + 0.06), LOOKS.mahogany, place(x - 0.28, 1.31, z));
}

/** The curtain drawn back from the pipe's mouth. */
function curtain(s: 1 | -1): THREE.BufferGeometry {
  const [n, m] = [90, 24];
  const [at, idx]: [number[], number[]] = [[], []];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const v = j / m;
      // Held in by a cord a third of the way up.
      const tie = Math.exp(-((v - 0.36) ** 2) / 0.03);
      const w = 1.65 * (1 - 0.62 * tie) * (0.72 + 0.4 * v);
      const x = 4.35 - u * w - (v > 0.36 ? (v - 0.36) ** 2 * 1.1 * u : 0);
      const fold =
        Math.sin(u * TAU * 7 + v * 1.2) * 0.075 * (1 - 0.5 * tie) + Math.sin(u * TAU * 15) * 0.02;
      at.push(
        s * x,
        0.04 + v * 4.6 - (v === 1 ? 0.12 * Math.sin(u * Math.PI) : 0),
        ROOM.from + 0.42 + fold,
      );
      if (i < n && j < m) {
        const a = j * (n + 1) + i;
        idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Those who have played here, and what the city was. */
const WALL: Hung[] = [
  { of: 'saxophone', x: 0, y: 1.95, wide: 1.1, wood: LOOKS.lacquer },
  { of: 'family', x: 1.2, y: 2.2, wide: 0.74, tilt: 0.02 },
  { of: 'train', x: 1.14, y: 1.52, wide: 0.62, tilt: -0.015 },
  { of: 'fight', x: -1.14, y: 2.2, wide: 0.68, tilt: -0.02 },
  { of: 'ring', x: -1.1, y: 1.56, wide: 0.6 },
  { of: 'clock', x: 0.05, y: 2.78, wide: 0.6 },
  { of: 'four', x: 2.05, y: 1.86, wide: 0.6, tilt: 0.03, wood: LOOKS.lacquer },
  { of: 'captain', x: -1.96, y: 1.88, wide: 0.6, tilt: 0.02 },
];

export interface Bar {
  group: THREE.Group;
  /** Everything that must wear the room's own light once it is known. */
  dress(env: THREE.Texture): void;
  update(t: number): void;
}

export interface CellarOpts {
  /** Every curve as round as in the pictures. */
  fine?: boolean;
  /** How many times as big as it is drawn. */
  size?: number;
  /** How many of its lamps give light of their own: all for a picture, fewer to walk in. */
  lamps?: 'all' | 'most' | 'few';
}

export function cellar({ fine = true, size = 1, lamps = 'all' }: CellarOpts = {}): Bar {
  const group = new THREE.Group();
  group.scale.setScalar(size);
  const clock = { value: 0 };
  const wood = skin(null, fine);
  const mats: THREE.MeshStandardMaterial[] = [wood];
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, casts = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = casts;
    o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const worn = (m: THREE.MeshStandardMaterial) => {
    mats.push(m);
    return m;
  };
  const wallSkin = worn(brick());
  vault((g) => mesh(g, wallSkin, false));
  const floor = new THREE.PlaneGeometry(ROOM.half * 2, ROOM.to - ROOM.from).rotateX(-Math.PI / 2);
  const st = floor.attributes.uv;
  for (let i = 0; i < st.count; i++)
    st.setXY(i, st.getX(i) * ROOM.half * 2, st.getY(i) * (ROOM.to - ROOM.from));
  mesh(floor, worn(tiles()), false);
  const copper = worn(riveted());
  const long = new THREE.CylinderGeometry(PIPE.r, PIPE.r, PIPE.long, 90, 24, true).rotateX(
    Math.PI / 2,
  );
  const pu = long.attributes.uv;
  for (let i = 0; i < pu.count; i++) pu.setXY(i, pu.getX(i) * TAU * PIPE.r, pu.getY(i) * PIPE.long);
  mesh(long.translate(0, PIPE.y, ROOM.from - PIPE.long / 2), copper, false);
  mesh(
    new THREE.CircleGeometry(PIPE.r, 48).translate(0, PIPE.y, ROOM.from - PIPE.long),
    worn(velvet('vec3(0.02, 0.006, 0.004)')),
    false,
  );
  const cloth = worn(velvet());
  for (const s of [-1, 1] as const) mesh(curtain(s), cloth);

  const k = new Kit(fine);
  greatPipe(k);
  stage(k);
  bar(k);
  horns(k);
  stair(k);
  pipes(k);
  booth(k, -4.4, 3.2);
  booth(k, 5.0, 2.4);
  for (const t of TABLES) {
    table(k, place(t.x, 0, t.z));
    for (const a of t.seats) {
      chair(k, place(t.x + Math.sin(a) * SEAT, 0, t.z + Math.cos(a) * SEAT, a + Math.PI));
      tumbler(
        k,
        place(t.x + Math.sin(a + 0.35) * 0.23, 0.72, t.z + Math.cos(a + 0.35) * 0.23),
        0,
        0,
        0,
      );
    }
  }
  table(k, place(-4.75, 0, -4.4), { r: 0.4 });
  table(k, place(-4.75, 0, 5), { r: 0.4 });
  piano(k, place(-1.95, STAGE.y, STAGE.z + 0.35, 0.95));
  drums(k, place(0.35, STAGE.y, STAGE.z - 1.9), {
    colour: '#7a1c10',
    metal: 0.3,
    rough: 0.18,
    wood: -1,
  });
  microphone(k, place(0.1, STAGE.y, STAGE.z + 2.35), 1.5);
  const tubes = new Kit(fine);
  // Its name goes round the mouth of the pipe, letter by letter.
  [...'THE SUMP'].forEach((c, i) => {
    if (c === ' ') return;
    const a = (3.6 - i) * 0.155;
    const [s, r] = [Math.sin(a), PIPE.r + 0.27];
    const at = new THREE.Matrix4()
      .makeRotationZ(a)
      .setPosition(-s * r, PIPE.y + Math.cos(a) * r, ROOM.from + 0.24);
    neon(tubes, k, c, 0.36, at, lit(NEON.red), LOOKS.iron, 0.017);
  });
  // One cold line in all this warmth: the edge of the pipe itself.
  tubes.add(
    new THREE.TorusGeometry(PIPE.r - 0.05, 0.018, 8, 120),
    lit(NEON.teal),
    place(0, PIPE.y, ROOM.from + 0.16),
  );
  const moving = new Kit(fine);
  pump(k, moving);
  mesh(hang(k, place(1.0, 0, ROOM.to - 0.03, Math.PI), WALL), worn(photoSkin()));
  mesh(k.done(), wood);
  mesh(tubes.done(), neonSkin(), false);
  const wheel = mesh(moving.done(), wood);
  wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  wheel.rotation.order = 'YXZ';
  wheel.rotation.y = Math.PI / 2;

  // A bigger room needs more light for the same look: as much as it thins out on its way.
  const spot = (
    c: string,
    power: number,
    from: THREE.Vector3,
    to: THREE.Vector3,
    angle: number,
    soft: number,
    shade: number,
  ) => {
    const l = new THREE.SpotLight(c, power * size ** 1.6, 24 * size, angle, soft, 1.6);
    l.position.copy(from);
    l.target.position.copy(to);
    if (shade && lamps !== 'few') {
      l.castShadow = true;
      l.shadow.mapSize.set(shade, shade);
      l.shadow.bias = -0.0006;
      l.shadow.normalBias = 0.02 * size;
      l.shadow.radius = 4;
      l.shadow.camera.near = 0.3 * size;
    }
    group.add(l, l.target);
  };
  const point = (c: string, power: number, x: number, y: number, z: number, reach: number) => {
    const l = new THREE.PointLight(c, power * size ** 1.7, reach * size, 1.7);
    l.position.set(x, y, z);
    group.add(l);
  };
  // The band; the horns over the tables; day from the street.
  spot('#ffe0b8', 190, V(0.7, 5.0, -4.6), V(0, 0.9, STAGE.z + 1.4), 0.42, 0.6, 2048);
  spot('#ffc890', 80, V(LAMP.x, LAMP.y - 0.3, LAMP.z), V(LAMP.x, 0, LAMP.z), 1.25, 0.9, 2048);
  spot('#cfe0cc', 420, V(STAIR.x, 6.6, STAIR.z), V(STAIR.x, 0, STAIR.z), 0.26, 0.5, 1024);
  point('#ffb878', 9, LAMP.x, LAMP.y + 0.1, LAMP.z, 11);
  point('#ff6a2c', 46, 0, 2.2, ROOM.from - 6.4, 11);
  if (lamps === 'few') {
    point('#ffbe78', 20, 5.3, 2.1, -0.3, 8);
    point('#ff8030', 14, -4.4, 1.6, -1.6, 7);
  } else {
    point('#ff7a2a', 14, 0, 0.75, STAGE.z + 3.0, 4.5);
    for (const z of [-3.6, -0.3, 3]) point('#ffbe78', 9, 5.55, 2.0, z, 5.5);
    point('#ff8030', 9, -4.6, 1.5, -4.4, 4);
    point('#ff8030', 7, -4.6, 1.5, 5, 4);
    spot('#ffd8a8', 55, V(1, 4.7, 7.2), V(1, 1.9, 10), 0.62, 0.8, 0);
  }
  if (lamps === 'all') {
    point('#5fd8b0', 5, 0, 3.6, ROOM.from + 0.7, 6);
    for (const { x, z } of TABLES) point('#ff7a2c', 2.6, x, 1.02, z, 2.6);
  }
  group.add(new THREE.HemisphereLight('#5a4434', '#1c120c', lamps === 'few' ? 0.7 : 0.35));

  const cone = beam(0.12, 2.1, 5.6, '#ffc58a', 0.11, clock);
  cone.position.set(0.7, 5.0, -4.6);
  cone.quaternion.setFromUnitVectors(V(0, -1, 0), V(-0.7, -4.1, -3.9).normalize());
  const day = beam(0.62, 1.25, 5.8, '#c9d2b4', 0.13, clock);
  day.position.set(STAIR.x, 5.8, STAIR.z);
  group.add(cone, day);
  group.add(
    haze(
      [
        { at: [0, 3.2, -8], wide: 7, high: 2.6, k: 0.1 },
        { at: [-1, 2.4, -4], wide: 8, high: 2.2, k: 0.05 },
        { at: [1.5, 3.1, -1], wide: 8, high: 2, k: 0.055 },
        { at: [-2.5, 2.6, 3], wide: 7, high: 2, k: 0.04 },
        { at: [0, 1.6, ROOM.from - 4], wide: 5, high: 3, k: 0.16 },
      ],
      '#ff9a55',
      clock,
      size,
    ),
  );
  return {
    group,
    dress(env) {
      for (const m of mats) {
        m.envMap = env;
        m.envMapIntensity = 1;
        m.needsUpdate = true;
      }
    },
    update(t) {
      clock.value = t;
      // One turn to two bars of the band, heavier as the rod goes down.
      const turn = (t * TAU) / (TUNE.beat * 8);
      wheel.rotation.z = turn + 0.16 * Math.sin(turn);
    },
  };
}
