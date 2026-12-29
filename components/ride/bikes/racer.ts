/**
 * The Racer (docs/specs/drive-bike.md): a long nose with one round lamp in it, like the yellow
 * robot's eye, a jet slung low on each side, and one bent spine of steel that climbs behind the
 * rider to a third jet in the tail. It wears the paint of the robot that rides it.
 */

import * as THREE from 'three';
import { yourBuild } from '@/components/mothership/your-robot';
import { mesh } from '@/components/pirates/paint';
import { toneOf } from '@/components/robot-builder/body';
import { bar, bolts, hang, pipe, ring, turned } from '@/components/robots/kit';
import type { BikeCoat } from '@/lib/art/bikes';
import type { RobotBuild } from '@/lib/art/robot-build';
import { type BikeView, fan, finish, nozzle, pane, type Stuff, stuff, V } from '../bike-kit';
import { Hull, type Section } from '../plating';
import { extra } from './custom-parts';
import { exhausts } from './pipes';
import { reactor } from './reactors';

const { PI } = Math;
const SEAT = V(0, 0.68, -0.5);
const GRIP = V(0.31, 1.13, 0.12);
const PEG = V(0.24, 0.42, 0.42);
/** The side jets: how far out and how high they hang, and how thin against their drawing. */
const JET_X = 0.44;
const JET_Y = 0.37;
const THIN = 0.68;
const SHORT = 0.92;

/** The nose: from its lamp back to where the rider's knees go in. */
const NOSE: Section[] = [
  [2.62, 0.68, 0.165, 0.13],
  [2.42, 0.7, 0.215, 0.18],
  [1.95, 0.75, 0.275, 0.245],
  [1.35, 0.82, 0.325, 0.3],
  [0.8, 0.86, 0.36, 0.33],
  [0.34, 0.85, 0.37, 0.315],
];
const JET: Section[] = [
  [2.1, 0, 0.225, 0.225],
  [1.85, 0, 0.262, 0.262],
  [1.3, 0, 0.285, 0.285],
  [0.5, 0, 0.275, 0.275],
  [-0.3, 0.01, 0.235, 0.235],
  [-0.95, 0.025, 0.17, 0.17],
];
/** The spine: under the seat, up behind the back, and out over the tail. */
const SPINE: Section[] = [
  [0.5, 0.4, 0.13, 0.07],
  [-0.35, 0.38, 0.16, 0.085],
  [-0.86, 0.46, 0.17, 0.09],
  [-1.14, 0.74, 0.165, 0.085],
  [-1.3, 1.08, 0.15, 0.075],
  [-1.62, 1.27, 0.13, 0.07],
  [-2.0, 1.28, 0.1, 0.06],
];
const TAIL: Section[] = [
  [-1.2, 1.36, 0.13, 0.05],
  [-1.4, 1.38, 0.215, 0.12],
  [-1.75, 1.36, 0.245, 0.15],
  [-2.15, 1.3, 0.215, 0.125],
  [-2.5, 1.24, 0.13, 0.065],
];
const REAR: [number, number] = [0.94, -2.28];

function jet(m: Stuff, frame: THREE.Group, side: number): THREE.Group {
  const { s } = m;
  const g = hang(frame, V(side * JET_X, JET_Y, 0));
  g.scale.set(THIN, THIN, SHORT);
  const hull = new Hull(JET, 2, 0, s.p.fine);
  mesh(hull.body(0.02, 1, 40, 36, -0.012), m.dark, g);
  // Painted in front, bare steel behind, with a gap where they meet.
  const top = [-0.86 * PI, 0.86 * PI] as const;
  const half = (u: [number, number], mat: THREE.Material, thick: number) => {
    mesh(hull.plate(u, [top[0], -0.02], thick), mat, g);
    mesh(hull.plate(u, [0.02, top[1]], thick), mat, g);
  };
  half([0.015, 0.075], m.dark, 0.026);
  half([0.085, 0.47], m.paint, 0.022);
  half([0.485, 0.545], m.second, 0.016);
  half([0.56, 0.8], m.steel, 0.018);
  half([0.81, 0.985], m.steel, 0.01);
  // Three slanting marks on the outside of the paint.
  for (let i = 0; i < 3; i++) {
    const u = 0.385 + i * 0.026;
    mesh(hull.plate([u, u + 0.015], [side * 0.3, side * 1.15], 0.0245, 4, 14), m.mark, g);
  }
  // A service hatch, its bolts, and the straps that hold the jet.
  mesh(hull.plate([0.17, 0.3], [side * 1.0, side * 1.75], 0.029, 8, 8), m.paint, g);
  mesh(hull.plate([0.62, 0.72], [side * 0.8, side * 1.3], 0.025, 8, 8), m.dark, g);
  for (let i = 0; i < 5; i++) {
    const u = 0.632 + i * 0.018;
    mesh(hull.plate([u, u + 0.008], [side * 0.86, side * 1.24], 0.034, 2, 6), m.steel, g);
  }
  for (const u of [0.553, 0.805]) {
    const c = hull.at(u, 0).lerp(hull.at(u, PI), 0.5);
    const r = hull.at(u, 0).distanceTo(c);
    ring(s, hang(g, c), r + 0.012, 0.011, 0, m.trim);
  }
  // The mouth: a thick lip and a throat.
  const mouth = hang(g, V(0, 0, 2.1));
  turned(
    s,
    mouth,
    [
      [0.16, -0.3],
      [0.2, -0.14],
      [0.205, 0.02],
      [0.225, 0.045],
      [0.245, 0.03],
      [0.25, -0.06],
    ],
    m.dark,
  );
  ring(s, mouth, 0.226, 0.011, 0.04, m.trim);
  bar(s, mouth, 0.19, -0.3, -0.26, m.dark);
  const back = hang(g, V(0, 0.027, -1.2));
  nozzle(m, back, 0.15);
  // Held to the frame by two arms, with a damper beside each.
  for (const z of [1.45, 0.1]) {
    const [a, b] = [V(side * 0.12, 0.62, z), V(side * (JET_X - 0.08), 0.45, z + 0.06)];
    pipe(s, frame, [a, b], 0.042, m.dark);
    pipe(
      s,
      frame,
      [a.clone().add(V(0, -0.1, -0.12)), b.clone().add(V(0, -0.02, -0.14))],
      0.022,
      m.steel,
    );
  }
  // Fuel lines from the frame into the steel.
  for (let i = 0; i < 3; i++) {
    const z = 0.62 - i * 0.075;
    pipe(
      s,
      frame,
      [
        V(side * 0.2, 0.62, z + 0.35),
        V(side * 0.34, 0.68 + i * 0.012, z + 0.16),
        V(side * 0.4, 0.6, z),
        V(side * 0.42, 0.5, z - 0.06),
      ],
      0.014,
      i === 1 ? m.trim : m.pad,
    );
  }
  const blades = fan(m, 0.195 * THIN);
  blades.position.set(side * JET_X, JET_Y, 1.96 * SHORT);
  return blades;
}

function nose(m: Stuff, g: THREE.Group) {
  const { s } = m;
  const hull = new Hull(NOSE, 3, 0, s.p.fine);
  mesh(hull.body(0.02, 0.8, 40, 44, -0.03), m.dark, g);
  mesh(hull.cap(0.8, 0, 40), m.dark, g);
  const low = 0.6 * PI;
  for (const side of [1, -1]) {
    const arc = (a: number, b: number): [number, number] => [side * a, side * b];
    // The dark tip, two long painted plates, and a darker one that ends in the dash.
    mesh(hull.plate([0.0, 0.085], arc(0.05, low), 0.024), m.dark, g);
    mesh(hull.plate([0.095, 0.5], arc(0.13, 1.02), 0.022, 30), m.paint, g);
    mesh(hull.plate([0.095, 0.5], arc(1.05, low), 0.018, 30), m.paint, g);
    mesh(hull.plate([0.51, 0.79], arc(0.13, 1.02), 0.022), m.paint, g);
    mesh(hull.plate([0.51, 1], arc(1.05, low), 0.018), m.second, g);
    mesh(hull.plate([0.8, 1], arc(0.13, 1.02), 0.026), m.dark, g);
    // Slots that let the heat out.
    for (let i = 0; i < 4; i++) {
      const u = 0.56 + i * 0.03;
      mesh(hull.plate([u, u + 0.014], arc(1.22, 1.6), 0.026, 3, 8), m.dark, g);
    }
  }
  // The ridge along the top.
  mesh(hull.plate([0.06, 0.8], [-0.1, 0.1], 0.03, 40, 8), m.second, g);
  mesh(hull.plate([0.12, 0.74], [-0.035, 0.035], 0.038, 40, 4), m.trim, g);
  // The mark of the red ring, on both flanks.
  for (const side of [1, -1]) {
    const pts = Array.from({ length: 41 }, (_, i) => {
      const w = (i / 40) * PI * 2;
      return hull.at(0.3 + 0.036 * Math.cos(w), side * (0.92 + 0.27 * Math.sin(w)), 0.0235);
    });
    pipe(s, g, pts.slice(0, 40), 0.0055, m.mark, true);
  }
  // Its one lamp, deep in a round hood.
  const eye = hang(g, V(0, 0.722, 2.6));
  turned(
    s,
    eye,
    [
      [0.17, -0.16],
      [0.172, 0.05],
      [0.158, 0.085],
      [0.128, 0.09],
      [0.118, 0.06],
      [0.112, -0.03],
      [0, -0.035],
    ],
    m.dark,
  );
  ring(s, eye, 0.143, 0.011, 0.088, m.trim);
  bolts(s, eye, 8, 0.158, 0.07, 0.007, m.steel);
}

/** What is under the nose and between the jets: the frame, its boxes, a cooler and its pipes. */
function works(m: Stuff, g: THREE.Group) {
  const { s } = m;
  const box = (w: number, h: number, d: number, at: THREE.Vector3, mat = m.dark) => {
    mesh(new THREE.BoxGeometry(w, h, d), mat, g).position.copy(at);
  };
  for (const x of [-0.13, 0.13])
    pipe(
      s,
      g,
      [V(x, 0.55, 2.2), V(x, 0.44, 1.6), V(x, 0.4, 0.6), V(x, 0.38, -0.7)],
      0.034,
      m.steel,
    );
  box(0.34, 0.2, 0.62, V(0, 0.36, 1.12));
  box(0.3, 0.14, 0.4, V(0, 0.3, 0.45));
  for (let i = 0; i < 9; i++) box(0.38, 0.17, 0.012, V(0, 0.36, 0.88 + i * 0.06), m.steel);
  box(0.36, 0.05, 1.1, V(0, 0.45, 1.05));
  const can = hang(g, V(0, 0.3, 1.62), V(0, 0, 1));
  turned(
    s,
    can,
    [
      [0, -0.18],
      [0.1, -0.17],
      [0.12, -0.13],
      [0.12, 0.13],
      [0.1, 0.17],
      [0, 0.18],
    ],
    m.steel,
    28,
  );
  for (const z of [-0.09, 0.09]) ring(s, can, 0.121, 0.008, z, m.trim);
  for (const x of [-1, 1]) {
    pipe(
      s,
      g,
      [
        V(x * 0.1, 0.33, 1.78),
        V(x * 0.19, 0.47, 1.95),
        V(x * 0.2, 0.56, 1.7),
        V(x * 0.21, 0.55, 1.3),
      ],
      0.016,
      m.trim,
    );
    // The pegs.
    pipe(s, g, [V(x * 0.1, 0.38, PEG.z), V(x * 0.34, PEG.y - 0.075, PEG.z)], 0.018, m.steel);
    // The tub's sides, low enough to swing a leg over.
    const wall = new Hull(
      [
        [0.5, 0.62, 0.02, 0.1],
        [0.0, 0.56, 0.026, 0.1],
        [-0.55, 0.55, 0.03, 0.11],
        [-0.95, 0.62, 0.02, 0.08],
      ],
      3,
      x * 0.31,
    );
    mesh(wall.body(0, 1, 24, 18), m.paint, g);
    mesh(wall.cap(0), m.paint, g);
    mesh(wall.cap(1), m.paint, g);
  }
}

function seatAndSpine(m: Stuff, g: THREE.Group) {
  const { s } = m;
  const hull = new Hull(SPINE, 3.4, 0, s.p.fine);
  mesh(hull.body(0, 1, 60, 36), m.dark, g);
  mesh(hull.cap(0), m.dark, g);
  mesh(hull.cap(1), m.dark, g);
  for (const side of [1, -1])
    for (const [u0, u1] of [
      [0.3, 0.52],
      [0.53, 0.72],
      [0.73, 0.88],
    ] as const)
      mesh(
        hull.plate([u0, u1], [side * (PI / 2 - 0.62), side * (PI - 0.1)], 0.016, 18),
        m.steel,
        g,
      );
  // Leather: a pan with a rolled edge, and ribs up the spine behind the back.
  const pan = new Hull(
    [
      [-0.12, 0.5, 0.17, 0.05],
      [-0.3, 0.51, 0.215, 0.07],
      [-0.62, 0.515, 0.225, 0.07],
      [-0.86, 0.58, 0.2, 0.06],
    ],
    2.8,
  );
  mesh(pan.body(0, 1, 24, 28), m.pad, g);
  mesh(pan.cap(0, -0.04), m.pad, g);
  mesh(pan.cap(1, 0.02), m.pad, g);
  for (let i = 0; i < 5; i++) {
    const y = 0.7 + i * 0.105;
    const z = -0.955 - i * 0.052;
    const rib = new THREE.CapsuleGeometry(0.046, 0.24 - i * 0.02, 5, s.p.n(14));
    rib.rotateZ(PI / 2);
    mesh(rib, m.pad, g).position.set(0, y, z);
  }
}

function tail(m: Stuff, g: THREE.Group) {
  const { s } = m;
  const hull = new Hull(TAIL, 2.8, 0, s.p.fine);
  mesh(hull.body(0, 1, 40, 36, -0.015), m.dark, g);
  mesh(hull.cap(0, -0.05), m.dark, g);
  mesh(hull.cap(1, 0.02), m.dark, g);
  for (const side of [1, -1]) {
    mesh(hull.plate([0.03, 0.62], [side * 0.1, side * 1.95], 0.022, 26), m.paint, g);
    mesh(hull.plate([0.63, 0.9], [side * 0.1, side * 1.95], 0.02), m.second, g);
    mesh(hull.plate([0.3, 0.42], [side * 0.95, side * 1.35], 0.03, 6, 8), m.dark, g);
    // Two short fins, laid back.
    const fin = new THREE.Shape();
    fin.moveTo(0, 0);
    fin.lineTo(0.42, 0);
    fin.lineTo(0.58, 0.2);
    fin.lineTo(0.36, 0.19);
    fin.closePath();
    const geo = new THREE.ExtrudeGeometry(fin, {
      depth: 0.018,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments: 2,
    });
    geo
      .rotateY(PI / 2)
      .translate(-0.009, 0, 0)
      .rotateZ(-side * 0.62);
    mesh(geo, m.paint, g).position.set(side * 0.17, 1.43, -1.86);
  }
  mesh(hull.plate([0.06, 0.88], [-0.07, 0.07], 0.03, 30, 6), m.second, g);
  // The third jet, hung under it.
  const [y, z] = REAR;
  if (m.rear === 'own') {
    const can = hang(g, V(0, y, z));
    turned(
      s,
      can,
      [
        [0, 0.98],
        [0.07, 0.97],
        [0.15, 0.9],
        [0.19, 0.76],
        [0.2, 0.34],
        [0.17, 0.3],
      ],
      m.dark,
    );
    turned(
      s,
      can,
      [
        [0.203, 0.72],
        [0.212, 0.7],
        [0.212, 0.46],
        [0.203, 0.44],
      ],
      m.steel,
    );
    for (const q of [0.76, 0.4]) ring(s, can, 0.205, 0.01, q, m.trim);
    nozzle(m, can, 0.165);
  }
  for (const x of [-0.1, 0.1]) {
    pipe(s, g, [V(x, 1.24, -1.5), V(x * 1.2, 1.08, -1.6)], 0.03, m.steel);
    pipe(s, g, [V(x, 1.22, -2.0), V(x * 1.2, 1.08, -2.0)], 0.024, m.steel);
    pipe(
      s,
      g,
      [
        V(x * 1.4, 0.86, -1.1),
        V(x * 1.9, 0.86, -1.4),
        V(x * 2.05, 0.92, -1.7),
        V(x * 1.7, 0.98, -1.95),
      ],
      0.013,
      m.trim,
    );
  }
}

/** The bars, which turn about their middle. */
function bars(m: Stuff) {
  const { s } = m;
  const g = new THREE.Group();
  const at = V(0, 1.13, 0.4);
  for (const x of [-1, 1]) {
    pipe(
      s,
      g,
      [
        V(0, 0, 0),
        V(x * 0.14, 0.03, 0),
        V(x * 0.24, 0.0, -0.1),
        V(x * GRIP.x, GRIP.y - at.y, GRIP.z - at.z + 0.05),
      ],
      0.016,
      m.steel,
    );
    const from = V(x * 0.285, GRIP.y - at.y + 0.004, GRIP.z - at.z + 0.09);
    const to = V(x * 0.315, GRIP.y - at.y - 0.008, GRIP.z - at.z - 0.075);
    pipe(s, g, [from, to], 0.023, m.pad);
    ring(s, hang(g, from, to.clone().sub(from)), 0.024, 0.007, 0, m.trim);
  }
  bar(s, hang(g, V(0, 0.03, -0.02), V(0, 0.75, -0.65)), 0.06, -0.05, 0.025, m.dark);
  return { g, middle: at };
}

/** `build`: whose paint it wears. */
export function racer(
  env: THREE.Texture | null,
  fine: boolean,
  coat?: BikeCoat,
  build: RobotBuild = yourBuild(),
): BikeView {
  const t = toneOf(build);
  const light = t.light ?? '#ff9a3c';
  const m = stuff(
    env,
    fine,
    {
      paint: t.plate,
      second: t.second,
      trim: t.trim,
      mark: '#b8401d',
      pad: '#4a2e1e',
      light,
      clean: !t.painted,
    },
    coat,
  );
  const fans = [1, -1].map((side) => jet(m, m.g, side));
  for (const part of [nose, works, seatAndSpine, tail]) part(m, m.g);
  const pipes = exhausts(m, {
    from: V(0.33, 0.66, -0.3),
    end: V(0.42, 0.72, -1.55),
    foot: V(0.36, 0.62, -1.05),
    size: 1.1,
  });
  const rockets = extra(m, [V(0, m.nose === 'borer' ? 0.29 : 0.33, 2.75)], 1.25, 0.13);
  const rear = reactor(m, { at: V(0, REAR[0], REAR[1]), r: 0.17, long: 0.9 }, () => [
    { at: V(0, REAR[0], REAR[1] - 0.01), r: 0.145, core: 0.145 },
  ]);
  return finish(m, {
    fit: { seat: SEAT, grip: GRIP, peg: PEG, back: -0.12 },
    wheel: bars(m),
    fans: [...fans, ...rockets.fans],
    glass: [pane(m, { wide: 0.33, low: 1.1, high: 0.33, front: 0.86, back: 0.42 })],
    jets: [
      { at: V(JET_X, JET_Y + 0.02, -1.2 * SHORT), r: 0.09 },
      { at: V(-JET_X, JET_Y + 0.02, -1.2 * SHORT), r: 0.09 },
      ...rear,
      ...pipes,
      ...rockets.jets,
    ],
    lamps: [{ at: V(0, 0.722, 2.585), r: 0.105 }],
    tails: [{ at: V(0, 1.235, -2.52), wide: 0.24 }],
    pads: [1, 0].flatMap((z) => [1, -1].map((x) => ({ at: V(x * JET_X, 0.17, z), r: 0.08 }))),
  });
}
