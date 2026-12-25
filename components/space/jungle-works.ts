/**
 * The first city of the jungle side (docs/specs/drive-space.md, "The jungle side"), asked
 * 2026-12-24: "city industry stations with the pumping and the gas and the stones". The heart in the
 * middle of the lake lifts the red; the pumps on the west shore push it on; the gas works on the
 * east one taps the gas plants and burns what they breathe; and glass tubes carry the red through
 * both quarters of towers to the clock.
 */

import * as THREE from 'three';
import { BLADDERS, HIVES, type Hive, TUBES } from '@/lib/art/jungle';
import { dice, GASWORKS, jungleLand, PUMPS } from '@/lib/art/jungle-land';
import { BREATH_SPEED } from '@/lib/art/mars-breath';
import { Forge, type Spill } from './copper';
import { groundAt, redGlass, tubeGeometry, type Vent } from './jungle-red';
import { carved, type Mover, moving, STAND, stoneRing, Yard } from './jungle-stone';
import { fires, type MarsFire } from './mars-fire';
import { coil, ramAt } from './spring-works';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Turns a thing built facing up to face out along +x, its own +x at the foot. */
const OUT = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2);

/** A glass tank of the red, its level breathing. `id` keeps two tanks from breathing together. */
function tank(r: number, h: number, id: number): THREE.Mesh {
  const g = new THREE.CylinderGeometry(r, r, h, 48, 1, true);
  const uv = g.attributes.uv;
  const run = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) run.set([uv.getY(i), id + uv.getX(i) * 0.999], i * 2);
  g.setAttribute('aRun', new THREE.BufferAttribute(run, 2));
  return new THREE.Mesh(g, redGlass(true));
}

/* ── The heart in the lake ────────────────────────────────── */

function heart(y: Yard, out: THREE.Group, moves: Mover[]) {
  const [s, c] = [y.stone, y.copper];
  s.turned(
    [
      [46, -14],
      [43, 3],
      [43, 3],
      [43, 6],
      [43, 6],
      [30, 6],
    ],
    [0, 0, 0],
    'sand',
    { seg: 48 },
  );
  s.round(12, () => s.box([7, 13, 6], [40, -2, 0], 'burnt', { taper: 0.7 }));
  // Eight legs stand round a glass bulb, each with a siphon down into the lake.
  c.round(8, (i) => {
    c.pipe(
      [
        [45, -4, 0],
        [41, 14, 0],
        [32, 27, 0],
        [21, 33, 0],
      ],
      2.2,
      i % 2 ? 'burnt' : 'copper',
    );
    c.shaft([3.6, 3.2, 3], [44.4, 0, 0], 'sand', { seg: 14 });
    c.lamp(41, 9, 0, 20, 0.7, 6);
  });
  const bulb = tank(17, 24, 3);
  bulb.position.y = 18;
  out.add(bulb);
  c.shaft([19, 18, 4], [0, 4, 0], 'burnt');
  c.turned(
    [
      [18, 29],
      [31, 31],
      [34, 35],
      [34, 35],
      [33, 40],
      [33, 40],
      [28, 43],
    ],
    [0, 0, 0],
    'copper',
    { seg: 48 },
  );
  c.hoop(33.6, 0.5, 37.6, 'neon');
  c.round(20, () =>
    c.at(29.6, 42.6, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.5), () =>
      c.pane(1.7, 0.3),
    ),
  );
  c.turned(Forge.curve(28, 0.82, 0, Math.PI / 2), [0, 43, 0], 'copper', { seg: 48 });
  for (let i = 0; i < 16; i++) c.rib(28.3, 0.6, 0.82, 43, (i / 16) * TAU, i % 2 ? 'burnt' : 'sand');
  c.gilded(() => {
    c.turned(Forge.curve(9, 1, 0, Math.PI / 2), [0, 64, 0], 'copper', { seg: 28 });
    c.shaft([1.4, 0.2, 22], [0, 72, 0], 'copper', { seg: 8 });
  });
  // The two ways out, where the tubes begin.
  for (const side of [-1, 1])
    c.at(side * 31, 34, 0, side > 0 ? OUT : OUT.clone().invert(), () => {
      c.shaft([9, 8, 5], [0, -4, 0], 'burnt', { seg: 24 });
      c.hoop(7.4, 1.1, 2, 'sand');
    });
  // A great ring goes round it, three ladles on it dipping the lake.
  moves.push(
    moving(
      (f) => {
        f.gilded(() => f.hoop(54, 1.5, 50, 'copper', 0, TAU, 90));
        f.hoop(50, 0.7, 50, 'burnt', 0, TAU, 80);
        f.round(6, (i) => {
          f.bar(V(27, 48, 0), V(54, 50, 0), 1.4, 'copper');
          if (i % 2) return;
          f.pipe(
            [
              [54, 50, 0],
              [58, 38, 0],
              [59, 18, 0],
              [56, 4, 0],
            ],
            1.3,
            'copper',
          );
          f.turned(Forge.curve(6, 0.9, -Math.PI / 2, 0.2), [56, 4, 0], 'sand', { seg: 20 });
          f.lamp(58, 24, 0, 24, 0.9, 9);
        });
      },
      (g, t) => {
        g.rotation.y = t * 0.16;
      },
    ),
  );
  y.vents.push({ at: V(0, 8, 0), r: 24, up: 60, n: 12, rose: 0.7 });
}

/* ── The pumps ────────────────────────────────────────────── */

function pumps(y: Yard, out: THREE.Group, moves: Mover[]) {
  const [s, c] = [y.stone, y.copper];
  const { x, y: h, z } = PUMPS;
  y.at(x, h, z, 0, () => {
    s.turned(
      [
        [120, -6],
        [116, 1.4],
        [116, 1.4],
        [0.1, 1.4],
      ],
      [0, 0, 0],
      'copper',
      { seg: 64, plate: 9 },
    );
    // The tank.
    y.at(-46, 0, -8, 0, () => {
      s.turned(
        [
          [45, 0],
          [43, 9],
          [43, 9],
          [36, 9],
        ],
        [0, 0, 0],
        'sand',
        { seg: 48 },
      );
      s.round(16, () => s.box([4, 12, 5], [43, 0, 0], 'burnt', { taper: 0.8 }));
      c.round(12, () => c.bar(V(35.6, 8, 0), V(35.6, 47, 0), 1.5, 'copper'));
      for (const k of [21, 34]) c.hoop(35.8, 0.8, k, 'burnt');
      c.turned(
        [
          [34, 46],
          [38, 47],
          [38, 47],
          [38, 51],
          [38, 51],
          [35, 53],
        ],
        [0, 0, 0],
        'burnt',
        { seg: 48 },
      );
      c.turned(Forge.curve(35, 0.5, 0, Math.PI / 2), [0, 53, 0], 'copper', { seg: 48 });
      for (let i = 0; i < 14; i++) c.rib(35.3, 0.6, 0.5, 53, (i / 14) * TAU, 'sand');
      c.gilded(() =>
        c.turned(Forge.curve(7, 1.1, 0, Math.PI / 2), [0, 69, 0], 'copper', { seg: 24 }),
      );
      c.lamp(0, 28, 34, 60, 1.4, 0);
    });
    // Three walking beams, each lifting from its own well.
    for (let i = 0; i < 3; i++) {
      const z0 = -62 + i * 60;
      const size = 1 + 0.12 * (i === 1 ? 1 : 0);
      y.at(48, 0, z0, 0, () => {
        s.box([30, 7, 24], [0, 1, 0], 'burnt', { taper: 0.92 });
        for (const e of [-1, 1])
          for (const f of [-1, 1])
            c.bar(V(f * 11, 8, e * 8), V(0, 42 * size, e * 4.5), 1.9, f > 0 ? 'copper' : 'burnt');
        for (const k of [18, 29])
          for (const e of [-1, 1])
            c.bar(V(-10 + k * 0.24, k, e * 7), V(10 - k * 0.24, k, e * 7), 1, 'burnt');
        c.at(0, 42 * size, 0, STAND, () => c.shaft([4, 4, 14], [0, -7, 0], 'sand', { seg: 20 }));
        s.turned(
          [
            [15, 0],
            [14, 7],
            [14, 7],
            [9, 7],
          ],
          [36, 0, 0],
          'sand',
          { seg: 28 },
        );
        c.hoop(10, 0.6, 7.4, 'neon');
        c.at(36, 0, 0, 0, () => c.shaft([9.6, 9.6, 1], [0, 5, 0], 'deep', { seg: 24 }));
        c.lamp(36, 11, 0, 46, 1.6, 20);
        c.pipe(
          [
            [36, 4, 10],
            [24, 4, 17],
            [4, 5, 17],
            [-26, 5, 12],
            [-48, 6, 8],
          ],
          2.4,
          'copper',
        );
      });
      const rock = (t: number) => Math.sin(t * 0.8 + i * 2.1);
      const place = (g: THREE.Group, dx: number, dy: number) =>
        g.position.set(x + 48 + dx, h + dy, z + z0);
      moves.push(
        moving(
          (f) => {
            f.box([62, 6, 5], [0, -3, 0], 'copper');
            f.box([36, 9, 6], [0, -4.5, 0], 'burnt');
            // The horse's head, and a heavy round weight behind.
            f.at(0, 0, 0, STAND, () => {
              f.turned(
                [
                  [29, -3.4],
                  [37, -3.4],
                  [37, -3.4],
                  [37, 3.4],
                  [37, 3.4],
                  [29, 3.4],
                  [29, 3.4],
                  [29, -3.4],
                ],
                [0, 0, 0],
                'sand',
                { seg: 14, from: Math.PI / 2 - 0.42, arc: 0.84 },
              );
              f.gilded(() => f.shaft([10, 10, 7], [-31, -3.5, 0], 'copper', { seg: 32 }));
              f.shaft([5, 5, 9], [-31, -4.5, 0], 'iron', { seg: 20 });
            });
            f.lamp(33, 4, 0, 20, 0.8, 8);
          },
          (g, t) => {
            place(g, 0, 42 * size);
            g.rotation.z = rock(t) * 0.24;
          },
        ),
        moving(
          (f) => {
            f.bar(V(0, 0, 0), V(0, 34, 0), 1.1, 'sand', 8);
            f.shaft([4.2, 4.2, 5], [0, -2, 0], 'copper', { seg: 18 });
          },
          (g, t) => place(g, 36, 8 + rock(t) * 8.5),
        ),
      );
    }
    // Two bottles to steady the push.
    for (const [bx, bz, r] of [
      [-38, 62, 11],
      [-10, 74, 9],
      [-74, -62, 10],
    ]) {
      c.turned(
        [
          [r * 0.7, 1],
          [r, 7],
          [r, 26],
          ...Forge.curve(r, 1, 0.1, Math.PI / 2).map(([a, b]) => [a, b + 26] as [number, number]),
        ],
        [bx, 0, bz],
        'copper',
        { seg: 28 },
      );
      for (const k of [9, 24]) c.hoop(r + 0.3, 0.7, k, 'sand');
      c.pipe(
        [
          [bx, 30 + r, bz],
          [bx, 44 + r, bz],
          [bx * 0.75 - 12, 58, bz * 0.6 - 3],
          [-46, 58, -8],
        ],
        1.8,
        'burnt',
      );
    }
  });
  const glass = tank(33.5, 38, 1);
  glass.position.set(x - 46, h + 28, z - 8);
  out.add(glass);
  y.vents.push(
    { at: V(x + 84, h + 8, z - 62), r: 8, up: 46, n: 7, rose: 0.8 },
    { at: V(x + 84, h + 8, z + 58), r: 8, up: 46, n: 7, rose: 0.8 },
  );
}

/* ── The gas works ────────────────────────────────────────── */

function gasworks(y: Yard, moves: Mover[], burning: MarsFire[]) {
  const [s, c] = [y.stone, y.copper];
  const { x, y: h, z } = GASWORKS;
  y.at(x, h, z, 0, () => {
    s.turned(
      [
        [150, -8],
        [146, 1.4],
        [146, 1.4],
        [0.1, 1.4],
      ],
      [0, 0, 0],
      'copper',
      { seg: 72, plate: 9 },
    );
    // Gas bells that rise as they fill and sink as they burn.
    for (const [i, [bx, bz, r, up]] of [
      [-34, -52, 32, 62],
      [44, -40, 27, 52],
      [52, 46, 24, 46],
    ].entries()) {
      y.at(bx, 0, bz, 0, () => {
        s.turned(
          [
            [r + 2, 0],
            [r, 12],
            [r, 12],
            [r - 3, 12],
          ],
          [0, 0, 0],
          'sand',
          { seg: 48 },
        );
        s.round(12, () => s.box([4, 15, 6], [r, 0, 0], 'burnt', { taper: 0.75 }));
        c.hoop(r - 1.6, 0.6, 12.4, 'deep');
        c.round(12, (k) => {
          c.bar(V(r + 0.6, 10, 0), V(r + 0.6, up + 4, 0), 1.4, 'burnt');
          c.gilded(() =>
            c.turned(Forge.curve(1.8, 1, -1.2, Math.PI / 2, 6), [r + 0.6, up + 6, 0], 'copper', {
              seg: 10,
            }),
          );
          if (k % 4 === 0) c.lamp(r + 3, up, 0, 26, 0.8, 7);
        });
        for (const k of [0.45, 0.75, 1])
          c.hoop(r + 0.6, 0.85, 10 + (up - 8) * k, k === 1 ? 'copper' : 'burnt');
      });
      moves.push(
        moving(
          (f) => {
            f.turned(
              [
                [r - 3, -30],
                [r - 3, 14],
                [r - 3, 14],
                [r - 4, 15],
              ],
              [0, 0, 0],
              'copper',
              { seg: 48 },
            );
            f.turned(Forge.curve(r - 3.4, 0.42, 0, Math.PI / 2), [0, 15, 0], 'sand', { seg: 48 });
            for (let k = 0; k < 12; k++) f.rib(r - 3.1, 0.5, 0.42, 15, (k / 12) * TAU, 'burnt');
            f.hoop(r - 2.8, 0.7, 13.4, 'burnt');
            f.hoop(r - 2.8, 0.7, 2, 'burnt');
            f.shaft([2.6, 1.8, 6], [0, 14 + r * 0.42 - 2, 0], 'copper', { seg: 14 });
          },
          (g, t) =>
            g.position.set(
              x + bx,
              h + up * 0.42 + up * 0.15 * Math.sin(t * 0.33 + i * 2.2),
              z + bz,
            ),
        ),
      );
    }
    // The furnace hall: a long stone vault, a round fire in every bay, three flues.
    y.at(-34, 0, 42, 0.34, () => {
      s.box([92, 10, 40], [0, 0, 0], 'burnt', { taper: 0.97 });
      s.box([84, 20, 32], [0, 10, 0], 'sand', { taper: 0.96 });
      carved(s, [83, 4.6, 33], [0, 27, 0], 'copper');
      const lid = new THREE.CylinderGeometry(15.5, 15.5, 80, 28, 5, false, 0, Math.PI);
      lid.rotateZ(Math.PI / 2);
      lid.rotateX(-Math.PI / 2);
      c.at(0, 31, 0, 0, () => {
        c.add(lid, 'copper');
        for (let k = 0; k < 7; k++)
          c.at(-39 + k * 13, 0, 0, OUT, () => c.hoop(15.8, 0.8, 0, 'sand'));
      });
      for (let k = 0; k < 5; k++)
        for (const side of [-1, 1])
          y.at(-32 + k * 16, 18, side * 16, side > 0 ? STAND : STAND.clone().invert(), () => {
            stoneRing(s, 5.6, 2, 2.4, 10);
            c.pane(4.8, 0.5, 22);
            c.lamp(0, 5, 3, 34, 1.4, 12);
          });
      for (let k = 0; k < 3; k++) {
        const fx = -26 + k * 26;
        const tall = 104 + (k === 1 ? 26 : 0);
        c.turned(
          [
            [8.4, 0],
            [6.2, 16],
            [4.7, 60],
            [4.3, tall - 8],
            [4.3, tall - 8],
            [6.4, tall],
            [6.4, tall],
            [5, tall],
          ],
          [fx, 30, 0],
          'copper',
          { seg: 28 },
        );
        for (const q of [0.3, 0.55, 0.8]) c.hoop(5.6, 0.8, 30 + tall * q, 'burnt');
        c.gilded(() => c.hoop(6.4, 0.9, 30 + tall - 1, 'copper'));
        c.hoop(4.9, 0.4, 30 + tall + 0.3, 'deep');
        const up = V(fx, 30 + tall, 0).applyAxisAngle(V(0, 1, 0), 0.34);
        const top = V(x - 34 + up.x, h + up.y, z + 42 + up.z);
        y.vents.push({ at: top, r: 6.5, up: 130, n: 9, rose: 0.15 });
        const lag = top.length() / BREATH_SPEED;
        burning.push({ at: [top.x, top.y - 2, top.z], r: 8, high: 66, lag });
        // A collar pumps on its spring, up and down each neck.
        moves.push(
          moving(
            (f) => coil(f, 7, 34, 6, 0.75, 'sand'),
            (g, t) => {
              g.position.set(top.x, top.y - 58, top.z);
              g.scale.y = ramAt(t, lag);
            },
          ),
          moving(
            (f) => {
              f.shaft([10, 10, 4.5], [0, 0, 0], 'burnt', { seg: 26 });
              f.hoop(10.1, 0.45, 2.2, 'neon', 0, TAU, 30);
              f.round(4, () => f.box([4.4, 2.6, 2.6], [11, 0.9, 0], 'sand'));
            },
            (g, t) => g.position.set(top.x, top.y - 58 + 34 * ramAt(t, lag), top.z),
          ),
        );
      }
    });
    // Spheres that hold what is left.
    for (const [bx, bz, r] of [
      [-102, -22, 13],
      [-108, 14, 11],
      [6, 104, 14],
      [42, 100, 11],
      [6, -102, 12],
    ]) {
      c.turned(Forge.curve(r, 1, -Math.PI / 2, Math.PI / 2), [bx, r + 9, bz], 'copper', {
        seg: 32,
      });
      c.at(bx, 0, bz, 0, () => {
        c.round(6, () => c.bar(V(r * 0.95, 0, 0), V(r * 0.9, r + 9, 0), 1.1, 'burnt'));
        c.hoop(r + 0.3, 0.8, r + 9, 'sand');
      });
      c.pipe(
        [
          [bx, 2 * r + 8, bz],
          [bx * 0.85, 2 * r + 15, bz * 0.85],
          [bx * 0.5, 34, bz * 0.5],
          [bx * 0.2 - 8, 26, bz * 0.2 + 4],
        ],
        1.7,
        'burnt',
      );
    }
  });
  // The plants are tapped: a pipe from the foot of each one near by.
  for (const b of BLADDERS.slice(0, 30)) {
    const [dx, dz] = [x - b.x, z - b.z];
    const d = Math.hypot(dx, dz);
    if (d > 235) continue;
    const at = (u: number, up: number): [number, number, number] => {
      const [px, pz] = [b.x + dx * u, b.z + dz * u];
      return [px, groundAt(px, pz) + up, pz];
    };
    const [px, py, pz] = at(0, b.h - b.r * 0.8);
    c.pipe(
      [
        [px, py, pz],
        at(0.03, b.h * 0.4),
        at(0.09, 5),
        at(0.25, 4),
        at(1 - 128 / d, 5),
        at(1 - 108 / d, 5),
      ],
      1.25,
      'copper',
      7,
    );
    c.at(...at(0.09, 0), 0, () => {
      c.shaft([3, 2.4, 6], [0, 0, 0], 'burnt', { seg: 14 });
      c.lamp(0, 9, 0, 20, 0.8, 7);
    });
  }
}

/* ── The towers ───────────────────────────────────────────── */

/** A tower grown like a hive: storey on swelling storey, a lit gallery between, and the red winding
 * up it in a glass thread. */
function hive(y: Yard, glass: THREE.BufferGeometry[], b: Hive) {
  const [s, c] = [y.stone, y.copper];
  const r = dice(900 + b.seed);
  const y0 = jungleLand(b.x, b.z);
  const swell = (u: number) => b.r * (0.98 - 0.52 * u ** 1.7 + 0.09 * Math.sin(u * 7 + b.seed));
  const n = Math.max(4, Math.round(b.h / 19));
  y.at(b.x, y0, b.z, r() * TAU, () => {
    s.turned(
      [
        [b.r * 1.42, -14],
        [b.r * 1.2, 3],
        [b.r * 1.2, 3],
        [b.r, 3],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 32 },
    );
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [i / n, (i + 1) / n];
      const [a, z] = [u0 * b.h, u1 * b.h];
      const [ra, rz] = [swell(u0), swell(u1)];
      const mid = Math.max(ra, rz) * 1.045;
      const built = i % 3 === 2 ? c : s;
      built.turned(
        [
          [ra * 0.93, a + 3.6],
          [ra, a + 4.6],
          [ra, a + 4.6],
          [mid, a + (z - a) * 0.55],
          [rz * 1.02, z - 1.2],
          [rz * 1.02, z - 1.2],
          [rz * 0.8, z],
        ],
        [0, 0, 0],
        i % 2 ? 'copper' : 'sand',
        { seg: 32 },
      );
      // The gallery: warm glass behind posts.
      c.shaft([ra * 0.86, ra * 0.86, 4.6], [0, a - 0.4, 0], 'window', { seg: 24 });
      const posts = Math.round(ra * 0.75);
      c.round(posts, () => c.box([1.1, 5, 1], [ra * 0.92, a - 0.6, 0], 'burnt'));
      c.hoop(ra * 1.02, 0.55, a + 4.3, 'copper', 0, TAU, 32);
      // Round windows, some dark.
      const eyes = Math.round(ra * 0.42);
      for (let k = 0; k < eyes; k++) {
        if (r() < 0.38) continue;
        c.at(0, 0, 0, ((k + (i % 2) * 0.5) / eyes) * TAU, () =>
          c.at(mid * 0.995, a + (z - a) * 0.56, 0, OUT, () => {
            c.pane(1.9, 0.5, 14);
            c.hoop(2.1, 0.42, 0.4, 'burnt', 0, TAU, 14);
          }),
        );
      }
    }
    c.lamp(0, b.h * 0.3, b.r + 4, 60, 0.9, 0);
    // The cap.
    const top = swell(1);
    const cap = () => {
      c.turned(Forge.curve(top * 1.16, 0.95, 0, Math.PI / 2), [0, b.h + 4, 0], 'copper', {
        seg: 32,
      });
      for (let i = 0; i < 10; i++) c.rib(top * 1.18, 0.45, 0.95, b.h + 4, (i / 10) * TAU, 'sand');
      c.shaft([1.5, 0.2, top * 1.5], [0, b.h + 3 + top * 1.08, 0], 'copper', { seg: 8 });
    };
    c.shaft([top * 0.9, top * 0.9, 5], [0, b.h - 0.4, 0], 'window', { seg: 24 });
    c.round(10, () => c.box([1.2, 5, 1.2], [top, b.h - 0.4, 0], 'burnt'));
    if (b.gold) c.gilded(cap);
    else cap();
    c.lamp(0, b.h + 2, top + 4, 50, 1.2, 24);
  });
  const turns = 1.6 + b.h / 90;
  const pts = Array.from(
    { length: Math.round(turns * 10) + 1 },
    (_, i, all = Math.round(turns * 10)) => {
      const u = 0.02 + 0.95 * (i / all);
      const a = b.seed + u * turns * TAU;
      const q = swell(u) * 1.07 + 1.6;
      return V(b.x + Math.cos(a) * q, y0 + u * b.h, b.z + Math.sin(a) * q);
    },
  );
  glass.push(tubeGeometry(pts, 1.15, b.seed * 37).g);
}

/** Bridges between towers that stand close, slung like vines. */
function bridges(y: Yard) {
  HIVES.forEach((a, i) => {
    for (const b of HIVES.slice(i + 1)) {
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d > 128) continue;
      const [ya, yb] = [a, b].map((q) => jungleLand(q.x, q.z));
      const [lo, hi] = [Math.max(ya, yb) + 24, Math.min(ya + a.h, yb + b.h) * 0.86];
      if (hi < lo) continue;
      const up = lo + (hi - lo) * 0.7;
      const [ux, uz] = [(b.x - a.x) / d, (b.z - a.z) / d];
      const at = (u: number): [number, number, number] => {
        const q = a.r * 0.7 + (d - (a.r + b.r) * 0.7) * u;
        return [a.x + ux * q, up - 9 * 4 * u * (1 - u), a.z + uz * q];
      };
      const deck = [0, 0.2, 0.4, 0.6, 0.8, 1].map(at);
      y.copper.pipe(deck, 1.7, 'burnt', 6);
      y.copper.pipe(
        deck.map(([x, h, z]) => [x, h + 4, z]),
        0.4,
        'sand',
        5,
      );
      for (const u of [0.2, 0.5, 0.8]) {
        const [x, h, z] = at(u);
        y.copper.bar(V(x, h, z), V(x, h + 4, z), 0.5, 'sand');
        y.copper.lamp(x, h + 5.4, z, 16, 0.8, 6);
      }
    }
  });
}

/* ── The tubes ────────────────────────────────────────────── */

function tubes(y: Yard, glass: THREE.BufferGeometry[]) {
  const [s, c] = [y.stone, y.copper];
  for (const { r, pts } of TUBES) {
    const { g, line, l } = tubeGeometry(
      pts.map((p) => V(...p)),
      r,
    );
    glass.push(g);
    const n = Math.round(l / 32);
    for (let i = 0; i <= n; i++) {
      const p = line.getPointAt(i / n);
      const dir = line.getTangentAt(i / n);
      const end = i === 0 || i === n;
      c.at(p.x, p.y, p.z, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), () => {
        const k = end ? 1.65 : 1.22;
        c.turned(
          [
            [r * 0.98, -r * 0.5],
            [r * k, -r * 0.4],
            [r * k, -r * 0.4],
            [r * k, r * 0.4],
            [r * k, r * 0.4],
            [r * 0.98, r * 0.5],
          ],
          [0, 0, 0],
          end || i % 3 === 0 ? 'copper' : 'burnt',
          { seg: 24 },
        );
      });
      if (i % 3 !== 0 || end) continue;
      // What carries it: a stone foot and a copper fork.
      const foot = Math.min(jungleLand(p.x, p.z), 0) < 0 ? -8 : jungleLand(p.x, p.z) - 3;
      const tall = p.y - foot;
      const near = HIVES.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r * 1.2);
      if (near || tall < r * 3) continue;
      y.at(p.x, foot, p.z, Math.atan2(-dir.z, dir.x), () => {
        const post = Math.max(3, tall - r * 3.4);
        s.box([r * 2, post * 0.62, r * 2.2], [0, 0, 0], 'sand', { taper: 0.72, plate: 5 });
        c.shaft([r * 0.66, r * 0.5, post * 0.4], [0, post * 0.6, 0], 'copper', { seg: 14 });
        for (const e of [-1, 1])
          c.pipe(
            [
              [0, post - 1, 0],
              [0, post + r * 0.9, e * r * 0.95],
              [0, tall - r * 0.3, e * r * 1.4],
              [0, tall + r * 0.9, e * r * 1.15],
            ],
            r * 0.2,
            'burnt',
            7,
          );
        c.lamp(0, post, r * 2, 34, 1, 11);
      });
    }
  }
}

export interface Works {
  group: THREE.Group;
  spills: Spill[];
  vents: Vent[];
  update(t: number): void;
}

/** The whole first city. */
export function jungleWorks(light = false): Works {
  const group = new THREE.Group();
  const y = new Yard(light);
  const moves: Mover[] = [];
  const glass: THREE.BufferGeometry[] = [];
  heart(y, group, moves);
  pumps(y, group, moves);
  const burning: MarsFire[] = [];
  gasworks(y, moves, burning);
  for (const b of HIVES) hive(y, glass, b);
  bridges(y);
  tubes(y, glass);
  const { group: built, spills } = y.finish();
  group.add(built);
  for (const m of moves) group.add(m.g);
  group.add(fires(burning));
  const red = redGlass();
  for (const g of glass) group.add(new THREE.Mesh(g, red));
  return {
    group,
    spills,
    vents: y.vents,
    update(t) {
      for (const m of moves) m.move(m.g, t);
    },
  };
}
