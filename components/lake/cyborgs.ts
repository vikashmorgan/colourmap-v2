/**
 * The women at Jack's party who are partly or wholly machine (docs/specs/drive-jack-lake.md), from more
 * human to more robotic: a short jacket or a crop top with cargo trousers, mechanical arms, white
 * armour with orange, black and gold. They stand on the same five bones as people.ts.
 */

import * as THREE from 'three';
import { body, egg, type P3, rod, type Solid, skinOf } from '@/components/dali/solids';
import type { Deed } from '@/lib/art/jack-lake';
import { type Features, hairOn, type Mask, mask, portrait, type Style } from './faces';
import { hoop, Kit, place, STUFF, type Stuff, tube, V } from './kit';
import {
  ARMS,
  between,
  box,
  CHEST,
  CLOTH,
  FAR,
  falls,
  grip,
  HANDS,
  HEAD,
  HIPS,
  type Hold,
  handOf,
  headAt,
  JUICE,
  joined,
  LEFT,
  type Leg,
  laid,
  legOf,
  poised,
  RIGHT,
  reachOf,
  SOFT,
  standOf,
  stretches,
  torso,
  W,
  WAIST,
} from './people';

type Outfit = 'jacket' | 'scarf' | 'biker' | 'armour';
/** What the arms are: her own, her own to the elbow, all machine, or machine under armour. */
type Arms = 'own' | 'forearms' | 'machine' | 'plated';
export interface Cyborg {
  /** 1: a woman in a jacket; 5: all robot. */
  robot: 1 | 2 | 3 | 4 | 5;
  face?: Features & { hair: Style; hairColour: string };
  mask?: Mask;
  outfit: Outfit;
  arms: Arms;
  legs: 'cargo' | 'plated';
  main: string;
  accent: string;
  trousers: string;
  /** The cloth that hangs from her belt. */
  sash?: string;
  metal: Stuff;
}

const STEEL: Stuff = { colour: '#8d8478', metal: 1, rough: 0.3, wood: SOFT };
const DARK: Stuff = { colour: '#1b1714', metal: 0.55, rough: 0.38, wood: SOFT };
const GOLD: Stuff = { colour: '#c98a2c', metal: 1, rough: 0.24, wood: SOFT };
const WHITE = '#d8cfbf';
const ORANGE = '#c2561c';

export const CYBORGS: Cyborg[] = [
  {
    robot: 1,
    face: {
      skin: '#c98f68',
      eyes: '#6a4420',
      brows: '#1c0f09',
      lips: '#a8443a',
      hair: 'buns',
      hairColour: '#24140d',
    },
    outfit: 'jacket',
    arms: 'own',
    legs: 'cargo',
    main: '#2f8580',
    accent: ORANGE,
    trousers: '#266a68',
    metal: STUFF.brass,
  },
  {
    robot: 2,
    face: {
      skin: '#cf9a74',
      eyes: '#3f7f7a',
      brows: '#6a4424',
      lips: '#b5524a',
      hair: 'waves',
      hairColour: '#7d5a34',
    },
    outfit: 'scarf',
    arms: 'forearms',
    legs: 'cargo',
    main: '#4c5138',
    accent: ORANGE,
    trousers: '#3d4030',
    metal: STEEL,
  },
  {
    robot: 3,
    face: {
      skin: '#d09c7a',
      eyes: '#c07a2a',
      brows: '#24101f',
      lips: '#9c3a3e',
      hair: 'bob',
      hairColour: '#3a1c3a',
    },
    outfit: 'biker',
    sash: '#1c1512',
    arms: 'machine',
    legs: 'plated',
    main: '#17120f',
    accent: '#a5301c',
    trousers: WHITE,
    metal: STEEL,
  },
  {
    robot: 4,
    face: {
      skin: '#6a3f28',
      eyes: '#c8923a',
      brows: '#1a0e08',
      lips: '#8a3a30',
      hair: 'tail',
      hairColour: '#cdbb94',
    },
    outfit: 'armour',
    arms: 'plated',
    legs: 'plated',
    main: WHITE,
    accent: ORANGE,
    trousers: WHITE,
    metal: STEEL,
  },
  {
    robot: 5,
    mask: 'porcelain',
    outfit: 'armour',
    arms: 'plated',
    legs: 'plated',
    main: WHITE,
    accent: ORANGE,
    trousers: WHITE,
    metal: STEEL,
  },
  {
    robot: 5,
    mask: 'glass',
    outfit: 'armour',
    arms: 'plated',
    legs: 'plated',
    main: '#221a15',
    accent: '#c98a2c',
    trousers: '#221a15',
    sash: '#8f7b58',
    metal: GOLD,
  },
];

const v3 = (p: P3) => V(...p);
const UP = V(0, 1, 0);
/** From a to b as a frame: y along it, z as far to the front as it can. */
function frame(a: THREE.Vector3, b: THREE.Vector3): THREE.Matrix4 {
  const y = b.clone().sub(a).normalize();
  const x = V(0, 0, 1).cross(y).lengthSq() < 0.02 ? V(1, 0, 0) : y.clone().cross(V(0, 0, 1));
  x.addScaledVector(y, -x.dot(y)).normalize();
  const z = x.clone().cross(y);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(a);
}
/** A shell turned round the way from a to b, from [how far along, how wide]; `deep` flattens it. */
function shell(a: P3, b: P3, line: [number, number][], sides: number, wide = 1, deep = 1) {
  const long = v3(a).distanceTo(v3(b));
  const curve = new THREE.SplineCurve(line.map(([t, r]) => new THREE.Vector2(r, t * long)));
  const pts = curve.getPoints(line.length * (sides > 16 ? 3 : 1));
  // Closed over at both ends, by a small rolled edge.
  const [p, q] = [pts[0], pts[pts.length - 1]];
  pts.unshift(new THREE.Vector2(p.x * 0.72, p.y + 0.004));
  pts.push(new THREE.Vector2(q.x * 0.72, q.y - 0.004));
  return new THREE.LatheGeometry(pts, sides).scale(wide, 1, deep).applyMatrix4(frame(v3(a), v3(b)));
}
const between3 = (a: P3, b: P3, t: number): P3 => v3(a).lerp(v3(b), t).toArray() as P3;
/** Inside both, with the edge between them rounded off. */
function round(a: number, b: number, r: number) {
  const h = Math.max(0, 1 - Math.abs(a - b) / r);
  return Math.max(a, b) + h * h * r * 0.25;
}
/** On the front of a solid at x, y, seen from before it (or behind). */
function onto(f: Solid, x: number, y: number, off: number, back = false): THREE.Vector3 {
  const s = back ? -1 : 1;
  let z = 0.32;
  for (let n = 0; n < 50; n++) z -= (f(x, y, z * s) - off) * 0.7;
  return V(x, y, z * s);
}
/** A line drawn on a solid. */
function drawn(
  fine: boolean,
  f: Solid,
  pts: [number, number][],
  off: number,
  thick: number,
  back = false,
) {
  const line = new THREE.CatmullRomCurve3(
    new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)))
      .getPoints(pts.length * 4)
      .map((p) => onto(f, p.x, p.y, off, back)),
  );
  return new THREE.TubeGeometry(line, pts.length * (fine ? 7 : 3), thick, fine ? 6 : 4);
}
/** A small plate lying on a solid. */
function tab(f: Solid, x: number, y: number, [w, h]: [number, number], off = 0.004) {
  const p = onto(f, x, y, off);
  const [px, py] = [onto(f, x + 0.01, y, off), onto(f, x, y + 0.01, off)];
  const [ax, ay] = [px.sub(p).normalize(), py.sub(p).normalize()];
  const n = ax.clone().cross(ay).normalize();
  ay.copy(n).cross(ax);
  const s = new THREE.Shape();
  const [a, b, r] = [w / 2, h / 2, Math.min(w, h) * 0.22];
  s.moveTo(-a + r, -b)
    .lineTo(a - r, -b)
    .lineTo(a, -b + r)
    .lineTo(a, b - r)
    .lineTo(a - r, b);
  s.lineTo(-a + r, b)
    .lineTo(-a, b - r)
    .lineTo(-a, -b + r)
    .closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.004,
    bevelSize: 0.0015,
    bevelThickness: 0.0015,
    bevelSegments: 1,
  });
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(ax, ay, n).setPosition(p));
}

/* ── Arms ─────────────────────────────────────────────────── */

/** A joint: a dark ball with a bright cap on each side. */
function hinge(k: Kit, at: THREE.Vector3, axis: THREE.Vector3, r: number, metal: Stuff) {
  k.add(
    new THREE.SphereGeometry(r, k.fine ? 16 : 8, k.fine ? 12 : 6),
    DARK,
    place(at.x, at.y, at.z),
  );
  const turn = new THREE.Matrix4().makeRotationFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(UP, axis),
  );
  k.add(tube(r * 0.68, r * 0.68, r * 2.12, k.fine ? 20 : 10), metal, turn.clone().setPosition(at));
  k.add(tube(r * 0.3, r * 0.3, r * 2.3, k.fine ? 12 : 6), DARK, turn.setPosition(at));
}

function arm(k: Kit, c: Cyborg, name: Hold, s: number, h: number, fine: boolean) {
  const [elbow, wrist] = ARMS[name].map(([x, y, z]): P3 => [x * s, y, z]);
  const shoulder: P3 = [s * 0.158, 1.405, -0.012];
  const sides = fine ? 24 : 10;
  const skin: Stuff = { colour: c.face?.skin ?? '#000000', metal: 0, rough: 0.5, wood: SOFT };
  const main: Stuff = { colour: c.main, metal: 0, rough: 0.22, wood: SOFT };
  const accent: Stuff = {
    colour: c.accent,
    metal: c.mask === 'glass' ? 1 : 0,
    rough: 0.3,
    wood: SOFT,
  };
  const own = c.arms === 'own';
  const d = v3(wrist).sub(v3(elbow)).normalize();
  const across = v3(elbow).sub(v3(shoulder)).cross(d).normalize();
  const span: [P3, P3] = [
    [Math.min(shoulder[0], elbow[0], wrist[0]) - 0.1, Math.min(elbow[1], wrist[1]) - 0.1, -0.34],
    [Math.max(shoulder[0], elbow[0], wrist[0]) + 0.1, Math.max(shoulder[1], wrist[1]) + 0.1, 0.34],
  ];
  if (own || c.arms === 'forearms') {
    const upper: [Solid, number][] = [
      [rod(shoulder, elbow, 0.036, 0.028), 0],
      [egg(shoulder, [0.043, 0.046, 0.042]), 0.03],
    ];
    if (own)
      upper.push(
        [rod(elbow, wrist, 0.03, 0.0195), 0.015],
        [egg(between3(elbow, wrist, 0.28), [0.034, 0.034, 0.034]), 0.03],
      );
    k.add(skinOf(body(upper), ...span, h * 0.8), skin);
  } else {
    k.add(
      shell(
        shoulder,
        elbow,
        [
          [0.05, 0.036],
          [0.35, 0.034],
          [0.6, 0.027],
          [0.98, 0.024],
        ],
        sides,
      ),
      DARK,
    );
    for (const u of [0.42, 0.5, 0.58])
      k.add(
        new THREE.TorusGeometry(0.031, 0.004, k.fine ? 6 : 4, sides).rotateX(Math.PI / 2),
        c.metal,
        frame(v3(between3(shoulder, elbow, u)), v3(elbow)),
      );
    k.add(
      new THREE.SphereGeometry(0.049, k.fine ? 20 : 10, k.fine ? 14 : 7),
      DARK,
      place(...shoulder),
    );
  }
  if (c.arms === 'plated') {
    // A round pauldron over the shoulder, with a line of the second colour, and a cuff over the elbow.
    const cap = new THREE.SphereGeometry(
      0.06,
      k.fine ? 24 : 12,
      k.fine ? 10 : 5,
      0,
      Math.PI * 2,
      0,
      1.75,
    );
    const lean = new THREE.Quaternion().setFromUnitVectors(UP, V(s * 0.75, 0.75, 0.12).normalize());
    const at = new THREE.Matrix4().makeRotationFromQuaternion(lean).setPosition(v3(shoulder));
    k.add(cap.scale(1, 0.96, 1.08), c.mask === 'glass' ? c.metal : main, at);
    k.add(
      new THREE.TorusGeometry(0.0597, 0.0042, k.fine ? 6 : 4, k.fine ? 30 : 15)
        .rotateX(Math.PI / 2)
        .translate(0, -0.011, 0)
        .scale(1, 1, 1.08),
      accent,
      at,
    );
    k.add(tube(0.016, 0.016, 0.01, k.fine ? 18 : 9).translate(0, 0.058, 0), accent, at);
    k.add(
      shell(
        shoulder,
        elbow,
        [
          [0.3, 0.043],
          [0.45, 0.046],
          [0.66, 0.041],
          [0.84, 0.035],
        ],
        sides,
      ),
      main,
    );
  }
  if (!own) {
    hinge(k, v3(elbow), across, 0.031, c.metal);
    // The forearm: a rod and two pistons, and a shell over them, open along its inner side.
    k.add(
      shell(
        elbow,
        wrist,
        [
          [0.08, 0.018],
          [0.5, 0.017],
          [1, 0.0165],
        ],
        12,
      ),
      DARK,
    );
    const f = frame(v3(elbow), v3(wrist));
    const long = v3(elbow).distanceTo(v3(wrist));
    for (const [x, z] of [
      [0.02, -0.012],
      [-0.02, -0.012],
    ]) {
      k.add(tube(0.0052, 0.0052, long * 0.8, 8).translate(x, long * 0.5, z), c.metal, f);
      k.add(
        tube(0.0085, 0.0085, long * 0.34, k.fine ? 10 : 6).translate(x, long * 0.3, z),
        DARK,
        f,
      );
    }
    const plate = c.arms === 'plated' && c.mask !== 'glass' ? main : c.metal;
    k.add(
      shell(
        elbow,
        wrist,
        [
          [0.16, 0.034],
          [0.32, 0.0405],
          [0.58, 0.036],
          [0.84, 0.028],
        ],
        sides,
        1,
        0.92,
      ),
      plate,
    );
    k.add(
      shell(
        elbow,
        wrist,
        [
          [0.86, 0.0275],
          [0.9, 0.029],
          [0.95, 0.0275],
        ],
        sides,
      ),
      accent,
    );
    k.add(
      new THREE.TorusGeometry(0.0398, 0.0032, k.fine ? 6 : 4, sides)
        .rotateX(Math.PI / 2)
        .scale(1, 1, 0.92)
        .translate(0, long * 0.42, 0),
      c.arms === 'plated' ? accent : DARK,
      f,
    );
  } else {
    // Black gloves to over the wrist, with a band.
    k.add(
      shell(
        elbow,
        wrist,
        [
          [0.62, 0.0275],
          [0.8, 0.0245],
          [1.02, 0.0225],
        ],
        sides,
      ),
      {
        ...CLOTH,
        colour: '#15100d',
        rough: 0.5,
      },
    );
    k.add(
      shell(
        elbow,
        wrist,
        [
          [0.66, 0.0288],
          [0.71, 0.0288],
        ],
        sides,
      ),
      accent,
    );
  }

  const hand: Stuff = own ? { ...CLOTH, colour: '#15100d', rough: 0.5 } : DARK;
  const at = v3(wrist);
  const fineHand = fine ? 0.0088 : 0.0165;
  if (name === 'glass') {
    const glass = at
      .clone()
      .addScaledVector(d, 0.045)
      .add(V(-s * 0.034, 0.02, 0.018));
    const palm = glass
      .clone()
      .add(V(s * 0.036, 0, -0.018))
      .toArray() as P3;
    const f = body([
      [rod(wrist, palm, 0.021, 0.02), 0],
      [egg(palm, [0.016, 0.04, 0.026]), 0.02],
    ]);
    k.add(skinOf(f, ...box(palm, 0.11), fineHand), hand);
    grip(k, glass, s > 0 ? 0 : Math.PI, s, hand, 1);
    k.add(
      tube(0.034, 0.027, 0.115, k.fine ? 18 : 9),
      JUICE,
      place(glass.x, glass.y + 0.018, glass.z),
    );
    k.add(hoop(0.034, 0.0022, 20), STUFF.gold, place(glass.x, glass.y + 0.075, glass.z));
    return;
  }
  const looks: Record<Exclude<Hold, 'glass'>, P3> = {
    hip: [-s, 0.1, -0.2],
    hair: [-s, -0.1, -0.3],
    up: [-s * 0.4, 0, 1],
    rail: [0, -0.4, 1],
    tell: [-s * 0.5, 1, 0.1],
    low: [-s, 0, 0],
    high: [-s, 0, 0],
    out: [0, -1, 0],
    over: [-s * 0.6, -0.6, 0],
  };
  const reach = reachOf(name, s, d);
  const n = v3(looks[name]);
  n.addScaledVector(reach, -n.dot(reach)).normalize();
  const f = handOf(at, reach, n, 1, s > 0 ? 1 : -1);
  const mid = at.clone().addScaledVector(reach, 0.06).toArray() as P3;
  k.add(skinOf(f, ...box(mid, 0.115), fineHand), hand);
  if (own) return;
  // Bright knuckles.
  const u = d.clone().crossVectors(reach, n).normalize();
  for (let i = 0; i < 4; i++) {
    const p = at
      .clone()
      .addScaledVector(reach, 0.076)
      .addScaledVector(u, (i - 1.5) * 0.0165)
      .addScaledVector(n, -0.006);
    k.add(
      new THREE.SphereGeometry(0.0062, k.fine ? 8 : 6, k.fine ? 6 : 4),
      c.metal,
      place(p.x, p.y, p.z),
    );
  }
}

/* ── Legs ─────────────────────────────────────────────────── */

/** A heavy boot: a dark sole, a round toe, a cuff. */
function boot(k: Kit, leg: Leg, stuff: Stuff, cuff: Stuff, h: number) {
  const { toes, floor = 0 } = leg;
  // It is drawn on a floor at 0, and lifted to its own.
  const [ankle, knee] = [leg.ankle, leg.knee].map((p): P3 => [p[0], p[1] - floor, p[2]]);
  const up = place(0, floor, 0);
  const at = (far: number, y: number): P3 => [
    ankle[0] + Math.sin(toes) * far,
    y,
    ankle[2] + Math.cos(toes) * far,
  ];
  const top = between3(ankle, knee, 0.22);
  const f = body([
    [rod(at(-0.035, 0.05), at(0.09, 0.044), 0.04, 0.041), 0],
    [egg(at(0.135, 0.04), [0.041, 0.034, 0.045]), 0.04],
    [rod(at(-0.015, 0.06), top, 0.038, 0.047), 0.035],
  ]);
  const room = box(at(0.05, 0.1), 0.2);
  k.add(skinOf(between(f, 0.02, top[1]), ...room, h * 0.62), stuff, up);
  k.add(skinOf(between(f, 0, 0.022, 0.006), ...room, h * 0.62), DARK, up);
  k.add(
    shell(
      ankle,
      knee,
      [
        [0.2, 0.05],
        [0.245, 0.053],
        [0.29, 0.05],
      ],
      k.fine ? 22 : 10,
    ),
    cuff,
    up,
  );
  k.add(
    tube(0.006, 0.006, 0.09, 6).rotateZ(Math.PI / 2),
    STUFF.brass,
    place(...at(0.03, 0.1 + floor), toes),
  );
}

function platedLeg(k: Kit, c: Cyborg, leg: Leg, i: number, h: number, fine: boolean) {
  const { hip, knee, ankle } = leg;
  const sides = fine ? 28 : 12;
  const main: Stuff = { colour: c.trousers, metal: 0, rough: 0.22, wood: SOFT };
  const accent: Stuff = {
    colour: c.accent,
    metal: c.mask === 'glass' ? 1 : 0,
    rough: 0.3,
    wood: SOFT,
  };
  const s = i ? -1 : 1;
  k.add(
    shell(
      hip,
      knee,
      [
        [0.02, 0.07],
        [0.4, 0.064],
        [1, 0.042],
      ],
      sides,
    ),
    DARK,
  );
  k.add(
    shell(
      knee,
      ankle,
      [
        [0, 0.04],
        [0.5, 0.034],
        [1, 0.028],
      ],
      sides,
    ),
    DARK,
  );
  k.add(
    shell(
      hip,
      knee,
      [
        [0.17, 0.09],
        [0.32, 0.0885],
        [0.6, 0.0705],
        [0.84, 0.054],
      ],
      sides,
      1,
      1.02,
    ),
    main,
  );
  const f = frame(v3(hip), v3(knee));
  const long = v3(hip).distanceTo(v3(knee));
  // A band of the second colour round the thigh, and a small case on the outside of one.
  k.add(
    shell(
      hip,
      knee,
      [
        [0.655, 0.0695],
        [0.69, 0.068],
        [0.72, 0.065],
      ],
      sides,
    ),
    accent,
  );
  if (i)
    k.add(
      new THREE.BoxGeometry(0.03, 0.1, 0.062).translate(0.088, long * 0.42, 0),
      { ...CLOTH, colour: '#231c17', rough: 0.5 },
      f,
    );
  // The knee: a hinge, and a round cap before it.
  hinge(k, v3(knee), V(s, 0, 0.15).normalize(), 0.045, c.metal);
  k.add(
    new THREE.SphereGeometry(0.05, k.fine ? 20 : 10, k.fine ? 10 : 5, 0, Math.PI * 2, 0, 1.15)
      .rotateX(Math.PI / 2)
      .scale(0.86, 1.2, 0.9),
    main,
    place(knee[0], knee[1], knee[2] + 0.014, s * 0.1),
  );
  k.add(
    shell(
      knee,
      ankle,
      [
        [0.15, 0.045],
        [0.34, 0.0555],
        [0.62, 0.043],
        [0.86, 0.034],
      ],
      sides,
      0.96,
      1.06,
    ),
    c.mask === 'glass' ? c.metal : main,
  );
  boot(k, leg, main, accent, h);
}

/** A flat belt: fine rings, one under the other. */
function belt(k: Kit, f: Solid, y: number, colour: string) {
  const [rows, thick] = k.fine ? [4, 0.006] : [2, 0.011];
  for (let i = 0; i < rows; i++)
    k.add(
      laid(f, () => y + (i - (rows - 1) / 2) * (0.034 / rows), 0.0015, thick, k.fine ? 96 : 24),
      { ...CLOTH, colour, rough: 0.5 },
    );
}

/** A panel of cloth hanging from the belt to over the knee, before her or behind her. */
function panel(k: Kit, c: Cyborg, f: Solid, back: boolean) {
  const [cols, rows] = k.fine ? [12, 16] : [6, 6];
  const g = new THREE.PlaneGeometry(1, 1, cols, rows);
  const p = g.getAttribute('position');
  const s = back ? -1 : 1;
  let far = 0;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const y = 1.0 - v * 0.42;
    // It falls straight down from the furthest point above it.
    if (y > 0.8) far = Math.max(far, Math.abs(onto(f, 0, y, 0.022, back).z));
    for (let i = 0; i <= cols; i++) {
      const u = i / cols - 0.5;
      const x = u * (0.15 + 0.05 * v);
      const fold = 0.007 * v * Math.cos(u * Math.PI * 6);
      p.setXYZ(
        j * (cols + 1) + i,
        x * s,
        y - 0.02 * v * Math.cos(u * Math.PI),
        s * (far + fold + 0.02 * v - 0.6 * x * x),
      );
    }
  }
  g.computeVertexNormals();
  const cloth: Stuff = { ...CLOTH, colour: c.sash ?? '#5f2410', rough: 0.7 };
  k.add(g, cloth);
  // Its other side.
  const under = g.clone();
  const index = under.getIndex() as THREE.BufferAttribute;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, a);
  }
  under.computeVertexNormals();
  k.add(under, cloth);
}

function cargo(k: Kit, c: Cyborg, stand: Leg[], trunk: Solid, h: number, room: [P3, P3]) {
  const cloth: Stuff = { ...CLOTH, colour: c.trousers };
  const accent: Stuff = { ...CLOTH, colour: c.accent };
  const parts: [Solid, number][] = stand.flatMap(({ hip, knee, ankle }, i): [Solid, number][] => {
    const hem = between3(ankle, knee, 0.24);
    return [
      [falls([hip[0], 0.92, 0], knee, 0.088, 0.064, 4, 0.004), i ? 0.012 : 0],
      // Loose at the shin, and drawn in over the boot.
      [falls(knee, between3(knee, hem, 0.62), 0.063, 0.06, 5, 0.006), 0.04],
      [rod(between3(knee, hem, 0.6), hem, 0.059, 0.048), 0.03],
    ];
  });
  const seat: [Solid, number] = [between(trunk, 0.86, 2, 0.013), 0.05];
  const all = body([...parts, seat, [egg([0, 0.835, 0.012], [0.09, 0.075, 0.082]), 0.05]]);
  k.add(skinOf(between(all, (stand[0].floor ?? 0) + 0.2, WAIST + 0.008), ...room, h), cloth);
  belt(k, all, WAIST - 0.02, '#1a130f');
  const buckle = onto(all, 0, WAIST - 0.02, 0.012);
  k.add(new THREE.BoxGeometry(0.044, 0.032, 0.01), c.metal, place(buckle.x, buckle.y, buckle.z));
  k.add(
    new THREE.BoxGeometry(0.026, 0.016, 0.012),
    DARK,
    place(buckle.x, buckle.y, buckle.z + 0.001),
  );
  // Pockets on the thighs, a patch at one knee, and a drawn seam down the front of each leg.
  for (const [i, { hip, knee }] of stand.entries()) {
    const s = i ? -1 : 1;
    const [x, y] = between3(hip, knee, 0.5);
    k.add(tab(all, x + s * 0.045, y, [0.058, 0.078], 0.002), { ...cloth, rough: 0.66 });
    k.add(tab(all, x + s * 0.045, y + 0.034, [0.06, 0.02], 0.007), i ? accent : cloth);
    k.add(tab(all, knee[0], knee[1] + 0.012, [0.062, 0.07], 0.003), i ? cloth : accent);
    boot(k, stand[i], { ...CLOTH, colour: '#211712', rough: 0.42 }, accent, h);
  }
}

/* ── What is worn above ───────────────────────────────────── */

/** A stand-up collar, open in front: how low, how high, how wide it flares. */
const collar = (low: number, high: number, gap: number): Solid => {
  return (x, y, z) => {
    const t = (y - low) / (high - low);
    const r = Math.hypot(x * 0.96, z + 0.014 + 0.012 * t);
    const wall = Math.abs(r - (0.064 + 0.016 * t)) - 0.0065;
    const top = high + 0.018 * Math.min(1, Math.max(0, -z / 0.06));
    return Math.max(wall, low - y, y - top, z > 0 ? gap * (0.6 + t) - Math.abs(x) : -1);
  };
};

function above(k: Kit, c: Cyborg, trunk: Solid, thin: number, fine: boolean) {
  const cloth: Stuff = { ...CLOTH, colour: c.main };
  const accent: Stuff = { ...CLOTH, colour: c.accent, rough: 0.5 };
  const neck: [P3, P3] = [
    [-0.13, 1.38, -0.14],
    [0.13, 1.6, 0.13],
  ];
  if (c.outfit === 'jacket') {
    // Short and square, closed over to one side.
    const loose = body([
      [between(trunk, 1.0, 1.46, 0.012), 0],
      [egg([0, 1.29, 0.01], [0.142, 0.15, 0.108]), 0.05],
    ]);
    const f = between(loose, 1.168, 1.45, 0.002);
    k.add(skinOf(f, ...W, thin), cloth);
    k.add(skinOf(collar(1.425, 1.522, 0.012), ...neck, Math.min(thin * 0.6, 0.0105)), cloth);
    k.add(
      laid(loose, () => 1.178, 0.003, 0.0085, k.fine ? 96 : 24),
      cloth,
    );
    k.add(
      drawn(
        k.fine,
        loose,
        [
          [0.012, 1.445],
          [0.03, 1.38],
          [0.05, 1.28],
          [0.055, 1.18],
        ],
        0.004,
        0.0035,
      ),
      c.metal,
    );
    k.add(
      drawn(
        k.fine,
        loose,
        [
          [-0.12, 1.36],
          [-0.05, 1.352],
          [0.036, 1.356],
        ],
        0.003,
        0.0022,
      ),
      accent,
    );
    k.add(tab(loose, -0.07, 1.315, [0.056, 0.05], 0.003), { ...cloth, rough: 0.6 });
    k.add(tab(loose, -0.07, 1.335, [0.06, 0.014], 0.008), accent);
    k.add(tab(loose, 0.095, 1.33, [0.034, 0.016], 0.004), accent);
    k.add(tab(loose, 0.095, 1.3, [0.02, 0.02], 0.004), c.metal);
    k.add(tab(loose, -0.04, 1.215, [0.05, 0.018], 0.004), accent);
    return;
  }
  if (c.outfit === 'scarf') {
    // A sleeveless top, half of it in the second colour, and a scarf in three folds.
    const line = (x: number, y: number) =>
      Math.max(y - 1.47, Math.abs(x) - 0.108 - 1.6 * Math.max(0, 1.37 - y)) * 0.7;
    const f = between(trunk, 1.168, 1.5, 0.011);
    k.add(
      skinOf((x, y, z) => Math.max(f(x, y, z), line(x, y)), ...W, thin),
      cloth,
    );
    k.add(tab(trunk, 0.092, 1.27, [0.07, 0.11], 0.011), accent);
    k.add(
      laid(trunk, () => 1.176, 0.012, 0.0062, k.fine ? 96 : 24),
      { ...CLOTH, colour: '#241d17' },
    );
    k.add(tab(trunk, -0.06, 1.36, [0.05, 0.02], 0.013), accent);
    const wraps = [0, 1, 2].map((i): [Solid, number] => {
      const [r, y, thick] = [0.083 - i * 0.012, 1.452 + i * 0.03, 0.021 - i * 0.002];
      const slant = [0.22, -0.2, 0.12][i];
      return [
        (x, py, z) => {
          const a = Math.atan2(x, z);
          const ring = Math.hypot(x, (z + 0.008) * 1.02) - r - (z > 0 ? 0.012 : 0);
          const at = y + slant * 0.09 * Math.sin(a + i) - (z > 0 ? 0.014 : 0);
          const fold = 0.0035 * Math.sin(a * 7 + py * 160 + i * 2);
          return (Math.hypot(ring, (py - at) * 0.95) - thick - fold) * 0.8;
        },
        i ? 0.004 : 0,
      ];
    });
    const end = rod([0.05, 1.445, 0.085], [0.075, 1.3, 0.125], 0.012, 0.026);
    const scarf = body([
      ...wraps,
      [(x, y, z) => end(x, y, z) - 0.004 * Math.sin(x * 260 + y * 30), 0.012],
    ]);
    const room: [P3, P3] = [
      [-0.15, 1.24, -0.14],
      [0.15, 1.56, 0.18],
    ];
    k.add(skinOf(scarf, ...room, thin * 0.62), { ...CLOTH, colour: '#2f3a30' });
    return;
  }
  if (c.outfit === 'biker') {
    // A pale top with a high neck under a short black jacket, worn open.
    const f = between(trunk, 1.165, 1.545, 0.007);
    const cream: Stuff = { ...CLOTH, colour: '#cfc4ae' };
    k.add(skinOf(f, ...W, thin), cream);
    k.add(
      drawn(
        k.fine,
        trunk,
        [
          [0, 1.51],
          [0, 1.4],
          [0, 1.28],
          [0, 1.18],
        ],
        0.009,
        0.003,
      ),
      c.metal,
    );
    const loose = body([
      [between(trunk, 1.0, 1.46, 0.02), 0],
      [egg([0, 1.29, -0.012], [0.165, 0.18, 0.125]), 0.03],
    ]);
    const g = between(loose, 1.13, 1.455, 0.004);
    const open: Solid = (x, y, z) =>
      round(g(x, y, z), Math.min(z + 0.01, 0.062 + (1.45 - y) * 0.13 - Math.abs(x)), 0.016);
    const hide: Stuff = { colour: c.main, metal: 0.05, rough: 0.34, wood: SOFT };
    k.add(skinOf(open, ...W, thin * 0.8), hide);
    for (const s of [1, -1]) {
      // Wide lapels, a zip along the edge, and a red line on the shoulder.
      const lapel = body([
        [rod([s * 0.052, 1.475, -0.04], [s * 0.078, 1.455, 0.035], 0.015), 0],
        [rod([s * 0.078, 1.452, 0.035], [s * 0.112, 1.36, 0.108], 0.017, 0.016), 0.016],
        [rod([s * 0.112, 1.36, 0.108], [s * 0.088, 1.29, 0.13], 0.016, 0.011), 0.016],
      ]);
      k.add(skinOf(lapel, ...box([s * 0.09, 1.39, 0.045], 0.14), thin * 0.62), hide);
      k.add(
        drawn(
          k.fine,
          loose,
          [
            [s * 0.088, 1.3],
            [s * 0.1, 1.22],
            [s * 0.108, 1.145],
          ],
          0.008,
          0.0035,
        ),
        c.metal,
      );
      k.add(tab(loose, s * 0.128, 1.255, [0.03, 0.012], 0.006), accent);
    }
    return;
  }
  /* The armour: one breastplate in a single smooth line, a dark waist of rings, a high collar. */
  const plate: Stuff = { colour: c.main, metal: 0, rough: 0.2, wood: SOFT };
  const trim: Stuff = {
    colour: c.accent,
    metal: c.mask === 'glass' ? 1 : 0,
    rough: 0.28,
    wood: SOFT,
  };
  const breast = body([
    [between(trunk, 1.1, 1.46, 0.011), 0],
    [egg([0, 1.29, 0.018], [0.134, 0.1, 0.098]), 0.06],
  ]);
  // Cut like a wing below: low in the middle, higher at the sides.
  const cut: Solid = (x, y, z) =>
    Math.max(
      between(breast, 1.1, 1.445, 0.004)(x, y, z),
      (1.172 + Math.min(0.075, Math.abs(x) * 0.62) - y) * 0.8,
      (Math.abs(x) - 0.128 - 1.2 * Math.max(0, 1.36 - y)) * 0.8,
    );
  k.add(skinOf(cut, ...W, thin), plate);
  k.add(skinOf(collar(1.42, 1.535, 0.016), ...neck, Math.min(thin * 0.6, 0.0105)), plate);
  const side = (s: number, pts: [number, number][]) =>
    drawn(
      k.fine,
      breast,
      pts.map(([x, y]): [number, number] => [x * s, y]),
      0.0035,
      0.0028,
    );
  for (const s of [1, -1]) {
    k.add(
      side(s, [
        [0.03, 1.436],
        [0.052, 1.37],
        [0.128, 1.352],
      ]),
      trim,
    );
    k.add(
      side(s, [
        [0.006, 1.186],
        [0.05, 1.214],
        [0.095, 1.244],
        [0.125, 1.262],
      ]),
      trim,
    );
    k.add(tab(breast, s * 0.09, 1.392, [0.036, 0.013], 0.005), trim);
  }
  k.add(
    side(1, [
      [0, 1.42],
      [0, 1.34],
      [0, 1.26],
      [0, 1.185],
    ]),
    DARK,
  );
  // A small lamp at the breastbone.
  const lamp = onto(breast, 0, 1.385, 0.004);
  k.add(
    tube(0.0125, 0.0125, 0.009, k.fine ? 20 : 10).rotateX(Math.PI / 2),
    c.metal,
    place(lamp.x, lamp.y, lamp.z),
  );
  k.add(
    tube(0.0085, 0.0085, 0.012, k.fine ? 16 : 8).rotateX(Math.PI / 2),
    { colour: '#ffb25a', metal: 0, rough: 1, glow: 1.5, wood: SOFT },
    place(lamp.x, lamp.y, lamp.z),
  );
  const spine = Array.from({ length: fine ? 7 : 5 }, (_, i) => 1.4 - i * 0.045);
  for (const y of spine) {
    const p = onto(breast, 0, y, 0.004, true);
    k.add(
      new THREE.SphereGeometry(0.012, k.fine ? 10 : 6, k.fine ? 8 : 4).scale(1.5, 0.8, 0.8),
      c.metal,
      place(p.x, p.y, p.z),
    );
  }
}

/** What shows between the plates: a dark skin of fine rings round the waist. */
const ringed =
  (f: Solid): Solid =>
  (x, y, z) =>
    f(x, y, z) + 0.0035 * Math.max(0, Math.sin(y * 210)) * (y < 1.25 && y > 1.0 ? 1 : 0);

function hips(k: Kit, c: Cyborg, trunk: Solid, whole: Solid, thin: number) {
  const plate: Stuff = { colour: c.trousers, metal: 0, rough: 0.22, wood: SOFT };
  const trim: Stuff = {
    colour: c.accent,
    metal: c.mask === 'glass' ? 1 : 0,
    rough: 0.28,
    wood: SOFT,
  };
  // Over the hips like armoured shorts, longest on the outside of the thighs.
  const f: Solid = (x, y, z) =>
    Math.max(
      whole(x, y, z) - 0.012,
      (0.8 - Math.min(0.055, Math.abs(x) * 0.42) - y) * 0.9,
      y - 1.0,
    );
  k.add(skinOf(f, ...W, thin), plate);
  for (const s of [1, -1]) {
    k.add(tab(whole, s * 0.105, 0.955, [0.04, 0.03], 0.0145), trim);
    k.add(
      tube(0.03, 0.03, 0.02, k.fine ? 24 : 12).rotateZ(Math.PI / 2),
      c.metal,
      place(s * 0.176, 0.93, 0),
    );
    k.add(
      tube(0.017, 0.017, 0.026, k.fine ? 18 : 9).rotateZ(Math.PI / 2),
      DARK,
      place(s * 0.176, 0.93, 0),
    );
  }
}

/** One of them as a single shape, every piece on one of the five bones. */
export function cyborgShape(c: Cyborg, deed: Deed, fine: boolean): THREE.BufferGeometry {
  const h = fine ? 0.0205 : 0.037;
  const thin = fine ? 0.0135 : 0.028;
  const kits = [HIPS, CHEST, HEAD, LEFT, RIGHT].map(() => new Kit(fine));
  const trunk = torso(false);
  const stand = standOf(deed, false);
  const room = stretches(deed) ? FAR : W;
  const [legA, legB] = stand.map((l) => legOf(l, false));
  const armoured = c.outfit === 'armour';
  const own: Stuff = armoured
    ? { ...DARK, metal: 0.2, rough: 0.45 }
    : { colour: c.face?.skin ?? '#000000', metal: 0, rough: 0.5, wood: SOFT };
  const under = armoured ? ringed(trunk) : trunk;
  const waist = armoured ? thin * 0.8 : h;
  kits[HIPS].add(skinOf(between(under, 0.93, WAIST + 0.03), ...W, waist), own);
  kits[CHEST].add(skinOf(between(under, WAIST - 0.03, 1.25), ...W, waist), own);
  kits[CHEST].add(skinOf(between(trunk, 1.22, 1.6), ...W, h), own);
  if (c.legs === 'cargo') cargo(kits[HIPS], c, stand, trunk, h, room);
  else {
    const whole = body([
      [trunk, 0],
      [
        body([
          [legA, 0],
          [legB, 0.012],
        ]),
        0.045,
      ],
    ]);
    hips(kits[HIPS], c, trunk, whole, thin);
    belt(kits[HIPS], (x, y, z) => trunk(x, y, z) - 0.012, 1.0, '#1a130f');
    for (const back of [false, true]) panel(kits[HIPS], c, whole, back);
    stand.forEach((l, i) => {
      platedLeg(kits[HIPS], c, l, i, h, fine);
    });
  }
  above(kits[CHEST], c, trunk, thin, fine);
  HANDS[deed].forEach((name, i) => {
    const s = i ? -1 : 1;
    const k = kits[i ? RIGHT : LEFT];
    arm(k, c, name, s, h, fine);
    if (c.outfit !== 'jacket' && c.outfit !== 'biker') return;
    // A sleeve to the elbow, rolled up.
    const [elbow] = ARMS[name].map(([x, y, z]): P3 => [x * s, y, z]);
    const shoulder: P3 = [s * 0.152, 1.402, -0.012];
    const end = between3(shoulder, elbow, 0.86);
    const f = body([
      [falls(shoulder, end, 0.054, 0.05, 4, 0.004), 0],
      [egg(shoulder, [0.056, 0.055, 0.056]), 0.03],
    ]);
    const cloth: Stuff =
      c.outfit === 'jacket'
        ? { ...CLOTH, colour: c.main }
        : { colour: c.main, metal: 0.05, rough: 0.34, wood: SOFT };
    const room: [P3, P3] = [
      [Math.min(shoulder[0], elbow[0]) - 0.09, Math.min(shoulder[1], elbow[1]) - 0.09, -0.2],
      [Math.max(shoulder[0], elbow[0]) + 0.09, Math.max(shoulder[1], elbow[1]) + 0.09, 0.2],
    ];
    k.add(skinOf(f, ...room, thin), cloth);
    k.add(
      shell(
        shoulder,
        elbow,
        [
          [0.72, 0.054],
          [0.8, 0.0575],
          [0.9, 0.054],
        ],
        k.fine ? 22 : 10,
      ),
      cloth,
    );
    k.add(
      shell(
        shoulder,
        elbow,
        [
          [0.6, 0.0555],
          [0.65, 0.0555],
        ],
        k.fine ? 22 : 10,
      ),
      { ...CLOTH, colour: c.accent },
    );
  });
  const on = (m = new THREE.Matrix4()) => headAt(m);
  if (c.face) {
    portrait(kits[HEAD], c.face, fine, on);
    hairOn(kits[HEAD], c.face.hair, c.face.hairColour, fine, on);
    ears(kits[HEAD], c, on);
  } else if (c.mask)
    mask(kits[HEAD], c.mask, { shell: c.main, accent: c.accent, metal: c.metal }, fine, on);
  const g = joined(kits.map((k) => k.done()));
  return stretches(deed) ? g : poised(g);
}

/** Rings in her ears; from the third on, also what is machine in her face. */
function ears(k: Kit, c: Cyborg, on: (m?: THREE.Matrix4) => THREE.Matrix4) {
  const accent: Stuff = { colour: c.accent, metal: 0, rough: 0.3, wood: SOFT };
  for (const s of [1, -1]) {
    if (c.robot < 3)
      k.add(
        new THREE.TorusGeometry(0.014, 0.0024, k.fine ? 8 : 4, k.fine ? 22 : 11).rotateY(0.5),
        STUFF.gold,
        on(place(s * 0.079, 1.594, -0.004)),
      );
    if (c.robot !== 4) continue;
    // A disc over each ear, with an aerial on one side.
    k.add(
      tube(0.029, 0.026, 0.016, k.fine ? 24 : 12).rotateZ((-s * Math.PI) / 2),
      { ...accent, colour: c.main },
      on(place(s * 0.082, 1.64, -0.012)),
    );
    k.add(
      tube(0.017, 0.017, 0.022, k.fine ? 20 : 10).rotateZ(Math.PI / 2),
      accent,
      on(place(s * 0.082, 1.64, -0.012)),
    );
    if (s > 0) k.add(tube(0.002, 0.0035, 0.09, 8), c.metal, on(place(s * 0.09, 1.7, -0.026)));
  }
  if (c.robot < 3) return;
  // A neck of dark rings, up to under the chin.
  for (let i = 0; i < 5; i++)
    k.add(
      new THREE.TorusGeometry(0.0375, 0.0052, k.fine ? 8 : 4, k.fine ? 24 : 12).rotateX(
        Math.PI / 2 + 0.1,
      ),
      i % 2 ? c.metal : DARK,
      on(place(0, 1.49 + i * 0.012, -0.027)),
    );
}
