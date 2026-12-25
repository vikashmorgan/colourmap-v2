/**
 * The super clock, drawn (docs/specs/drive-space.md, "Round 38: the super clocks"): seven rings from
 * lib/art/super-clock.ts round an ember, each made of what it counts. Gold for a breath, day and
 * night, twelve months, a life, a city, a forest, and the crust of a planet.
 *
 * It stands round 0 with a radius of about 1: scale the group. It carries its own light: a sun from
 * any side and the ember in the middle. The rings are plain spheres' slices, so their shadows, and
 * the shafts of light that fall between them, are worked out exactly in the shader.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { breath } from '@/lib/art/mars-breath';
import { rng } from '@/lib/art/space';
import { CLOCK_RINGS, type ClockRing, clockPose, meeting, ringFace } from '@/lib/art/super-clock';
import { AIR, AIR_GLSL } from './mars-air';

/** The ember's radius. */
const HEART = 0.1;
/** How many seconds later each ring outward feels a breath. */
const RING_LAG = 0.55;
/** Half the width of each ring, seen from the middle (radians). A clock is all hoops; a planet's
 * rings are broad belts, a ball cut open. */
const HALF = {
  clock: [0.085, 0.1, 0.095, 0.1, 0.12, 0.105, 0.11],
  planet: [0.12, 0.14, 0.15, 0.17, 0.21, 0.23, 0.29],
} as const;
export type ClockCut = keyof typeof HALF;

/** What a piece is made of: the ring's own face, gold trim, a tower, a tree, dark iron. */
const PART = { face: 0, gold: 1, tower: 2, tree: 3, iron: 4 } as const;

/** The marks on each ring's flat side. */
const COUNT: Record<ClockRing['id'], number> = {
  breath: 9,
  day: 24,
  year: 12,
  life: 28,
  city: 26,
  forest: 36,
  planet: 60,
};

/** How many flowers stand on a ring's flat side for each of its marks, so that they come out about
 * three half widths apart; and that distance, in half widths. */
const SIDES = CLOCK_RINGS.map(({ id, r, thick }) => {
  const half = thick * 0.66;
  const mark = (Math.PI * 2 * r) / COUNT[id] / half;
  const each = Math.max(1, Math.round(mark / 3));
  return { half, each, cell: mark / each };
});

/** The air in front of the clock: GLSL that changes gl_FragColor (screen colours) for a fragment
 * seen along `vec3 airDir`, and what it reads. */
export interface ClockAir {
  pars: string;
  apply: string;
  uniforms: Record<string, THREE.IUniform>;
}

export interface ClockOptions {
  cut?: ClockCut;
  /** Which way the sun stands, in the world. */
  sun?: THREE.Vector3;
  sunColour?: THREE.ColorRepresentation;
  sunPower?: number;
  /** The soft light that falls on its dark side (linear red, green, blue). */
  sky?: [number, number, number];
  /** Far away or on a phone: fewer pieces, and shorter steps through the light. */
  coarse?: boolean;
  /** How many of its towers and trees stand (1: all, for standing among them). */
  crowd?: number;
  air?: ClockAir;
}

export interface SuperClock {
  group: THREE.Group;
  /** Turns the rings to a time (s since 1970, `worldTime()`), as seen by this camera. */
  update(t: number, camera: THREE.Camera): void;
  /** Moves the sun (a way in the world) and dims it: `k` is how much of it is left (0..1). */
  sunlight(way: THREE.Vector3, k: number): void;
  dispose(): void;
}

/* ── The rings' shapes ─────────────────────────────────────── */

type V3 = [number, number, number];

/** A piece of a ball's shell: from angle to angle round z, from height to height off its waist. */
function shell(
  [a0, a1]: [number, number],
  [h0, h1]: [number, number],
  [inner, outer]: [number, number],
  half: number,
  part: number,
  { n = 24, m = 4, rough = null as null | ((p: V3) => number) } = {},
): THREE.BufferGeometry {
  const pos: number[] = [];
  const own: number[] = [];
  const index: number[] = [];
  const at = (a: number, h: number, r: number): V3 => [
    r * Math.cos(h) * Math.cos(a),
    r * Math.cos(h) * Math.sin(a),
    r * Math.sin(h),
  ];
  /** One side of the piece, as a sheet of its own so its edges stay sharp. */
  const sheet = (
    u: number,
    v: number,
    side: number,
    f: (i: number, j: number) => V3 & number[],
  ) => {
    const from = pos.length / 3;
    for (let i = 0; i <= u; i++)
      for (let j = 0; j <= v; j++) {
        const [a, h, r] = f(i / u, j / v);
        const p = at(a, h, r);
        const k = rough && side === 0 ? 1 - rough(p) : 1;
        pos.push(p[0] * k, p[1] * k, p[2] * k);
        own.push(a, h / half, side, part);
      }
    for (let i = 0; i < u; i++)
      for (let j = 0; j < v; j++) {
        const q = from + i * (v + 1) + j;
        index.push(q, q + v + 1, q + 1, q + 1, q + v + 1, q + v + 2);
      }
  };
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  sheet(n, m, 0, (i, j) => [mix(a0, a1, i), mix(h0, h1, j), outer]);
  sheet(n, m, 1, (i, j) => [mix(a1, a0, i), mix(h0, h1, j), inner]);
  sheet(n, 1, 2, (i, j) => [mix(a0, a1, i), h1, mix(outer, inner, j)]);
  sheet(n, 1, 2, (i, j) => [mix(a0, a1, i), h0, mix(inner, outer, j)]);
  if (a1 - a0 < Math.PI * 1.999) {
    sheet(1, m, 2, (i, j) => [a0, mix(h0, h1, j), mix(inner, outer, i)]);
    sheet(1, m, 2, (i, j) => [a1, mix(h0, h1, j), mix(outer, inner, i)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Gives a ready-made shape its part, and the place on its ring it stands at. */
function piece(g: THREE.BufferGeometry, part: number, a: number, h: number, side: number) {
  const n = g.attributes.position.count;
  const own = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) own.set([a, h, side, part], i * 4);
  g.setAttribute('aOwn', new THREE.BufferAttribute(own, 4));
  g.deleteAttribute('uv');
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

/** Stands a shape on a ring: its +y points out from the middle (or in), at angle `a`, height `h`. */
function stand(g: THREE.BufferGeometry, a: number, h: number, r: number, inward: boolean) {
  const out = new THREE.Vector3(Math.cos(h) * Math.cos(a), Math.cos(h) * Math.sin(a), Math.sin(h));
  const up = out.clone().multiplyScalar(inward ? -1 : 1);
  const along = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0);
  const m = new THREE.Matrix4().makeBasis(along, up, along.clone().cross(up));
  g.applyMatrix4(m.setPosition(out.multiplyScalar(r)));
  return g;
}

/** A gear: a disc with square teeth, its axle along y. */
function gear(r: number, thick: number, teeth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const a = ((i - 0.5) / (teeth * 4)) * Math.PI * 2;
    const k = i % 4 < 2 ? r : r * 0.82;
    if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    else s.moveTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  g.rotateX(Math.PI / 2);
  return g;
}

const hash = (x: number, y: number, z: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
};
function noise(x: number, y: number, z: number) {
  const c = [x, y, z].map(Math.floor);
  const f = [x - c[0], y - c[1], z - c[2]].map((v) => v * v * (3 - 2 * v));
  let s = 0;
  for (let k = 0; k < 8; k++) {
    const b = [k & 1, (k >> 1) & 1, k >> 2];
    s +=
      hash(c[0] + b[0], c[1] + b[1], c[2] + b[2]) *
      b.reduce((w, on, i) => w * (on ? f[i] : 1 - f[i]), 1);
  }
  return s;
}

/** Half of a gate's opening, as an angle. */
const gateHalf = (half: number) => Math.min(half * 0.5, 0.055);
const GATE = Math.PI / 2;

/** One whole ring as one shape: band, lips, gate, axles and gears, and what lives on it. */
function ringShape(i: number, half: number, coarse: boolean, crowd: number): THREE.BufferGeometry {
  const { id, r, thick, axle } = CLOCK_RINGS[i];
  const [inner, outer] = [r - thick / 2, r + thick / 2];
  const fine = coarse ? 0.4 : 1;
  const n = Math.round(420 * fine);
  const g = gateHalf(half);
  const open = Math.PI * 2 + GATE - g;
  const parts: THREE.BufferGeometry[] = [];
  const crust = id === 'planet';
  // The band, open at its gate; two rails carry on past the opening.
  const rough = crust
    ? (p: V3) => {
        const [x, y, z] = p;
        const ridge = Math.abs(noise(x * 9, y * 9, z * 9) - 0.5) * 2;
        return (
          0.006 +
          0.022 * (1 - ridge) * noise(x * 4, y * 4, z * 4) +
          0.007 * noise(x * 34, y * 34, z * 34)
        );
      }
    : null;
  const lip = half * 0.88;
  parts.push(
    shell([GATE + g, open], [-lip, lip], [inner, outer], half, PART.face, {
      n: crust && !coarse ? Math.round(1100 * Math.sqrt(crowd)) : n,
      m: crust ? (coarse ? 10 : Math.round(260 * half)) : Math.max(4, Math.round(40 * half)),
      rough,
    }),
  );
  for (const s of [-1, 1]) {
    const rail: [number, number] = s > 0 ? [g, lip] : [-lip, -g];
    parts.push(
      shell([GATE - g, GATE + g], rail, [inner, outer], half, PART.face, { n: 6, m: 2 }),
      // The lips stand a little proud on both sides.
      shell(
        [0, Math.PI * 2],
        s > 0 ? [lip, half] : [-half, -lip],
        [inner - thick * 0.16, outer + thick * (crust ? 0.02 : 0.16)],
        half,
        PART.gold,
        { n, m: 1 },
      ),
    );
  }
  // The gate: a short golden tube the light runs through.
  const w = g * r * 1.04;
  const tube = new THREE.LatheGeometry(
    [
      [w * 0.86, -thick * 0.85],
      [w * 1.22, -thick * 0.85],
      [w * 1.22, thick * 0.85],
      [w * 0.86, thick * 0.85],
      [w * 0.86, -thick * 0.85],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    coarse ? 16 : 40,
  ).toNonIndexed();
  tube.computeVertexNormals();
  parts.push(piece(stand(tube, GATE, 0, r, false), PART.gold, GATE, 0, 2));

  // Its axles, held in the ring outside it. A gear on each turns with it.
  if (i < CLOCK_RINGS.length - 1) {
    const next = CLOCK_RINGS[i + 1];
    const reach = next.r - next.thick / 2 - outer;
    const size = Math.min(0.03, reach * 0.42);
    for (const a of [axle, axle + Math.PI]) {
      const pin = new THREE.CylinderGeometry(size * 0.28, size * 0.28, reach, 14);
      pin.translate(0, reach / 2, 0);
      const boss = new THREE.CylinderGeometry(size * 0.7, size * 1.15, reach * 0.26, 28);
      boss.translate(0, reach * 0.13, 0);
      const cap = new THREE.CylinderGeometry(size * 0.95, size * 0.6, reach * 0.16, 28);
      cap.translate(0, reach * 0.92, 0);
      const wheel = gear(size * 1.35, reach * 0.12, 18);
      wheel.translate(0, reach * 0.56, 0);
      parts.push(
        piece(stand(pin, a, 0, outer, false), PART.iron, a, 0, 2),
        piece(stand(boss, a, 0, outer, false), PART.gold, a, 0, 2),
        piece(stand(cap, a, 0, outer, false), PART.iron, a, 0, 2),
        piece(stand(wheel, a, 0, outer, false), PART.gold, a, 0, 2),
      );
    }
  }
  // Teeth: 24 for the hours, 72 for the year.
  if (id === 'day' || id === 'year') {
    const teeth = id === 'day' ? 48 : 120;
    for (let k = 0; k < teeth; k++) {
      const a = ((k + 0.5) / teeth) * Math.PI * 2;
      for (const s of [-1, 1]) {
        const tooth = new THREE.BoxGeometry(
          ((r * Math.PI) / teeth) * 0.9,
          thick * 0.9,
          half * r * 0.16,
        );
        parts.push(piece(stand(tooth, a, s * half * 1.06, r, false), PART.gold, a, s, 2));
      }
    }
  }
  const dice = rng(77 + i);
  /** A place on the ring clear of its gate, its axles and the river down its middle. */
  const spot = (river: number): [number, number] | null => {
    const a = dice() * Math.PI * 2;
    const h = (dice() * 2 - 1) * lip * 0.93;
    if (Math.abs(h) < river || Math.abs(a - GATE) < g * 1.7) return null;
    if (Math.abs(Math.sin(a - axle)) < 0.05 && Math.abs(h) < 0.05) return null;
    return [a, h];
  };
  if (id === 'city') {
    // It stands inside the ring, feet to the outside, looking up at the ember like a sun.
    const want = coarse ? 420 : 3600 * crowd;
    for (let k = 0; k < want; k++) {
      const at = spot(0.016);
      if (!at) continue;
      const [a, h] = at;
      const centre = noise(Math.cos(a) * 3 + 9, Math.sin(a) * 3, 4);
      const tall = 0.004 + 0.044 * Math.max(0, centre - 0.3) ** 1.3 * 1.7 * dice() ** 1.6;
      const wide = 0.0035 + 0.0055 * dice();
      const box = new THREE.BoxGeometry(wide, tall, wide * (0.7 + 0.6 * dice()));
      box.translate(0, tall / 2, 0);
      parts.push(piece(stand(box, a, h, inner, true), PART.tower, a + dice(), h / half, 1));
      if (dice() < 0.05) {
        const dome = new THREE.SphereGeometry(wide * 0.9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
        dome.translate(0, tall, 0);
        parts.push(piece(stand(dome, a, h, inner, true), PART.gold, a, h / half, 2));
      }
    }
  }
  if (id === 'forest') {
    const want = coarse ? 700 : 11000 * crowd;
    for (let k = 0; k < want; k++) {
      const at = spot(0.01);
      if (!at) continue;
      const [a, h] = at;
      if (noise(Math.cos(a) * 9, Math.sin(a) * 9, h * 20) < 0.45) continue;
      const size = 0.0026 + 0.005 * dice() ** 2;
      const tree = new THREE.IcosahedronGeometry(size, 0);
      tree.scale(1, 0.8 + 0.5 * dice(), 1);
      tree.translate(0, size * 0.55, 0);
      parts.push(
        piece(
          stand(tree, a, h, k % 3 ? inner : outer, k % 3 > 0),
          PART.tree,
          a + dice(),
          h / half,
          1,
        ),
      );
    }
  }
  const one = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const p of parts) p.dispose();
  return one;
}

/* ── Its light ─────────────────────────────────────────────── */

const N = CLOCK_RINGS.length;

/** What every part of the clock knows: how the rings lie, where the sun is. In the clock's space. */
const CLOCK_GLSL = /* glsl */ `
uniform vec3 uFace[${N}];
uniform vec3 uGate[${N}];
uniform float uR[${N}];
uniform float uSin[${N}];
uniform float uGateCos[${N}];
uniform float uBreath[${N}];
uniform float uSwell;
uniform float uMeet;
uniform vec3 uSunC;
uniform vec3 uSunCol;
uniform float uT;

/* How much of a ring stands at a direction from the middle: 1 metal, 0 open. */
float metalAt(int j, vec3 d, float soft) {
  float band = 1.0 - smoothstep(uSin[j] - soft, uSin[j] + soft, abs(dot(d, uFace[j])));
  float hole = smoothstep(uGateCos[j] - soft * 0.06, uGateCos[j] + soft * 0.06 + 1e-5, dot(d, uGate[j]));
  return band * (1.0 - hole);
}
/* The ember's light at a place: what is left after the rings inside it. */
float emberAt(vec3 p) {
  float r = length(p);
  vec3 d = p / max(r, 1e-4);
  float lit = 1.0;
  for (int j = 0; j < ${N}; j++) {
    if (uR[j] < r - 0.03) lit *= 1.0 - metalAt(j, d, 0.009);
  }
  return lit;
}
/* Whether the sun reaches a place past all the rings. */
float sunAt(vec3 p) {
  float b = dot(p, uSunC);
  float c0 = dot(p, p);
  float lit = 1.0;
  for (int j = 0; j < ${N}; j++) {
    if (lit < 0.02) break;
    float disc = b * b - c0 + uR[j] * uR[j];
    if (disc <= 0.0) continue;
    float s = sqrt(disc);
    for (int k = 0; k < 2; k++) {
      float t = k == 0 ? -b - s : -b + s;
      if (t < 0.03) continue;
      lit *= 1.0 - metalAt(j, (p + uSunC * t) / uR[j], 0.006 + 0.02 * t);
    }
  }
  float past = sqrt(max(c0 - b * b, 0.0));
  if (b < 0.0) lit *= smoothstep(${(HEART * 0.9).toFixed(3)}, ${(HEART * 1.15).toFixed(3)}, past);
  return lit;
}
float h31(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p) { return 0.52 * n3(p) + 0.28 * n3(p * 2.03 + 7.1) + 0.14 * n3(p * 4.1 + 3.3) + 0.06 * n3(p * 8.3 + 1.7); }
`;

const RING_VERTEX = /* glsl */ `
attribute vec4 aOwn;
varying vec4 vOwn;
varying vec3 vP;
varying vec3 vN;
varying vec3 vRest;
varying vec3 vWorld;
uniform mat3 uTurn;
void main() {
  vOwn = aOwn;
  vRest = position;
  vP = uTurn * position;
  vN = uTurn * normal;
  vec4 at = modelMatrix * vec4(position, 1.0);
  vWorld = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`;

const RING_FRAGMENT = (air?: ClockAir) => /* glsl */ `
precision highp float;
varying vec4 vOwn;
varying vec3 vP;
varying vec3 vN;
varying vec3 vRest;
varying vec3 vWorld;
uniform vec3 uEye;
uniform vec3 uFill;
uniform vec3 uSky;
uniform mat3 uTurn;
uniform float uSide;
uniform float uCount;
uniform float uEach;
uniform float uCell;
${CLOCK_GLSL}
${air?.pars ?? ''}

const vec3 GOLD = vec3(1.0, 0.64, 0.25);
const vec3 COPPER = vec3(0.80, 0.44, 0.235);
const vec3 SANDY = vec3(0.86, 0.60, 0.36);
const vec3 IRON = vec3(0.105, 0.066, 0.045);

/* A carved frieze: squares and circles inside each other, like the temple's. Height 0..1. */
float frieze(vec2 q, float id) {
  vec2 f = abs(fract(q) - 0.5) * 2.0;
  float kind = step(0.5, h31(vec3(floor(q), id)));
  float d = mix(max(f.x, f.y), length(f), kind);
  float w = clamp(fwidth(d) * 4.0, 0.02, 1.0);
  float cut = abs(fract(d * 2.6) - 0.5) * 2.0;
  float border = smoothstep(0.90, 0.96, max(f.x, f.y));
  return mix(smoothstep(0.35 - w, 0.35 + w, cut), 0.2, border);
}
float line(float x, float at, float w) { float e = fwidth(x) * 1.2 + 1e-5; return 1.0 - smoothstep(w, w + e, abs(x - at)); }

/* What a goldsmith would leave on the flat side of a ring, as a height 0..1. turn: marks counted
   round it, deep: -1..1 from its inner rim to its outer, px: how much of that one pixel covers. A twisted cord runs along both rims, a row
   of beads inside each, and between them a flower for every mark with scrolls curling to the next. */
float goldwork(float turn, float deep, float px) {
  float d = abs(deep);
  float x = (fract(turn) - 0.5) * uCell;
  float w = clamp(px * 1.2, 0.015, 0.5);
  float cords = max(floor(uCell * 5.0), 1.0);
  float cord = 0.5 + 0.5 * sin(6.2831853 * (turn * cords + deep * 3.0));
  cord = mix(cord, 0.6, smoothstep(0.05, 0.2, px)) * smoothstep(0.80 - w, 0.80 + w, d) * (1.0 - smoothstep(0.97 - w, 0.97 + w, d));
  float beads = max(floor(uCell * 6.0), 1.0);
  vec2 b = vec2((fract(turn * beads) - 0.5) * uCell / beads, d - 0.70);
  float bead = mix(1.0 - smoothstep(0.045, 0.075 + w, length(b)), 0.35 * step(abs(b.y), 0.07), smoothstep(0.04, 0.12, px));
  /* The flower. */
  vec2 p = vec2(x, deep);
  float r = length(p); float a = atan(p.y, p.x);
  float petal = 0.30 + 0.17 * abs(cos(a * 4.0));
  float flower = (1.0 - smoothstep(petal - 0.03 - w, petal + w, r)) * (0.55 + 0.45 * smoothstep(0.0, 0.5, abs(sin(a * 4.0 + 1.5707963))));
  flower *= smoothstep(0.13, 0.17 + w, r);
  flower = max(flower, 1.0 - smoothstep(0.09, 0.12 + w, r));
  float ringed = 1.0 - smoothstep(0.025, 0.045 + w, abs(r - 0.54));
  /* Scrolls that curl out of it, up on one side and down on the other. */
  float s = 0.0;
  float room = uCell * 0.5 - 0.56;
  if (room > 0.12) {
    float k = min(room, 0.52);
    vec2 q = vec2(abs(x) - 0.58 - k * 0.52, deep * sign(x)) / k;
    for (int i = 0; i < 2; i++) {
      vec2 c = q - vec2(0.0, i == 0 ? 0.52 : -0.52);
      float rr = length(c); float t = atan(c.y, c.x) / 6.2831853;
      float coil = abs(fract(rr * 2.6 - (i == 0 ? t : -t)) - 0.5) * 2.0;
      s = max(s, smoothstep(0.42 - w * 2.0, 0.62 + w * 2.0, coil) * (1.0 - smoothstep(0.50, 0.56, rr)));
    }
  }
  float inner = max(max(flower, ringed), s) * (1.0 - smoothstep(0.58, 0.62 + w, d));
  return mix(max(max(cord, bead), inner), 0.55, smoothstep(0.14, 0.45, px));
}

struct Stuff { vec3 col; float metal; float rough; float high; vec3 glow; };

/* The face of each ring, by what it counts. a: angle, v: -1..1 across, len: arc length. */
Stuff face(float a, float v, float side) {
  Stuff s;
  s.glow = vec3(0.0);
  float r = uR[RING];
  float half_ = asin(uSin[RING]) * r;
  float len = a * r;
  vec2 q = vec2(len, v * half_);
  float wear = fbm3(vRest * 26.0);
  float fine = n3(vRest * 190.0);
  float brushed = n3(vec3(len * 14.0, v * 160.0, float(RING)));
  float cells = floor(6.2831853 * r / (half_ * 0.72) / 4.0) * 4.0;
  vec2 cell = vec2(a / 6.2831853 * cells, (abs(v) - 0.5) / 0.72 + 0.5);
  float panel = step(0.14, abs(v)) * step(abs(v), 0.86);
  #if RING == 0
    s.col = GOLD; s.metal = 1.0; s.rough = 0.24 + 0.14 * wear;
    s.high = 0.6 * (1.0 - line(abs(v), 0.55, 0.05)) + 0.2 * brushed;
  #elif RING == 1
    /* Day on one half, night on the other. */
    float night = smoothstep(-0.12, 0.12, sin(a + 0.35));
    float hour = a / 6.2831853 * 24.0;
    float mark = line(fract(hour), 0.5, 0.012) * step(0.3, abs(v));
    float star = step(0.90, h31(vec3(floor(q * 260.0), 2.0))) * (1.0 - smoothstep(0.1, 0.34, length(fract(q * 260.0) - 0.5)));
    s.col = mix(SANDY * 1.05, vec3(0.030, 0.034, 0.060), night * panel);
    s.metal = mix(1.0, 0.55, night * panel); s.rough = 0.3 + 0.2 * wear;
    s.high = 0.5 + 0.4 * mark - 0.25 * panel;
    s.col = mix(s.col, GOLD, mark);
    s.glow += vec3(1.0, 0.72, 0.42) * star * night * panel * 0.55;
  #elif RING == 2
    /* Twelve months, their weeks and their days. */
    float month = a / 6.2831853 * 12.0;
    float bar = line(abs(fract(month) - 0.5), 0.5, 0.012);
    float day = line(fract(a / 6.2831853 * 365.0), 0.5, 0.16) * step(0.70, abs(v)) * step(abs(v), 0.84);
    float f = frieze(cell, 3.0) * step(0.14, abs(v)) * step(abs(v), 0.66);
    float warm = 0.5 + 0.5 * cos(a - 1.2);
    s.col = mix(COPPER, mix(vec3(0.70, 0.36, 0.20), SANDY, warm), 0.8) * mix(0.55, 1.05, max(f, 1.0 - panel));
    s.col = mix(s.col, GOLD, max(bar, day));
    s.metal = 0.95; s.rough = 0.34 + 0.24 * wear; s.high = 0.3 + 0.6 * max(max(f, bar), day);
  #elif RING == 3
    /* A life: one long line that wanders and never crosses itself, a mark for every year. */
    float way = 0.5 + 0.18 * sin(a * 9.0) + 0.10 * sin(a * 23.0 + 1.0);
    float path = line(abs(v), way, 0.022);
    float year = line(fract(a / 6.2831853 * 84.0), 0.5, 0.05) * step(0.74, abs(v)) * step(abs(v), 0.86);
    float f = frieze(cell, 5.0) * panel;
    s.col = mix(vec3(0.56, 0.27, 0.15), COPPER * 1.1, f);
    s.col = mix(s.col, GOLD * 1.05, max(path, year));
    s.metal = 0.92; s.rough = 0.33 + 0.25 * wear; s.high = 0.25 + 0.55 * f + 0.5 * path;
    s.glow += vec3(1.0, 0.42, 0.10) * path * (0.12 + 0.5 * uBreath[3]);
  #elif RING == 4
    /* A city: streets, blocks and lit windows. */
    vec2 g = q * vec2(95.0, 95.0);
    vec2 b = floor(g);
    vec2 gf = fract(g);
    float px = clamp(1.0 - max(fwidth(g.x), fwidth(g.y)) * 0.8, 0.0, 1.0);
    float street = max(step(0.86, gf.x), step(0.86, gf.y));
    float tone = h31(vec3(b, 1.0));
    vec2 wq = q * vec2(520.0, 380.0);
    vec2 wf = abs(fract(wq) - 0.5);
    float on = step(0.62, h31(vec3(floor(wq), 6.0))) * step(0.3, tone);
    float win = on * step(wf.x, 0.27) * step(wf.y, 0.30);
    s.col = mix(vec3(0.33, 0.20, 0.125), vec3(0.52, 0.33, 0.20), tone) * (1.0 - 0.6 * street * px);
    s.metal = 0.55; s.rough = 0.55; s.high = 0.4 + 0.5 * tone * (1.0 - street);
    s.glow += vec3(1.0, 0.50, 0.17) * (mix(0.10, win, clamp(px * 1.4 - 0.2, 0.0, 1.0)) * 0.85 * panel);
    s.glow += vec3(1.0, 0.45, 0.13) * street * step(0.93, h31(vec3(b.x, 4.0, 4.0))) * 0.8 * px;
  #elif RING == 5
    /* A forest: old green on old metal, and canopy. */
    float crowns = n3(vRest * 120.0);
    float grove = smoothstep(0.36, 0.60, fbm3(vRest * 13.0));
    vec3 leaf = mix(vec3(0.034, 0.048, 0.022), vec3(0.125, 0.130, 0.052), crowns);
    leaf = mix(leaf, vec3(0.42, 0.24, 0.07), 0.55 * smoothstep(0.62, 0.8, n3(vRest * 21.0)));
    vec3 bare = mix(vec3(0.30, 0.34, 0.25), vec3(0.46, 0.33, 0.20), wear);
    s.col = mix(bare, leaf, grove);
    s.metal = mix(0.5, 0.0, grove); s.rough = mix(0.5, 0.95, grove);
    s.high = mix(0.3 + 0.3 * wear, crowns * 1.7, grove);
  #else
    /* A planet: beds of stone laid over ages, with fire still in the cracks. */
    float beds = n3(vec3(v * 15.0 + 7.0 * fbm3(vRest * 5.0), fbm3(vRest * 3.0) * 4.0, 1.0));
    float body = fbm3(vRest * 17.0);
    vec3 stone = mix(vec3(0.150, 0.085, 0.055), vec3(0.46, 0.27, 0.165), beds * 0.6 + body * 0.5);
    stone = mix(stone, vec3(0.62, 0.42, 0.27), 0.5 * smoothstep(0.62, 0.8, body));
    float crack = abs(fbm3(vRest * 7.0 + 3.0) - 0.5);
    float vein = smoothstep(0.013, 0.0, crack);
    float beat = 0.35 + 0.9 * uBreath[6];
    s.col = stone * (0.75 + 0.5 * fine);
    s.metal = 0.0; s.rough = 0.92; s.high = body * 3.0 + beds * 0.8 + fine * 0.2;
    s.glow += (vec3(1.0, 0.30, 0.05) * vein * 1.6 + vec3(0.22, 0.04, 0.005) * smoothstep(0.05, 0.0, crack)) * beat;
  #endif
  /* The golden river down the middle of every ring: it brightens as the breath reaches it. */
  float river = line(v * half_, 0.0, RING == 4 ? 0.0075 : (RING == 6 ? 0.008 : 0.0042));
  float run = fract(len * 2.2 - uT * 0.05);
  float wave = 0.55 + 0.45 * exp(-run * 4.0) + 0.25 * n3(vec3(len * 60.0 - uT * 0.9, v * 40.0, 2.0));
  s.col = mix(s.col, vec3(0.5, 0.25, 0.06), river);
  s.high = mix(s.high, 0.0, river);
  s.glow = mix(s.glow, vec3(1.0, 0.50, 0.12) * wave * (0.22 + 0.62 * uBreath[RING] + 0.8 * uMeet), river);
  s.col *= 0.86 + 0.28 * fine;
  return s;
}

/* What bare metal mirrors: dark space, a broad warm sky on the lit side, the ember behind it all. */
vec3 mirror(vec3 d, float rough) {
  float s = max(dot(d, uSunC), 0.0);
  float band = exp(-pow(d.y * 1.5 + 0.12 * sin(d.x * 3.0), 2.0) * 3.0);
  vec3 c = mix(vec3(0.030, 0.020, 0.018), vec3(0.26, 0.145, 0.08), band * (0.35 + 0.65 * smoothstep(-0.6, 0.8, dot(d, uFill))));
  c += uSunCol * (0.10 * pow(s, 5.0) + 0.05 * s);
  return c;
}
float ggx(float nh, float a) { float a2 = a * a; float d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d); }

void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(uEye - vP);
  float part = floor(vOwn.w + 0.5);
  float side = vOwn.z;
  Stuff s;
  if (part < 0.5) s = face(vOwn.x, vOwn.y, side);
  else {
    float wear = fbm3(vRest * 60.0);
    s.glow = vec3(0.0); s.high = 0.25 * wear;
    if (part < 1.5) { s.col = GOLD * (0.82 + 0.25 * wear); s.metal = 1.0; s.rough = 0.26 + 0.2 * wear; }
    else if (part < 2.5) {
      /* A tower: its floors are measured from the street. */
      vec3 up = -normalize(vRest);
      float high = uR[RING] - length(vRest);
      vec3 al = normalize(vec3(-vRest.y, vRest.x, 0.0));
      vec2 w = vec2(dot(vRest, al) + vRest.z, high) * vec2(900.0, 640.0);
      w.x = abs(dot(normalize(cross(dFdx(vRest), dFdy(vRest))), al)) > 0.5 ? vRest.z * 900.0 : atan(vRest.y, vRest.x) * uR[RING] * 900.0;
      vec2 f = abs(fract(w) - 0.5);
      float px = clamp(1.4 - max(fwidth(w.x), fwidth(w.y)) * 1.5, 0.0, 1.0);
      float roof = smoothstep(0.7, 0.9, abs(dot(normalize(cross(dFdx(vRest), dFdy(vRest))), up)));
      float on = step(0.52, h31(vec3(floor(w), floor(vOwn.x * 40.0))));
      float win = on * step(f.x, 0.28) * step(f.y, 0.32);
      s.col = mix(vec3(0.20, 0.115, 0.07), vec3(0.42, 0.27, 0.16), fract(vOwn.x * 7.3));
      s.metal = 0.35; s.rough = 0.6;
      s.glow = vec3(1.0, 0.52, 0.19) * mix(0.17, win, px) * (1.0 - roof) * 1.0;
    } else if (part < 3.5) {
      float t = fract(vOwn.x * 5.7);
      s.col = mix(vec3(0.036, 0.052, 0.024), vec3(0.150, 0.145, 0.058), t);
      s.col = mix(s.col, vec3(0.55, 0.25, 0.06), step(0.86, t) * 0.8) * (0.7 + 0.6 * n3(vRest * 900.0));
      s.metal = 0.0; s.rough = 0.95;
    } else { s.col = IRON * (0.8 + 0.6 * wear); s.metal = 0.8; s.rough = 0.42 + 0.2 * wear; }
    /* The two flat sides of a ring, seen when it faces you: goldsmith's work, all one gold. */
    if (side > 1.5 && abs(vOwn.y) > 0.99 && part < 1.5 && uSide > 0.0) {
      float deep = (length(vRest) - uR[RING]) / uSide;
      /* From where it lies, not from its own angle, so it runs on over the teeth. */
      float turn = atan(vRest.y, vRest.x) / 6.2831853 * uCount;
      float work = goldwork(turn * uEach, deep, length(fwidth(vRest)) / uSide);
      /* Chased low and polished high: the hollows are older gold, never dark. */
      s.col = vec3(1.0, 0.60, 0.17) * mix(0.82, 1.10, work);
      s.rough = mix(0.46, 0.22, work); s.high = work * 1.5;
      float mark = 1.0 - smoothstep(0.0, 0.30, length(vec2((fract(turn) - 0.5 / uEach) * uCell * uEach, deep)));
      s.glow += vec3(1.0, 0.54, 0.10) * (0.25 + 0.30 * work * work) + vec3(1.0, 0.46, 0.12) * mark * (0.10 + 0.4 * uBreath[RING] + uMeet);
    }
  }
  /* The carving, felt by the light. */
  vec3 dx = dFdx(vP); vec3 dy = dFdy(vP);
  vec3 r1 = cross(dy, n); vec3 r2 = cross(n, dx);
  float det = dot(dx, r1);
  float amp = 0.0022;
  vec3 grad = sign(det) * (dFdx(s.high) * r1 + dFdy(s.high) * r2) * amp;
  float keep = 1.0 / (1.0 + 0.6 * length(grad) / max(abs(det), 1e-12));
  n = normalize(abs(det) * n - grad * keep);

  vec3 toCore = -normalize(vP);
  float dist_ = length(vP);
  float ember = emberAt(vP) * (0.62 + 0.38 * uSwell + 0.7 * uMeet) * pow(0.34 / dist_, 1.35);
  vec3 emberCol = vec3(1.0, 0.40, 0.125) * 1.75 * ember;
  float sun = sunAt(vP + normalize(vN) * 0.002);
  vec3 sunCol = uSunCol * sun;
  float a = max(s.rough * s.rough, 0.03);
  float ns = max(dot(n, uSunC), 0.0);
  float nc = max(dot(n, toCore), 0.0);
  float nv = max(dot(n, v), 0.05);
  vec3 f0 = mix(vec3(0.04), s.col, s.metal);
  vec3 dull = s.col * (1.0 - 0.75 * s.metal);
  vec3 fres = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * (1.0 - s.rough) * 0.7;
  vec3 col = dull * (sunCol * ns + emberCol * (0.75 * nc + 0.04) + uSky * (0.55 + 0.45 * dot(n, uFill)));
  vec3 hs = normalize(uSunC + v); vec3 hc = normalize(toCore + v);
  col += fres * sunCol * ns * min(ggx(max(dot(n, hs), 0.0), a) * 0.25 / (nv * 0.6 + 0.4), 7.0);
  col += fres * emberCol * nc * min(ggx(max(dot(n, hc), 0.0), max(a, 0.09)) * 0.25 / (nv * 0.6 + 0.4), 5.0);
  col += fres * (mirror(reflect(-v, n), s.rough) + emberCol * 0.10 * smoothstep(-0.3, 0.9, dot(reflect(-v, n), toCore)));
  col += s.glow;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  ${air ? `{ vec3 airDir = normalize(vWorld - cameraPosition); ${air.apply} }` : ''}
}`;

const HEART_FRAGMENT = (air?: ClockAir) => /* glsl */ `
precision highp float;
varying vec3 vRest;
varying vec3 vN;
varying vec3 vP;
varying vec3 vWorld;
uniform vec3 uEye;
uniform float uSwell; uniform float uMeet; uniform float uT;
float h31(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
${air?.pars ?? ''}
void main() {
  vec3 p = vRest / ${HEART.toFixed(3)};
  float flow = n3(p * 3.0 + vec3(0.0, uT * 0.05, 0.0));
  float cells = n3(p * 9.0 + flow * 2.4 + uT * 0.06) * 0.6 + n3(p * 21.0 - uT * 0.09) * 0.4;
  float facing = clamp(dot(normalize(vN), normalize(uEye - vP)), 0.0, 1.0);
  float hot = smoothstep(0.32, 0.72, cells) * 0.8 + 0.2 * uSwell + 0.7 * uMeet;
  vec3 col = mix(vec3(0.62, 0.085, 0.008), vec3(1.75, 0.62, 0.13), hot) * mix(0.6, 1.2, facing);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  ${air ? `{ vec3 airDir = normalize(vWorld - cameraPosition); ${air.apply} }` : ''}
}`;

const LIGHT_VERTEX = /* glsl */ `
varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** How far the ember's light is drawn through the dust, in clock radii. */
const DUST = 1.25;

/** The ember's light in the dust: shafts that fall between the rings and sweep round as they turn. */
const LIGHT_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vP;
uniform vec3 uEye;
uniform float uClear;
${CLOCK_GLSL}
void main() {
  vec3 d = normalize(vP - uEye);
  float b = dot(uEye, d);
  float c0 = dot(uEye, uEye);
  float far = b * b - c0 + ${(DUST * DUST).toFixed(3)};
  if (far <= 0.0) discard;
  float t0 = max(-b - sqrt(far), 0.0);
  float t1 = -b + sqrt(far);
  /* It ends at the first ring in the way. */
  for (int j = 0; j < ${N}; j++) {
    float disc = b * b - c0 + uR[j] * uR[j];
    if (disc <= 0.0) continue;
    float s = sqrt(disc);
    for (int k = 0; k < 2; k++) {
      float t = k == 0 ? -b - s : -b + s;
      if (t > t0 && t < t1 && metalAt(j, (uEye + d * t) / uR[j], 0.001) > 0.5) t1 = t;
    }
  }
  float heart = b * b - c0 + ${(HEART * HEART).toFixed(4)};
  if (heart > 0.0 && -b - sqrt(heart) > 0.0) t1 = min(t1, -b - sqrt(heart));
  if (t1 <= t0) discard;
  /* Steps crowd toward the ember, where the light is. */
  float mid = -b;
  float near_ = sqrt(max(c0 - b * b, 0.0)) + 0.06;
  float a0 = atan((t0 - mid) / near_);
  float a1 = atan((t1 - mid) / near_);
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float sum = 0.0;
  for (int i = 0; i < STEPS; i++) {
    float a = mix(a0, a1, (float(i) + jit) / float(STEPS));
    float t = mid + near_ * tan(a);
    vec3 p = uEye + d * t;
    float r2 = dot(p, p);
    float edge = 1.0 - smoothstep(0.35, ${DUST.toFixed(2)}, sqrt(r2));
    sum += emberAt(p) * edge * edge / (sqrt(r2) * 0.12 + r2 * 0.9 + 0.012) * (near_ + (t - mid) * (t - mid) / near_);
  }
  sum *= (a1 - a0) / float(STEPS);
  vec3 col = vec3(1.0, 0.42, 0.13) * sum * 0.036 * (0.62 + 0.38 * uSwell + 1.1 * uMeet) * uClear;
  col = 1.0 - exp(-col);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

/** The hour's beam: when the gates stand in line the light runs out through all of them. */
const BEAM_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vP;
uniform vec3 uEye;
uniform float uMeet;
uniform float uClear;
void main() {
  float x = vP.x / 0.09;
  float y = vP.y;
  float on = smoothstep(0.55, 1.0, uMeet);
  float core = exp(-x * x * 26.0) + 0.22 * exp(-x * x * 3.6) * (1.0 - smoothstep(0.7, 1.0, abs(x)));
  float along = smoothstep(0.08, 0.2, y) * pow(1.0 - clamp(y / 7.0, 0.0, 1.0), 1.6);
  gl_FragColor = vec4(vec3(1.0, 0.60, 0.24) * core * along * on * 1.1 * uClear, 1.0);
}`;

/** The clock: a heart, seven rings, and the light between them. */
export function superClock({
  cut = 'clock',
  sun = new THREE.Vector3(0.5, 0.6, 0.6),
  sunColour = '#ffd8b0',
  sunPower = 1.9,
  sky = [0.075, 0.047, 0.034],
  coarse = false,
  crowd = 1,
  air,
}: ClockOptions = {}): SuperClock {
  const group = new THREE.Group();
  const half = HALF[cut];
  const vec = (n: number) => Array.from({ length: n }, () => new THREE.Vector3(0, 0, 1));
  const shared = {
    uFace: { value: vec(N) },
    uGate: { value: vec(N) },
    uR: { value: CLOCK_RINGS.map((r) => r.r) },
    uSin: { value: half.map(Math.sin) },
    uGateCos: { value: half.map((h) => Math.cos(gateHalf(h) * 0.86)) },
    uBreath: { value: CLOCK_RINGS.map(() => 0) },
    uSwell: { value: 0 },
    uMeet: { value: 0 },
    uSunC: { value: new THREE.Vector3() },
    uSunCol: { value: new THREE.Color(sunColour).multiplyScalar(sunPower) },
    uFill: { value: new THREE.Vector3(0, -1, 0) },
    uSky: { value: new THREE.Color(...sky) },
    uEye: { value: new THREE.Vector3(0, 0, 5) },
    uT: { value: 0 },
    uClear: { value: air ? 0.55 : 1 },
  };
  const uniforms = { ...shared, ...air?.uniforms };

  const heart = new THREE.Mesh(
    new THREE.SphereGeometry(HEART, coarse ? 24 : 64, coarse ? 16 : 40),
    new THREE.ShaderMaterial({
      vertexShader: RING_VERTEX,
      fragmentShader: HEART_FRAGMENT(air),
      uniforms: { ...uniforms, uTurn: { value: new THREE.Matrix3() } },
    }),
  );
  heart.name = 'heart';
  group.add(heart);

  const rings = CLOCK_RINGS.map((ring: ClockRing, i) => {
    const m = new THREE.Mesh(
      ringShape(i, half[i], coarse, crowd),
      new THREE.ShaderMaterial({
        vertexShader: RING_VERTEX,
        fragmentShader: RING_FRAGMENT(air),
        defines: { RING: i },
        uniforms: {
          ...uniforms,
          uTurn: { value: new THREE.Matrix3() },
          uSide: { value: SIDES[i].half },
          uCount: { value: COUNT[ring.id] },
          uEach: { value: SIDES[i].each },
          uCell: { value: SIDES[i].cell },
        },
      }),
    );
    m.name = ring.id;
    group.add(m);
    return m;
  });

  const glow = (fragmentShader: string, geo: THREE.BufferGeometry, name: string) => {
    const m = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: LIGHT_VERTEX,
        fragmentShader,
        uniforms,
        defines: { STEPS: coarse ? 5 : 30 },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    m.name = name;
    m.renderOrder = 5;
    group.add(m);
    return m;
  };
  const dust = glow(LIGHT_FRAGMENT, new THREE.SphereGeometry(DUST, 40, 24), 'light');
  const card = new THREE.PlaneGeometry(0.18, 7);
  card.translate(0, 3.5, 0);
  const beam = glow(BEAM_FRAGMENT, card, 'beam');
  beam.material.side = THREE.DoubleSide;

  const way = sun.clone();
  const full = shared.uSunCol.value.clone();
  const back = new THREE.Matrix4();
  const eye = shared.uEye.value;
  return {
    group,
    update(t, camera) {
      group.updateWorldMatrix(true, false);
      back.copy(group.matrixWorld).invert();
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(back);
      shared.uSunC.value.copy(way).transformDirection(back);
      shared.uFill.value.set(-0.3, -0.8, 0.5).normalize();
      clockPose(t).forEach((q, i) => {
        const m = rings[i];
        m.quaternion.set(...q);
        m.updateMatrix();
        (m.material.uniforms.uTurn.value as THREE.Matrix3).setFromMatrix4(m.matrix);
        const { n, gate } = ringFace(q);
        shared.uFace.value[i].set(...n);
        shared.uGate.value[i].set(...gate);
        shared.uBreath.value[i] = breath(t, (i + 1) * RING_LAG);
      });
      shared.uSwell.value = breath(t);
      shared.uMeet.value = meeting(t);
      // Small enough for a float in the shader: it starts again with every hour.
      shared.uT.value = t % 3600;
      // From inside the light there is no near side to draw: take the far one, over everything.
      const inside = eye.length() < DUST * 1.02;
      dust.material.side = inside ? THREE.BackSide : THREE.FrontSide;
      dust.material.depthTest = !inside;
      beam.rotation.y = Math.atan2(eye.x, eye.z);
      beam.visible = shared.uMeet.value > 0.55;
    },
    sunlight(to, k) {
      way.copy(to);
      shared.uSunCol.value.copy(full).multiplyScalar(k);
    },
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
    },
  };
}

/* ── Where they hang in the game ───────────────────────────── */

/** A clock too far to reach: it stands that way from wherever you are, like Jupiter. */
export interface FarClock extends SuperClock {
  follow(t: number, camera: THREE.Camera): void;
}

function farClock(
  clock: SuperClock,
  to: THREE.Vector3,
  distance: number,
  radius: number,
  [lean, turn]: [number, number],
): FarClock {
  const off = to.clone().normalize().multiplyScalar(distance);
  clock.group.scale.setScalar(radius);
  // It faces you, a little turned away, so its rings are never seen as flat circles only.
  clock.group.lookAt(off.clone().negate());
  clock.group.rotateY(turn);
  clock.group.rotateX(lean);
  return {
    ...clock,
    follow(t, camera) {
      clock.group.position.copy(camera.position).add(off);
      clock.update(t, camera);
    },
  };
}

/** The open clock in space, a quarter turn from Jupiter. */
export const SPACE_CLOCK_DIR = new THREE.Vector3(0.95, 0.3, 0.2).normalize();
export function spaceClock(coarse = false): FarClock {
  return farClock(superClock({ coarse, crowd: 0.35 }), SPACE_CLOCK_DIR, 4400, 1200, [0.22, -0.4]);
}

/** The ring planet over Mars, high on the sun's right hand, pale with the air before it. */
export const MARS_CLOCK_DIR = new THREE.Vector3(-0.28, 0.44, -0.86).normalize();
export function marsClock(coarse = false): FarClock {
  const clock = superClock({
    cut: 'planet',
    coarse,
    crowd: 0.35,
    sun: AIR.uSun.value.clone(),
    sunColour: '#ffcf98',
    sunPower: 3,
    sky: [0.5, 0.29, 0.18],
    air: {
      pars: AIR_GLSL,
      apply: `float thick = clamp(0.2 + 0.8 * exp(-max(airDir.y, 0.0) * 6.5) + 0.5 * stormHere(), 0.0, 1.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, marsSky(airDir), thick);`,
      uniforms: AIR,
    },
  });
  return farClock(clock, MARS_CLOCK_DIR, 6400, 1650, [0.3, 0.45]);
}
