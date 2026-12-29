/**
 * Inside the black dome: the hall of the communists' generals (docs/specs/drive-communist-insides.md).
 * One straight way from the gate to the general's chair: the doors, the two bears, a red carpet between
 * soldiers, stone pillars with their lamps, and behind him a window that is a star. The dome was a fuel
 * tank once: its ribs and round windows are still there. The gate is at +z; one of its metres is one
 * and a half in the game.
 */

import * as THREE from 'three';
import { ball, bottles, box, inAt, LOOKS, lathe, tumbler } from '@/components/jazz/furniture';
import { type Hung, hang, photoSkin } from '@/components/jazz/photos';
import { beam, velvet } from '@/components/jazz/skins';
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
import { HALL, STEPS } from '@/lib/art/communist-insides';
import { bearStone } from './bear';
import {
  type Many,
  Mirror,
  odd,
  PAINT,
  Room,
  radiator,
  stained,
  starLine,
  starPlate,
  starShape,
  worked,
} from './room';

/** The dome's shell, its drum, the way in (half as wide), the pillars, the general's floor. */
export const STAR = { y: 6.9, r: 2.7 } as const;

const { brass, cream, iron, wood, leather, red } = PAINT;
/** The pillars: brown stone, nearly black, as the domes are outside. */
const stone: Stuff = { colour: '#4a3428', metal: 0, rough: 0.2, wood: -1 };
const DARK: Stuff = { colour: '#1f1410', metal: 0, rough: 0.2, wood: -1 };
const BRONZE: Stuff = { colour: '#6b4526', metal: 0.9, rough: 0.42 };

/** Slabs of dark red stone with ochre lines between them, polished by boots. */
const floorLook = `vec2 b = w.xz / 1.7; vec2 id = floor(b); vec2 f = fract(b); vec2 q = min(f, 1.0 - f) * 1.7; float t = cHash(vec3(id, 3.0));
  float worn = cFbm(vec3(w.xz * 1.6, 1.0)); float vein = smoothstep(0.035, 0.0, abs(cFbm(vec3(w.xz * 1.1 + id * 7.0, 2.0)) - 0.5));
  vec3 dark = vec3(0.045, 0.03, 0.023); vec3 pale = vec3(0.24, 0.16, 0.095);
  float edge = min(q.x, q.y); float band = smoothstep(0.2, 0.19, edge); c = mix(mix(dark, vec3(0.1, 0.052, 0.034), t), pale * (0.8 + 0.4 * t), band * step(0.5, fract((id.x + id.y) * 0.5) + 0.01));
  c = mix(c, vec3(0.4, 0.28, 0.18), vein * 0.22); c *= 0.75 + 0.5 * worn; float seam = smoothstep(0.012, 0.006, edge); c *= 1.0 - 0.7 * seam;
  r = 0.2 + 0.3 * smoothstep(0.4, 0.75, worn); h = -seam * 0.003; shine = (1.0 - seam) * 0.95;`;

const plaster = (key: string, low: string, high: string, at: number) =>
  worked(
    key,
    `float a = cFbm(w * 0.7); float b = cFbm(w * 6.0); float line = smoothstep(0.0, 0.01, w.y - ${at.toFixed(2)});
     c = mix(${low}, ${high}, line) * (0.62 + 0.45 * a + 0.3 * b);
     float drip = smoothstep(0.55, 0.8, cFbm(vec3(w.x * 2.5, w.y * 0.22, w.z * 2.5))); c = mix(c, c * vec3(0.55, 0.42, 0.33), drip * 0.7 * line);
     float flake = smoothstep(0.7, 0.715, cFbm(w * 1.9 + 5.0)); c = mix(c, vec3(0.28, 0.2, 0.14), flake); r = mix(mix(0.42, 0.9, line), 0.95, flake); h = -flake * 0.006 + b * 0.002;`,
  );

/** The carpet: red, a dark border with two ochre lines, worn pale down its middle. */
const carpetSkin = (half: number) =>
  worked(
    'hall-carpet',
    `float x = abs(p.x); float n = cFbm(w * vec3(60.0, 60.0, 18.0)); float tread = smoothstep(0.75, 0.1, x) * cFbm(vec3(w.xz * 1.3, 2.0));
     c = mix(vec3(0.33, 0.022, 0.014), vec3(0.42, 0.075, 0.04), tread); float in1 = ${half.toFixed(2)} - x;
     float gold = smoothstep(0.012, 0.006, abs(in1 - 0.12)) + smoothstep(0.022, 0.014, abs(in1 - 0.2)); float dark = step(in1, 0.26) * 0.75;
     c = mix(c, vec3(0.1, 0.015, 0.012), dark); c = mix(c, vec3(0.6, 0.36, 0.12), clamp(gold, 0.0, 1.0)); c *= 0.6 + 0.7 * n; r = 0.95; h = n * 0.003;`,
  );

/** The old tank's shell from inside: plates, rivets, soot toward the top. */
const shellSkin = () =>
  worked(
    'hall-shell',
    `vec2 b = vec2(atan(w.x, w.z) * 14.0, w.y * 0.72); vec2 f = fract(b); vec2 q = min(f, 1.0 - f); float t = cHash(vec3(floor(b), 1.0));
     float worn = cFbm(w * 0.8); float fine = cFbm(w * 7.0); float seam = smoothstep(0.02, 0.0, min(q.x, q.y));
     c = mix(vec3(0.2, 0.115, 0.07), vec3(0.36, 0.2, 0.11), smoothstep(0.3, 0.7, worn)) * (0.8 + 0.35 * t) * (0.7 + 0.5 * fine); c *= 1.0 - 0.6 * seam;
     m = 0.55; r = 0.5 + 0.25 * fine; h = -seam * 0.02;`,
  );

/** Cloth that hangs straight from a rod, in folds; its foot `flare` as wide. */
export function drape(
  wide: number,
  long: number,
  folds: number,
  seed: number,
  tail = 0,
): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(wide, long, Math.max(24, folds * 10), 30).translate(
    0,
    -long / 2,
    0,
  );
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    const down = -y / long;
    const a = (x / wide) * folds * TAU + seed;
    p.setZ(
      i,
      (Math.sin(a) * 0.5 + 0.22 * Math.sin(a * 2.3 + seed * 3 + down * 2)) *
        ((wide / folds) * 0.42) *
        (0.55 + 0.45 * down),
    );
    if (tail && down > 1 - tail / long)
      p.setY(
        i,
        y + (1 - Math.abs(x) / (wide / 2)) * tail * ((down - 1 + tail / long) / (tail / long)),
      );
  }
  g.computeVertexNormals();
  return g;
}

function pillar(k: Kit, x: number, z: number) {
  const { high } = HALL.pillars;
  const a = inAt(k, place(x, 0, z));
  a.add(box(1.5, 0.28, 1.5), DARK, 0, 0.14);
  a.add(box(1.32, 0.12, 1.32), brass, 0, 0.34);
  // Square, and a little thinner at its foot, as in the old metro.
  const shaft = tube(0.8, 0.68, high - 0.9, 4)
    .toNonIndexed()
    .rotateY(Math.PI / 4);
  shaft.computeVertexNormals();
  a.add(shaft, stone, 0, 0.4 + (high - 0.9) / 2);
  for (const s of [-1, 1])
    for (const [u, turn] of [
      [0, 0],
      [0, Math.PI / 2],
    ])
      for (const o of [-0.22, 0, 0.22])
        a.put(
          box(0.05, high - 1.6, 0.05),
          DARK,
          new THREE.Matrix4()
            .makeRotationY(turn)
            .multiply(new THREE.Matrix4().makeRotationX(s * 0.0095))
            .multiply(place(o + u, 0.45 + (high - 1.2) / 2, s * 0.532)),
        );
  a.add(box(1.36, 0.16, 1.36), brass, 0, high - 0.42);
  a.add(box(1.6, 0.34, 1.6), stone, 0, high - 0.17);
  // On the side of the way: a star of brass and a lamp like a torch.
  const s = -Math.sign(x);
  const side = new THREE.Matrix4().makeRotationY((s * Math.PI) / 2).setPosition(s * 0.53, 3.5, 0);
  a.put(starPlate(0.2, 0.03), brass, side.clone().multiply(place(0, -0.75, 0.0)));
  a.put(bend([V(0, -0.35, 0.02), V(0, -0.32, 0.22), V(0, 0, 0.3)], 0.025, 0.05, 10), brass, side);
  a.put(
    lathe(
      [
        [0.03, 0],
        [0.1, 0.06],
        [0.23, 0.42],
        [0.215, 0.42],
        [0.09, 0.08],
      ],
      28,
    ),
    brass,
    side.clone().multiply(place(0, 0, 0.3)),
  );
  a.put(
    lathe(
      [
        [0.0, 0.3],
        [0.17, 0.32],
        [0.2, 0.44],
        [0.13, 0.62],
        [0, 0.68],
      ],
      24,
    ),
    { colour: '#ff9c3e', metal: 0, rough: 0.5, glow: 0.42, wood: -1 },
    side.clone().multiply(place(0, 0, 0.3)),
  );
}

/** The balcony over the pillars, straight down both sides, with its rail. */
function gallery(k: Kit) {
  const { x, high } = HALL.pillars;
  for (const s of [-1, 1]) {
    const [from, to] = [-13.6, 16.6];
    const [mid, long] = [(from + to) / 2, to - from];
    k.add(box(1.9, 0.5, long), stone, place(s * x, high + 0.25, mid));
    k.add(box(2.15, 0.14, long + 0.2), brass, place(s * x, high + 0.57, mid));
    k.add(box(2.0, 0.42, long), DARK, place(s * x, high + 0.85, mid));
    for (let z = from + 0.4; z < to; z += 0.62)
      k.add(
        lathe(
          [
            [0.05, 0],
            [0.09, 0.1],
            [0.05, 0.36],
            [0.075, 0.5],
            [0.05, 0.62],
          ],
          10,
        ),
        stone,
        place(s * (x - 0.75), high + 1.06, z),
      );
    k.add(box(0.26, 0.12, long), stone, place(s * (x - 0.75), high + 1.74, mid));
  }
}

/** The ribs, the ring of the old hatch at the top, hoops. */
function ribs(k: Kit) {
  const { r, drum, shell } = HALL;
  const at = (a: number, u: number) =>
    V(
      Math.sin(a) * Math.cos(u) * (r - 0.25),
      drum + Math.sin(u) * shell,
      Math.cos(a) * Math.cos(u) * (r - 0.25),
    );
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * TAU;
    k.add(
      bend(
        Array.from({ length: 12 }, (_, q) => at(a, (q / 11) * 1.36)),
        0.2,
        0.9,
        6,
      ),
      BRONZE,
    );
    if (Math.abs(Math.sin(a) * r) > HALL.way + 0.5 || Math.cos(a) < 0)
      k.add(
        box(0.5, drum, 0.4),
        BRONZE,
        place(Math.sin(a) * (r - 0.2), drum / 2, Math.cos(a) * (r - 0.2), a),
      );
  }
  for (const u of [0.02, 0.5, 0.95])
    k.add(hoop(Math.cos(u) * (r - 0.2), 0.2, 120), BRONZE, place(0, drum + Math.sin(u) * shell, 0));
  k.add(hoop(4.6, 0.45, 80), BRONZE, place(0, drum + 14.8, 0));
}

/** A ring of lamps off an old rocket stage, hung on four chains, a star in it. */
function crown(k: Kit, z: number, y: number) {
  const a = inAt(k, place(0, y, z));
  for (const [r, h, t] of [
    [2.5, 0, 0.09],
    [2.5, 0.34, 0.05],
    [1.5, 0.75, 0.06],
  ])
    a.add(hoop(r, t, 72), brass, 0, h);
  a.add(new THREE.CylinderGeometry(2.46, 2.46, 0.3, 72, 1, true), BRONZE, 0, 0.17);
  for (const [n, r, h] of [
    [20, 2.5, 0.05],
    [12, 1.5, 0.8],
  ])
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU;
      const [x, q] = [Math.sin(t) * (r + 0.12), Math.cos(t) * (r + 0.12)];
      a.add(tube(0.05, 0.03, 0.12, 10), brass, x, h + 0.06, q);
      a.add(
        ball(0.09, 14).scale(1, 1.35, 1),
        { colour: '#ff9a38', metal: 0, rough: 0.6, glow: 1.0, wood: -1 },
        x,
        h + 0.24,
        q,
      );
    }
  for (let i = 0; i < 4; i++) {
    const t = ((i + 0.5) / 4) * TAU;
    const [p, q] = [
      V(Math.sin(t) * 2.5, y + 0.3, z + Math.cos(t) * 2.5),
      V(Math.sin(t) * 0.4, y + 9, z + Math.cos(t) * 0.4),
    ];
    k.add(bend([p, q], 0.03, 3, 6), brass);
  }
  for (const turn of [0, Math.PI / 2])
    a.put(
      starPlate(0.55, 0.08),
      { ...red, metal: 0.4, rough: 0.25, glow: 0.5 },
      place(0, 0.45, 0, turn).multiply(place(0, 0, -0.04)),
    );
}

/** A leaf of the gate: iron, ribs, a wheel, its hinge at 0 and `s` which way it opens. */
function leaf(k: Kit, at: THREE.Matrix4, s: number) {
  const { half, high } = HALL.door;
  const a = inAt(k, at);
  a.add(box(half, high, 0.16), PAINT.black, (-s * half) / 2, high / 2);
  for (const z of [-0.1, 0.1]) {
    for (let i = 0; i < 5; i++)
      a.add(box(half - 0.1, 0.16, 0.08), iron, (-s * half) / 2, 0.25 + i * ((high - 0.5) / 4), z);
    for (const u of [0.05, 0.95]) a.add(box(0.14, high, 0.08), iron, -s * half * u, high / 2, z);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 6; j++)
        a.add(
          ball(0.03, 8),
          brass,
          -s * (0.35 + j * 0.3),
          0.25 + (i + 1) * ((high - 0.5) / 4),
          z * 1.5,
        );
    a.put(
      starPlate(0.42, 0.05),
      red,
      new THREE.Matrix4()
        .makeRotationY(z < 0 ? Math.PI : 0)
        .setPosition((-s * half) / 2, 3.6, z * 0.9),
    );
    a.add(tube(0.035, 0.035, 0.9, 12), brass, -s * half * 0.86, 1.35, z * 2.4);
    for (const q of [-0.4, 0.4])
      a.add(box(0.05, 0.05, 0.16), brass, -s * half * 0.86, 1.35 + q, z * 1.6);
  }
}

/** How the back of the sofa rises to its middle. */
const crest = (x: number) => 1.0 + 0.36 * Math.exp(-((x / 0.62) ** 2));

/**
 * The general's sofa, in the old red leather. Asked 2026-12-29: "A better sofa, but the color's cool." Three
 * seats wide, buttoned deep, its back swinging up behind him, arms rolled, brass nails along every edge.
 */
export function throne(k: Kit, at: THREE.Matrix4) {
  const a = inAt(k, at);
  const wide = 2.5;
  const pad = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.SphereGeometry(1, 48, 32);
    const p = g.attributes.position;
    // A box with its edges worn round.
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i), p.getY(i), p.getZ(i)].map((c) => Math.sign(c) * Math.abs(c) ** 0.3);
      p.setXYZ(i, (v[0] * w) / 2, (v[1] * h) / 2, (v[2] * d) / 2);
    }
    g.computeVertexNormals();
    a.put(g, leather, place(x, y, z));
  };
  // The frame, and three cushions, the middle one sat flat.
  pad(wide - 0.3, 0.3, 0.92, 0, 0.27, 0.0);
  for (const x of [-1, 0, 1]) pad(0.72, x ? 0.2 : 0.17, 0.8, x * 0.725, x ? 0.45 : 0.43, 0.08);
  // The buttoned back: deep folds from button to button.
  const [nx, ny] = [150, 60];
  const step = 0.19;
  const g = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = g.attributes.position;
  const lean = (y: number) => -0.3 - 0.16 * (y - 0.5);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * (wide - 0.5);
    const y = 0.42 + (p.getY(i) + 0.5) * (crest(x) - 0.42);
    const [u, v] = [(x / step + (y - 0.5) / step) / 2, (x / step - (y - 0.5) / step) / 2];
    const fold = Math.abs(Math.sin(Math.PI * u) * Math.sin(Math.PI * v)) ** 0.42;
    p.setXYZ(i, x, y, lean(y) + 0.02 + 0.075 * fold);
  }
  g.computeVertexNormals();
  a.put(g, leather, place(0, 0, 0));
  for (let i = -14; i <= 14; i++)
    for (let j = -14; j <= 14; j++) {
      const [x, y] = [(i + j) * step, 0.5 + (i - j) * step];
      if (Math.abs(x) < wide / 2 - 0.3 && y > 0.56 && y < crest(x) - 0.05)
        a.add(ball(0.016, 12), leather, x, y, lean(y) + 0.032);
    }
  // The roll along its top, the back behind it.
  const top = Array.from({ length: 41 }, (_, i) => {
    const x = (i / 40 - 0.5) * (wide - 0.36);
    return V(x, crest(x) + 0.03, lean(crest(x)) - 0.02);
  });
  a.add(bend(top, 0.1, 0.02, 18), leather);
  a.add(
    bend(
      top.map((q) => V(q.x, q.y + 0.095, q.z + 0.03)),
      0.011,
      0.02,
      8,
    ),
    brass,
  );
  const hide = new THREE.PlaneGeometry(1, 1, 40, 1);
  const h = hide.attributes.position;
  for (let i = 0; i < h.count; i++) {
    const x = h.getX(i) * (wide - 0.4);
    h.setXYZ(i, -x, 0.14 + (h.getY(i) + 0.5) * (crest(x) - 0.1), -0.47 - 0.1 * (h.getY(i) + 0.5));
  }
  hide.computeVertexNormals();
  a.add(hide, leather);
  for (const s of [-1, 1]) {
    const x = s * (wide / 2 - 0.12);
    pad(0.22, 0.62, 0.98, x, 0.42, -0.02);
    a.add(tube(0.155, 0.155, 0.98, 44).rotateX(Math.PI / 2), leather, x + s * 0.03, 0.78, -0.02);
    // The end of each arm: a pleated round, a brass rose, nails down its front.
    for (let i = 0; i < 18; i++) {
      const t = (i / 18) * Math.PI * 2;
      a.add(
        ball(0.0105, 8),
        brass,
        x + s * 0.03 + Math.cos(t) * 0.138,
        0.78 + Math.sin(t) * 0.138,
        0.474,
      );
    }
    a.add(starPlate(0.07, 0.02), brass, x + s * 0.03, 0.78, 0.475);
    for (let i = 0; i < 9; i++)
      for (const e of [-0.09, 0.09]) a.add(ball(0.0095, 8), brass, x + e, 0.6 - i * 0.05, 0.47);
    for (const z of [-0.38, 0.4])
      a.add(
        lathe(
          [
            [0, 0],
            [0.03, 0],
            [0.05, 0.03],
            [0.035, 0.06],
            [0.062, 0.12],
            [0.05, 0.15],
          ],
          18,
        ),
        wood,
        s * (wide / 2 - 0.2),
        0,
        z,
      );
  }
  for (let i = 0; i <= 44; i++)
    a.add(ball(0.0095, 8), brass, (i / 44 - 0.5) * (wide - 0.5), 0.17, 0.458);
  a.put(starPlate(0.13, 0.03), brass, place(0, crest(0) + 0.19, -0.44));
}

/** Beside him: the red telephones, a green lamp, an ashtray made of a piston, his bottle. */
function sideTable(k: Kit, at: THREE.Matrix4) {
  const a = inAt(k, at);
  a.add(box(0.95, 0.05, 0.6), LOOKS.mahogany, 0, 0.66);
  a.add(box(0.85, 0.1, 0.5), LOOKS.mahogany, 0, 0.59);
  for (const x of [-0.4, 0.4])
    for (const z of [-0.22, 0.22]) a.add(tube(0.03, 0.02, 0.62, 12), LOOKS.mahogany, x, 0.31, z);
  for (const [x, z, c] of [
    [-0.3, 0.05, red],
    [-0.3, -0.18, LOOKS.lacquer],
  ] as const) {
    a.add(
      lathe(
        [
          [0.1, 0],
          [0.105, 0.03],
          [0.06, 0.09],
          [0.05, 0.1],
          [0, 0.1],
        ],
        24,
      ),
      { ...c, rough: 0.16 },
      x,
      0.685,
      z,
    );
    a.add(tube(0.045, 0.045, 0.012, 20).rotateX(0.9), brass, x, 0.75, z + 0.06);
    a.add(
      bend(
        [V(-0.1, 0.12, 0), V(-0.05, 0.145, 0), V(0.05, 0.145, 0), V(0.1, 0.12, 0)],
        0.017,
        0.02,
        10,
      ),
      { ...c, rough: 0.16 },
      x,
      0.685,
      z,
    );
    for (const s of [-1, 1]) a.add(ball(0.031, 14), { ...c, rough: 0.16 }, x + s * 0.1, 0.795, z);
  }
  a.add(tube(0.07, 0.085, 0.02, 24), brass, 0.28, 0.695, -0.12);
  a.add(tube(0.012, 0.012, 0.3, 10), brass, 0.28, 0.84, -0.12);
  a.add(
    lathe(
      [
        [0.17, 0],
        [0.13, 0.08],
        [0.05, 0.11],
        [0, 0.11],
      ],
      28,
    ).scale(1.2, 1, 0.8),
    { colour: '#1f7a4c', metal: 0, rough: 0.12, glow: 0.7, wood: -1 },
    0.28,
    0.97,
    -0.12,
  );
  a.add(ball(0.035, 10), { ...STUFF.bulb, glow: 4 }, 0.28, 0.97, -0.12);
  a.add(
    lathe(
      [
        [0, 0.012],
        [0.05, 0.012],
        [0.055, 0.04],
        [0.062, 0.04],
        [0.06, 0],
      ],
      24,
    ),
    brass,
    0.02,
    0.685,
    0.14,
  );
  bottles(k, at.clone().multiply(place(0.08, 0.685, -0.12)), 0.2, 0, 411, 0.4);
  tumbler(k, at, 0.24, 0.685, 0.14);
}

/** The table of the map: the canyon in clay, flags on it, a lamp low over it. */
function mapTable(k: Kit, at: THREE.Matrix4) {
  const a = inAt(k, at);
  a.add(box(1.7, 0.08, 3.4), LOOKS.mahogany, 0, 0.84);
  a.add(box(1.5, 0.16, 3.2), wood, 0, 0.72);
  for (const x of [-0.65, 0.65])
    for (const z of [-1.45, 1.45]) a.add(box(0.14, 0.66, 0.14), wood, x, 0.33, z);
  const g = new THREE.PlaneGeometry(1.5, 3.2, 70, 140).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const way = Math.abs(x - 0.32 * Math.sin(z * 1.9)) - 0.13;
    const rim = THREE.MathUtils.smoothstep(way, 0, 0.09) * (0.13 + 0.03 * Math.sin(z * 9 + x * 13));
    const edge = Math.min(1, (0.75 - Math.abs(x)) * 14, (1.6 - Math.abs(z)) * 14);
    p.setY(i, Math.max(0, rim * edge + 0.012 * Math.sin(x * 40) * Math.sin(z * 31)));
  }
  g.computeVertexNormals();
  a.add(g, { colour: '#b06a38', metal: 0, rough: 0.9 }, 0, 0.885);
  for (let i = 0; i < 14; i++) {
    const z = -1.4 + i * 0.21;
    const x = 0.32 * Math.sin(z * 1.9) + (odd(i) - 0.5) * 0.5;
    a.add(tube(0.004, 0.004, 0.2, 5), brass, x, 1.05, z);
    a.add(box(0.07, 0.045, 0.004), i % 3 ? red : cream, x + 0.036, 1.13, z);
  }
}

/** Wood up to a man's chest, along the drum's wall, and the round windows over it. */
function drumWall(o: Room) {
  const { r, drum, way } = HALL;
  const k = o.kit;
  const gap = Math.asin((way + 0.4) / r);
  const wall = new THREE.CylinderGeometry(
    r,
    r,
    drum + 0.6,
    160,
    1,
    true,
    gap,
    TAU - gap * 2,
  ).translate(0, drum / 2 + 0.3, 0);
  o.mesh(
    wall,
    o.worn(plaster('hall-wall', 'vec3(0.12, 0.17, 0.12)', 'vec3(0.5, 0.41, 0.27)', 2.3)),
    false,
  );
  const [vault] = [
    new THREE.SphereGeometry(1, 96, 40, 0, TAU, 0.19, Math.PI / 2 - 0.19)
      .scale(r, HALL.shell, r)
      .translate(0, drum, 0),
  ];
  o.mesh(vault, o.worn(shellSkin()), false);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    if (Math.cos(a) > 0 && Math.abs(Math.sin(a) * r) < way + 1.8) continue;
    const at = place(Math.sin(a) * (r - 0.1), 0, Math.cos(a) * (r - 0.1), a + Math.PI);
    const b = inAt(k, at);
    b.add(box(5.2, 0.1, 0.14), wood, 0, 2.3, 0.05);
    b.add(new THREE.TorusGeometry(0.86, 0.12, 12, 40), brass, 0, 3.95, 0.12);
    o.glow(
      new THREE.CircleGeometry(0.84, 36),
      '#ffb468',
      at.clone().multiply(place(0, 3.95, 0.08)),
    );
    for (const t of [0, Math.PI / 2])
      b.put(
        box(1.7, 0.05, 0.05),
        iron,
        new THREE.Matrix4().makeRotationZ(t).setPosition(0, 3.95, 0.14),
      );
    if (i % 2) radiator(k, at.clone().multiply(place(0, 0, 0.22)), 2.2);
  }
}

/** The way in, from the doors to under the dome. */
function wayIn(o: Room) {
  const k = o.kit;
  const { way, door } = HALL;
  const [from, to] = [17.2, door.z];
  const [mid, long] = [(from + to) / 2, to - from];
  const wall = o.worn(plaster('hall-way', 'vec3(0.12, 0.17, 0.12)', 'vec3(0.5, 0.41, 0.27)', 2.6));
  for (const s of [-1, 1]) {
    o.mesh(new THREE.BoxGeometry(0.5, 8.4, long).translate(s * (way + 0.25), 4.2, mid), wall);
    k.add(box(0.12, 0.16, long), wood, place(s * (way - 0.04), 2.62, mid));
    for (let z = from + 0.3; z <= to; z += 2.4) {
      k.add(box(0.5, 8.2, 0.55), stone, place(s * (way - 0.12), 4.1, z));
      k.add(box(0.56, 0.2, 0.62), brass, place(s * (way - 0.12), 0.35, z));
    }
    // Beside the doors: the wall they are hung in.
    o.mesh(
      new THREE.BoxGeometry(way - door.half, 8.4, 0.5).translate(
        s * (door.half + (way - door.half) / 2),
        4.2,
        door.z,
      ),
      wall,
    );
    k.add(
      box(0.3, door.high + 0.3, 0.7),
      iron,
      place(s * (door.half + 0.13), door.high / 2, door.z),
    );
    leaf(k, place(s * door.half, 0, door.z - 0.3, s * 1.24), s);
  }
  o.mesh(
    new THREE.BoxGeometry(door.half * 2, 8.4 - door.high, 0.5).translate(
      0,
      (8.4 + door.high) / 2,
      door.z,
    ),
    wall,
  );
  k.add(box(door.half * 2 + 0.6, 0.3, 0.7), iron, place(0, door.high + 0.15, door.z));
  k.add(box(way * 2 + 1, 0.4, long), stone, place(0, 8.5, mid));
  for (let z = from; z <= to; z += 2.4)
    k.add(box(way * 2, 0.35, 0.5), stone, place(0, 8.2, z + 0.3));
  // Over the arch, seen from the hall: the wall goes up to the dome.
  k.add(box(way * 2 + 2.4, 3.2, 0.7), stone, place(0, 10.0, from + 0.1));
  k.add(
    starPlate(0.95, 0.12),
    brass,
    place(0, 9.9, from - 0.42).multiply(new THREE.Matrix4().makeRotationY(Math.PI)),
  );
  for (const s of [-1, 1]) bearStone(k, place(s * HALL.bears.x, 0, HALL.bears.z, 0));
}

/** The wall behind the general: steps of stone, the star of red glass, the cloths. */
function screen(o: Room) {
  const k = o.kit;
  const z = HALL.screen;
  const shape = new THREE.Shape(
    [
      [-8, 0],
      [8, 0],
      [8, 9.8],
      [5.6, 9.8],
      [5.6, 11.6],
      [3.6, 11.6],
      [3.6, 13],
      [-3.6, 13],
      [-3.6, 11.6],
      [-5.6, 11.6],
      [-5.6, 9.8],
      [-8, 9.8],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const hole = new THREE.Path();
  hole.absarc(0, STAR.y, STAR.r + 0.3, 0, TAU, true);
  shape.holes.push(hole);
  o.mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.7,
      bevelEnabled: false,
      curveSegments: 64,
    }).translate(0, 0, z - 0.7),
    o.worn(plaster('hall-screen', 'vec3(0.09, 0.06, 0.045)', 'vec3(0.2, 0.135, 0.095)', 3.0)),
  );
  k.add(new THREE.TorusGeometry(STAR.r + 0.3, 0.16, 16, 96), brass, place(0, STAR.y, z + 0.05));
  k.add(new THREE.TorusGeometry(STAR.r + 0.72, 0.05, 12, 96), brass, place(0, STAR.y, z + 0.04));
  // Red glass in the star, amber round it, lead between.
  const round = new THREE.Shape();
  round.absarc(0, 0, STAR.r + 0.3, 0, TAU, false);
  round.holes.push(new THREE.Path(starLine(STAR.r)));
  const middle = V(0, STAR.y, z - 0.3);
  o.mesh(
    new THREE.ShapeGeometry(round, 48).translate(0, STAR.y, z - 0.3),
    stained('#ffa24a', middle, STAR.r * 1.5),
    false,
  );
  o.mesh(
    new THREE.ShapeGeometry(starShape(STAR.r)).translate(0, STAR.y, z - 0.29),
    stained('#ff2c10', middle, STAR.r * 1.3),
    false,
  );
  const line = starLine(STAR.r);
  const lead = (a: THREE.Vector2, b: THREE.Vector2, t = 0.05) =>
    k.add(bend([V(a.x, a.y, 0), V(b.x, b.y, 0)], t, 9, 6), iron, place(0, STAR.y, z - 0.26));
  line.forEach((a, i) => {
    lead(a, line[(i + 1) % 10], 0.065);
    lead(new THREE.Vector2(), a, i % 2 ? 0.03 : 0.045);
    if (i % 2) lead(a, a.clone().setLength(STAR.r + 0.3), 0.04);
  });
  lead(new THREE.Vector2(0, 0), new THREE.Vector2(0, 0.01));
  const cloth = o.worn(velvet('vec3(0.34, 0.02, 0.012)'));
  for (const s of [-1, 1]) {
    k.add(tube(0.06, 0.06, 3.9, 12).rotateZ(Math.PI / 2), brass, place(s * 5.6, 9.55, z + 0.4));
    for (const e of [-1, 1]) k.add(ball(0.12, 16), brass, place(s * 5.6 + e * 1.95, 9.55, z + 0.4));
    o.mesh(drape(3.4, 9.3, 7, s * 2 + 3), cloth).position.set(s * 5.6, 9.5, z + 0.42);
  }
}

const WALL: Hung[] = [
  { of: 'chief', x: 0, y: 2.0, wide: 0.95, wood: LOOKS.mahogany },
  { of: 'miners', x: 1.05, y: 2.1, wide: 0.74, tilt: 0.02 },
  { of: 'four', x: -1.05, y: 2.05, wide: 0.74, tilt: -0.02 },
  { of: 'carts', x: 0.95, y: 1.45, wide: 0.6 },
  { of: 'boiler', x: -0.95, y: 1.42, wide: 0.6, tilt: 0.02 },
  { of: 'train', x: 0, y: 1.25, wide: 0.62, tilt: -0.015 },
];

export function generalHall(fine = true, many: Many = 'all') {
  const o = new Room(fine, many);
  const mirror = new Mirror();
  const k = o.kit;
  const { pillars, dais, door, r } = HALL;
  const floor = o.mesh(
    new THREE.CircleGeometry(r + 6, 96).rotateX(-Math.PI / 2),
    o.worn(mirror.skin('hall-floor', floorLook)),
    false,
  );
  mirror.floor = floor;
  drumWall(o);
  ribs(k);
  for (const z of pillars.z) for (const s of [-1, 1]) pillar(k, s * pillars.x, z);
  gallery(k);
  crown(k, 3, 10.2);
  crown(k, -7.4, 10.2);
  wayIn(o);
  screen(o);
  // Three steps, and the general's place.
  for (const [i, { wide: w, deep: d }] of STEPS.entries()) {
    k.add(box(w, 0.24, d), i % 2 ? DARK : stone, place(0, 0.12 + i * 0.24, HALL.screen + d / 2));
    k.add(box(w + 0.02, 0.03, d + 0.02), brass, place(0, 0.225 + i * 0.24, HALL.screen + d / 2));
  }
  throne(k, place(0, dais.y, dais.z));
  sideTable(k, place(-1.95, dais.y, dais.z + 0.25, 0.2));
  // The carpet lies over the steps too.
  const half = 1.45;
  const line: [number, number][] = [[door.z - 0.6, 0.012]];
  for (let i = 0; i < 4; i++) {
    const z = HALL.screen + 7 - i * 0.62 + 0.02;
    line.push([z, 0.012 + i * 0.24], [z, 0.012 + (i + 1) * 0.24]);
  }
  line.push([HALL.screen + 2.2, 0.012 + 0.96]);
  const [p, uv, idx]: [number[], number[], number[]] = [[], [], []];
  line.forEach(([z, y], i) => {
    for (const s of [-1, 1]) {
      p.push(s * half, y, z);
      uv.push(s * half, z);
    }
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  cg.setIndex(idx);
  const flat = cg.toNonIndexed();
  flat.computeVertexNormals();
  o.mesh(flat, o.worn(carpetSkin(half)), false);
  // Between the pillars hang plain red cloths, high up.
  const cloth = o.worn(velvet('vec3(0.36, 0.024, 0.014)'));
  for (let i = 0; i < pillars.z.length - 1; i++)
    for (const s of [-1, 1]) {
      const m = o.mesh(drape(1.5, 4.2, 3, i + s, 0.5), cloth);
      m.position.set(
        s * (pillars.x - 0.95),
        pillars.high + 0.5,
        (pillars.z[i] + pillars.z[i + 1]) / 2,
      );
      m.rotation.y = -s * (Math.PI / 2);
      k.add(
        tube(0.035, 0.035, 1.8, 10).rotateX(Math.PI / 2),
        brass,
        place(m.position.x, pillars.high + 0.5, m.position.z),
      );
    }
  // The aisles: the map on one side, and in the way in the photographs.
  mapTable(k, place(9.6, 0, 1.6));
  o.kit.add(
    lathe(
      [
        [0.5, 0],
        [0.46, 0.06],
        [0.2, 0.2],
        [0.05, 0.3],
        [0, 0.3],
      ],
      32,
    ),
    { colour: '#1f5a3c', metal: 0.1, rough: 0.2, wood: -1 },
    place(9.6, 2.55, 1.6),
  );
  o.kit.add(ball(0.09, 14), { ...STUFF.bulb, glow: 4 }, place(9.6, 2.6, 1.6));
  k.add(tube(0.012, 0.012, 9, 6), iron, place(9.6, 7.3, 1.6));
  for (const s of [-1, 1])
    o.mesh(
      hang(k, place(s * (HALL.way - 0.02), 0.95, 22.45, -s * (Math.PI / 2)), WALL),
      o.worn(photoSkin()),
    );

  // What is outside the open doors: the sand in the sun.
  const out = new THREE.PlaneGeometry(60, 30);
  const day = new THREE.MeshBasicMaterial({ toneMapped: false });
  day.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 oP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\noP = position.xy;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 oP;')
      .replace(
        '#include <color_fragment>',
        `float ridge = 0.6 + 1.3 * abs(sin(oP.x * 0.31 + 1.0)) + 0.5 * sin(oP.x * 0.9); float y = oP.y + 13.0;
       vec3 sky = mix(vec3(0.96, 0.7, 0.42), vec3(0.8, 0.46, 0.24), clamp(y / 9.0, 0.0, 1.0)); vec3 rock = vec3(0.6, 0.3, 0.16);
       diffuseColor.rgb = mix(rock, sky, smoothstep(ridge + 1.8, ridge + 2.3, y)); diffuseColor.rgb = mix(vec3(0.85, 0.55, 0.32), diffuseColor.rgb, smoothstep(1.2, 1.5, y));`,
      );
  };
  o.mesh(out.rotateY(Math.PI).translate(0, 13, 46), day, false);

  // … and the ground out there, up to the foot of that picture.
  const yard = new THREE.MeshBasicMaterial({ toneMapped: false });
  yard.color.setRGB(0.85, 0.55, 0.32);
  o.mesh(
    new THREE.PlaneGeometry(60, 20).rotateX(-Math.PI / 2).translate(0, -0.03, 37.3),
    yard,
    false,
  );

  // Light: the low sun through the gate, a column of it down from the hatch, lamps.
  o.spot('#ffbe85', 900, [0.8, 9.5, 58], [-0.15, 0, 5], 0.2, 0.2, 120);
  o.spot('#ffcd9b', 760, [1.6, 22, -3], [0, 0, -1.2], 0.42, 0.9, 40);
  o.spot('#ffc48e', 250, [2.6, 9.3, -4.6], [0, 1.6, -12.6], 0.34, 0.7, 24);
  o.spot('#ff5030', 20, [0, STAR.y, HALL.screen + 0.4], [0, 0.4, -5], 0.75, 1, 24);
  o.spot('#ffc894', 34, [9.6, 2.5, 1.6], [9.6, 0, 1.6], 1.05, 0.7, 12);
  for (const s of [-1, 1]) {
    for (const z of [10.9, 1.7, -7.5])
      o.point('#ffb878', 17, s * 4.2, 4.3, z, 11, z === 1.7 ? 'all' : 'most');
    o.point('#ffb274', 34, s * 13.5, 5.2, 3, 17);
    o.point('#ffb274', 20, s * 11, 5.2, -11, 14, 'most');
  }
  o.point('#ffc084', 40, 0, 10.6, 3, 18);
  o.point('#ffc48c', 55, 0, 5.2, 21.6, 11);
  o.point('#ffc894', 24, 0, 3.6, 24.6, 9, 'all');
  o.point('#ffb474', 24, 0, 13, -8, 18, 'most');
  // So that the bears and both rows can be seen from the door.
  for (const z of [21.4, 13, 5])
    o.point('#ffc088', z > 20 ? 20 : 15, 0, 3.4, z, 11, z > 20 ? 'few' : 'most');
  o.point('#6affa0', 1.2, -1.7, 1.85, -12.0, 2, 'all');
  o.sky('#ffc492', '#5a3220', 0.75);
  const shaft = beam(2.2, 5.2, 20, '#ffae68', 0.1, o.clock);
  shaft.position.set(1.2, 20.8, -2.8);
  shaft.rotation.z = -0.05;
  o.group.add(shaft);
  o.air(
    [
      { at: [0, 3.6, 24], wide: 8, high: 6, k: 0.16 },
      { at: [0, 2.4, 14], wide: 9, high: 4, k: 0.08 },
      { at: [0, 5, -2], wide: 14, high: 9, k: 0.06 },
      { at: [0, 6.5, -13], wide: 12, high: 8, k: 0.07 },
      { at: [-10, 3.5, 0], wide: 9, high: 5, k: 0.06 },
      { at: [10, 3.5, 0], wide: 9, high: 5, k: 0.06 },
    ],
    '#ffb27a',
  );
  o.close();
  return Object.assign(o, { mirror, eye: [0, 3, 4] as [number, number, number] });
}
