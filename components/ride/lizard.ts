/**
 * The robot lizard as meshes (docs/specs/drive-lizard.md); lib/art/lizard.ts holds its plan and its
 * walk. A line of overlapping copper shells runs from neck to tail tip with warm light in the gaps,
 * round windows down its flanks, a swept crest, and four sprawled legs whose toes hold the sand.
 *
 * Kept light: each kind of piece is one instanced drawing, moved every frame.
 */

import * as THREE from 'three';
import { AMBER, GATE_NEON } from '@/components/space/amber';
import { COPPER } from '@/components/space/copper';
import {
  footAt,
  type Gait,
  girth,
  type Idle,
  kneeOf,
  LEGS,
  PLAN,
  rollAt,
  smooth,
  spineAt,
  stepOf,
  type V3,
} from '@/lib/art/lizard';
import { DARK, forge, horn, lathe, loft, moved, type Piece, RIM, TAU, V } from './forge';
import { buildHead } from './lizard-head';
import { lizardSkin, warmLight } from './skin';
import { buildWings } from './wings';

/* ── Pieces ────────────────────────────────────────────────── */

/** One shell of the body: a ring one long and one in radius, flared at its back lip so it laps over
 * the next one down. Rounder on top than under. */
function shellGeometry(): THREE.BufferGeometry {
  const profile: [number, number][] = [
    [0.62, 0.82],
    [0.55, 0.9],
    [0.3, 0.965],
    [0, 1],
    [-0.35, 1.035],
    [-0.52, 1.07],
    [-0.57, 1.075],
    [-0.6, 1.045],
    [-0.57, 1],
    [-0.4, 0.94],
  ];
  const round = 40;
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  profile.forEach(([z, r], i) => {
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * TAU;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      // A keel along the back, and a flatter belly.
      const keel = 1 + 0.07 * Math.max(0, c) ** 10;
      pos.push(r * Math.sign(s) * Math.abs(s) ** 0.9, r * (c > 0 ? c * keel : c * 0.86), z);
      uv.push((j / round) * 8 + 0.5, i <= 7 ? (0.62 - z) / 1.24 : 0.5);
    }
  });
  for (let i = 0; i < profile.length - 1; i++)
    for (let j = 0; j < round; j++) {
      const a = i * (round + 1) + j;
      const b = a + round + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** A crest plate: a swept blade with a thick foot, one high, leaning back. */
function finGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.5, -0.12);
  s.quadraticCurveTo(0.2, 0.62, -0.62, 1);
  s.quadraticCurveTo(-0.3, 0.42, -0.42, -0.12);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.045,
    bevelThickness: 0.05,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.025);
  // Drawn in x and y; it stands along the back.
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/** How high the ankle's joint stands over the sand. */
const ANKLE = 0.4;

/** The palm: the ankle's ball in its cup, and a broad low pad. The toes are hinged on it. */
function palmGeometry(): THREE.BufferGeometry {
  return forge(
    [
      { geo: moved(new THREE.SphereGeometry(0.17, 24, 16), [0, ANKLE, 0]), colour: COPPER.burnt },
      // The cup the ball turns in, running down into the palm.
      {
        geo: moved(
          lathe([
            [0.33, -0.22],
            [0.25, -0.12],
            [0.2, -0.02],
            [0.185, 0.02],
          ]),
          [0, ANKLE, 0],
        ),
        colour: COPPER.copper,
      },
      {
        geo: moved(
          new THREE.TorusGeometry(0.187, 0.028, 10, 32),
          [0, ANKLE + 0.02, 0],
          [Math.PI / 2, 0, 0],
        ),
        colour: RIM,
      },
      {
        geo: moved(
          new THREE.SphereGeometry(0.4, 30, 18),
          [0, 0.15, 0.1],
          [0.12, 0, 0],
          [1, 0.42, 1.12],
        ),
        colour: COPPER.copper,
      },
    ],
    4,
  );
}

/** The toes of a left paw: which way each points, and how long it is. The long one is the outer one
 * but one, as a running lizard's is; a right paw's are the other way round. */
export const TOES: [number, number][] = [
  [-0.9, 0.62],
  [-0.44, 0.78],
  [0, 0.88],
  [0.44, 0.94],
  [1.02, 0.64],
];

/** The half of a toe next to the palm, or its end with the claw: along +z from its own hinge, for a
 * toe one long. The claw is pale worn copper, never black (asked 2026-12-25), short and blunt: "they
 * can be a bit pointy, but they're too spiky for now" (asked 2026-12-26). */
function toeGeometry(end: boolean): THREE.BufferGeometry {
  const knuckle = (z: number, r: number): Piece => ({
    geo: moved(new THREE.CylinderGeometry(r, r, r * 2.1, 18), [0, 0, z], [0, 0, Math.PI / 2]),
    colour: COPPER.burnt,
  });
  if (!end)
    return forge(
      [
        knuckle(0, 0.145),
        {
          geo: horn(
            [
              [0, 0, 0],
              [0, 0.05, 0.2],
              [0, 0.03, TOE],
            ],
            0.17,
            0.145,
            1.12,
          ),
          colour: COPPER.sand,
        },
      ],
      4,
    );
  return forge(
    [
      knuckle(0, 0.14),
      {
        geo: horn(
          [
            [0, 0, 0.02],
            [0, 0.02, 0.16],
            [0, -0.03, 0.34],
          ],
          0.14,
          0.105,
          1.12,
        ),
        colour: COPPER.copper,
      },
      {
        geo: moved(new THREE.TorusGeometry(0.1, 0.02, 8, 24), [0, -0.025, 0.32], [0.15, 0, 0]),
        colour: RIM,
      },
      {
        geo: horn(
          [
            [0, -0.025, 0.3],
            [0, -0.02, 0.4],
            [0, -0.08, 0.5],
          ],
          0.09,
          0.045,
        ),
        colour: CLAW,
      },
      { geo: moved(new THREE.SphereGeometry(0.047, 14, 10), [0, -0.08, 0.5]), colour: CLAW },
    ],
    5,
  );
}
/** How far the second joint of a toe is from the first. */
const TOE = 0.4;
const CLAW = '#e6c79c';

/** Along +y, from the hip to the knee: a strong thigh in three lapping plates. */
function thighGeometry(): THREE.BufferGeometry {
  const l = PLAN.thigh;
  const plate = (y0: number, y1: number, r0: number, r1: number) =>
    lathe([
      [r0 - 0.05, y0 - 0.02],
      [r0 + 0.02, y0],
      [r0 + 0.035, y0 + 0.05],
      [(r0 + r1) / 2 + 0.045, (y0 + y1) / 2],
      [r1, y1],
      [r1 - 0.08, y1 + 0.04],
    ]);
  return forge(
    [
      { geo: plate(-0.28, 0.42, 0.34, 0.4), colour: COPPER.copper },
      { geo: plate(0.34, 0.86, 0.4, 0.31), colour: COPPER.burnt },
      { geo: plate(0.78, l - 0.12, 0.31, 0.2), colour: COPPER.copper },
      {
        geo: moved(new THREE.TorusGeometry(0.425, 0.03, 10, 36), [0, 0.36, 0], [Math.PI / 2, 0, 0]),
        colour: RIM,
      },
      {
        geo: moved(new THREE.TorusGeometry(0.335, 0.026, 10, 36), [0, 0.8, 0], [Math.PI / 2, 0, 0]),
        colour: RIM,
      },
    ],
    1,
  );
}

/** Along +y, from the knee right to the ankle: a calf that narrows to the wrist, plated down the
 * front, with one thin piston behind. */
function shinGeometry(): THREE.BufferGeometry {
  const l = PLAN.shin;
  const ring = (y: number, r: number) =>
    moved(new THREE.TorusGeometry(r, 0.024, 10, 32), [0, y, 0], [Math.PI / 2, 0, 0]);
  return forge(
    [
      {
        geo: lathe([
          [0.1, 0.02],
          [0.22, 0.08],
          [0.285, 0.26],
          [0.29, 0.44],
          [0.245, 0.72],
          [0.2, 0.86],
          [0.14, 0.88],
        ]),
        colour: COPPER.sand,
      },
      {
        geo: lathe([
          [0.15, 0.8],
          [0.19, 0.84],
          [0.175, 1.05],
          [0.145, 1.28],
          [0.16, l - 0.16],
          [0.2, l - 0.08],
          [0.15, l - 0.02],
        ]),
        colour: COPPER.copper,
      },
      { geo: ring(0.86, 0.195), colour: RIM },
      { geo: ring(l - 0.09, 0.2), colour: RIM },
      {
        geo: horn(
          [
            [0, 0.3, -0.27],
            [0, 0.8, -0.33],
            [0, l - 0.14, -0.17],
          ],
          0.05,
          0.035,
        ),
        colour: DARK,
      },
    ],
    2,
  );
}

function kneeGeometry(): THREE.BufferGeometry {
  return forge(
    [
      { geo: new THREE.SphereGeometry(0.25, 22, 16), colour: COPPER.burnt },
      { geo: new THREE.TorusGeometry(0.25, 0.045, 10, 30), colour: RIM },
      // A smooth cap over the bend, never a spike (asked 2026-12-26).
      {
        geo: moved(new THREE.SphereGeometry(0.2, 22, 14).scale(1, 1.15, 0.6), [0, 0.02, -0.16]),
        colour: COPPER.sand,
      },
    ],
    6,
  );
}

/** The round plate over a shoulder or a hip, lying in x and y, its dome toward +z. */
function capGeometry(): THREE.BufferGeometry {
  const dome = lathe(
    [
      [0.001, 0.34],
      [0.2, 0.32],
      [0.42, 0.22],
      [0.56, 0.05],
      [0.6, -0.12],
    ],
    36,
  );
  return forge(
    [
      { geo: dome.rotateX(Math.PI / 2), colour: COPPER.copper },
      { geo: moved(new THREE.TorusGeometry(0.6, 0.055, 12, 44), [0, 0, -0.1]), colour: RIM },
      { geo: moved(new THREE.TorusGeometry(0.24, 0.03, 10, 32), [0, 0, 0.3]), colour: RIM },
    ],
    3,
  );
}

/* ── The saddle ────────────────────────────────────────────── */

/** The saddle: a dark padded seat in a copper shell, and the grip you hold with one hand. */
function saddle(skin: THREE.Material): { group: THREE.Group; grip: THREE.Object3D } {
  const group = new THREE.Group();
  const leather = '#4a2c1c';
  const seat = loft(
    [
      [-0.62, 0.3, 0.42, -0.1],
      [-0.5, 0.44, 0.34, -0.12],
      [-0.2, 0.42, 0.15, -0.14],
      [0.2, 0.36, 0.11, -0.14],
      [0.5, 0.3, 0.2, -0.12],
      [0.62, 0.14, 0.18, -0.05],
    ],
    2.8,
  );
  const under = loft(
    [
      [-0.82, 0.3, 0.2, -0.3],
      [-0.66, 0.66, 0.16, -0.46],
      [0, 0.72, -0.02, -0.5],
      [0.62, 0.6, 0.04, -0.42],
      [0.82, 0.22, 0, -0.28],
    ],
    2.6,
  );
  const pieces: Piece[] = [
    { geo: under, colour: COPPER.sand, plates: true },
    { geo: seat, colour: leather },
    // The horn and its crossbar.
    {
      geo: horn(
        [
          [0, -0.05, 0.62],
          [0, 0.3, 0.72],
          [0, 0.62, 0.66],
        ],
        0.1,
        0.06,
      ),
      colour: COPPER.burnt,
    },
    {
      geo: moved(
        new THREE.CapsuleGeometry(0.05, 0.62, 6, 14),
        [0, 0.64, 0.66],
        [0, 0, Math.PI / 2],
      ),
      colour: DARK,
    },
  ];
  for (const x of [-1, 1])
    pieces.push({
      geo: moved(new THREE.SphereGeometry(0.075, 14, 10), [x * 0.37, 0.64, 0.66]),
      colour: RIM,
    });
  group.add(new THREE.Mesh(forge(pieces, 8), skin));
  const grip = new THREE.Object3D();
  grip.position.set(0.22, 0.68, 0.66);
  group.add(grip);
  return { group, grip };
}

/* ── The whole animal ──────────────────────────────────────── */

/** The shells along the spine: more and shorter down the tail. */
export const SHELLS: { s: number; l: number }[] = (() => {
  const out: { s: number; l: number }[] = [];
  let s = PLAN.neck + 0.1;
  while (s < PLAN.tail - 0.1) {
    const l = s < -0.2 ? 0.42 : s < PLAN.hips ? 0.52 : Math.max(0.2, 0.5 - 0.035 * (s - PLAN.hips));
    out.push({ s: s + l / 2, l });
    s += l;
  }
  return out;
})();
/** The shells that carry a round window on each side. */
const WINDOWS = [1.05, 1.6, 2.15, 2.7];
const CORD = 12;
/** Where on its spine the wings are hung. */
const WINGS = 0.55;
/** How far the saddle tips forward again under you when it stands up. */
const LEVEL = 0.62;

export interface LizardView {
  group: THREE.Group;
  /** Moves with its back: put the rider in here, hips at 0,0,0. */
  seat: THREE.Group;
  /** Where the holding hand goes, in the seat's own space. */
  grip: THREE.Vector3;
  /**
   * Poses it. `floor` gives the sand's height at a place in the lizard's own space; `jaw` opens its
   * mouth, 0 to 1; `idle` is what it does while it stands.
   */
  update(g: Gait, floor?: (x: number, z: number) => number, jaw?: number, idle?: Idle): void;
  /** Where its fire comes out. Moves with its head. */
  mouth: THREE.Object3D;
  /** Where each foot was put last, in the lizard's own space, and whether it bears weight. */
  feet: { at: V3; down: boolean }[];
  dispose(): void;
}

export function buildLizard(env: THREE.Texture | null = null): LizardView {
  const group = new THREE.Group();
  group.name = 'robot-lizard';
  const skin = lizardSkin(env);
  const eyes = warmLight('#ff9c34', 1.25);
  const seam = warmLight('#ffffff', 1);
  const line = warmLight(GATE_NEON, 1.2);

  const many = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = true;
    group.add(m);
    return m;
  };
  const seeds = (geo: THREE.BufferGeometry, n: number) => {
    geo.setAttribute(
      'aSeed',
      new THREE.InstancedBufferAttribute(
        new Float32Array(n).map((_, i) => i * 1.37 + 0.4),
        1,
      ),
    );
    return geo;
  };
  const n = SHELLS.length;
  const shells = many(
    seeds(forge([{ geo: shellGeometry(), colour: '#ffffff', plates: true }]), n),
    skin,
    n,
  );
  const tones = [COPPER.copper, COPPER.copper, COPPER.sand, COPPER.copper, COPPER.burnt];
  SHELLS.forEach((_, i) => {
    shells.setColorAt(i, new THREE.Color(tones[i % tones.length]));
  });
  const fins = many(seeds(forge([{ geo: finGeometry(), colour: COPPER.sand }]), n), skin, n);
  // The light in the gaps, and the dark core it shines from.
  const glows = many(new THREE.TorusGeometry(0.93, 0.035, 8, 40), seam, n);
  glows.castShadow = false;
  const w = WINDOWS.length * 2;
  const rims = many(
    seeds(
      forge([
        { geo: new THREE.TorusGeometry(0.17, 0.045, 12, 32), colour: RIM },
        { geo: new THREE.TorusGeometry(0.12, 0.02, 8, 28), colour: DARK },
      ]),
      w,
    ),
    skin,
    w,
  );
  const panes = many(new THREE.CircleGeometry(0.135, 28), eyes, w);
  panes.castShadow = false;

  const thighs = many(thighGeometry(), skin, 4);
  const shins = many(shinGeometry(), skin, 4);
  const knees = many(kneeGeometry(), skin, 4);
  const palms = many(palmGeometry(), skin, 4);
  palms.name = 'palms';
  shins.name = 'shins';
  const toes = many(toeGeometry(false), skin, 4 * TOES.length);
  const tips = many(toeGeometry(true), skin, 4 * TOES.length);
  tips.name = 'claws';
  const caps = many(capGeometry(), skin, 4);

  const face = buildHead(skin, line, env);
  const seat = new THREE.Group();
  const sad = saddle(skin);
  seat.add(sad.group);
  const mouth = new THREE.Object3D();
  mouth.position.set(0, -0.12, 1.75);
  face.group.add(mouth);
  group.add(face.group, seat);
  for (const g of [face.group, seat])
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
  const wings = buildWings(skin, env);
  group.add(wings.group);
  const cords = many(
    forge([{ geo: new THREE.CylinderGeometry(0.022, 0.022, 1, 7), colour: '#4a2c1c' }], 9),
    skin,
    CORD * 2,
  );

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const basis = new THREE.Matrix4();
  const joint = new THREE.Matrix4();
  const at = V(0, 0, 0);
  const size = V(1, 1, 1);
  const ahead = V(0, 0, 1);
  const up = V(0, 1, 0);
  const side = V(1, 0, 0);
  const b0 = new THREE.Quaternion();
  const X = V(1, 0, 0);
  const glowing = new THREE.Color();
  const deep = new THREE.Color(AMBER.deep);
  const hot = new THREE.Color(AMBER.edge);
  const placed = LEGS.map(() => ({ at: [0, 0, 0] as V3, down: true }));

  let flick = 0;
  let lie: (x: number, z: number) => number = () => 0;
  /** The spine at `s`, held off the sand under it. */
  const spine = (s: number, g: Gait, out: THREE.Vector3) => {
    const p = spineAt(s, g);
    p[0] += 0.9 * flick * smooth(PLAN.hips, PLAN.tail, s) ** 2;
    // Feet carry the back over bumps; the tail lies along them by itself.
    // In a leap there is no sand to lie on.
    const soft = (lie(p[0], p[2] - 0.8) + lie(p[0], p[2]) + lie(p[0], p[2] + 0.8)) / 3;
    const low = Math.max(-2, soft) * (1 - g.air);
    // Its back gives with what it lies over, its tail wholly, its neck a little.
    const give =
      s < 0
        ? 0.6 - 0.25 * smooth(0, PLAN.neck, s)
        : 0.6 + 0.4 * smooth(PLAN.hips, PLAN.hips + 3, s);
    const own = low * give * (1 - Math.max(g.rear ?? 0, g.stand ?? 0) * smooth(PLAN.hips, 0, s));
    return out.set(p[0], Math.max(p[1] + own, low + girth(s)[1] * 0.9), p[2]);
  };
  const a = V(0, 0, 0);
  const b = V(0, 0, 0);
  /** Turns `q` so +z runs up the spine at `s`, and puts `at` there. */
  const frame = (s: number, g: Gait) => {
    spine(s - 0.12, g, a);
    spine(s + 0.12, g, b);
    ahead.subVectors(a, b).normalize();
    // Shoulders and hips dip over the foot that bears the weight.
    side.crossVectors(b.set(0, 1, 0).applyAxisAngle(ahead, rollAt(s, g)), ahead).normalize();
    up.crossVectors(ahead, side);
    q.setFromRotationMatrix(basis.makeBasis(side, up, ahead));
    spine(s, g, at);
  };
  /** Turns `q` so +y runs from one point to another, its front toward `face`. */
  const between = (from: THREE.Vector3, to: THREE.Vector3, face: THREE.Vector3) => {
    up.subVectors(to, from).normalize();
    side.crossVectors(up, face).normalize();
    ahead.crossVectors(side, up);
    q.setFromRotationMatrix(basis.makeBasis(side, up, ahead));
  };

  const update = (
    g: Gait,
    floor: (x: number, z: number) => number = () => 0,
    jaw = 0,
    idle?: Idle,
  ) => {
    lie = floor;
    flick = (idle?.tail ?? 0) * (1 - g.pace);
    SHELLS.forEach(({ s, l }, i) => {
      frame(s, g);
      const [gw, gh] = girth(s);
      shells.setMatrixAt(i, m.compose(at, q, size.set(gw, gh, l * 1.02)));
      // The crest stands high on the neck, lies flat under the saddle, and dies away down the tail.
      const seatGap = smooth(1.5, 0.95, Math.abs(s - PLAN.seat));
      const high =
        (0.34 + 0.34 * smooth(0.4, -1.6, s) + 0.26 * smooth(3, 4.6, s)) *
        (1 - seatGap) *
        (0.32 + 0.68 * smooth(PLAN.tail, PLAN.hips + 1, s));
      a.copy(up).multiplyScalar(gh * 1.02);
      fins.setMatrixAt(
        i,
        m.compose(b.copy(at).add(a), q, size.set(1, high || 1e-4, Math.max(1e-4, high * 1.1))),
      );
      // Light runs down the body with its stride.
      a.copy(ahead).multiplyScalar(-l * 0.62);
      glows.setMatrixAt(i, m.compose(b.copy(at).add(a), q, size.set(gw, gh, 1)));
      const beat = 0.5 + 0.5 * Math.sin((g.phase + g.t * 0.16) * TAU - i * 0.42);
      glows.setColorAt(
        i,
        glowing
          .copy(deep)
          .lerp(hot, beat ** 3)
          .multiplyScalar(0.7 + beat ** 3),
      );
    });
    WINDOWS.forEach((s, i) => {
      frame(s, g);
      const [gw, gh] = girth(s);
      const [cx, cy, cz] = at.toArray();
      const flat = q.clone();
      const [ux, sx] = [up.clone(), side.clone()];
      for (const x of [1, -1]) {
        const k = i * 2 + (x > 0 ? 0 : 1);
        const lift = 0.5;
        a.set(cx, cy, cz)
          .addScaledVector(sx, x * gw * Math.cos(lift) * 1.02)
          .addScaledVector(ux, gh * Math.sin(lift));
        const turn = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(-lift, (x * Math.PI) / 2, 0, 'YXZ'),
        );
        const look = flat.clone().multiply(turn);
        rims.setMatrixAt(k, m.compose(a, look, size.set(1, 1, 1)));
        a.add(b.set(0, 0, 0.012).applyQuaternion(look));
        panes.setMatrixAt(k, m.compose(a, look, size));
      }
    });
    LEGS.forEach((leg, i) => {
      frame(leg.s, g);
      const [gw] = girth(leg.s);
      const hip = at
        .clone()
        .addScaledVector(side, leg.side * gw * 0.93)
        .addScaledVector(up, 0.05);
      const out = side.clone().multiplyScalar(leg.side);
      const flat = footAt(leg, g);
      const step = stepOf(leg.beat, g);
      // The ankle stands a little over the sand it lands on.
      const held = leg.s < 1 ? (g.stand ?? 0) : 0;
      const sand = floor(flat[0], flat[2]) * (1 - held);
      const goal: V3 = [flat[0], flat[1] + sand + ANKLE, flat[2]];
      const { knee, foot } = kneeOf(hip.toArray() as V3, goal, leg.side);
      const kneeV = V(...knee);
      const ankle = V(...foot);
      q.setFromRotationMatrix(
        basis.lookAt(out.clone().addScaledVector(V(0, 1, 0), 0.35), V(0, 0, 0), V(0, 1, 0)),
      );
      caps.setMatrixAt(i, m.compose(hip, q, size.set(1, 1, 1)));
      between(hip, kneeV, V(0, 0, 1));
      thighs.setMatrixAt(i, m.compose(hip, q, size.set(1, 1, 1)));
      between(kneeV, ankle, V(0, 0, 1));
      shins.setMatrixAt(i, m.compose(kneeV, q, size));
      // The knee's cap lies on the outside of the bend.
      const bend = kneeV.clone().sub(hip.clone().add(ankle).multiplyScalar(0.5)).normalize();
      between(V(0, 0, 0), bend, V(0, 0, 1));
      knees.setMatrixAt(i, m.compose(kneeV, q, size));
      // The paw hangs from its wrist in the air and lies flat on the ground.
      const free = Math.max(
        g.air,
        step.down ? 0 : Math.min(1, step.y / 0.6),
        leg.s < 1 ? Math.max(g.rear ?? 0, held) : 0,
        held > 0 ? 0 : Math.min(1, (flat[1] - step.y) * (1 - g.air) * 2),
      );
      // Reared back to strike the paw opens to the front; it comes down claws first.
      const strike = held > 0 && g.claw?.side === leg.side ? Math.sin(g.claw.k * Math.PI) : 0;
      const lift = held * (0.5 + 0.9 * strike * Math.cos(g.claw ? g.claw.k * 4.2 : 0));
      const splay = leg.side * 0.28 + Math.max(-0.4, Math.min(0.4, g.bend * 3));
      q.setFromEuler(new THREE.Euler(free * 0.85 - lift, splay, 0, 'YXZ'));
      a.copy(ankle).add(b.set(0, -ANKLE, 0).applyQuaternion(q));
      palms.setMatrixAt(i, m.compose(a, q, size));
      const paw = m.clone();
      // Its toes close as it lifts, open wide to land, and press down with the weight on them.
      TOES.forEach(([way, long], k) => {
        const wide = way * (1 - 0.35 * free);
        const curl = free * (1 - 0.75 * strike) * (0.55 + 0.1 * Math.sin(g.t * 9 + k));
        const turn = leg.side * wide;
        const id = i * TOES.length + k;
        joint.compose(
          a.set(Math.sin(turn) * 0.24, 0.17, Math.cos(turn) * 0.24 + 0.08),
          q.setFromEuler(new THREE.Euler(-0.12 + curl * 0.5, turn, 0, 'YXZ')),
          size.setScalar(0.72 + 0.36 * long).setZ(1.15 * long),
        );
        joint.premultiply(paw);
        toes.setMatrixAt(id, joint);
        tips.setMatrixAt(
          id,
          joint.multiply(
            m.compose(
              a.set(0, 0.03, TOE),
              q.setFromEuler(new THREE.Euler(0.3 + curl, 0, 0)),
              size.set(1, 1, 1),
            ),
          ),
        );
      });
      size.set(1, 1, 1);
      placed[i].at = [ankle.x, ankle.y - ANKLE, ankle.z];
      placed[i].down =
        step.down && g.air < 0.3 && !(leg.s < 1 && Math.max(g.rear ?? 0, held) > 0.2);
    });
    // The head holds itself nearly level at the end of the neck, and looks into the turn.
    frame(PLAN.neck, g);
    face.group.position.copy(at);
    const yaw = Math.atan2(ahead.x, ahead.z) * 0.45 + Math.max(-0.5, Math.min(0.5, g.bend * 7));
    const nod =
      0.12 * (1 - g.pace) +
      0.05 * Math.sin(g.t * 1.1) * (1 - g.pace) -
      g.air * 0.25 +
      0.3 * (g.rear ?? 0);
    const [aside, down] = g.gaze ?? [0, 0];
    const look = aside + (idle?.look ?? 0) * (1 - g.pace);
    face.group.rotation.set(nod + down, yaw + look, -g.bend * 1.6, 'YXZ');
    face.pose(g.t, jaw, 1 - g.pace);
    frame(PLAN.seat, g);
    seat.position.copy(at).addScaledVector(up, girth(PLAN.seat)[1] + 0.12);
    // Stood up, the saddle swivels under you, so that you still sit on it.
    seat.quaternion.copy(q.multiply(b0.setFromAxisAngle(X, LEVEL * (g.stand ?? 0))));
    // Its wings hang on its shoulders, just ahead of you.
    frame(WINGS, g);
    wings.group.position.copy(at);
    wings.group.quaternion.copy(q);
    wings.update(g.wings ?? 0, g.beat ?? 0, g.t);
    // The reins: from the bits, slack, to the grip.
    face.group.updateMatrix();
    seat.updateMatrix();
    const hold = sad.grip.position.clone().applyMatrix4(seat.matrix);
    face.bits.forEach((bit, k) => {
      const from = bit.position.clone().applyMatrix4(face.group.matrix);
      const p = (u: number) =>
        from
          .clone()
          .lerp(hold, u)
          .add(V((k ? -1 : 1) * 0.5 * Math.sin(u * Math.PI), -0.16 * Math.sin(u * Math.PI), 0));
      for (let j = 0; j < CORD; j++) {
        const c0 = p(j / CORD);
        const c1 = p((j + 1) / CORD);
        between(c0, c1, V(0, 0, 1));
        const long = c0.distanceTo(c1) * 1.06;
        cords.setMatrixAt(
          k * CORD + j,
          m.compose(c0.add(c1).multiplyScalar(0.5), q, size.set(1, long, 1)),
        );
      }
    });
    for (const x of [
      shells,
      fins,
      glows,
      rims,
      panes,
      thighs,
      shins,
      knees,
      palms,
      toes,
      tips,
      caps,
      cords,
    ])
      x.instanceMatrix.needsUpdate = true;
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
  };
  update({ phase: 0, pace: 0, bend: 0, air: 0, t: 0 });

  return {
    group,
    seat,
    grip: sad.grip.position,
    mouth,
    feet: placed,
    update,
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      face.dispose();
      wings.dispose();
      for (const x of [skin, eyes, seam, line]) x.dispose();
    },
  };
}
