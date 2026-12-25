/**
 * The robot lizard's head (docs/specs/drive-lizard.md): an open metal frame with a jaw on real pistons, and
 * two camera eyes a side, the smaller one in front, that slide in and out as they focus.
 */

import * as THREE from 'three';
import { COPPER } from '@/components/space/copper';
import { inAir } from '@/components/space/mars-air';
import type { V3 } from '@/lib/art/lizard';
import { DARK, forge, horn, lathe, loft, moved, type Piece, RIM, TAU, V } from './forge';

export interface Head {
  group: THREE.Group;
  /** Where the reins meet the head, on each side. */
  bits: THREE.Object3D[];
  /** Opens the jaw 0 to 1, and lets the eyes focus; `rest` is 1 when it stands. */
  pose(t: number, jaw: number, rest: number): void;
  dispose(): void;
}

/* ── Small parts ───────────────────────────────────────────── */

const ring = (z: number, r: number, tube: number, colour: string = RIM): Piece => ({
  geo: moved(new THREE.TorusGeometry(r, tube, 10, 40), [0, 0, z]),
  colour,
});
/** A tube turned round z, from [radius, z] points. */
const tube = (profile: [number, number][], colour: string): Piece => ({
  geo: lathe(profile, 40).rotateX(Math.PI / 2),
  colour,
});
const bolt = (at: V3, r = 0.035, colour: string = RIM): Piece => ({
  geo: moved(new THREE.SphereGeometry(r, 10, 8), at),
  colour,
});
const box = (at: V3, size: V3, colour: string, turn: V3 = [0, 0, 0]): Piece => ({
  geo: moved(new THREE.BoxGeometry(1, 1, 1), at, turn, size),
  colour,
});
/** A gear lying across x. */
function gear(at: V3, r: number, w: number, teeth: number, colour: string): Piece[] {
  const s = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const a = ((i + 0.5) / (teeth * 4)) * TAU;
    const d = i % 4 < 2 ? r : r * 0.84;
    if (i === 0) s.moveTo(Math.cos(a) * d, Math.sin(a) * d);
    else s.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(
    0,
    0,
    -w / 2,
  );
  return [{ geo: moved(geo, at, [0, Math.PI / 2, 0]), colour }];
}

/* ── The eyes ──────────────────────────────────────────────────── */

interface Eye {
  metal: Piece[];
  /** The lit glass: where along z, and how much it bulges. */
  lens: { z: number; bulge: number };
}

/** A camera's three drawn tubes: it looks along +z, its lens one in radius, its foot at z 0. */
function cameraEye(): Eye {
  // The front rim: up its outside, over, and down into the barrel.
  const mouth = (z: number, r = 1): Piece[] => [
    tube(
      [
        [r * 1.28, z - 0.3],
        [r * 1.3, z - 0.1],
        [r * 1.26, z + 0.06],
        [r * 1.12, z + 0.1],
        [r * 1.02, z],
        [r * 0.98, z - 0.35],
      ],
      RIM,
    ),
  ];
  return {
    metal: [
      tube(
        [
          [1.5, -0.7],
          [1.5, 0.55],
          [1.4, 0.62],
          [1.22, 0.62],
        ],
        COPPER.copper,
      ),
      tube(
        [
          [1.22, 0.4],
          [1.22, 1.3],
          [1.12, 1.36],
          [1, 1.36],
        ],
        COPPER.sand,
      ),
      tube(
        [
          [1, 1.2],
          [1, 1.75],
          [1.24, 2.05],
          [1.24, 2.3],
        ],
        COPPER.copper,
      ),
      ring(0.5, 1.5, 0.08),
      ring(1.28, 1.22, 0.07),
      ...mouth(2.32),
    ],
    lens: { z: 2.12, bulge: 0.28 },
  };
}

/** Lit glass: warm light deep in the barrel, darker toward its rim, and the sky lying on it. No ring
 * or cross inside (asked 2026-12-24). */
function lensGlass(env: THREE.Texture | null): THREE.Material {
  const mat = new THREE.MeshStandardMaterial({
    color: '#7a3410',
    roughness: 0.16,
    metalness: 0.1,
    envMap: env,
    envMapIntensity: 0.9,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLens;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLens = position.xy;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLens;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // The lamp sits behind the glass, so it slides across the lens as you pass.
        vec3 toEye = normalize(vViewPosition);
        float face = clamp(dot(normalize(vNormal), toEye), 0.0, 1.0);
        float d = length(vLens);
        float lamp = smoothstep(0.86, 0.05, d) * (0.35 + 0.65 * face);
        totalEmissiveRadiance += mix(vec3(0.42, 0.095, 0.012), vec3(1.1, 0.47, 0.11), lamp * lamp) * (0.3 + 0.8 * lamp);`,
      );
  };
  mat.customProgramCacheKey = () => 'lizard-lens';
  return inAir(mat, { ownSand: true });
}

/* ── The skull ─────────────────────────────────────────────────── */

interface Skull {
  metal: Piece[];
  jaw: Piece[];
  /** The two eyes of the left side: where, how big, which way (out from ahead, and up). */
  eyes: { at: V3; r: number; out: number; up: number }[];
  /** Jaw pistons of the left side: from the skull to the jaw (the jaw's own space). */
  pistons: { from: V3; to: V3; r: number }[];
  /** Half the width of the mouth from cheek to nose, for its line of light. */
  lip: [number, number, number][];
}

type Slice = [number, number, number, number];
const both = (make: (x: 1 | -1) => Piece[]): Piece[] => [...make(1), ...make(-1)];
const slab = (slices: Slice[], square: number, colour: string, plates = true): Piece => ({
  geo: loft(slices, square),
  colour,
  plates,
});
const HINGE: V3 = [0, -0.14, 0.12];
const hinge = (x: number, w: number, r = 0.2): Piece[] => [
  ...gear([x * w, HINGE[1], HINGE[2]], r * 1.25, 0.09, 14, COPPER.burnt),
  {
    geo: moved(
      new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.2, 28),
      [x * w, HINGE[1], HINGE[2]],
      [0, 0, Math.PI / 2],
    ),
    colour: COPPER.copper,
  },
  {
    geo: moved(
      new THREE.TorusGeometry(r * 0.72, 0.025, 10, 28),
      [x * (w + 0.1), HINGE[1], HINGE[2]],
      [0, Math.PI / 2, 0],
    ),
    colour: RIM,
  },
];
const nostril = (x: number, at: V3): Piece[] => [
  {
    geo: moved(
      new THREE.TorusGeometry(0.055, 0.02, 8, 20),
      [x * at[0], at[1], at[2]],
      [-0.5, x * 0.7, 0],
    ),
    colour: RIM,
  },
  bolt([x * at[0], at[1] - 0.01, at[2] - 0.015], 0.05, DARK),
];
/** Swept-back horns, each lower and shorter than the last. */
const horns = (x: number, at: V3, sizes: number[], colour: string = COPPER.sand): Piece[] =>
  sizes.map((l, i) => {
    const y = at[1] - i * 0.2;
    return {
      geo: horn(
        [
          [x * at[0], y, at[2]],
          [x * (at[0] + 0.16 * l), y + (0.22 - i * 0.12) * l, at[2] - 0.5 * l],
          [x * (at[0] + 0.42 * l), y + (0.52 - i * 0.26) * l, at[2] - 1.1 * l],
        ],
        0.12,
        0.012,
        0.7,
      ),
      colour: i % 2 ? COPPER.burnt : colour,
    };
  });
/** An open frame: rails, ribs and a dark core, nothing hidden. */
function frameSkull(): Skull {
  return {
    metal: [
      slab(
        [
          [-0.4, 0.3, 0.34, -0.2],
          [-0.1, 0.5, 0.44, -0.16],
          [0.35, 0.5, 0.46, -0.1],
          [0.45, 0.4, 0.4, -0.04],
        ],
        3.4,
        COPPER.copper,
      ),
      slab(
        [
          [1.55, 0.24, 0.17, -0.1],
          [1.7, 0.3, 0.2, -0.11],
          [2.0, 0.24, 0.13, -0.1],
          [2.12, 0.06, 0.02, -0.05],
        ],
        3,
        COPPER.sand,
      ),
      {
        geo: horn(
          [
            [0, 0.44, 0.2],
            [0, 0.42, 0.9],
            [0, 0.22, 1.7],
          ],
          0.1,
          0.07,
        ),
        colour: COPPER.sand,
      },
      {
        geo: horn(
          [
            [0, 0.12, 0.3],
            [0, 0.12, 1],
            [0, 0.05, 1.7],
          ],
          0.2,
          0.11,
        ),
        colour: COPPER.iron,
      },
      ...[0.62, 0.86, 1.1, 1.34].map(
        (z, i): Piece => ({
          geo: moved(
            new THREE.TorusGeometry(0.42 - i * 0.045, 0.035, 8, 30, Math.PI),
            [0, -0.06, z],
            [0, 0, 0],
            [1, 1.05 - i * 0.17, 1],
          ),
          colour: i % 2 ? COPPER.copper : COPPER.burnt,
        }),
      ),
      ...both((x) => [
        {
          geo: horn(
            [
              [x * 0.48, -0.08, 0.2],
              [x * 0.42, -0.07, 0.95],
              [x * 0.26, -0.06, 1.7],
            ],
            0.065,
            0.05,
          ),
          colour: COPPER.sand,
        },
        ...hinge(x, 0.5, 0.23),
        ...nostril(x, [0.14, 0.12, 2.03]),
        ...horns(x, [0.42, 0.34, 0], [1, 0.75]),
        ...gear([x * 0.3, 0.22, 0.28], 0.17, 0.08, 10, RIM),
      ]),
    ],
    jaw: [
      ...both((x): Piece[] => [
        {
          geo: horn(
            [
              [x * 0.48, 0, 0],
              [x * 0.4, -0.08, 0.8],
              [x * 0.17, -0.05, 1.75],
            ],
            0.075,
            0.05,
          ),
          colour: COPPER.copper,
        },
        ...[0.35, 0.65, 0.95, 1.25].map(
          (z): Piece => box([0, -0.07, z], [0.8 - z * 0.35, 0.04, 0.05], COPPER.burnt),
        ),
      ]),
      slab(
        [
          [1.45, 0.2, 0.02, -0.12],
          [1.75, 0.22, 0.03, -0.11],
          [1.9, 0.05, 0, -0.05],
        ],
        3,
        COPPER.sand,
      ),
    ],
    eyes: [
      { at: [0.4, 0.34, 0.6], r: 0.18, out: 0.95, up: 0.12 },
      { at: [0.33, 0.26, 1.12], r: 0.105, out: 0.7, up: 0.1 },
    ],
    pistons: [
      { from: [0.34, 0.12, 0.3], to: [0.4, 0.04, 0.95], r: 0.05 },
      { from: [0.2, 0.05, 0.4], to: [0.3, 0.04, 1.25], r: 0.035 },
    ],
    lip: [
      [0.3, 0.02, 0.45],
      [0.27, 0.02, 0.9],
      [0.2, 0, 1.3],
      [0.12, 0, 1.6],
    ],
  };
}

/* ── Put together ──────────────────────────────────────────── */

export function buildHead(
  skin: THREE.Material,
  seam: THREE.Material,
  env: THREE.Texture | null = null,
): Head {
  const group = new THREE.Group();
  const jaw = new THREE.Group();
  jaw.position.set(...HINGE);
  const skull = frameSkull();
  group.add(new THREE.Mesh(forge(skull.metal, 5), skin), jaw);
  jaw.add(new THREE.Mesh(forge(skull.jaw, 7), skin));

  const glass = lensGlass(env);
  const eye = cameraEye();
  const body = forge(eye.metal, 6);
  const lens = new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, Math.PI / 2)
    .rotateX(Math.PI / 2)
    .scale(1, 1, eye.lens.bulge);
  const eyes = [1, -1].flatMap((x) =>
    skull.eyes.map(({ at, r, out, up }, i) => {
      const g = new THREE.Group();
      g.name = 'eye';
      g.rotation.set(-up, x * out, 0, 'YXZ');
      g.scale.setScalar(r);
      const ball = new THREE.Mesh(lens, glass);
      ball.position.z = eye.lens.z;
      g.add(new THREE.Mesh(body, skin), ball);
      const from = V(x * at[0], at[1], at[2]);
      const ahead = V(0, 0, 1).applyEuler(g.rotation);
      // Clear of the skull all round.
      from.addScaledVector(ahead, r * 0.35);
      g.position.copy(from);
      group.add(g);
      return {
        g,
        from,
        r,
        ahead,
        beat: i * 2.1 + (x > 0 ? 0 : 0.4),
      };
    }),
  );
  const rod = forge(
    [
      {
        geo: new THREE.CylinderGeometry(0.62, 0.62, 1, 14).translate(0, 0.5, 0),
        colour: '#e6c79c',
      },
      { geo: new THREE.SphereGeometry(1.25, 14, 10).scale(1, 0.12, 1), colour: COPPER.burnt },
    ],
    2,
  );
  const sleeve = forge(
    [
      { geo: new THREE.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0), colour: COPPER.burnt },
      { geo: moved(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 18), [0, 0.96, 0]), colour: RIM },
    ],
    3,
  );
  const pistons = [1, -1].flatMap((x) =>
    skull.pistons.map(({ from, to, r }) => {
      const [a, b] = [new THREE.Mesh(sleeve, skin), new THREE.Mesh(rod, skin)];
      a.name = 'sleeve';
      b.name = 'rod';
      group.add(a, b);
      const start = V(x * from[0], from[1], from[2]);
      const end = V(x * to[0], to[1], to[2]);
      return { a, b, start, end, r, long: start.distanceTo(end.clone().add(jaw.position)) };
    }),
  );

  const lips = [-1, 1].map(
    (x) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(skull.lip.map(([a, b, c]) => V(x * a, b, c))),
        24,
        0.016,
        6,
      ),
  );
  for (const l of lips) group.add(new THREE.Mesh(l, seam));

  const bits = [1, -1].map((x) => {
    const o = new THREE.Object3D();
    o.position.set(x * 0.7, -0.14, 0.12);
    group.add(o);
    return o;
  });

  const tip = V(0, 0, 0);
  const way = V(0, 0, 0);
  const Y = V(0, 1, 0);
  return {
    group,
    bits,
    pose(t, open, rest) {
      jaw.rotation.x = 0.04 + open * 0.42;
      jaw.updateMatrix();
      for (const { a, b, start, end, r, long } of pistons) {
        tip.copy(end).applyMatrix4(jaw.matrix);
        way.subVectors(tip, start);
        const l = way.length();
        a.position.copy(start);
        a.quaternion.setFromUnitVectors(Y, way.divideScalar(l));
        a.scale.set(r, long * 0.58, r);
        b.position.copy(tip);
        b.quaternion.setFromUnitVectors(Y, way.negate());
        b.scale.set(r, l * 0.6, r);
      }
      // Each eye hunts for its focus now and then: out, a little back, and still.
      for (const { g, from, r, ahead, beat } of eyes) {
        const u = (t * 0.45 + beat) % 3;
        const reach = u < 1 ? Math.sin(u * Math.PI) * (0.7 + 0.3 * Math.sin(u * 14)) : 0;
        g.position.copy(from).addScaledVector(ahead, r * reach * (0.25 + 0.25 * rest));
      }
    },
    dispose() {
      glass.dispose();
    },
  };
}
