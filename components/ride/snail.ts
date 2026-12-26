/**
 * The space snail as meshes (docs/specs/drive-snail.md); lib/art/snail.ts holds its plan and how it
 * moves. A soft grumpy body with huge eyes (snail-eyes.ts), a coiled shell of copper plates, and a saddle that hangs
 * on the shell's own axle, so the rider stays the right way up while the shell spins.
 *
 * Kept light: every snail shares the same geometry, and the body bends in its shader.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { skin as net } from '@/components/mound/nets';
import { GATE_NEON } from '@/components/space/amber';
import { COPPER } from '@/components/space/copper';
import { inAir } from '@/components/space/mars-air';
import type { V3 } from '@/lib/art/lizard';
import {
  COIL,
  DOOR,
  EYES,
  type Flex,
  flexed,
  HUB,
  MOUTH,
  type Snail,
  STATIONS,
  smooth,
  stanceOf,
} from '@/lib/art/snail';
import { DARK, forge, horn, lathe, loft, moved, type Piece, RIM, TAU, V } from './forge';
import { warmLight } from './skin';
import { buildEyes, type SnailLook, tube } from './snail-eyes';
import {
  bodyShade,
  bodySkin,
  cometFire,
  FROWN,
  flexUniforms,
  shellSkin,
  trailSkin,
} from './snail-skin';

type Bead = [x: number, y: number, z: number, r: number];

/* ── The shell ─────────────────────────────────────────────── */

const TURNS = 2.7 * TAU;
/** Plates in one turn. */
const PLATES = 15;

/** The coil `t` radians in from its mouth: how far out, half how high and half how wide it is, and
 * which way that is from the shell's middle. */
function coil(t: number) {
  const e = Math.exp((-Math.log(COIL.grow) / TAU) * t);
  return {
    c: COIL.r * e,
    a: COIL.a * e,
    w: 0.96 + 0.36 * (1 - Math.exp(-t / 5)),
    down: Math.cos(MOUTH - t),
    ahead: Math.sin(MOUTH - t),
  };
}
const bow = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k;

/** A coiled tube of lapping plates. */
function coilGeometry(steps: number, round: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TURNS;
    const q = coil(t);
    const plate = (t * PLATES) / TAU;
    // Each plate stands proud at its lip and slopes under the next.
    const lap = 1 + 0.045 * (1 - (plate % 1)) ** 1.5 + 0.05 * Math.exp(-t * 9);
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * TAU;
      const r = q.c + q.a * lap * bow(Math.cos(a), 0.92);
      pos.push(q.w * (0.98 + 0.02 * lap) * bow(Math.sin(a), 0.86), -r * q.down, r * q.ahead);
      uv.push((j / round) * 10 + 0.5, plate);
    }
  }
  for (let i = 0; i < steps; i++)
    for (let j = 0; j < round; j++) {
      const a = i * (round + 1) + j;
      const b = a + round + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function shellGeometry(near: boolean): THREE.BufferGeometry {
  const mouth = coil(0);
  const lip = Array.from({ length: 40 }, (_, j) => {
    const a = (j / 40) * TAU;
    const r = mouth.c + mouth.a * 1.09 * bow(Math.cos(a), 0.92);
    return V(mouth.w * bow(Math.sin(a), 0.86), -r * mouth.down, r * mouth.ahead);
  });
  const pieces: Piece[] = [
    { geo: near ? coilGeometry(320, 32) : coilGeometry(90, 14), colour: '#c98752', plates: true },
    { geo: tube(lip, 0.075, near ? 90 : 36, near ? 8 : 5, true), colour: RIM },
  ];
  for (const x of [1, -1])
    pieces.push({
      geo: moved(
        lathe(
          [
            [0.001, 0.2],
            [0.14, 0.19],
            [0.24, 0.1],
            [0.27, 0],
            [0.27, -0.25],
          ],
          near ? 28 : 10,
        ),
        [x * 1.32, 0, 0],
        [0, 0, (-x * Math.PI) / 2],
      ),
      colour: RIM,
    });
  return forge(pieces, 2);
}

/** The thin light in the groove between one turn and the next, on both sides. */
function grooveGeometry(): THREE.BufferGeometry {
  return mergeGeometries(
    [1, -1].map((x) => {
      const line: THREE.Vector3[] = [];
      for (let t = 0.25; t < TURNS - TAU - 0.3; t += 0.15) {
        const q = coil(t);
        const r = q.c - q.a * 0.86;
        line.push(V(x * q.w * 0.86, -r * q.down, r * q.ahead));
      }
      return tube(line, 0.05, 160, 6);
    }),
  );
}

/* ── The soft body ─────────────────────────────────────────── */

const FOOT: Bead[] = [
  [0, 0.1, -4.1, 0.05],
  [0, 0.26, -2.9, 0.22],
  [0, 0.42, -1.2, 0.44],
  [0, 0.46, 0.6, 0.56],
  [0, 0.44, 1.9, 0.52],
  [0, 0.3, 2.75, 0.3],
];
const NECK: Bead[] = [
  [0, DOOR[1], DOOR[2] - 0.4, 0.55],
  [0, DOOR[1] - 0.12, 0.9, 0.64],
  [0, 1.35, 1.7, 0.66],
  [0, 1.95, 2.45, 0.58],
  [0, 2.6, 2.95, 0.64],
  [0, 2.95, 3.12, 0.72],
];
const STALK: Bead[] = [
  [0.27, 3.2, 3.1, 0.26],
  [0.46, 3.85, 3.2, 0.17],
  [0.62, 4.55, 3.4, 0.17],
];
const FEELER: Bead[] = [
  [0.6, 2.3, 3.4, 0.11],
  [0.78, 1.98, 3.72, 0.075],
  [0.84, 1.84, 3.98, 0.09],
];

/** How far a point is from a string of beads that taper into each other. */
function string(b: Bead[], x: number, y: number, z: number) {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < b.length - 1; i++) {
    const [p, q] = [b[i], b[i + 1]];
    const [dx, dy, dz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const along = (x - p[0]) * dx + (y - p[1]) * dy + (z - p[2]) * dz;
    const u = Math.min(1, Math.max(0, along / (dx * dx + dy * dy + dz * dz)));
    const d = Math.hypot(x - p[0] - dx * u, y - p[1] - dy * u, z - p[2] - dz * u);
    best = Math.min(best, d - p[3] - (q[3] - p[3]) * u);
  }
  return best;
}
/** Two shapes run together, `k` wide. */
const join = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** The body at rest, as a distance: under 0 is inside. Both sides are alike. */
export function bodyShape(side: number, y: number, z: number): number {
  const x = Math.abs(side);
  // The foot is broad, with a thin frilled hem.
  let d = string(FOOT, x / 1.45, y, z);
  if (z < 3.1 && z > -4.2) {
    const w = 1.12 * smooth(-4.3, -1, z) * (1 - smooth(1.9, 3.15, z) ** 2) + 0.02;
    const wave = 0.06 * Math.sin(z * 4.4 + Math.sign(side) * 0.8) * smooth(0.5, 1, x / w);
    d = join(d, Math.hypot(Math.max(0, x - w + 0.1), y - 0.1 - wave) - 0.085, 0.28);
  }
  d = Math.max(d, -y);
  d = join(d, string(NECK, x, y, z), 0.5);
  // Heavy cheeks, and a lip pushed out under the mouth.
  d = join(d, Math.hypot(x - 0.36, y - 2.5, z - 3.2) - 0.46, 0.25);
  d = join(d, Math.hypot(x * 0.8, y - 2.3, z - 3.42) - 0.34, 0.2);
  if (y > 2.9) d = join(d, string(STALK, x, y, z), 0.3);
  if (z > 3.2 && y < 2.8) d = join(d, string(FEELER, x, y, z), 0.12);
  if (z > 3 && y > 1.9 && y < 3 && x < FROWN.half + 0.08) {
    const off = (y - FROWN.y + FROWN.drop * x * x) / Math.sqrt(1 + (2 * FROWN.drop * x) ** 2);
    d += 0.15 * Math.exp(-((off / 0.08) ** 2)) - 0.05 * Math.exp(-(((off + 0.17) / 0.09) ** 2));
  }
  return d;
}

const bodyGeometry = (cell: number) => {
  const geo = net(bodyShape, [-1.6, -0.1, -4.3], [1.6, 5, 4.3], cell);
  geo.computeVertexNormals();
  return geo;
};

/* ── The saddle and its arms ───────────────────────────────── */

/** The grip you hold with one hand, in the seat's own space. */
const GRIP = V(0.22, 0.68, 0.66);

function saddleGeometry(): THREE.BufferGeometry {
  const under = loft(
    [
      [-0.82, 0.3, 0.2, -0.3],
      [-0.66, 0.62, 0.16, -0.4],
      [0, 0.66, -0.02, -0.36],
      [0.62, 0.56, 0.04, -0.36],
      [0.82, 0.22, 0, -0.26],
    ],
    2.6,
  );
  const seat = loft(
    [
      [-0.66, 0.3, 0.62, -0.1],
      [-0.5, 0.44, 0.42, -0.12],
      [-0.2, 0.42, 0.15, -0.14],
      [0.2, 0.36, 0.11, -0.14],
      [0.5, 0.3, 0.2, -0.12],
      [0.62, 0.14, 0.18, -0.05],
    ],
    2.8,
  );
  const post: V3[] = [
    [0, -0.05, 0.62],
    [0, 0.3, 0.72],
    [0, 0.62, 0.66],
  ];
  const pieces: Piece[] = [
    { geo: under, colour: COPPER.sand, plates: true },
    { geo: seat, colour: '#4a2c1c' },
    { geo: horn(post, 0.1, 0.06), colour: COPPER.burnt },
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
  return forge(pieces, 8);
}

/** The sleeves on the axle that the saddle's rods slide out of. */
function sleeveGeometry(): THREE.BufferGeometry {
  return forge(
    [1, -1].flatMap((x): Piece[] => [
      {
        geo: moved(
          new THREE.TorusGeometry(0.2, 0.075, 10, 26),
          [x * 1.6, 0, 0],
          [0, Math.PI / 2, 0],
        ),
        colour: RIM,
      },
      {
        geo: horn(
          [
            [x * 1.6, 0.16, 0],
            [x * 1.62, 0.7, 0],
            [x * 1.5, 1.2, 0],
          ],
          0.13,
          0.12,
        ),
        colour: COPPER.copper,
      },
      {
        geo: moved(
          new THREE.TorusGeometry(0.13, 0.03, 8, 22),
          [x * 1.5, 1.2, 0],
          [Math.PI / 2, 0, 0],
        ),
        colour: RIM,
      },
    ]),
    5,
  );
}

/* ── The whole ride ────────────────────────────────────────── */

const shapes = () => ({
  body: { near: bodyGeometry(0.08), far: bodyGeometry(0.17) },
  shell: { near: shellGeometry(true), far: shellGeometry(false) },
  groove: grooveGeometry(),
  dark: new THREE.SphereGeometry(1, 20, 12),
  saddle: saddleGeometry(),
  sleeves: sleeveGeometry(),
  rod: new THREE.CylinderGeometry(0.07, 0.07, 1, 12),
});
/** One set of shapes for every snail, made for the first and freed with the last. */
let shared: { all: ReturnType<typeof shapes>; users: number } | null = null;

export interface SnailView {
  /** Placed and turned by update(). */
  group: THREE.Group;
  /** Put the rider in here, hips at 0,0,0. It never turns with the shell. */
  seat: THREE.Group;
  /** Where the holding hand goes, in the seat's own space. */
  grip: THREE.Vector3;
  /** Its eyes and what it wears on them. */
  eyes: THREE.Group;
  /** Poses it at a time (s) over the sand; `far` draws a coarse one, for when it is a speck. */
  update(s: Snail, t: number, floor: (x: number, z: number) => number, far?: boolean): void;
  dispose(): void;
}

/** `look`: what it wears on its eyes; give each snail its own. */
export function buildSnail(
  env: THREE.Texture | null = null,
  look: SnailLook = 'aviators',
): SnailView {
  shared ??= { all: shapes(), users: 0 };
  shared.users++;
  const g = shared.all;
  const group = new THREE.Group();
  group.name = 'space-snail';
  const flex = flexUniforms();
  const heat = { value: 0 };
  const copper = shellSkin(env, heat);
  const soft = bodySkin(env, flex);
  const shade = bodyShade(flex);
  const neon = warmLight(GATE_NEON, 1.2);
  const hollow = inAir(new THREE.MeshBasicMaterial({ color: '#0a0504' }), { key: 'glow' });
  const chrome = inAir(
    new THREE.MeshStandardMaterial({
      color: '#cfc4b6',
      metalness: 1,
      roughness: 0.14,
      envMap: env,
      envMapIntensity: 1.8,
    }),
    { ownSand: true },
  );
  const part = (geo: THREE.BufferGeometry, mat: THREE.Material, into: THREE.Object3D) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = mat !== neon && mat !== hollow;
    into.add(m);
    return m;
  };

  const flesh = part(g.body.near, soft, group);
  flesh.name = 'flesh';
  flesh.frustumCulled = false;
  flesh.customDepthMaterial = shade;

  const shell = new THREE.Group();
  shell.name = 'shell';
  group.add(shell);
  const coat = part(g.shell.near, copper, shell);
  const groove = part(g.groove, neon, shell);
  // The dark behind its door.
  const dark = part(g.dark, hollow, shell);
  dark.scale.set(0.97, 0.66, 0.2);
  const deep = coil(0.42);
  dark.position.set(0, -deep.c * deep.down, deep.c * deep.ahead);
  dark.rotation.x = MOUTH - 0.42;

  const face = buildEyes(look, env);
  const eyes = face.group;
  group.add(eyes);

  const frame = new THREE.Group();
  group.add(frame);
  const sleeves = part(g.sleeves, copper, frame);
  const seat = new THREE.Group();
  part(g.saddle, copper, seat);
  frame.add(seat);
  const rods = [1, -1].map((x) => ({ x, rod: part(g.rod, chrome, frame) }));
  const fire = cometFire();
  fire.group.position.set(...HUB);
  group.add(fire.group);

  const [sit, at, top, bot, up] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 1, 0)];
  const pose: Flex = { t: 0, tuck: 0, look: 0, bend: 0, sand: [0, 0, 0, 0] };
  const door = V(DOOR[0], DOOR[1] + 0.06, DOOR[2] - 0.32);
  const axle = V(1, 0, 0);
  const lean = { pitch: 0, roll: 0 };
  let last = Number.NaN;

  const update: SnailView['update'] = (s, t, floor, far = false) => {
    const dt = Number.isNaN(last) ? 1e3 : Math.min(0.1, Math.max(0, t - last));
    last = t;
    const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    const sand = (x: number, z: number) =>
      floor(s.pos[0] + x * cos + z * sin, s.pos[1] - x * sin + z * cos);

    // It lies along the slope; in the air it levels out, and rolling it leans into its turns.
    const near = !(s.air || far);
    const pitch = near ? Math.atan2(sand(0, -2.6) - sand(0, 2.6), 5.2) : 0;
    const roll = near ? Math.atan2(sand(1.2, 0) - sand(-1.2, 0), 2.4) : 0;
    const tilt = { pitch: pitch * (1 - 0.6 * s.tuck), roll: roll - s.turn * 0.3 * s.tuck };
    const k = 1 - Math.exp(-10 * dt);
    lean.pitch += (tilt.pitch - lean.pitch) * k;
    lean.roll += (tilt.roll - lean.roll) * k;
    group.position.set(s.pos[0], s.y, s.pos[1]);
    group.rotation.set(lean.pitch, s.yaw, lean.roll, 'YXZ');

    pose.t = t % 600;
    pose.tuck = s.tuck;
    const idle = 0.35 * Math.sin(t * 0.45) * smooth(3, 0, Math.abs(s.speed));
    const want = Math.max(-2.4, Math.min(2.4, s.look + s.turn * 0.5 + idle));
    pose.look += (want - pose.look) * (1 - Math.exp(-4 * dt));
    pose.bend = Math.max(-0.07, Math.min(0.07, s.turn / Math.max(5, Math.abs(s.speed))));
    // What the slope leaves over: the foot lies on every hump by itself.
    const slope = -Math.tan(lean.pitch);
    pose.sand = STATIONS.map((z) =>
      near ? Math.max(-0.9, Math.min(0.9, sand(0, z) - s.y - slope * z)) : 0,
    );
    flex.uT.value = pose.t;
    flex.uTuck.value = pose.tuck;
    flex.uLook.value = pose.look;
    flex.uBend.value = pose.bend;
    flex.uSand.value.fromArray(pose.sand);

    const stance = stanceOf(s.tuck);
    const ride = stance.up + pose.sand[2] * (1 - s.tuck);
    shell.position.set(0, ride, HUB[2]);
    shell.rotation.x = s.spin;
    frame.position.copy(shell.position);
    fire.group.position.copy(shell.position);
    fire.set(t, s.heat);
    heat.value = s.heat;

    flesh.visible = s.tuck < 0.97;
    flesh.geometry = far ? g.body.far : g.body.near;
    coat.geometry = far ? g.shell.far : g.shell.near;
    groove.visible = !far;
    sleeves.visible = !far;
    face.coarse(far);

    // Its eyes slide in last, and the glasses close the door.
    const inn = smooth(0.55, 1, s.tuck);
    const drop = ride - HUB[1];
    at.set(...flexed(EYES, pose));
    eyes.position.copy(at).lerp(sit.copy(door).setY(door.y + drop), inn);
    eyes.rotation.set(-MOUTH * 0.8 * inn, pose.look * (1 - s.tuck), 0);
    eyes.scale.setScalar(1 - 0.34 * inn);
    if (s.tuck >= 1 && s.spin !== 0) {
      eyes.position.sub(shell.position).applyAxisAngle(axle, s.spin).add(shell.position);
      eyes.rotation.x += s.spin;
    }

    seat.position.y = stance.saddle;
    for (const { x, rod } of rods) {
      top.set(x * 0.6, stance.saddle - 0.2, 0);
      bot.set(x * 1.5, 1.05, 0);
      rod.position.addVectors(top, bot).multiplyScalar(0.5);
      rod.scale.y = top.distanceTo(bot);
      rod.quaternion.setFromUnitVectors(up, top.sub(bot).normalize());
    }
  };
  update(
    {
      pos: [0, 0],
      y: 0,
      vy: 0,
      yaw: 0,
      speed: 0,
      turn: 0,
      air: false,
      rise: 0,
      mode: 'crawl',
      boosting: false,
      since: 0,
      rest: 0,
      tuck: 0,
      spin: 0,
      heat: 0,
      look: 0,
      events: [],
    },
    0,
    () => 0,
  );
  last = Number.NaN;

  return {
    group,
    seat,
    grip: GRIP.clone(),
    eyes,
    update,
    dispose() {
      for (const m of [copper, soft, shade, neon, hollow, chrome]) m.dispose();
      fire.dispose();
      face.dispose();
      if (!shared || --shared.users > 0) return;
      const { body, shell: coats, ...rest } = shared.all;
      for (const geo of [body.near, body.far, coats.near, coats.far, ...Object.values(rest)])
        geo.dispose();
      shared = null;
    },
  };
}

/* ── The amber it leaves on the sand ───────────────────────── */

/** How many marks a trail keeps, how far apart (m), how long each lasts (s), and half its width. */
export const TRAIL = { marks: 90, step: 0.7, slime: 9, scorch: 3, half: 1 } as const;

export interface TrailView {
  mesh: THREE.Mesh;
  /** Lays and fades it; `t` is the same clock the snail's update gets. */
  update(s: Snail, t: number, floor: (x: number, z: number) => number): void;
  dispose(): void;
}

/** One snail's trail: add the mesh to the scene itself, not to the snail. */
export function snailTrail(): TrailView {
  const n = TRAIL.marks;
  const geo = new THREE.BufferGeometry();
  const dynamic = (name: string, size: number) => {
    const a = new THREE.BufferAttribute(new Float32Array(n * 2 * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const pos = dynamic('position', 3);
  const uv = dynamic('uv', 2);
  const age = dynamic('aAge', 1);
  const hot = dynamic('aHot', 1);
  const index: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, trailSkin());
  mesh.name = 'snail-trail';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;

  /** Newest first; `gap`: nothing is drawn from this mark to the one before it. */
  let marks: {
    l: V3;
    r: V3;
    born: number;
    lasts: number;
    hot: number;
    along: number;
    gap: boolean;
  }[] = [];
  let along = 0;
  let lifted = true;
  return {
    mesh,
    update(s, t, floor) {
      const x = s.pos[0] + Math.sin(s.yaw) * (HUB[2] - 1);
      const z = s.pos[1] + Math.cos(s.yaw) * (HUB[2] - 1);
      const now = marks[0];
      const gone = now
        ? Math.hypot(x - (now.l[0] + now.r[0]) / 2, z - (now.l[2] + now.r[2]) / 2)
        : Number.POSITIVE_INFINITY;
      if (s.air) lifted = true;
      else if (gone > TRAIL.step) {
        const half = TRAIL.half * (1 - 0.35 * s.tuck);
        const edge = (k: number): V3 => {
          const [ex, ez] = [x + Math.cos(s.yaw) * half * k, z - Math.sin(s.yaw) * half * k];
          return [ex, floor(ex, ez) + 0.05, ez];
        };
        along += Math.min(gone, 3);
        const rolls = s.tuck > 0.5;
        marks.unshift({
          l: edge(1),
          r: edge(-1),
          born: t,
          lasts: rolls ? TRAIL.scorch : TRAIL.slime,
          hot: rolls ? 1 : 0,
          along,
          gap: lifted || gone > TRAIL.step * 6,
        });
        lifted = false;
        if (marks.length > n) marks.length = n;
      }
      marks = marks.filter((m) => t - m.born < m.lasts);
      marks.forEach((m, i) => {
        pos.setXYZ(i * 2, ...m.l);
        pos.setXYZ(i * 2 + 1, ...m.r);
        uv.setXY(i * 2, 1, m.along);
        uv.setXY(i * 2 + 1, -1, m.along);
        // The end of its room fades too, so the tail never snaps off.
        const a = Math.max((t - m.born) / m.lasts, i / (n - 1));
        for (const k of [0, 1]) {
          age.setX(i * 2 + k, m.gap || marks[i - 1]?.gap ? 1 : a);
          hot.setX(i * 2 + k, m.hot);
        }
      });
      for (const a of [pos, uv, age, hot]) a.needsUpdate = true;
      geo.setDrawRange(0, Math.max(0, marks.length - 1) * 6);
      mesh.visible = marks.length > 1;
    },
    dispose() {
      geo.dispose();
      (mesh.material as THREE.Material).dispose();
    },
  };
}
