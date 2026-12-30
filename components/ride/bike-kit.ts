/**
 * What the hover bikes share (docs/specs/drive-bike.md): their jets and flames, springs, straps and
 * bags, and how the rider sits on any of them. Each bike in ./bikes says what it is made of and
 * where you sit; `finish` puts it together.
 *
 * A bike looks along +z, +x is its left, it stands round x 0, and y 0 is its lowest point.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import type { Dressed } from '@/components/mothership/cowboy';
import { ARM, reach } from '@/components/mothership/lantern-suit';
import { join, mesh } from '@/components/pirates/paint';
import { bar, hang, pipe, ring, type Site, shop, turned } from '@/components/robots/kit';
import {
  BIKE_LIGHTS,
  type BikeCoat,
  type BikeCore,
  type BikeFork,
  type BikeLamp,
  type BikeNose,
  type BikePipes,
  type BikeProw,
  type BikeRear,
  type BikeTail,
  type BikeTank,
  OWN_COAT,
} from '@/lib/art/bikes';
import { hexOf } from '@/lib/art/robot-build';
import { cores } from './bikes/cores';
import { machinePaint } from './plating';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const { PI } = Math;

/** Everybody is 1.8 m tall before scaling, and this much bigger in the game (rebels.ts). */
export const TALL = 1.2;

/** Where the rider's hips are, and what the left hand and foot hold; the right ones are across x 0. */
export interface Fit {
  seat: THREE.Vector3;
  grip: THREE.Vector3;
  peg: THREE.Vector3;
  /** Added to how far the rider lies forward: under 0 leans back (radians). */
  back?: number;
  /** You ride it standing: up on the pegs, looking left and right. */
  stands?: boolean;
}

export interface BikePose {
  t: number;
  /** How hard the jets burn, 0 to 1, and the boost on top of that, 0 to 1. */
  burn: number;
  boost: number;
  /** Which way the bars are turned (-1 to 1, + to the left). */
  steer: number;
  /** How far the rider lies forward, and looks round (radians). */
  lean: number;
  /** How far the bike is over, and how far the rider hangs out beside it (radians, + to the left). */
  roll: number;
  bank: number;
  look: number;
}
export const PARKED: BikePose = {
  t: 0,
  burn: 0.15,
  boost: 0,
  steer: 0,
  lean: 0.24,
  roll: 0,
  bank: 0,
  look: 0,
};

export interface BikeView {
  group: THREE.Group;
  /** Where its lamp is, and the colour of its lights. */
  eye: THREE.Vector3;
  light: string;
  /** The mouths its fire leaves by. */
  jets: readonly Jet[];
  /** Hangs somebody on it, astride: hands on the bars, feet on the pegs. */
  seat(body: Dressed): void;
  update(p: BikePose): void;
  dispose(): void;
}

/** A jet's flame out of a round mouth, along -z: a soft body with a white heart. */
function flame(
  r: number,
  long: number,
  time: { value: number },
  power: { value: number },
  fine: boolean,
) {
  const g = new THREE.Group();
  // A thin one needs few cells, and so does any on a phone.
  const [round, rows] = r > 0.07 ? (fine ? [24, 20] : [14, 12]) : fine ? [14, 12] : [10, 8];
  for (const [wide, far, k] of [
    [r, long, 0.5],
    [r * 0.6, long * 0.55, 1.1],
  ]) {
    const geo = new THREE.CylinderGeometry(1, 1, 1, round, rows, true);
    geo.translate(0, 0.5, 0).rotateX(-PI / 2);
    const m = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms: { uT: time, uPower: power, uSize: { value: V(wide, far, k) } },
        transparent: true,
        depthWrite: false,
        // It covers a little of what is behind, so it shows over bright sand too.
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        toneMapped: false,
        vertexShader: `uniform vec3 uSize; uniform float uT; uniform float uPower; varying float vD; varying vec3 vN; varying vec3 vE;
          void main(){ vD = -position.z;
            float w = uSize.x * (1.0 - vD * vD) * (1.0 + 0.1 * sin(vD * 20.0 - uT * 46.0) * vD);
            vec4 p = modelViewMatrix * vec4(position.xy * w, -vD * uSize.y * uPower, 1.0);
            vN = normalize(normalMatrix * vec3(position.xy, 0.0)); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform vec3 uSize; uniform float uPower; varying float vD; varying vec3 vN; varying vec3 vE;
          void main(){ float f = 0.3 + 0.7 * pow(abs(dot(normalize(vN), normalize(vE))), 1.7);
            vec3 c = mix(vec3(1.0, 0.78, 0.48), vec3(1.0, 0.28, 0.05), smoothstep(0.0, 0.6, vD));
            float k = f * uSize.z * pow(max(0.0, 1.0 - vD), 1.4) * min(1.0, uPower * 1.6);
            gl_FragColor = vec4(c * k, min(0.7, k * 0.8)); }`,
      }),
    );
    m.frustumCulled = false;
    g.add(m);
  }
  return g;
}

export interface Colours {
  paint: string;
  second: string;
  mark: string;
  pad: string;
  dark?: string;
  steel?: string;
  trim?: string;
  light: string;
  /** The shape of its lamps. */
  lamp?: BikeLamp;
  /** The parts you swapped. */
  tank?: BikeTank;
  nose?: BikeNose;
  pipes?: BikePipes;
  fork?: BikeFork;
  prow?: BikeProw;
  rear?: BikeRear;
  core?: BikeCore;
  tail?: BikeTail;
  /** Hardly a chip in its paint. */
  clean?: boolean;
  /** Old chrome instead of paint. */
  chrome?: boolean;
}

/** A bike being built: `s.g` is what stands still on it. */
export interface Stuff {
  s: Site;
  g: THREE.Group;
  light: string;
  lamp: BikeLamp;
  tank: BikeTank;
  nose: BikeNose;
  pipes: BikePipes;
  fork: BikeFork;
  prow: BikeProw;
  rear: BikeRear;
  core: BikeCore;
  tail: BikeTail;
  paint: THREE.Material;
  second: THREE.Material;
  dark: THREE.Material;
  steel: THREE.Material;
  trim: THREE.Material;
  pad: THREE.Material;
  mark: THREE.Material;
}

/** Its own colours under the coat you gave it (lib/art/bikes.ts). */
export function dressed(
  own: Colours,
  { main, second, finish, lamp, light, tank, nose, pipes, fork, prow, rear, core, tail }: BikeCoat,
): Colours {
  return {
    ...own,
    paint: main ?? own.paint,
    second: second ?? own.second,
    lamp,
    tank,
    nose,
    pipes,
    fork,
    prow,
    rear,
    core,
    tail,
    light: hexOf(BIKE_LIGHTS, light),
    ...(finish !== 'own' && { clean: finish !== 'worn', chrome: finish === 'chrome' }),
  };
}

export function stuff(
  env: THREE.Texture | null,
  fine: boolean,
  own: Colours,
  coat: BikeCoat = OWN_COAT,
): Stuff {
  const c = dressed(own, coat);
  const p = shop(env, fine);
  const g = new THREE.Group();
  const [dark, steel, trim] = [c.dark ?? '#241d19', c.steel ?? '#a3978a', c.trim ?? '#b98a4a'];
  const t = {
    plate: c.paint,
    second: c.second,
    dark,
    trim,
    pad: c.pad,
    light: c.light,
    painted: !c.clean,
  };
  return {
    s: { p, t, g },
    g,
    light: c.light,
    lamp: c.lamp ?? 'ring',
    tank: c.tank ?? 'own',
    nose: c.nose ?? 'own',
    pipes: c.pipes ?? 'own',
    fork: c.fork ?? 'own',
    prow: c.prow ?? 'own',
    rear: c.rear ?? 'own',
    core: c.core ?? OWN_COAT.core,
    tail: c.tail ?? 'own',
    paint: c.chrome
      ? machinePaint(c.paint, env, c.clean, 0.3, 0.92)
      : machinePaint(c.paint, env, c.clean),
    second: machinePaint(c.second, env, c.clean, 0.5),
    dark: p.worn(dark, false, 0.46),
    steel: p.worn(steel, false, 0.3),
    trim: p.worn(trim),
    pad: p.pad(c.pad),
    mark: machinePaint(c.mark, env, c.clean, 0.5),
  };
}

/** A turning wheel of blades in a jet's mouth, looking along +z. */
export function fan(m: Stuff, r: number): THREE.Group {
  const g = new THREE.Group();
  const n = m.s.p.n(18);
  for (let i = 0; i < n; i++) {
    const blade = new THREE.BoxGeometry(r * 0.24, r * 0.74, 0.008);
    blade
      .rotateY(0.7)
      .translate(0, r * 0.6, 0)
      .rotateZ((i / n) * PI * 2);
    mesh(blade, m.steel, g);
  }
  turned(
    m.s,
    g,
    [
      [r * 0.3, -0.02],
      [r * 0.28, 0.03],
      [r * 0.16, 0.09],
      [0, 0.11],
    ],
    m.trim,
    28,
  );
  const joined = join(g);
  joined.userData.moving = true;
  return joined;
}

/** The mouth a jet burns out of, its lip at z 0 and open toward -z. */
export function nozzle(m: Stuff, on: THREE.Object3D, r: number) {
  const { s } = m;
  const g = hang(on, V(0, 0, 0));
  g.rotation.y = PI;
  turned(
    s,
    g,
    [
      [r * 0.8, -0.34],
      [r * 1.02, -0.3],
      [r * 1.1, -0.12],
      [r, 0],
      [r * 0.9, 0],
    ],
    m.dark,
  );
  turned(
    s,
    g,
    [
      [r * 0.9, 0],
      [r * 0.82, -0.12],
      [r * 0.5, -0.26],
      [0, -0.27],
    ],
    m.dark,
  );
  ring(s, g, r * 1.0, 0.012, 0, m.trim);
  ring(s, g, r * 1.12, 0.009, -0.13, m.trim);
  // Petals round the lip.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * PI * 2;
    const petal = new THREE.BoxGeometry(r * 0.4, 0.014, 0.14);
    petal.translate(0, r * 1.07, -0.075).rotateZ(a);
    mesh(petal, m.steel, g);
  }
}

/** A coil spring round a rod, from a to b. */
export function spring(m: Stuff, g: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const long = a.distanceTo(b);
  const at = hang(g, a, b.clone().sub(a));
  const turns = Math.max(4, Math.round(long / (r * 0.62)));
  const n = turns * 8;
  const line = Array.from({ length: n + 1 }, (_, i) => {
    const w = (i / n) * turns * PI * 2;
    return V(Math.cos(w) * r, Math.sin(w) * r, long * (0.1 + 0.8 * (i / n)));
  });
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(line),
      n * (m.s.p.fine ? 2 : 1),
      r * 0.17,
      m.s.p.n(8),
    ),
    m.steel,
    at,
  );
  bar(m.s, at, r * 0.48, 0, long, m.trim, 16);
  for (const z of [long * 0.06, long * 0.9]) bar(m.s, at, r * 1.2, z, z + long * 0.05, m.dark, 20);
}

/** An engine's cylinder with its cooling fins, standing at `at` along `way`. */
export function cylinder(
  m: Stuff,
  g: THREE.Object3D,
  at: THREE.Vector3,
  way: THREE.Vector3,
  r: number,
  long: number,
) {
  const o = hang(g, at, way);
  const fins = m.s.p.fine ? 9 : 5;
  const line: [number, number][] = [[r * 0.7, 0]];
  for (let i = 0; i < fins; i++) {
    const z = long * (0.08 + (0.7 * i) / fins);
    const d = (long * 0.7) / fins;
    line.push([r * 0.74, z], [r, z + d * 0.2], [r, z + d * 0.55], [r * 0.74, z + d * 0.75]);
  }
  turned(m.s, o, line, m.steel, 32);
  turned(
    m.s,
    o,
    [
      [r * 0.74, long * 0.76],
      [r * 1.04, long * 0.78],
      [r * 1.04, long * 0.9],
      [r * 0.8, long],
      [0, long * 1.02],
    ],
    m.dark,
    32,
  );
  ring(m.s, o, r * 1.05, r * 0.05, long * 0.84, m.trim);
}

/** Something soft rolled up and strapped, lying across the bike. `ends`: the paint of its spiral. */
export function roll(
  m: Stuff,
  g: THREE.Object3D,
  at: THREE.Vector3,
  r: number,
  long: number,
  cloth: THREE.Material,
  bands: THREE.Material[] = [],
) {
  const o = hang(g, at, V(1, 0, 0));
  const h = long / 2;
  turned(
    m.s,
    o,
    [
      [0, -h + 0.01],
      [r * 0.5, -h],
      [r * 0.86, -h + 0.008],
      [r, -h + 0.035],
      [r * 1.03, 0],
      [r, h - 0.035],
      [r * 0.86, h - 0.008],
      [r * 0.5, h],
      [0, h - 0.01],
    ],
    cloth,
    28,
  );
  // The turns of the cloth, seen at its ends.
  for (const e of [-1, 1])
    for (const k of [0.28, 0.52, 0.76]) ring(m.s, o, r * k, r * 0.05, e * (h + 0.001), m.pad);
  bands.forEach((mat, i) => {
    const z = (((i + 0.5) / bands.length) * 2 - 1) * h * 0.86;
    turned(
      m.s,
      o,
      [
        [r * 1.0, z - 0.022],
        [r * 1.045, z - 0.016],
        [r * 1.045, z + 0.016],
        [r * 1.0, z + 0.022],
      ],
      mat,
      28,
    );
  });
  for (const z of [-0.55, 0.55]) {
    ring(m.s, o, r * 1.06, 0.009, z * h - 0.012, m.pad);
    ring(m.s, o, r * 1.06, 0.009, z * h + 0.012, m.pad);
    const buckle = mesh(new THREE.BoxGeometry(0.03, 0.012, 0.05), m.trim, o);
    buckle.position.set(0, r * 1.08, z * h);
  }
}

/** A box with soft edges, `size` whole. */
export function block(
  g: THREE.Object3D,
  size: [number, number, number],
  at: THREE.Vector3,
  mat: THREE.Material,
  round = 0.012,
) {
  const [w, h, d] = size;
  const r = Math.min(round, w * 0.45, h * 0.45, d * 0.45);
  const [x, y] = [w / 2 - r, h / 2 - r];
  const shape = new THREE.Shape();
  shape.moveTo(-x, -y - 0);
  shape.lineTo(x, -y);
  shape.lineTo(x, y);
  shape.lineTo(-x, y);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, d - 2 * r),
    bevelSize: r,
    bevelThickness: r,
    bevelSegments: 2,
    steps: 1,
  });
  geo.translate(0, 0, -(d - 2 * r) / 2);
  const o = mesh(geo, mat, g);
  o.position.copy(at);
  return o;
}

/** A leather bag with a flap over its outside, two straps and their buckles. `side` is its outside. */
export function bag(
  m: Stuff,
  g: THREE.Object3D,
  at: THREE.Vector3,
  [w, h, d]: [number, number, number],
  side: number,
  mat: THREE.Material = m.pad,
) {
  const o = hang(g, at);
  block(o, [w, h, d], V(0, 0, 0), mat, 0.045);
  block(o, [w * 1.04, h * 0.5, d * 1.04], V(side * 0.012, h * 0.28, 0), mat, 0.04);
  for (const z of [-0.26, 0.26]) {
    block(o, [0.014, h * 0.98, 0.032], V(side * (w / 2 + 0.016), 0, z * d), m.dark, 0.005);
    block(o, [0.016, 0.045, 0.05], V(side * (w / 2 + 0.022), -h * 0.06, z * d), m.trim, 0.006);
  }
}

/** A round lamp looking along +z in a deep bowl, its glass at z 0; gives back the glass. */
export function lamp(m: Stuff, on: THREE.Object3D, at: THREE.Vector3, r: number, shell = m.trim) {
  const o = hang(on, at);
  turned(
    m.s,
    o,
    [
      [0, -r * 1.15],
      [r * 0.45, -r * 1.05],
      [r * 0.85, -r * 0.6],
      [r * 1.05, -r * 0.1],
      [r * 1.12, 0.012],
      [r * 1.02, 0.022],
      [r * 0.96, 0],
    ],
    shell,
    40,
  );
  ring(m.s, o, r * 1.04, r * 0.055, 0.014, m.steel);
  return { at, r };
}

/** The two bars of a handlebar, bent through `line` (its left half, from the middle out) to the grip. */
export function handlebar(m: Stuff, middle: THREE.Vector3, line: THREE.Vector3[], r = 0.016) {
  const g = new THREE.Group();
  for (const x of [-1, 1]) {
    const on = line.map((q) => V(x * q.x, q.y, q.z).sub(middle));
    pipe(m.s, g, on, r, m.steel);
    const [a, b] = [on[on.length - 2], on[on.length - 1]];
    const way = b.clone().sub(a).normalize();
    const from = b.clone().addScaledVector(way, -0.13);
    pipe(m.s, g, [from, b.clone().addScaledVector(way, 0.03)], r * 1.5, m.pad);
    ring(m.s, hang(g, from, way), r * 1.55, 0.007, 0, m.trim);
    // The lever before it.
    const ahead = V(0, -0.012, 0.055);
    pipe(
      m.s,
      g,
      [from.clone().addScaledVector(way, -0.03), from.clone().add(ahead), b.clone().add(ahead)],
      0.006,
      m.steel,
    );
  }
  return { g, middle };
}

export interface Pane {
  /** Half its width below, where its lower edge is, how high it stands, where its front is. */
  wide: number;
  low: number;
  high: number;
  front: number;
  /** How far its top lies back. */
  back: number;
  tint?: string;
}

/** The pane in front of the rider: glass, amber unless said, in a thin frame. */
export function pane(m: Stuff, o: Pane): THREE.Mesh {
  const at = (i: number, j: number) => {
    const a = (i - 0.5) * 2;
    const wide = o.wide * (1 - 0.4 * j * j);
    return V(
      Math.sin(a * 1.25) * wide,
      o.low + o.high * j - 0.055 * (1 - j) * a * a - 0.07 * j * a * a,
      o.front - o.back * j - o.wide * 0.9 * a * a * (1 - 0.35 * j),
    );
  };
  const [n, k] = [24, 10];
  const pts: THREE.Vector3[] = [];
  const index: number[] = [];
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      pts.push(at(i / n, j / k));
      if (j === k || i === n) continue;
      const a = j * (n + 1) + i;
      index.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
    }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  geo.setIndex(index);
  geo.computeVertexNormals();
  const glass = new THREE.Mesh(
    geo,
    new THREE.MeshPhysicalMaterial({
      color: o.tint ?? '#c9772e',
      roughness: 0.05,
      clearcoat: 1,
      envMap: m.s.p.env,
      envMapIntensity: 1.6,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  glass.renderOrder = 3;
  const edge = Array.from({ length: 17 }, (_, i) => at(i / 16, 1));
  const sides = [0, 1].map((x) => Array.from({ length: 7 }, (_, j) => at(x, j / 6)));
  pipe(m.s, m.g, edge, 0.009, m.trim);
  for (const line of sides) pipe(m.s, m.g, line, 0.009, m.trim);
  return glass;
}

export interface Jet {
  at: THREE.Vector3;
  r: number;
  long?: number;
  way?: THREE.Vector3;
  /** A reactor's mouth at the back, this wide: it glows as you chose. */
  core?: number;
}

/** What a bike is made of besides `m.g`, which stands still. */
export interface Made {
  fit: Fit;
  /** What the hands turn, drawn round its own middle, which stands at `middle`. */
  wheel: { g: THREE.Group; middle: THREE.Vector3 };
  /** What spins round its own z while the jets run. */
  fans?: THREE.Object3D[];
  /** Glass, drawn after the rest. */
  glass?: THREE.Object3D[];
  /** The mouths of its jets: where, how wide, and which way they blow (along -z unless said). */
  jets: Jet[];
  /** Its lamps in front, looking along +z. */
  lamps: { at: THREE.Vector3; r: number; onWheel?: boolean }[];
  /** The red strips behind: where, and how wide. */
  tails: { at: THREE.Vector3; wide: number }[];
  /** The rings of light it floats on: where, and how wide. */
  pads: { at: THREE.Vector3; r: number }[];
}

/** The red of every tail light. */
export const RED = '#ff3a20';

/** What shines in a lamp's mouth, looking along +z: neon tubes before dark glass, as in the towns. */
function lens(m: Stuff, o: THREE.Object3D, r: number) {
  const { p } = m.s;
  const neon = p.glow(m.light, 1.15);
  const shine = glowSprite(m.light, r * 7, 0.5);
  shine.position.z = r * 0.7;
  o.add(shine);
  // Too small for a shape, or the plain bulb: a round light.
  if (r < 0.04 || m.lamp === 'bulb') {
    const bulb = mesh(new THREE.SphereGeometry(r, 24, 8, 0, PI * 2, 0, PI / 2), neon, o);
    bulb.rotation.x = PI / 2;
    bulb.scale.y = 0.35;
    return;
  }
  const glass = mesh(new THREE.CircleGeometry(r * 0.97, 24), p.worn('#120c09', false, 0.12), o);
  glass.position.z = 0.002;
  const tube = (line: THREE.Vector3[], closed = false, thick = 0.075) =>
    pipe(m.s, o as THREE.Group, line, r * thick, neon, closed);
  const z = r * 0.12;
  if (m.lamp === 'ring') {
    mesh(new THREE.TorusGeometry(r * 0.72, r * 0.09, 6, 32), neon, o).position.z = z;
    mesh(new THREE.CircleGeometry(r * 0.16, 20), neon, o).position.z = z;
  } else if (m.lamp === 'slit') {
    tube([V(-r * 0.88, 0, z), V(r * 0.88, 0, z)], false, 0.12);
  } else if (m.lamp === 'bars') {
    for (const [y, w] of [
      [0.42, 0.62],
      [0, 0.8],
      [-0.42, 0.62],
    ])
      tube([V(-r * w, r * y, z), V(r * w, r * y, z)]);
  } else {
    const corner = (i: number) => {
      const a = (i / 3) * PI * 2;
      return V(Math.sin(a) * r * 0.78, Math.cos(a) * r * 0.78 - r * 0.08, z);
    };
    for (let i = 0; i < 3; i++) tube([corner(i), corner(i + 1)]);
  }
}

/** Puts a bike together, lights its lamps, and seats whoever rides it. */
export function finish(m: Stuff, made: Made): BikeView {
  const { p } = m.s;
  const { fit } = made;
  const group = new THREE.Group();
  const wheel = join(made.wheel.g);
  wheel.position.copy(made.wheel.middle);
  const fans = made.fans ?? [];
  group.add(join(m.g), ...fans.filter((f) => !f.parent), ...(made.glass ?? []), wheel);

  for (const { at, r, onWheel } of made.lamps) {
    const on = onWheel ? wheel : group;
    const o = hang(on, onWheel ? at.clone().sub(wheel.position) : at);
    lens(m, o, r);
  }
  // A bar of red neon across the tail.
  for (const { at, wide } of made.tails) {
    const long = Math.max(0.12, wide * 1.7);
    const bar = mesh(new THREE.CapsuleGeometry(0.013, long, 2, 7), p.glow(RED, 2.4), group);
    bar.rotation.z = PI / 2;
    bar.position.copy(at).add(V(0, 0, -0.012));
    const shine = glowSprite(RED, 0.5, 0.45);
    shine.position.copy(at).add(V(0, 0, -0.05));
    group.add(shine);
  }
  const under = made.pads.map(({ at, r }) => {
    const pad = mesh(new THREE.TorusGeometry(r, r * 0.14, 8, 30), p.glow(m.light, 1.5), group);
    pad.rotation.x = PI / 2;
    pad.position.copy(at);
    return pad;
  });

  const time = { value: 0 };
  const power = { value: 0 };
  const glow = cores(
    m.core,
    made.jets.flatMap(({ at, core }) => (core ? [{ at, r: core }] : [])),
    m.light,
    time,
    p.fine,
  );
  if (glow) group.add(glow);
  const burns = made.jets.map(({ at, r, long, way, core }) => {
    // Before a lit mouth the flame is a slimmer one, so that you see in.
    const open = glow && core;
    const f = flame(open ? r * 0.6 : r, long ?? 1.5, time, power, p.fine);
    f.position.copy(at);
    if (way) f.quaternion.setFromUnitVectors(V(0, 0, -1), way.clone().normalize());
    if (!open) {
      const heat = mesh(new THREE.CircleGeometry(r * 0.75, 24), p.glow('#ff7a2c', 1.2), f);
      heat.rotation.y = PI;
      heat.position.z = 0.2;
    }
    const haze = glowSprite('#ff7a2a', r * 6, open ? 0.25 : 0.5);
    haze.position.z = -0.06;
    f.add(haze);
    group.add(f);
    return haze;
  });

  let rider: Dressed | null = null;
  let last = 0;
  return {
    group,
    eye: made.lamps[0]?.at ?? V(0, 0.8, 1),
    light: m.light,
    jets: made.jets,
    seat(body) {
      rider = body;
      body.root.scale.multiplyScalar(TALL);
      group.add(body.root);
    },
    update(q) {
      const dt = Math.min(0.1, Math.max(0, q.t - last));
      last = q.t;
      const heat = q.burn + 0.9 * q.boost;
      for (const f of fans) f.rotation.z += dt * (6 + 40 * heat);
      time.value = q.t;
      power.value = (0.12 + 0.75 * heat) * (1 + 0.06 * Math.sin(q.t * 37));
      for (const h of burns) (h.material as THREE.SpriteMaterial).opacity = 0.18 + 0.42 * heat;
      for (const [i, pad] of under.entries())
        pad.scale.setScalar(1 + 0.05 * Math.sin(q.t * 9 + i * 1.7));
      wheel.rotation.y = q.steer * 0.28;
      if (rider) ride(rider, group, wheel, fit, q);
    },
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
      });
    },
  };
}

const FRONT = V(0, 0, 1);

/** How somebody sits on something with bars: where in its own space, and how the body goes. */
export interface Seated {
  seat: THREE.Vector3;
  /** What the hands and the feet hold, left first. */
  hands: [THREE.Vector3, THREE.Vector3];
  feet: [THREE.Vector3, THREE.Vector3];
  t: number;
  /** How far down over the bars (radians), and how far out beside it. */
  low: number;
  out: number;
  /** Where the head looks, and how far the mount is over. */
  look: number;
  roll: number;
  /** Looking out to both sides, -1 to 1. */
  watch?: number;
}

/** Sits him in it: hips in the pan, feet on the pegs, both fists on the bars. */
function ride(
  d: Dressed,
  bike: THREE.Group,
  wheel: THREE.Group,
  { seat, grip, peg, back = 0, stands }: Fit,
  q: BikePose,
) {
  // Standing, his knees take the bumps, and he keeps a look-out to both sides.
  const give = stands ? 0.02 * Math.sin(q.t * 2.3) - 0.07 * q.boost : 0;
  const watch = stands
    ? 0.6 * Math.tanh(2.2 * Math.sin(q.t * 0.7)) * (1 - Math.min(1, 2.4 * Math.abs(q.bank)))
    : 0;
  wheel.updateMatrix();
  const both = (at: (s: number) => THREE.Vector3) =>
    [at(1), at(-1)] as [THREE.Vector3, THREE.Vector3];
  sitOn(d, bike, {
    seat: V(seat.x, seat.y + give, seat.z),
    hands: both((s) =>
      V(s * grip.x, grip.y - wheel.position.y, grip.z - wheel.position.z).applyMatrix4(
        wheel.matrix,
      ),
    ),
    feet: both((s) => V(s * peg.x, peg.y, peg.z)),
    t: q.t,
    low: 0.3 + 0.8 * q.lean + back,
    out: q.bank,
    look: q.look,
    roll: q.roll,
    watch,
  });
}

export function sitOn(d: Dressed, bike: THREE.Object3D, q: Seated) {
  const { seat, low, out, watch = 0 } = q;
  // Down over the bars, further the faster he goes: his hips tip first, his back goes on from there,
  // and his head comes up again, out in front, to see the road.
  const tip = 0.36 * low;
  const lean = low - tip;
  const size = d.root.scale.y;
  const legs = d.long ?? [0.46, 0.46];
  d.root.position.set(0, 0, 0);
  // He slides over on the saddle, his chest goes on past it, and his eyes stay level.
  d.hips.position.set((seat.x + 0.13 * out) / size, seat.y / size, seat.z / size);
  d.hips.rotation.set(tip, 0.2 * out, -0.35 * out, 'YXZ');
  const breath = 0.012 * Math.sin(q.t * 1.7);
  d.chest.rotation.set(
    lean + breath + 0.12 * Math.abs(out),
    0.3 * out + 0.25 * watch,
    -0.75 * out,
    'YXZ',
  );
  d.head.rotation.set(-low * 0.72, q.look + 0.75 * watch, 0.65 * out + 0.45 * q.roll, 'YXZ');
  d.sway(q.t, 0);
  bike.updateMatrixWorld(true);
  const into = (o: THREE.Object3D, p: THREE.Vector3) =>
    o.worldToLocal(bike.localToWorld(p.clone()));
  d.legs.forEach((leg, i) => {
    const s = i ? -1 : 1;
    reach(
      leg,
      legs as [number, number],
      into(d.hips, q.feet[i]),
      // The knee inside the curve comes out.
      V(s * (0.22 + 1.6 * Math.max(0, s * out)), 1, 0.2),
      V(0, 0.5, 1),
    );
    leg.tip.rotation.set(-0.35, 0, 0);
  });
  d.arms.forEach((arm, i) => {
    const s = i ? -1 : 1;
    const hold = into(d.chest, q.hands[i]);
    // The fist goes on along the forearm, so the wrist settles behind it in a few steps.
    const wrist = arm.group.position.clone().sub(hold).normalize();
    for (let k = 0; k < 4; k++) {
      reach(arm, ARM, hold.clone().addScaledVector(wrist, 0.075), V(s, -0.72, -0.3), FRONT);
      wrist.set(0, 1, 0).applyQuaternion(arm.low.quaternion).applyQuaternion(arm.group.quaternion);
    }
  });
  d.drape?.();
}
