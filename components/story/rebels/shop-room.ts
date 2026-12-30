/**
 * The bikers' shop (docs/specs/drive-story-rebels.md): an iron hangar with its door open on the desert.
 * Your bike is up on a lift in the middle; round it hang a bench, a wall of tools in the order of their
 * size, tires, rockets, and a chopper on chains. Metres of the room, before it is scaled.
 */

import * as THREE from 'three';
import { CHROME, IRON, pot } from '@/components/biker-bar/games';
import { chain } from '@/components/biker-bar/room';
import { evening, leather } from '@/components/biker-bar/skins';
import { box, inAt, LOOKS, lathe, stool } from '@/components/jazz/furniture';
import { lit, NEON, neon, neonSkin } from '@/components/jazz/neon';
import { beam, haze, worked } from '@/components/jazz/skins';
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
import { tireShape } from '@/components/space/scrapyard';
import { drinks } from './drum';

export const HALL = { x: 4.6, back: -4, front: 4.4, high: 3.7 } as const;
/** The open door in the wall at -x. */
const DOOR = { from: -2.7, to: 2.3, high: 3.05 } as const;
/** Your bike's lift: where, and how high it holds the bike. */
export const LIFT = { at: [0.35, -1.15] as [number, number], high: 0.52 } as const;
/** The bike on the chains. */
export const HUNG = { at: [3.45, 1.75, -1.5] as const, yaw: 0.16 };
/** Where he grinds. */
export const BENCH = { x: -1.1, z: -3.55, top: 0.94 } as const;

const RED: Stuff = { colour: '#8a2415', metal: 0.4, rough: 0.36 };
const PETROL: Stuff = { colour: '#2f4c46', metal: 0.4, rough: 0.5 };
const CREAM: Stuff = { colour: '#c4ae86', metal: 0.2, rough: 0.5 };
const RUBBER: Stuff = { colour: '#1d1815', metal: 0, rough: 0.85, wood: -1 };
const PLANK: Stuff = { colour: '#5a3219', metal: 0, rough: 0.62, wood: 1 };
const BRASS: Stuff = { colour: '#b9812f', metal: 1, rough: 0.3 };

/** Pressed iron sheets, petrol green to the height of a shoulder and cream above, rust in between. */
const sheets = () =>
  worked(
    'shop-sheets',
    `float broad = cFbm(w * 0.6 + 4.0); float worn = cFbm(w * 2.4); float fine = cFbm(w * 16.0);
     float wave = sin(p.x * 41.0); float sheet = floor(p.x / 1.53); float tone = cHash(vec3(sheet, floor(p.y / 1.9), 3.0));
     float seam = smoothstep(0.02, 0.0, abs(fract(p.x / 1.53) - 0.5) * 1.53 - 0.752) ; seam = 1.0 - seam;
     vec3 low = mix(vec3(0.028, 0.075, 0.066), vec3(0.05, 0.115, 0.095), broad); vec3 high = mix(vec3(0.4, 0.31, 0.2), vec3(0.29, 0.22, 0.14), broad);
     float line = p.y + 0.02 * (worn - 0.5); vec3 paint = mix(low, high, smoothstep(1.27, 1.275, line)); paint = mix(paint, vec3(0.33, 0.05, 0.025), step(abs(line - 1.3), 0.03));
     paint *= 0.82 + 0.36 * tone; vec3 rust = mix(vec3(0.11, 0.045, 0.022), vec3(0.3, 0.12, 0.045), fine);
     float run = smoothstep(0.52, 0.74, cFbm(vec3(p.x * 5.0, p.y * 0.55, 2.0))); float chip = smoothstep(0.56, 0.66, worn * 0.5 + fine * 0.32 + run * 0.16 + 0.1 * smoothstep(0.35, 0.0, p.y));
     c = mix(paint, rust, max(chip, run * 0.4)); c *= 0.72 + 0.28 * (wave * 0.5 + 0.5); c *= 1.0 - 0.45 * seam; c *= mix(0.6, 1.0, smoothstep(0.0, 0.5, p.y));
     m = mix(0.25, 0.5, chip); r = mix(0.5, 0.85, chip) + 0.12 * (fine - 0.5); h = wave * 0.011 + chip * -0.002 + fine * 0.002;`,
  );
/** Poured floor: oil where bikes have stood, a worn yellow line round the lift, sand by the door. */
const ground = () =>
  worked(
    'shop-floor',
    `float broad = cFbm(vec3(w.xz * 0.6, 3.0)); float mid = cFbm(vec3(w.xz * 2.6, 6.0)); float fine = cFbm(vec3(w.xz * 24.0, 1.0));
     vec2 j = abs(fract(w.xz / 2.6 + 0.5) - 0.5) * 2.6; float seam = smoothstep(0.012, 0.004, min(j.x, j.y));
     float crack = smoothstep(0.008, 0.0, abs(cFbm(vec3(w.xz * 1.3, 9.0)) - 0.5)) * smoothstep(0.5, 0.62, broad);
     c = mix(vec3(0.17, 0.125, 0.09), vec3(0.27, 0.2, 0.14), mid) * (0.75 + 0.5 * broad) * (0.85 + 0.3 * fine); r = 0.62 + 0.2 * fine; h = fine * 0.002 - max(seam, crack) * 0.006; c *= 1.0 - 0.7 * max(seam, crack);
     vec2 b = abs(w.xz - vec2(${LIFT.at[0].toFixed(2)}, ${LIFT.at[1].toFixed(2)})) - vec2(1.65, 0.85); float ring = abs(max(b.x, b.y)); float yellow = smoothstep(0.045, 0.035, ring) * smoothstep(0.36, 0.5, mid * 0.6 + fine * 0.4);
     c = mix(c, vec3(0.62, 0.36, 0.06), yellow * 0.85);
     float oil = smoothstep(0.56, 0.62, cFbm(vec3(w.xz * 1.1 + 5.0, 7.0)) + 0.14 * smoothstep(1.7, 0.2, length(w.xz - vec2(0.3, -1.0)))); c = mix(c, vec3(0.022, 0.015, 0.012), oil * 0.88); r = mix(r, 0.07, oil);
     float sand = smoothstep(-3.0, -4.6, w.x + (mid - 0.5) * 1.6); sand = max(sand, step(w.x, -4.62));
     float rip = sin(w.x * 9.0 + w.z * 3.0 + mid * 7.0) * 0.5 + 0.5; vec3 dune = mix(vec3(0.42, 0.19, 0.085), vec3(0.6, 0.31, 0.15), mid) * (0.85 + 0.25 * fine);
     c = mix(c, dune, sand); r = mix(r, 0.95, sand); h = mix(h, rip * 0.008 + fine * 0.004 + 0.01, sand);`,
  );

/** A flat wall; its uv are metres along and up. */
function wall(long: number, high: number, at: THREE.Matrix4, from = 0) {
  const g = new THREE.PlaneGeometry(long, high).translate(0, high / 2 + from, 0);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 20, p.getY(i));
  return g.applyMatrix4(at);
}

/** Ribs, beams, the rails of the door and the two of its leaves. */
function bones(k: Kit) {
  const rib: Stuff = { colour: '#4a2a1c', metal: 0.7, rough: 0.52 };
  for (const z of [HALL.back + 0.08, -2.75, 2.36, HALL.front - 0.08])
    for (const s of [-1, 1])
      k.add(box(0.12, HALL.high, 0.09), rib, place(s * (HALL.x - 0.06), HALL.high / 2, z));
  for (const x of [-3, -1, 1, 3])
    k.add(box(0.09, HALL.high, 0.1), rib, place(x, HALL.high / 2, HALL.back + 0.05));
  // Trusses: two chords and the zigzag between them.
  for (const z of [-2.75, 0, 2.36]) {
    k.add(box(HALL.x * 2, 0.07, 0.07), rib, place(0, HALL.high - 0.42, z));
    k.add(box(HALL.x * 2, 0.07, 0.07), rib, place(0, HALL.high - 0.06, z));
    for (let i = 0; i < 12; i++) {
      const x = -HALL.x + ((i + 0.5) / 12) * HALL.x * 2;
      const m = new THREE.Matrix4()
        .makeRotationZ(i % 2 ? 0.8 : -0.8)
        .setPosition(x, HALL.high - 0.24, z);
      k.add(box(0.035, 0.52, 0.035), rib, m);
    }
  }
  const x = -HALL.x + 0.12;
  k.add(box(0.08, 0.1, 9), rib, place(x, DOOR.high + 0.09, 0.1));
  // Its leaf is pushed to the front, a big 7 on it.
  const leaf = inAt(k, place(x + 0.05, 0, DOOR.to + 1.02));
  leaf.add(box(0.05, DOOR.high, 1.95), PETROL, 0, DOOR.high / 2);
  for (const y of [0.2, 1.5, 2.85]) leaf.add(box(0.03, 0.09, 1.95), rib, 0.035, y);
  const seven = [V(0, 2.4, 0.42), V(0, 2.4, -0.42), V(0, 0.75, 0.2)];
  for (const [a, b] of [
    [seven[0], seven[1]],
    [seven[1], seven[2]],
  ]) {
    const way = b.clone().sub(a);
    const m = new THREE.Matrix4()
      .makeRotationFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize()),
      )
      .setPosition(a.clone().add(b).multiplyScalar(0.5).setX(0.032));
    leaf.put(box(0.01, way.length() + 0.12, 0.2), CREAM, m);
  }
}

/** A spanner standing on the wall, its mouths up and down. */
export function wrench(k: Kit, x: number, y: number, z: number, long: number, stuff: Stuff) {
  const w = 0.012 + long * 0.05;
  k.add(box(w, long * 0.82, 0.012), stuff, place(x, y, z));
  for (const s of [-1, 1]) {
    const m = new THREE.Matrix4()
      .makeRotationZ(s > 0 ? Math.PI * 0.78 : -Math.PI * 0.22)
      .setPosition(x, y + (s * long) / 2, z);
    k.add(new THREE.TorusGeometry(w * 1.15, w * 0.55, 6, 14, Math.PI * 1.45), stuff, m);
  }
}

/** The bench under the wall of tools. */
function bench(k: Kit) {
  const { x, z, top } = BENCH;
  const a = inAt(k, place(x, 0, z));
  a.add(box(4.1, 0.08, 0.78), PLANK, 0, top - 0.04);
  for (const s of [-1.9, -0.65, 0.65, 1.9])
    a.add(box(0.09, top - 0.08, 0.6), PETROL, s, (top - 0.08) / 2);
  a.add(box(3.9, 0.04, 0.6), PLANK, 0, 0.24);
  // Drawers on one side.
  for (let i = 0; i < 3; i++) {
    a.add(box(1.16, 0.19, 0.04), i === 1 ? CREAM : RED, 1.28, 0.36 + i * 0.21, 0.34);
    a.add(box(0.3, 0.02, 0.03), CHROME, 1.28, 0.38 + i * 0.21, 0.37);
  }
  // The board, and what hangs on it, by size.
  a.add(box(4.1, 1.35, 0.03), { ...PLANK, colour: '#24150d' }, 0, 1.86, -0.37);
  for (const y of [1.18, 2.54]) a.add(box(4.16, 0.05, 0.05), PETROL, 0, y, -0.36);
  const back = z - 0.33;
  for (let i = 0; i < 13; i++) {
    const long = 0.5 - i * 0.029;
    wrench(k, x - 1.9 + i * 0.13, 2.4 - long / 2, back, long, i % 4 === 1 ? BRASS : CHROME);
  }
  for (let i = 0; i < 9; i++) {
    const long = 0.34 - i * 0.018;
    const px = x - 1.88 + i * 0.16;
    k.add(
      tube(0.017, 0.014, 0.11, 10),
      i % 3 ? RED : { ...RED, colour: '#c07a1c' },
      place(px, 1.77, back),
    );
    k.add(tube(0.006, 0.006, long, 8), CHROME, place(px, 1.71 - long / 2, back));
  }
  // Hammers, a saw, two files.
  for (let i = 0; i < 4; i++) {
    const big = 1 - i * 0.14;
    const px = x + 0.1 + i * 0.27;
    k.add(tube(0.013, 0.017, 0.4 * big, 10), PLANK, place(px, 2.18, back));
    k.add(
      tube(0.034 * big, 0.034 * big, 0.17 * big, 14).rotateZ(Math.PI / 2),
      i === 2 ? BRASS : IRON,
      place(px, 2.18 + 0.2 * big, back),
    );
  }
  const saw = new THREE.Shape([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.62, 0.05),
    new THREE.Vector2(0.62, 0.1),
    new THREE.Vector2(0, 0.17),
  ]);
  k.add(
    new THREE.ExtrudeGeometry(saw, { depth: 0.006, bevelEnabled: false }),
    CHROME,
    place(x + 1.25, 2.12, back),
  );
  k.add(box(0.13, 0.2, 0.03), PLANK, place(x + 1.2, 2.2, back));
  // Fan wheels and cogs on nails.
  for (const [px, py, r] of [
    [0.15, 1.5, 0.15],
    [0.52, 1.42, 0.1],
    [0.82, 1.56, 0.17],
    [1.25, 1.55, 0.2],
    [1.72, 1.5, 0.14],
  ]) {
    k.add(new THREE.TorusGeometry(r, 0.016, 6, 30), BRASS, place(x + px, py, back));
    k.add(tube(r * 0.24, r * 0.24, 0.03, 14).rotateX(Math.PI / 2), IRON, place(x + px, py, back));
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * TAU;
      const m = new THREE.Matrix4()
        .makeRotationZ(t)
        .multiply(new THREE.Matrix4().makeRotationY(0.6))
        .setPosition(x + px - Math.sin(t) * r * 0.6, py + Math.cos(t) * r * 0.6, back);
      k.add(box(r * 0.3, r * 0.75, 0.005), CHROME, m);
    }
  }
  // On the bench: a vice, an engine in pieces, cans.
  const v = inAt(k, place(x - 1.55, top, z + 0.2));
  v.add(tube(0.08, 0.1, 0.09, 18), IRON, 0, 0.045);
  v.add(box(0.12, 0.13, 0.13), PETROL, 0, 0.15, -0.05);
  v.add(box(0.12, 0.11, 0.05), PETROL, 0, 0.16, 0.09);
  v.add(tube(0.014, 0.014, 0.24, 10).rotateX(Math.PI / 2), CHROME, 0, 0.13, 0.12);
  v.add(tube(0.008, 0.008, 0.24, 8).rotateZ(Math.PI / 2), CHROME, 0, 0.13, 0.23);
  const e = place(x + 0.95, top, z - 0.02, 0.3);
  k.add(box(0.34, 0.16, 0.22), IRON, e.clone().multiply(place(0, 0.08, 0)));
  for (const s of [-1, 1]) {
    const m = new THREE.Matrix4().makeRotationZ(-s * 0.45).setPosition(s * 0.07, 0.14, 0);
    pot(k, e.clone().multiply(m), 0.085, 0.24, 7);
  }
  drinks(k, place(x + 1.55, top, z + 0.05, -0.3));
  for (let i = 0; i < 4; i++) {
    const c = [RED, CREAM, PETROL, BRASS][i];
    k.add(
      tube(0.045, 0.045, 0.13, 18),
      c,
      place(x - 0.35 + i * 0.12, top + 0.065, z - 0.22 + (i % 2) * 0.06),
    );
    k.add(
      tube(0.047, 0.047, 0.012, 18),
      CHROME,
      place(x - 0.35 + i * 0.12, top + 0.13, z - 0.22 + (i % 2) * 0.06),
    );
  }
}

/** Two iron ramps on a crossed frame, with your bike over it. */
function lift(k: Kit) {
  const [x, z] = LIFT.at;
  const a = inAt(k, place(x, 0, z));
  for (const s of [-1, 1]) {
    a.add(box(2.5, 0.06, 0.24), RED, 0, LIFT.high - 0.03, s * 0.24);
    a.add(box(2.5, 0.025, 0.02), CHROME, 0, LIFT.high + 0.01, s * 0.36);
    for (const t of [-1, 1]) {
      const m = new THREE.Matrix4().makeRotationZ(t * 1.31).setPosition(0, LIFT.high / 2, s * 0.24);
      a.put(box(0.05, 1.72, 0.05), IRON, m);
    }
    a.add(tube(0.03, 0.03, 0.07, 14).rotateX(Math.PI / 2), CHROME, 0, LIFT.high / 2, s * 0.24);
  }
  a.add(box(2.1, 0.05, 0.7), IRON, 0, 0.025);
  a.add(tube(0.045, 0.045, 0.75, 14).rotateZ(1.1), CHROME, 0.4, 0.22);
  // What drips from it, in a pan.
  a.add(
    lathe(
      [
        [0, 0.02],
        [0.17, 0.02],
        [0.21, 0.08],
        [0.2, 0.08],
        [0.165, 0.03],
        [0, 0.03],
      ],
      26,
    ),
    IRON,
    -0.35,
    0,
    0.62,
  );
  a.add(
    tube(0.185, 0.185, 0.004, 26),
    { colour: '#120b08', metal: 0.6, rough: 0.05, wood: -1 },
    -0.35,
    0.055,
    0.62,
  );
}

/** Tires in towers and on the wall, rockets on their shelf, his red cabinet, a drum of scrap. */
function stores(k: Kit, soft: Kit) {
  const tire = tireShape(k.fine ? 40 : 22, k.fine);
  const ring = (x: number, y: number, z: number, r: number, lean = 0, yaw = 0) => {
    const m = new THREE.Matrix4().compose(
      V(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, yaw, 0, 'YXZ')),
      V(r, r, r),
    );
    k.add(tire, RUBBER, m);
  };
  for (let i = 0; i < 6; i++)
    ring(
      -3.85 + 0.04 * Math.sin(i * 4),
      0.1 + i * 0.185,
      -3.35 + 0.04 * Math.cos(i * 5),
      0.36,
      0,
      i,
    );
  for (let i = 0; i < 3; i++)
    ring(-3.72 + 0.03 * Math.sin(i * 3), 0.1 + i * 0.2, -2.5, 0.38, 0, i * 2);
  ring(-3.35, 0.37, -2.85, 0.37, 1.3, 0.7);
  for (let i = 0; i < 3; i++) ring(4.35, 2.75, 0.9 + i * 0.85, 0.35, Math.PI / 2, Math.PI / 2);
  // A shelf of rockets and pipes on the wall at +x.
  const s = inAt(k, place(4.25, 0, 1.6, -Math.PI / 2));
  for (const y of [0.55, 1.15, 1.75]) {
    s.add(box(2.7, 0.05, 0.52), PLANK, 0, y);
    for (const t of [-1.32, 0, 1.32]) s.add(box(0.05, 0.06, 0.5), IRON, t, y - 0.05);
  }
  for (const t of [-1.32, 1.32])
    for (const d of [-0.22, 0.22]) s.add(box(0.05, 2.1, 0.05), PETROL, t, 1.05, d);
  const rocket = lathe(
    [
      [0, 0],
      [0.09, 0.01],
      [0.1, 0.05],
      [0.055, 0.12],
      [0.085, 0.17],
      [0.09, 0.4],
      [0.06, 0.52],
      [0, 0.56],
    ],
    22,
  );
  for (let i = 0; i < 6; i++)
    s.add(rocket, [RED, CHROME, CREAM][i % 3], -1.1 + i * 0.27, 1.775, 0.02 * (i % 2));
  for (let i = 0; i < 5; i++) {
    const g = lathe(
      [
        [0.03, 0],
        [0.035, 0.42],
        [0.075, 0.55],
        [0.07, 0.55],
        [0.028, 0.42],
      ],
      20,
    ).rotateX(Math.PI / 2);
    s.add(g, i % 2 ? BRASS : CHROME, -1.05 + i * 0.2, 1.255, -0.24);
  }
  // Tanks, each in its own old paint.
  for (let i = 0; i < 3; i++)
    s.add(
      new THREE.SphereGeometry(0.17, 24, 16).scale(0.85, 0.75, 1.35),
      [
        { ...RED, colour: '#6e2413' },
        { ...RED, colour: '#c98a1c' },
        { ...RED, colour: '#3d5f59' },
      ][i],
      0.18 + i * 0.42,
      1.3,
    );
  for (let i = 0; i < 5; i++) pot(k, place(4.25, 0.575, 0.55 + i * 0.4, 0), 0.12, 0.3, 6);
  // The cabinet on wheels, one drawer left open.
  const c = inAt(k, place(2.05, 0, -3.5, 0.06));
  c.add(box(0.95, 1.12, 0.5), RED, 0, 0.72);
  for (let i = 0; i < 6; i++) {
    const out = i === 3 ? 0.2 : 0;
    c.add(
      box(0.87, 0.135, 0.04 + out),
      { ...RED, colour: '#9c2c19' },
      0,
      0.28 + i * 0.165,
      0.25 + out / 2,
    );
    c.add(box(0.7, 0.016, 0.024), CHROME, 0, 0.315 + i * 0.165, 0.285 + out);
  }
  for (const [x, z] of [
    [-0.4, 0.18],
    [0.4, 0.18],
    [-0.4, -0.18],
    [0.4, -0.18],
  ])
    c.add(tube(0.07, 0.07, 0.05, 16).rotateZ(Math.PI / 2), RUBBER, x, 0.08, z);
  // Cups he has won: a piston on a cog.
  for (let i = 0; i < 3; i++) {
    const t = inAt(k, place(1.76 + i * 0.29, 1.28, -3.5));
    t.add(tube(0.07, 0.08, 0.05, 20), IRON, 0, 0.025);
    t.add(tube(0.012, 0.012, 0.12, 10), BRASS, 0, 0.1);
    t.add(
      lathe(
        [
          [0.02, 0],
          [0.07, 0.05],
          [0.085, 0.14],
          [0.08, 0.14],
          [0.065, 0.055],
          [0, 0.02],
        ],
        22,
      ),
      BRASS,
      0,
      0.15,
    );
    for (const e of [-1, 1])
      t.add(new THREE.TorusGeometry(0.035, 0.008, 6, 14), BRASS, e * 0.095, 0.23);
  }
  // A drum with pipes sticking out.
  const d = inAt(k, place(3.35, 0, -3.35));
  d.add(tube(0.29, 0.29, 0.85, 34, true), PETROL, 0, 0.425);
  for (const y of [0.02, 0.29, 0.57, 0.85]) d.add(hoop(0.293, 0.012, 34), IRON, 0, y);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(0.13 * Math.sin(i * 2.4), 0, 0.15 * Math.cos(i * 2.4)))
      .setPosition(0.14 * Math.cos(i * 2.4), 0.8, 0.14 * Math.sin(i * 2.4));
    d.put(
      tube(0.022, 0.022, 1.1 + 0.3 * Math.sin(i * 7), 12, true),
      [CHROME, IRON, BRASS][i % 3],
      m,
    );
  }
  stool(k, place(-1.95, 0, -2.75), 0.62, RED);
  // An old seat out of a ship to wait on, by the shelf.
  const w = place(3.75, 0, 3.6, -2.3);
  inAt(soft, w).add(box(1.1, 0.2, 0.55), LOOKS.oxblood, 0, 0.42);
  inAt(soft, w).add(box(1.1, 0.6, 0.16), LOOKS.oxblood, 0, 0.78, -0.27);
  for (const e of [-0.5, 0.5]) inAt(k, w).add(box(0.07, 0.34, 0.5), IRON, e, 0.17);
}

export interface BikerShop {
  group: THREE.Group;
  /** Metal and glass throw this back. */
  dress(env: THREE.Texture | null): void;
  /** Seconds; how hard he welds (0 to 1). */
  update(t: number, arc: number): void;
}

export function bikerShop({ fine = true, few = false, size = 1 } = {}): BikerShop {
  const group = new THREE.Group();
  group.scale.setScalar(size);
  const clock = { value: 0 };
  const mats: THREE.MeshStandardMaterial[] = [];
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shade = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = shade;
    group.add(o);
    return o;
  };
  const worn = <M extends THREE.MeshStandardMaterial>(m: M) => {
    mats.push(m);
    return m;
  };
  const iron = worn(sheets());
  const deep = HALL.front - HALL.back;
  const mid = (HALL.front + HALL.back) / 2;
  const left = place(-HALL.x, 0, 0, Math.PI / 2);
  const side = (from: number, to: number, low = 0) =>
    mesh(
      wall(to - from, HALL.high - low, left.clone().multiply(place(-(from + to) / 2, 0, 0)), low),
      iron,
    );
  mesh(wall(HALL.x * 2, HALL.high, place(0, 0, HALL.back)), iron);
  mesh(wall(HALL.x * 2, HALL.high, place(0, 0, HALL.front, Math.PI)), iron);
  mesh(wall(deep, HALL.high, place(HALL.x, 0, mid, -Math.PI / 2)), iron);
  side(HALL.back, DOOR.from);
  side(DOOR.to, HALL.front);
  side(DOOR.from, DOOR.to, DOOR.high);
  const roof = wall(HALL.x * 2, deep, new THREE.Matrix4());
  mesh(roof.rotateX(Math.PI / 2).translate(0, HALL.high, HALL.back), iron);
  mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), worn(ground())).castShadow = false;
  group.add(evening());

  const [k, glass, soft] = [new Kit(fine), new Kit(fine), new Kit(fine)];
  bones(k);
  bench(k);
  lift(k);
  stores(k, soft);
  k.add(
    box(2.5, 0.62, 0.05),
    { ...PETROL, colour: '#10201d' },
    place(-1.1, 3.02, HALL.back + 0.12),
  );
  neon(glass, k, 'THE PUMP', 0.36, place(-1.1, 3.06, HALL.back + 0.19), lit(NEON.red), IRON);
  const wire = [V(-2.2, 2.8, -3.82), V(-1.1, 2.76, -3.81), V(0, 2.8, -3.82)];
  glass.add(bend(wire, 0.012, 0.06, 8), lit(NEON.teal));
  // The bike over your heads.
  const [hx, hy, hz] = HUNG.at;
  for (const d of [-0.62, 0.62]) {
    const p = V(hx + Math.sin(HUNG.yaw) * d, hy + 0.55, hz + Math.cos(HUNG.yaw) * d);
    chain(k, V(p.x, HALL.high - 0.1, p.z), p, 0.03);
  }
  // Lamps on long rods, one over the lift, one over the bench.
  const [lx, lz] = LIFT.at;
  const lamps: [number, number, number][] = [
    [lx - 0.2, 2.62, lz + 0.35],
    [BENCH.x - 0.5, 2.7, BENCH.z + 0.75],
  ];
  for (const [x, y, z] of lamps) {
    const l = inAt(k, place(x, y, z));
    l.add(
      lathe(
        [
          [0.3, 0],
          [0.27, 0.05],
          [0.09, 0.17],
          [0.05, 0.26],
          [0, 0.27],
        ],
        36,
      ),
      PETROL,
    );
    l.add(
      lathe(
        [
          [0.292, 0.003],
          [0.262, 0.045],
          [0.06, 0.15],
        ],
        36,
      ),
      { ...CREAM, metal: 0, glow: 0.18, wood: -1 },
    );
    l.add(new THREE.SphereGeometry(0.045, 16, 12), { ...STUFF.bulb, glow: 3 }, 0, 0.06);
    l.add(tube(0.007, 0.007, HALL.high - y - 0.26, 6), IRON, 0, 0.26 + (HALL.high - y - 0.26) / 2);
  }
  mesh(k.done(), worn(skin(null, fine)));
  mesh(soft.done(), worn(leather()));
  mesh(glass.done(), neonSkin(), false);

  const [, beside] = lamps;
  const spot = (
    c: string,
    power: number,
    from: THREE.Vector3,
    to: THREE.Vector3,
    angle: number,
    shade: number,
  ) => {
    const s = new THREE.SpotLight(c, power * size ** 1.6, 0, angle, 0.75, 1.6);
    s.position.copy(from);
    s.target.position.copy(to);
    if (shade && !few) {
      s.castShadow = true;
      s.shadow.mapSize.set(shade, shade);
      s.shadow.bias = -0.0006;
      s.shadow.normalBias = 0.02 * size;
      s.shadow.camera.near = 0.15 * size;
    }
    group.add(s, s.target);
    return s;
  };
  const point = (c: string, power: number, at: readonly number[], reach: number) => {
    const p = new THREE.PointLight(c, power * size ** 1.7, reach * size, 1.7);
    p.position.set(at[0], at[1], at[2]);
    group.add(p);
    return p;
  };
  if (few) spot('#ff9a4e', 700, V(-13, 5.6, 5), V(0, 0.4, -0.6), 0.2, 0);
  else {
    const sun = new THREE.DirectionalLight('#ff9a4e', 5.5);
    sun.position.set(-26, 7.6, 10.9);
    sun.target.position.set(0, 0.6, -0.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03 * size;
    const w = 7 * size;
    Object.assign(sun.shadow.camera, {
      left: -w,
      right: w,
      top: w,
      bottom: -w,
      near: 2 * size,
      far: 60 * size,
    });
    group.add(sun, sun.target);
  }
  // Over the lift the lamp moves with those who stand under it.
  spot('#ffe0b4', 60, V(lx - 0.2, 2.6, lz + 0.35), V(lx, 0.2, lz + 0.4), 1.12, 1024).name = 'live';
  spot('#ffdcae', 40, V(beside[0], 2.66, beside[2]), V(beside[0], 0.6, BENCH.z), 1.1, 0);
  const cone = beam(0.26, 1.35, 2.2, '#ffc488', 0.1, clock);
  cone.position.set(lx - 0.2, 2.6, lz + 0.35);
  group.add(cone);
  point('#ff4a1c', 5, [-1.1, 3, HALL.back + 0.6], 5);
  point('#ffce9a', 16, [2.6, 2.7, 1.4], 7);
  point('#ffd9ae', 9, [0.2, 2.2, 2.3], 5);
  const arcAt = point('#ffd9b0', 0, [BENCH.x - 0.45, 1.25, BENCH.z + 0.45], 6);
  group.add(new THREE.HemisphereLight('#b0927a', '#4a3224', few ? 1.2 : 0.8));
  group.add(
    haze(
      [
        { at: [-3.2, 1.5, 0.2], wide: 5, high: 3, k: 0.14 },
        { at: [0.5, 2.4, -1.6], wide: 6, high: 1.8, k: 0.08 },
        { at: [3, 2, 1.4], wide: 4, high: 2, k: 0.07 },
      ],
      '#ff9a60',
      clock,
      size,
    ),
  );
  return {
    group,
    dress(env) {
      for (const m of mats) m.envMap = env;
    },
    update(t, arc) {
      clock.value = t;
      arcAt.intensity = arc * (26 + 16 * Math.sin(t * 61) + 10 * Math.sin(t * 97)) * size ** 1.7;
    },
  };
}
