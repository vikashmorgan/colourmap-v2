/**
 * The two stuffed bears at the gate of the communists' headquarters
 * (docs/specs/drive-communist-insides.md). Asked 2026-12-29: "Maybe a few stuffed bears could be cool
 * on the entry", "2 stuffed bears, one on every side". Asked again the same day, of the first pair: "make the bears
 * better … they look like big crazy squirrels". So these keep to the build of a real brown bear. One
 * holds a tray out for you, as in the halls of old hotels. +z is ahead, feet at 0 (m).
 */

import * as THREE from 'three';
import { furMaterial, furOn } from '@/components/dali/fur';
import { body, egg, rod, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import { ball, box, lathe } from '@/components/jazz/furniture';
import { bend, Kit, place, STUFF, type Stuff, skin } from '@/components/lake/kit';

export type BearKind = 'tray' | 'paws';
type P3 = [number, number, number];

/** Shoulder, elbow, wrist, paw: its left arm (x over 0), then the right one. */
const ARMS: Record<BearKind, [P3, P3, P3, P3][]> = {
  tray: [
    [
      [0.4, 1.86, 0.05],
      [0.62, 1.36, 0.1],
      [0.4, 1.2, 0.56],
      [0.31, 1.2, 0.72],
    ],
    [
      [-0.4, 1.86, 0.05],
      [-0.62, 1.36, 0.1],
      [-0.4, 1.2, 0.56],
      [-0.31, 1.2, 0.72],
    ],
  ],
  paws: [
    [
      [0.4, 1.88, 0.06],
      [0.64, 1.46, 0.22],
      [0.52, 1.52, 0.64],
      [0.49, 1.42, 0.78],
    ],
    [
      [-0.4, 1.86, 0.05],
      [-0.64, 1.36, 0.1],
      [-0.55, 1.1, 0.46],
      [-0.52, 0.98, 0.56],
    ],
  ],
};

const HIDE = {
  brown: new THREE.Color('#2c1a0b'),
  dark: new THREE.Color('#140c06'),
  tip: new THREE.Color('#7d5c38'),
  snout: new THREE.Color('#5f4428'),
  lip: new THREE.Color('#0e0806'),
};
const CLAW: Stuff = { colour: '#6b5a42', metal: 0, rough: 0.35, wood: -1 };
const BLACK: Stuff = { colour: '#0c0807', metal: 0, rough: 0.22, wood: -1 };

const EYE = { x: 0.112, y: 2.465 } as const;

/** 1 on the muzzle, 0 on the rest of it. */
const snoutness = (p: THREE.Vector3) => smooth(0.42, 0.58, p.z) * smooth(2.12, 2.18, p.y);
/** The line of the shut mouth, along both sides of the muzzle and a little down at its corner. */
const mouthness = (p: THREE.Vector3) =>
  smooth(0.38, 0.44, p.z) *
  smooth(0.017, 0.006, Math.abs(p.y - (2.272 - 0.35 * (0.6 - p.z) ** 2))) *
  smooth(2.12, 2.18, p.y);

function hide(p: THREE.Vector3): THREE.Color {
  const c = HIDE.brown.clone();
  // Legs and paws are the darkest, as on the real one.
  c.lerp(HIDE.dark, 0.8 * smooth(0.95, 0.35, p.y));
  c.lerp(HIDE.dark, 0.7 * smooth(0.3, 0.6, p.z) * smooth(1.9, 1.7, p.y));
  c.lerp(HIDE.snout, 0.9 * snoutness(p));
  // Dark round the eyes.
  const eye = Math.hypot(Math.abs(p.x) - EYE.x, p.y - EYE.y);
  if (p.z > 0.25) c.lerp(HIDE.dark, 0.85 * smooth(0.075, 0.03, eye));
  return c;
}

/** A brown bear on its hind legs, 2.7 m: barrel of a body, hump, heavy arms, broad head, calm. */
function shape(kind: BearKind): Solid {
  const parts: [Solid, number][] = [
    [egg([0, 0.98, -0.1], [0.49, 0.45, 0.43]), 0],
    [egg([0, 1.24, 0.03], [0.52, 0.56, 0.45]), 0.2],
    [egg([0, 1.7, 0.0], [0.47, 0.44, 0.4]), 0.2],
    [egg([0, 2.0, -0.27], [0.3, 0.27, 0.22]), 0.2],
    [rod([0, 1.95, -0.08], [0, 2.32, 0.04], 0.4, 0.3), 0.18],
    [egg([0, 2.42, 0.15], [0.262, 0.215, 0.24]), 0.1],
    [egg([0, 2.505, 0.27], [0.15, 0.08, 0.11]), 0.08],
    [rod([0, 2.375, 0.34], [0, 2.335, 0.64], 0.13, 0.092), 0.08],
    [egg([0, 2.352, 0.68], [0.085, 0.074, 0.06]), 0.04],
    [rod([0, 2.27, 0.24], [0, 2.243, 0.6], 0.115, 0.062), 0.03],
  ];
  for (const s of [-1, 1]) {
    parts.push(
      [egg([s * 0.33, 1.88, 0.0], [0.24, 0.26, 0.26]), 0.16],
      [egg([s * 0.16, 2.345, 0.17], [0.13, 0.15, 0.16]), 0.08],
      [egg([s * 0.222, 2.605, 0.04], [0.082, 0.082, 0.042]), 0.035],
      [rod([s * 0.24, 0.88, -0.04], [s * 0.34, 0.46, 0.09], 0.31, 0.225), 0.14],
      [rod([s * 0.34, 0.46, 0.09], [s * 0.35, 0.14, -0.03], 0.21, 0.155), 0.08],
      [egg([s * 0.36, 0.09, 0.13], [0.155, 0.1, 0.27]), 0.07],
    );
  }
  for (const [a, b, c, d] of ARMS[kind])
    parts.push(
      [rod(a, b, 0.225, 0.185), 0.14],
      [rod(b, c, 0.18, 0.13), 0.07],
      [egg(d, [0.135, 0.1, 0.14]), 0.06],
    );
  return body(parts);
}

export function stuffedBear(
  kind: BearKind,
  env: THREE.Texture | null,
  fine = true,
  fur = 1,
): THREE.Group {
  const group = new THREE.Group();
  const hue = (x: number, y: number, z: number) => {
    const p = V(x, y, z);
    return hide(p).multiplyScalar(0.6).lerp(HIDE.lip, mouthness(p));
  };
  const solid = shape(kind);
  const pelt = skinOf(solid, [-1, -0.03, -0.7], [1, 2.78, 1.05], fine ? 0.022 : 0.045, hue);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    group.add(o);
  };
  mesh(pelt, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMap: env }));
  mesh(
    furOn(
      pelt,
      {
        count: 190000 * fur,
        long: (p, r) => {
          const own = 0.6 + 0.6 * r;
          if (mouthness(p) > 0.2) return 0;
          // Short on the face, a ruff behind the cheeks, long on hump and belly, short on the paws.
          if (p.y > 2.14 && p.z > 0.12) return (0.045 - 0.031 * smooth(0.2, 0.5, p.z)) * own;
          if (p.y > 2.52 && Math.abs(p.x) > 0.14) return 0.032 * own;
          if (p.y < 0.22) return 0.04 * own;
          return (0.075 + 0.045 * smooth(1.7, 2.0, p.y) + 0.03 * smooth(1.3, 0.9, p.y)) * own;
        },
        tint: (p, u, r) =>
          hide(p)
            .multiplyScalar(0.45 + 0.7 * u)
            .lerp(HIDE.tip, (r > 0.72 ? 0.5 : 0.1) * u * u * (0.35 + 0.65 * smooth(0.6, 1.9, p.y))),
        lay: (p, n) =>
          (p.y > 2.14 && p.z > 0.12) || p.y > 2.5
            ? V(n.x * 0.5, p.y > 2.5 ? -0.25 : 0.1, -1).normalize()
            : V(n.x * 0.25, -1, n.z * 0.2).normalize(),
        wide: 0.0034 / fur,
        lift: 0.36,
        seed: kind === 'tray' ? 7 : 19,
      },
      fine,
    ),
    furMaterial(env),
  );

  const k = new Kit(fine);
  /** Where the hide is, straight ahead of a spot on the face. */
  const front = (x: number, y: number) => {
    let z = 1;
    while (z > 0 && solid(x, y, z) > 0) z -= 0.003;
    return z;
  };
  // The broad black nose, its two holes; small dark eyes, set close.
  k.add(ball(0.066, 24).scale(1.12, 0.8, 0.62), BLACK, place(0, 2.385, 0.722));
  k.add(box(0.008, 0.075, 0.02), BLACK, place(0, 2.325, 0.735));
  for (const s of [-1, 1]) {
    k.add(
      ball(0.015, 12),
      { colour: '#000000', metal: 0, rough: 0.9, wood: -1 },
      place(s * 0.028, 2.378, 0.755),
    );
    const eye = front(s * EYE.x, EYE.y);
    k.add(ball(0.031, 18).scale(1.2, 0.85, 0.7), BLACK, place(s * EYE.x, EYE.y, eye));
    k.add(
      ball(0.023, 18),
      { colour: '#2c1406', metal: 0.1, rough: 0.04, wood: -1 },
      place(s * (EYE.x + 0.002), EYE.y, eye + 0.011),
    );
    for (let i = 0; i < 5; i++) {
      const x = s * 0.36 + (i - 2) * 0.056;
      const z = 0.37 - Math.abs(i - 2) * 0.016;
      k.add(bend([V(x, 0.1, z), V(x, 0.1, z + 0.07), V(x, 0.03, z + 0.125)], 0.014, 0.03, 7), CLAW);
    }
  }
  for (const [, , c, d] of ARMS[kind]) {
    const way = V(...d)
      .sub(V(...c))
      .normalize();
    const side = V(1, 0, 0);
    const down = V(0, 0, 0).crossVectors(side, way).normalize();
    if (down.y > 0) down.negate();
    for (let i = 0; i < 5; i++) {
      const root = V(...d)
        .addScaledVector(way, 0.105 - 0.012 * Math.abs(i - 2))
        .addScaledVector(side, (i - 2) * 0.05);
      k.add(
        bend(
          [
            root,
            root.clone().addScaledVector(way, 0.08),
            root.clone().addScaledVector(way, 0.14).addScaledVector(down, 0.07),
          ],
          0.0145,
          0.02,
          7,
        ),
        CLAW,
      );
    }
  }
  if (kind === 'tray') {
    k.add(
      lathe(
        [
          [0, 0],
          [0.3, 0],
          [0.33, 0.03],
          [0.335, 0.03],
          [0.3, -0.012],
          [0, -0.012],
        ],
        48,
      ),
      STUFF.brass,
      place(0, 1.315, 0.8),
    );
    // Visitors leave their cards, and somebody left his glass.
    for (let i = 0; i < 7; i++)
      k.add(
        box(0.1, 0.003, 0.06),
        { colour: '#d9c79c', metal: 0, rough: 0.8, wood: -1 },
        place(-0.1 + 0.03 * (i % 3), 1.321 + i * 0.0035, 0.84 - 0.02 * (i % 2), i * 1.7),
      );
    for (const [x, z] of [
      [0.12, 0.68],
      [0.17, 0.79],
    ])
      k.add(
        lathe(
          [
            [0, 0.01],
            [0.028, 0.01],
            [0.03, 0],
            [0.036, 0.09],
            [0.033, 0.09],
            [0.028, 0.014],
          ],
          20,
        ),
        { colour: '#c27a2a', metal: 0, rough: 0.08, glow: 0.25, wood: -1 },
        place(x, 1.319, z + 0.08),
      );
  }
  mesh(k.done(), skin(env, fine));
  return group;
}

/** The stone it stands on, `high` tall, a brass plate on its front. */
export function bearStone(k: Kit, at: THREE.Matrix4, high = 0.42) {
  const stone: Stuff = { colour: '#3a1a14', metal: 0, rough: 0.2, wood: -1 };
  const add = (g: THREE.BufferGeometry, s: Stuff, y: number, z = 0) =>
    k.add(g, s, at.clone().multiply(place(0, y, z)));
  add(box(1.36, 0.1, 1.3), stone, 0.05);
  add(box(1.2, high - 0.16, 1.14), stone, high / 2);
  add(box(1.3, 0.08, 1.24), stone, high - 0.04);
  add(box(0.42, 0.13, 0.012), STUFF.brass, high / 2, 0.576);
}
