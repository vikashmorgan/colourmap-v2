/**
 * Who teaches Jack his yoga (docs/specs/drive-jack-yoga.md): a banana who is never satisfied, with a
 * stick; and a small cockroach who does every pose better than he does, holding on to a bottle.
 * Both stand on y 0 and face +z, a metre high before `scale`.
 */

import * as THREE from 'three';
import {
  ball,
  body,
  egg,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
} from '@/components/dali/solids';
import { bend, Kit, place, type Stuff, tube, V } from './kit';

/** Skin and cloth: nothing on them wears like wood or metal. */
const soft = (colour: string, rough = 0.6, glow = 0): Stuff => ({
  colour,
  metal: 0,
  rough,
  glow,
  wood: -1,
});
const PEEL = soft('#d9a21c', 0.5);
const CLOTH = soft('#4a5560', 0.92);
const SASH = soft('#6b4220', 0.85);
const BROWS = soft('#2a1208', 0.7);
const WHITE = soft('#f1e8d4', 0.15);
const BLACK = soft('#0c0806', 0.08);
const STICK = soft('#a07038', 0.6);
const JUICE = soft('#d47c10', 0.14, 0.12);
const C = (c: string) => new THREE.Color(c);

export const COACH_SIZE = 2.15;
export const ROACH_SIZE = 1.05;

/** A mesh of what `build` makes, hung on `on` round `at`. */
function part(
  skin: THREE.Material,
  on: THREE.Group,
  at: THREE.Vector3,
  build: (k: Kit) => void,
): THREE.Group {
  const k = new Kit();
  build(k);
  const mesh = new THREE.Mesh(k.done().translate(-at.x, -at.y, -at.z), skin);
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.position.copy(at);
  g.add(mesh);
  on.add(g);
  return g;
}
const skinned = (
  k: Kit,
  f: Solid,
  lo: P3,
  hi: P3,
  h: number,
  stuff: Stuff,
  tint?: (x: number, y: number, z: number) => THREE.Color,
) => k.add(skinOf(f, lo, hi, h, tint), stuff, undefined, tint !== undefined);
const line = (pts: P3[]) => pts.map((p) => V(...p));

/* ── The banana ───────────────────────────────────────────── */

/** The middle of the fruit at height y: it bows forward, like someone who shouts. */
const bow = (y: number) => -0.05 + 0.34 * (y - 0.62) ** 2;
const wide = (y: number) =>
  0.055 +
  0.108 * smooth(0.27, 0.45, y) -
  0.045 * smooth(0.7, 0.9, y) -
  0.085 * smooth(0.86, 1.02, y);
const FRUIT: Solid = (x, y, z) => {
  const d = z - bow(y);
  const a = Math.atan2(x, d);
  // Five flat sides, softly.
  const r = wide(y) * (1 + 0.035 * Math.cos(a * 5));
  return Math.max((Math.hypot(x, d) - r) * 0.85, 0.27 - y, y - 1.13);
};
const front = (y: number) => bow(y) + wide(y);

function peel(k: Kit, h: number) {
  skinned(k, FRUIT, [-0.22, 0.25, -0.22], [0.22, 1.16, 0.26], h, PEEL, (x, y, z) => {
    const a = Math.atan2(x, z - bow(y));
    const ridge = smooth(0.86, 1, Math.cos(a * 5));
    const c = C('#d99f16').lerp(C('#8a5a12'), 0.45 * ridge);
    const spot = Math.sin(x * 91 + y * 47) * Math.sin(y * 83 + z * 61);
    c.lerp(C('#6b3f10'), smooth(0.86, 0.97, spot) * 0.8);
    return c
      .lerp(C('#8c8a2a'), 0.7 * smooth(0.96, 1.03, y))
      .lerp(C('#3a240e'), smooth(1.09, 1.12, y));
  });
}

function clothes(k: Kit, h: number) {
  // The wrap: over one shoulder and the other, open in a deep V.
  const wrap: Solid = (x, y, z) =>
    Math.max(
      Math.abs(FRUIT(x, y, z) - 0.014) - 0.007,
      0.36 - y,
      y - 0.66,
      z > bow(y) ? 0.01 + 0.62 * Math.max(0, y - 0.42) - Math.abs(x) : -1,
      // Cut away at the arms.
      0.075 - Math.hypot(Math.max(0, 0.2 - Math.abs(x)), y - 0.62),
    );
  skinned(k, wrap, [-0.24, 0.33, -0.24], [0.24, 0.68, 0.26], h * 0.6, CLOTH);
  const about = (y: number, more: number) =>
    Array.from({ length: 25 }, (_, i) => {
      // Its seam is at his back.
      const a = (i / 24 + 0.5) * Math.PI * 2;
      const r = wide(y) + more;
      return V(Math.sin(a) * r, y + 0.006 * Math.sin(a * 3), bow(y) + Math.cos(a) * r);
    });
  for (const y of [0.372, 0.396]) k.add(bend(about(y, 0.024), 0.017, 0.03, 7), SASH);
  k.add(new THREE.SphereGeometry(0.03, 12, 8), SASH, place(0.05, 0.385, front(0.385) + 0.03));
  for (const [x, y] of [
    [0.1, 0.24],
    [0.04, 0.2],
  ])
    k.add(
      bend(
        line([
          [0.05, 0.385, front(0.385) + 0.03],
          [(x + 0.05) / 2, 0.31, 0.15],
          [x, y, 0.13],
        ]),
        0.011,
        0.03,
        6,
      ),
      SASH,
    );
  // The band round his brow, with its two ends flying.
  const HEADBAND = soft('#5a1c14', 0.85);
  for (const y of [0.868, 0.89]) k.add(bend(about(y, 0.007), 0.014, 0.025, 7), HEADBAND);
  for (const s of [-1, 1])
    k.add(
      bend(
        line([
          [0, 0.88, bow(0.88) - wide(0.88) - 0.01],
          [s * 0.05, 0.87, -0.2],
          [s * 0.09, 0.8 - s * 0.02, -0.25],
        ]),
        0.012,
        0.03,
        6,
      ).scale(1, 1, 1),
      HEADBAND,
    );
  // Baggy trousers to the shins, then bare yellow feet, set wide.
  const legs = body([
    [egg([0, 0.31, -0.02], [0.15, 0.09, 0.13]), 0],
    [rod([0.07, 0.29, 0], [0.15, 0.17, 0.04], 0.085, 0.085), 0.05],
    [rod([-0.07, 0.29, 0], [-0.15, 0.17, -0.02], 0.085, 0.085), 0.05],
    [ball([0.17, 0.115, 0.045], 0.052), 0.05],
    [ball([-0.17, 0.115, -0.02], 0.052), 0.05],
  ]);
  const folds: Solid = (x, y, z) =>
    Math.max(legs(x, y, z) + 0.004 * Math.sin(y * 95 + x * 30), 0.095 - y);
  skinned(k, folds, [-0.28, 0.08, -0.18], [0.28, 0.42, 0.18], h * 0.8, soft('#46525c', 0.92));
  for (const [s, z] of [
    [1, 0.045],
    [-1, -0.02],
  ]) {
    const f = body([
      [rod([s * 0.17, 0.12, z], [s * 0.172, 0.04, z], 0.022, 0.024), 0],
      [egg([s * 0.18, 0.022, z + 0.04], [0.032, 0.022, 0.06]), 0.02],
      ...[-1, 0, 1].map((i): [Solid, number] => [
        ball([s * 0.182 + i * 0.022, 0.017, z + 0.098 - Math.abs(i) * 0.01], 0.0155),
        0.008,
      ]),
    ]);
    skinned(k, f, [s * 0.18 - 0.08, 0, z - 0.06], [s * 0.18 + 0.08, 0.15, z + 0.14], 0.0085, PEEL);
  }
}

function face(k: Kit) {
  const y = 0.79;
  for (const [s, r] of [
    [1, 0.043],
    [-1, 0.036],
  ]) {
    const at = V(s * 0.045, y, front(y) - 0.012);
    k.add(new THREE.SphereGeometry(r, 22, 16), WHITE, place(at.x, at.y, at.z));
    k.add(
      new THREE.SphereGeometry(0.013, 12, 8),
      BLACK,
      place(at.x + 0.007, at.y + 0.004, at.z + r - 0.006),
    );
    // Tired folds under the eye, and a brow driven down to the nose.
    k.add(
      bend(
        line([
          [at.x - r, y - r * 0.55, at.z + r * 0.25],
          [at.x, y - r * 1.02, at.z + r * 0.62],
          [at.x + r, y - r * 0.55, at.z + r * 0.25],
        ]),
        0.0065,
        0.02,
        6,
      ),
      soft('#a8720f', 0.6),
    );
    const brow = rod([s * 0.012, y + 0.022, 0], [s * 0.1, y + 0.066, -0.03], 0.0135, 0.008);
    k.add(
      skinOf(brow, [-0.13, y - 0.02, -0.06], [0.13, y + 0.1, 0.03], 0.008),
      BROWS,
      place(0, 0, front(y) + 0.032),
    );
  }
  // His nose is only a crease.
  k.add(
    bend(
      line([
        [0.004, y - 0.01, front(y) + 0.003],
        [0.012, y - 0.05, front(y - 0.05) + 0.014],
        [-0.008, y - 0.056, front(y - 0.05) + 0.004],
      ]),
      0.007,
      0.015,
      6,
    ),
    soft('#b27c12', 0.6),
  );
}
/** Wide open: lips, the dark of it, and two rows of teeth. */
function mouth(k: Kit) {
  const y = 0.665;
  const z = front(y) - 0.004;
  const at = (a: number, r = 1) => V(Math.sin(a) * 0.062 * r, y + Math.cos(a) * 0.036 * r, z);
  const ring = Array.from({ length: 25 }, (_, i) => {
    const p = at((i / 24) * Math.PI * 2);
    // Corners pulled down.
    p.y -= 5 * p.x * p.x;
    p.z -= 1.6 * p.x * p.x - 0.008;
    return p;
  });
  k.add(bend(ring, 0.0095, 0.015, 7), soft('#a2650f', 0.55));
  k.add(
    new THREE.SphereGeometry(1, 20, 12).scale(0.062, 0.037, 0.012),
    soft('#2c0a08', 0.5),
    place(0, y - 0.006, z),
  );
  for (const up of [1, -1])
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.0145;
      k.add(
        new THREE.BoxGeometry(0.0125, 0.016, 0.008, 1, 1, 1),
        WHITE,
        place(x, y - 0.006 + up * (0.022 - 7 * x * x) - 3 * x * x, z + 0.011 - 1.6 * x * x),
      );
    }
}

/** Thin arms, three fingers and a thumb. */
function limb(k: Kit, pts: P3[], fingers: P3[][]) {
  k.add(bend(line(pts), 0.0185, 0.02, 9), PEEL);
  const end = pts[pts.length - 1];
  k.add(new THREE.SphereGeometry(0.029, 12, 9), PEEL, place(...end));
  for (const f of fingers) {
    const p = line(f.map((q) => [q[0] + end[0], q[1] + end[1], q[2] + end[2]]));
    k.add(bend(p, 0.0105, 0.012, 7), PEEL);
    const last = p[p.length - 1];
    k.add(new THREE.SphereGeometry(0.0105, 8, 6), PEEL, place(last.x, last.y, last.z));
  }
}
const SHOULDER = V(0.13, 0.6, 0.0);

export class Coach {
  readonly group = new THREE.Group();
  private body: THREE.Group;
  private arm: THREE.Group;
  private mouth: THREE.Group;

  constructor(skin: THREE.Material, fine: boolean) {
    const h = fine ? 0.012 : 0.02;
    this.body = part(skin, this.group, V(), (k) => {
      peel(k, h);
      clothes(k, h);
      face(k);
      // One fist on his hip.
      limb(
        k,
        [
          [-0.07, 0.61, 0],
          [-0.15, 0.6, -0.02],
          [-0.24, 0.54, -0.04],
          [-0.27, 0.47, -0.02],
          [-0.22, 0.42, 0.03],
          [-0.165, 0.4, 0.06],
        ],
        [0, 1, 2].map((i) => [
          [0, 0.012 - i * 0.013, 0.015],
          [0.02, 0.01 - i * 0.015, 0.04],
          [0.035, 0.0 - i * 0.015, 0.03],
        ]),
      );
    });
    this.mouth = part(skin, this.body, V(0, 0.66, front(0.66)), mouth);
    this.arm = part(skin, this.body, SHOULDER, (k) => {
      limb(
        k,
        [
          [0.06, 0.61, 0],
          [0.14, 0.595, 0.015],
          [0.22, 0.56, 0.08],
          [0.27, 0.57, 0.17],
          [0.29, 0.62, 0.27],
        ],
        [0, 1, 2].map((i) => [
          [0.016, 0.012 - i * 0.014, 0.016],
          [0.03, 0.01 - i * 0.015, 0.04],
          [0.0, 0.008 - i * 0.015, 0.05],
          [-0.012, 0.0 - i * 0.015, 0.03],
        ]),
      );
      const [a, b] = [V(0.285, 0.55, 0.255), V(0.36, 0.92, 0.52)];
      k.add(bend([a, a.clone().lerp(b, 0.5), b], 0.0095, 0.05, 7), STICK);
    });
    this.group.scale.setScalar(COACH_SIZE);
  }

  /** `cross`: 1 while he shouts. */
  update(t: number, cross: number) {
    const beat = Math.sin(t * 9);
    this.body.rotation.set(
      0.05 + 0.09 * cross + 0.02 * Math.sin(t * 1.7) + 0.025 * cross * beat,
      0.06 * Math.sin(t * 1.1) + 0.05 * cross * Math.sin(t * 5),
      0.03 * Math.sin(t * 2.1),
    );
    this.body.position.y = 0.018 * cross * Math.abs(Math.sin(t * 4.5));
    this.arm.rotation.set(
      0.08 * Math.sin(t * 1.9) - 0.42 * cross * (0.35 + 0.65 * Math.sin(t * 9)),
      0.1 * Math.sin(t * 1.3),
      0.1 * cross * beat,
    );
    this.mouth.scale.set(
      1 + 0.12 * cross * Math.sin(t * 13),
      0.42 + 0.75 * cross * (0.55 + 0.45 * Math.sin(t * 15) * Math.sin(t * 6.3)),
      1,
    );
  }
}

/* ── The cockroach ────────────────────────────────────────── */

export class Roach {
  readonly group = new THREE.Group();
  private body: THREE.Group;
  private feelers: THREE.Group;
  private arm: THREE.Group;

  constructor(skin: THREE.Material, fine: boolean) {
    const h = fine ? 0.013 : 0.022;
    const SHELL = soft('#5e2c10', 0.28);
    const LIMB = soft('#7a4016', 0.4);
    const leg = (k: Kit, pts: P3[]) => k.add(bend(line(pts), 0.016, 0.03, 8), LIMB);
    // The low lunge of a warrior: one knee bent, one leg long behind.
    const at = V(0, 0.36, 0);
    this.body = part(skin, this.group, at, (k) => {
      const trunk = body([
        [egg([0, 0.52, 0], [0.125, 0.23, 0.1]), 0],
        [egg([0, 0.78, 0.01], [0.115, 0.1, 0.1]), 0.03],
      ]);
      const rings: Solid = (x, y, z) =>
        trunk(x, y, z) + (y < 0.7 ? 0.006 * smooth(0.6, 1, Math.sin(y * 85)) : 0);
      skinned(k, rings, [-0.18, 0.25, -0.16], [0.18, 0.92, 0.16], h, SHELL, (_, y, z) =>
        C('#5e2c10').lerp(C('#a8682a'), 0.8 * smooth(0.02, 0.08, z) * smooth(0.8, 0.7, y)),
      );
      // His wings lie folded down his back.
      for (const s of [-1, 1])
        k.add(
          new THREE.SphereGeometry(1, 18, 12).scale(0.075, 0.24, 0.03),
          soft('#3e1a0a', 0.2),
          place(s * 0.058, 0.5, -0.09),
        );
      for (const s of [-1, 1]) {
        const e = V(s * 0.057, 0.83, 0.085);
        k.add(new THREE.SphereGeometry(0.055, 18, 12), WHITE, place(e.x, e.y, e.z));
        k.add(
          new THREE.SphereGeometry(0.021, 12, 8),
          BLACK,
          place(e.x - s * 0.012, e.y + 0.004, e.z + 0.042),
        );
      }
      k.add(
        bend(
          line([
            [-0.045, 0.745, 0.095],
            [0, 0.725, 0.11],
            [0.05, 0.75, 0.095],
          ]),
          0.007,
          0.02,
          6,
        ),
        BLACK,
      );
      leg(k, [
        [-0.08, 0.38, 0.02],
        [-0.27, 0.36, 0.06],
        [-0.31, 0.19, 0.05],
        [-0.31, 0.02, 0.04],
        [-0.38, 0.012, 0.07],
      ]);
      leg(k, [
        [0.07, 0.36, 0.0],
        [0.24, 0.22, -0.02],
        [0.4, 0.05, -0.04],
        [0.48, 0.012, -0.01],
      ]);
      // The middle pair, small and folded.
      for (const s of [-1, 1])
        leg(k, [
          [s * 0.11, 0.56, 0.04],
          [s * 0.19, 0.53, 0.09],
          [s * 0.1, 0.5, 0.14],
        ]);
      // To the side: a hand on his bottle, which is nearly as tall as he is.
      leg(k, [
        [0.11, 0.7, 0.03],
        [0.24, 0.66, 0.06],
        [0.36, 0.68, 0.05],
        [0.4, 0.66, 0.08],
      ]);
    });
    this.arm = part(skin, this.body, V(-0.11, 0.7, 0.03).sub(at), (k) => {
      const o = V(-0.11, 0.7, 0.03).sub(at);
      const p = (x: number, y: number, z: number): P3 => [o.x + x, o.y + y, o.z + z];
      leg(k, [p(0, 0, 0), p(-0.13, -0.02, 0.02), p(-0.24, 0.07, 0.03), p(-0.3, 0.15, 0.03)]);
      for (const [x, y] of [
        [-0.06, 0.05],
        [-0.01, 0.075],
        [0.045, 0.05],
      ])
        k.add(
          bend([V(...p(-0.3, 0.15, 0.03)), V(...p(-0.3 + x, 0.15 + y, 0.04))], 0.008, 0.02, 6),
          LIMB,
        );
    });
    this.feelers = part(skin, this.body, V(0, 0.88, 0.02).sub(at), (k) => {
      const o = V(0, 0.88, 0.02).sub(at);
      for (const s of [-1, 1])
        k.add(
          bend(
            line([
              [s * 0.03, 0, 0],
              [s * 0.07, 0.17, 0.02],
              [s * 0.16, 0.32, 0.03],
              [s * 0.27, 0.38, 0.05],
            ]).map((v) => v.add(o)),
            0.0065,
            0.03,
            6,
          ),
          BROWS,
        );
    });
    const stand = part(skin, this.group, V(), (k) =>
      juiceBottle(k, place(0.46, 0, 0.12, 0.3, 2.1)),
    );
    stand.name = 'bottle';
    this.group.scale.setScalar(ROACH_SIZE);
  }

  update(t: number) {
    const s = Math.sin(t * 1.3);
    this.body.position.y = 0.36 + 0.018 * s;
    this.body.rotation.set(0.03 * Math.sin(t * 0.9), 0.05 * Math.sin(t * 0.7), 0.05 * s);
    this.arm.rotation.z = 0.25 * Math.sin(t * 2.2);
    this.feelers.rotation.set(0.16 * Math.sin(t * 3.1), 0, 0.12 * Math.sin(t * 2.3 + 1));
  }
}

/** A bottle of golden juice, 0.33 high at size 1, its label and its green cork. */
export function juiceBottle(k: Kit, at: THREE.Matrix4) {
  const glass = new THREE.LatheGeometry(
    [
      [0.001, 0],
      [0.05, 0],
      [0.056, 0.008],
      [0.056, 0.17],
      [0.05, 0.2],
      [0.023, 0.235],
      [0.02, 0.285],
      [0.026, 0.288],
      [0.026, 0.3],
      [0.001, 0.301],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    18,
  );
  k.add(glass, JUICE, at);
  k.add(
    tube(0.0575, 0.0575, 0.075, 18, true),
    soft('#d8c79c', 0.9),
    at.clone().multiply(place(0, 0.098, 0)),
  );
  k.add(
    tube(0.0582, 0.0582, 0.012, 18, true),
    soft('#8a5a1c', 0.8),
    at.clone().multiply(place(0, 0.12, 0)),
  );
  k.add(
    tube(0.021, 0.018, 0.035, 12),
    soft('#4f7a35', 0.8),
    at.clone().multiply(place(0, 0.315, 0)),
  );
}
