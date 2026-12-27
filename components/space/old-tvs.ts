/**
 * Old televisions, all of them still on (docs/specs/drive-towns.md, "Dead Air"; asked 2026-12-27:
 * "a shop with old TVs, like vintage old TVs, you know, lots of them"). The sets are put into a Forge.
 * Their pictures are one drawing, whatever their number: each shows a programme of its own, and now
 * and then a whole wall of them shows one picture together, an eye that opens and looks about.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { AIR, AIR_GLSL } from './mars-air';
import { PAINTED } from './plane-parts';
import { type TownForge, V } from './town-kit';

/** What is on: snow, a test card, the dunes at sunset, a wave, a small plane crossing, a spaceship (or a
 * saucer) among the stars, Saturn, or nothing. */
export const PROGRAMMES = [
  'snow',
  'card',
  'dunes',
  'wave',
  'plane',
  'ship',
  'saturn',
  'off',
] as const;
export type Programme = (typeof PROGRAMMES)[number];
/** Which come up how often: most sets are quiet. */
const LISTING: readonly Programme[] = [
  'dunes',
  'ship',
  'wave',
  'saturn',
  'snow',
  'ship',
  'card',
  'saturn',
  'off',
  'ship',
  'plane',
];
/** Every so many seconds the eye comes, and it stays this long (s). */
export const EYE = { every: 24, from: 13, stays: 8 } as const;

const WOOD = '#6b3c22';
const CASES = [WOOD, '#b9a482', PAINTED, WOOD, '#7a6f52', '#a9672f'] as const;

/** A piece in one even colour, with no seams across it. */
export function plain(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const n = g.attributes.position.count;
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.5), 2));
  return g;
}

/** Where a set stands on a wall of them, from its middle: -1 to 1 across and up. */
type OnWall = readonly [number, number, number, number];

/** The pictures of many sets, to be drawn as one. */
export class Screens {
  private pos: number[] = [];
  private uv: number[] = [];
  private wall: number[] = [];
  private show: number[] = [];
  private idx: number[] = [];
  count = 0;

  /** A swollen glass `w` by `h` facing +x, its middle here. */
  add(
    f: TownForge,
    [x, y, z]: [number, number, number],
    w: number,
    h: number,
    on: Programme,
    seed: number,
    wall?: OnWall,
    round = false,
  ) {
    const n = 5;
    const first = this.pos.length / 3;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        let [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1];
        // The same square, drawn in to a circle.
        if (round) [u, v] = [u * Math.sqrt(1 - (v * v) / 2), v * Math.sqrt(1 - (u * u) / 2)];
        const deep = 0.09 * w * (1 - 0.5 * (u * u + v * v));
        // Read from the street, a picture runs toward -z.
        this.pos.push(...f.where(x + deep, y + (v * h) / 2, z - (u * w) / 2).toArray());
        this.uv.push(u, v);
        this.wall.push(
          ...(wall ? [wall[0] + (u * wall[2]) / 2, wall[1] + (v * wall[3]) / 2] : [9, 9]),
        );
        this.show.push(PROGRAMMES.indexOf(on), seed);
      }
    const row = n + 1;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = first + j * row + i;
        this.idx.push(k, k + 1, k + row, k + 1, k + row + 1, k + row);
      }
    this.count++;
  }

  finish(): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aWall', new THREE.Float32BufferAttribute(this.wall, 2));
    g.setAttribute('aShow', new THREE.Float32BufferAttribute(this.show, 2));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, screenSkin());
    m.userData.screens = this.count;
    return m;
  }
}

/** How far the eye is open at a moment (0 to 1), in the shaders and here. */
export function eyeOpen(t: number): number {
  const s = (((t % EYE.every) + EYE.every) % EYE.every) - EYE.from;
  const smooth = THREE.MathUtils.smoothstep;
  const blink = 1 - Math.exp(-(((s - 4.4) / 0.13) ** 2));
  return smooth(s, 0.5, 1.6) * (1 - smooth(s, EYE.stays - 1.2, EYE.stays - 0.3)) * blink;
}

function screenSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `attribute vec2 aWall; attribute vec2 aShow;
      varying vec2 vU; varying vec2 vWall; varying vec2 vShow; varying vec3 vW;
      void main(){
        vU = uv; vWall = aWall; vShow = aShow;
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `varying vec2 vU; varying vec2 vWall; varying vec2 vShow; varying vec3 vW; ${AIR_GLSL}
      float line(float d, float w){ return smoothstep(w, 0.0, abs(d)); }
      // A low sun over dunes, drifting by.
      float dunes(vec2 p, float t){
        float a = 0.16 * sin(p.x * 2.1 + t * 0.25) - 0.28;
        float b = 0.12 * sin(p.x * 3.3 - t * 0.4 + 1.0) - 0.62;
        float sun = smoothstep(0.40, 0.36, length(p - vec2(0.2, 0.08)));
        float v = 0.52 + 0.2 * p.y;
        v = mix(v, 1.0, sun);
        v = mix(v, 0.22, smoothstep(0.02, -0.02, p.y - a));
        return mix(v, 0.08, smoothstep(0.02, -0.02, p.y - b));
      }
      // A small plane that never lands.
      float plane(vec2 p, float t){
        vec2 q = p - vec2(mod(t * 0.17, 3.2) - 1.6, 0.18 + 0.1 * sin(t * 0.5));
        float hull = smoothstep(0.03, 0.0, length(q * vec2(0.16, 1.0)) - 0.05);
        float wing = smoothstep(0.03, 0.0, abs(q.y + 0.1 + q.x * 0.9) - 0.05) * step(abs(q.x + 0.06), 0.16);
        float tail = smoothstep(0.03, 0.0, abs(q.x + 0.28 + q.y * 0.5) - 0.05) * step(abs(q.y - 0.09), 0.1);
        float cloud = airNoise(vec2(p.x * 1.6 + t * 0.12, p.y * 4.0)) * 0.3;
        return mix(0.42 + cloud, 0.04, max(hull, max(wing, tail)));
      }
      // Stars going by.
      float stars(vec2 p, float t){
        vec2 g = vec2(p.x * 9.0 + t, p.y * 7.0);
        vec2 at = fract(g) - 0.5 - 0.6 * (vec2(airHash(floor(g)), airHash(floor(g) + 7.0)) - 0.5);
        return smoothstep(0.13, 0.02, length(at)) * step(0.62, airHash(floor(g) + 3.0));
      }
      // Saturn, leaning, its ring behind it and then before it.
      float saturn(vec2 p, float t){
        float a = 0.36 + 0.05 * sin(t * 0.2);
        vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
        float r = length(q);
        float ball = smoothstep(0.40, 0.37, r);
        float bands = 0.62 + 0.10 * sin(q.y * 24.0) + 0.06 * sin(q.y * 47.0 + 1.0);
        float lit = bands * (0.25 + 0.85 * smoothstep(-0.42, 0.25, q.x + 0.4 * q.y + 0.1));
        float o = length(q * vec2(1.0, 3.6));
        float ring = smoothstep(0.50, 0.53, o) * smoothstep(0.92, 0.89, o) * (1.0 - 0.75 * line(o - 0.74, 0.035));
        float v = 0.27 - 0.1 * length(p) + 0.6 * stars(p, t * 0.05) * (1.0 - ball);
        float hoop = 0.78 - 0.2 * sin(o * 40.0);
        if (q.y > 0.0) { v = mix(v, hoop, ring); v = mix(v, lit, ball); }
        else { v = mix(v, lit, ball); v = mix(v, hoop, ring); }
        return v;
      }
      // A spaceship under way: a long one with its engines lit, or a saucer.
      float ship(vec2 p, float t, float one){
        float v = 0.27 - 0.1 * length(p) + 0.7 * stars(p, t * 0.5);
        vec2 q = p - vec2(0.1 * sin(t * 0.31), 0.08 * sin(t * 0.7));
        if (one > 0.6) {
          float dish = smoothstep(0.03, -0.01, length(q * vec2(1.0, 4.2)) - 0.66);
          float dome = smoothstep(0.03, -0.01, length((q - vec2(0.0, 0.1)) * vec2(1.0, 0.95)) - 0.27) * step(0.06, q.y);
          float lamps = smoothstep(0.3, 0.1, abs(fract(q.x * 5.0 + t * 0.6) - 0.5)) * line(q.y + 0.02, 0.05) * step(abs(q.x), 0.52);
          float beam = step(q.y, -0.1) * smoothstep(0.03, 0.0, abs(q.x) - 0.14 + 0.35 * (q.y + 0.1)) * 0.3;
          v = max(v, beam);
          v = mix(v, 0.62, dome);
          v = mix(v, 0.55 + 0.8 * q.y, dish);
          return max(v, lamps * dish);
        }
        float nose = clamp((0.78 - q.x) / 1.3, 0.0, 1.0);
        float hull = smoothstep(0.02, -0.01, abs(q.y) - 0.15 * sqrt(nose)) * step(-0.52, q.x);
        float back = smoothstep(0.02, -0.01, abs(q.y) - 0.34 * clamp((0.02 - q.x) / 0.5, 0.0, 1.0)) * step(-0.6, q.x) * step(q.x, 0.02);
        float tower = step(abs(q.x + 0.12), 0.1) * step(abs(q.y - 0.17), 0.09);
        float fire = smoothstep(0.12, 0.0, abs(abs(q.y) - 0.12)) * smoothstep(-1.0 - 0.1 * sin(t * 17.0), -0.55, q.x) * step(q.x, -0.55);
        v = max(v, fire);
        v = mix(v, 0.4, back);
        v = mix(v, 0.62 + 1.4 * q.y, max(hull, tower));
        float panes = step(abs(q.y - 0.01), 0.022) * step(0.45, fract(q.x * 9.0)) * step(-0.4, q.x) * step(q.x, 0.45);
        return mix(v, 1.0, panes);
      }
      void main(){
        float t = uAirT + vShow.y * 41.0;
        vec2 p = vU;
        // The corners of the glass are round, and dark.
        vec2 c = max(abs(p) - 0.74, 0.0) / 0.26;
        float glass = smoothstep(1.0, 0.86, length(c));
        float snow = airHash(floor(p * vec2(46.0, 34.0)) + floor(t * 11.0) * 7.3);
        float v = 0.0;
        // All of them warm: from a deep orange to an old photograph.
        vec3 tint = mix(vec3(1.0, 0.40, 0.09), vec3(1.0, 0.56, 0.23), fract(vShow.y * 5.3));
        float k = vShow.x;
        if (k < 0.5) v = 0.2 + 0.42 * snow;
        else if (k < 1.5) {
          float bar = floor((p.x * 0.5 + 0.5) * 6.0);
          v = 0.16 + 0.14 * bar;
          if (length(p) < 0.62) v = 0.5 + 0.25 * step(0.0, p.y) - 0.35 * step(abs(p.x * p.y), 0.012);
          v = max(v, line(length(p) - 0.62, 0.05));
        }
        else if (k < 2.5) v = dunes(p, t);
        else if (k < 3.5) {
          float y = 0.42 * sin(p.x * 5.0 + t * 1.7) * (0.45 + 0.55 * sin(t * 0.6 + p.x));
          v = 0.14 + line(p.y - y, 0.11) * 1.1 + 0.08 * line(fract(p.x * 3.0) - 0.5, 0.05);
        }
        else if (k < 4.5) v = plane(p, t);
        else if (k < 5.5) v = ship(p, t, fract(vShow.y * 7.7));
        else if (k < 6.5) v = saturn(p, t);
        // The picture slips now and then, and is never quite clean.
        float slip = fract(p.y * 0.5 - t * 0.11);
        v = v * (0.88 + 0.12 * snow) + 0.10 * smoothstep(0.94, 1.0, slip);
        // The eye, over the whole wall.
        float s = mod(uAirT, ${EYE.every.toFixed(1)}) - ${EYE.from.toFixed(1)};
        float late = vShow.y * 0.7;
        float all = vWall.x > 5.0 ? 0.0 : step(late, s) * step(s, ${EYE.stays.toFixed(1)} - late);
        if (all > 0.5) {
          float open = smoothstep(0.5, 1.6, s) * (1.0 - smoothstep(${(EYE.stays - 1.2).toFixed(1)}, ${(EYE.stays - 0.3).toFixed(1)}, s))
            * (1.0 - exp(-pow((s - 4.4) / 0.13, 2.0)));
          vec2 e = vWall;
          float lid = 0.78 * open * (1.0 - e.x * e.x * 0.98);
          float to = 0.34 * (smoothstep(2.2, 2.6, s) - 2.0 * smoothstep(3.6, 4.1, s) + smoothstep(5.2, 5.6, s));
          vec2 i = (e - vec2(to, 0.0)) * vec2(1.0, 0.92);
          float r = length(i);
          float ray = airNoise(vec2(atan(i.y, i.x) * 9.0, r * 3.0));
          float ball = 0.88 - 0.35 * abs(e.x);
          float iris = mix(ball, 0.24 + 0.42 * ray * smoothstep(0.2, 0.52, r), smoothstep(0.56, 0.53, r));
          iris = mix(iris, 0.02, smoothstep(0.23, 0.20, r) + 0.7 * line(r - 0.545, 0.05));
          iris = mix(iris, 1.2, smoothstep(0.09, 0.05, length(i - vec2(-0.15, 0.17))));
          float in1 = smoothstep(0.03, -0.03, abs(e.y) - lid);
          v = mix(0.05 + 0.5 * line(abs(e.y) - lid, 0.07), iris, in1) * (0.93 + 0.07 * snow);
          tint = vec3(1.0, 0.54, 0.2);
        }
        if (k > 6.5 && all < 0.5) v = 0.03;
        // The lines of the tube, only while they are wider than a point on your screen.
        float fine = 1.0 - smoothstep(0.2, 0.7, fwidth(p.y * 26.0));
        v *= 1.0 - 0.22 * fine * (0.5 + 0.5 * cos(p.y * 26.0 * 6.2832));
        v *= 1.0 - 0.34 * dot(p, p) * 0.5;
        vec3 col = tint * (v * 1.5 + 0.07) + vec3(1.0, 0.74, 0.42) * pow(max(v - 0.6, 0.0), 1.4) * 0.8;
        // Evening on the dark glass.
        col += vec3(0.20, 0.10, 0.07) * smoothstep(0.1, 0.9, p.y - p.x * 0.4) * 0.5;
        gl_FragColor = vec4(marsAir(mix(vec3(0.03, 0.022, 0.02), col, glass), vW), 1.0);
      }`,
    fog: false,
    toneMapped: false,
  });
}

const soft = (w: number, h: number, d: number, r: number) =>
  plain(new RoundedBoxGeometry(w, h, d, 2, r));

/** A round knob on the front of a set, facing +x. */
function knob(f: TownForge, x: number, y: number, z: number, r: number) {
  const g = new THREE.CylinderGeometry(r * 0.8, r, r * 0.9, 10).rotateZ(-Math.PI / 2);
  f.dyed('#8a7355', () => f.add(plain(g.translate(x, y, z)), 'copper'));
}

/** Two rods in a V, as they stood on every set. */
function ears(f: TownForge, x: number, y: number, z: number, high: number, lean: number) {
  f.shaft([0.12, 0.07, 0.09], [x, y, z], 'iron', { seg: 8 });
  for (const s of [-1, 1])
    f.bar(V(x, y + 0.06, z), V(x - 0.1, y + high, z + s * high * 0.62 + lean), 0.02, 'sand', 3);
}

export interface Set {
  /** How wide and how high it is (m). */
  w: number;
  h: number;
  on: Programme;
  seed: number;
  wall?: OnWall;
  /** Rods on it, for one that has room over it. */
  ears?: boolean;
}

/** An old set standing at 0, 0, 0 and facing +x. `seed` (0 to 1) says which make it is. */
export function oldTv(f: TownForge, screens: Screens, s: Set) {
  const { w, h, seed } = s;
  const make = Math.floor(seed * 97) % 4;
  const d = Math.min(0.95, w * 0.62);
  if (make === 3 && w < 1.45) {
    // A ball on a foot, from when everybody thought of space.
    const r = Math.min(w, h * 0.94) / 2;
    f.shaft([r * 0.62, r * 0.4, h - r * 1.9], [-r, 0, 0], 'iron', { seg: 14 });
    // Cut open in front, with a dark rim round the glass.
    const shell = new THREE.SphereGeometry(r, 18, 9, 0, Math.PI * 2, 0.86, Math.PI - 0.86);
    f.dyed(seed > 0.5 ? PAINTED : '#b9a482', () =>
      f.add(plain(shell.rotateZ(-Math.PI / 2).translate(-r, h - r, 0)), 'sand'),
    );
    const rim = new THREE.TorusGeometry(r * 0.76, r * 0.09, 6, 22).rotateY(Math.PI / 2);
    f.add(plain(rim.translate(-r * 0.35, h - r, 0)), 'iron');
    screens.add(f, [-r * 0.42, h - r, 0], r * 1.5, r * 1.44, s.on, seed, s.wall, true);
    return;
  }
  const foot = make === 1 ? 0.1 : 0.03;
  const tall = h - foot;
  f.dyed(CASES[Math.floor(seed * 53) % CASES.length], () =>
    f.add(soft(d, tall, w, 0.09).translate(-d / 2, foot + tall / 2, 0), 'sand'),
  );
  // Its dark face, with the glass to the left of the knobs, or over them.
  f.add(
    plain(
      new RoundedBoxGeometry(0.08, tall - 0.14, w - 0.14, 1, 0.03).translate(0, foot + tall / 2, 0),
    ),
    'iron',
  );
  const panel = w * 0.19;
  const [gw, gh] = [w - 0.19 - panel, tall - 0.2];
  screens.add(f, [0.045, foot + tall / 2, panel / 2], gw, gh, s.on, seed, s.wall);
  const z = -w / 2 + 0.1 + panel / 2;
  for (const k of [0.8, 0.6]) knob(f, 0.08, foot + tall * k, z, Math.min(0.075, panel * 0.32));
  for (let i = 0; i < 4; i++)
    f.dyed('#8a6148', () =>
      f.box([0.03, 0.03, panel * 0.72], [0.05, foot + tall * (0.16 + i * 0.075), z], 'sand'),
    );
  if (foot > 0.05)
    for (const a of [-1, 1]) f.box([d * 0.8, foot, 0.07], [-d / 2, 0, a * w * 0.36], 'iron');
  if (s.ears) ears(f, -d * 0.5, h, 0, 0.8 + seed * 0.5, (seed - 0.5) * 0.4);
}

/** A wall of sets on iron shelves, `w` wide and facing +x, its foot at y 0: rows of these heights. */
export function tvWall(
  f: TownForge,
  screens: Screens,
  w: number,
  rows: readonly number[],
  seed: number,
) {
  const all = rows.reduce((a, b) => a + b, 0);
  const dice = (k: number) => (((seed * 0.377 + k * 0.618034) % 1) + 1) % 1;
  let y = 0;
  let n = 0;
  rows.forEach((row, j) => {
    // As many as fit, each as wide as it likes, and the row filled to its end.
    const sizes: number[] = [];
    for (let sum = 0; sum < w - row * 0.7; sum += sizes[sizes.length - 1])
      sizes.push(row * (0.98 + 0.42 * dice(n + sizes.length * 3 + j)));
    const fit = w / sizes.reduce((a, b) => a + b, 0);
    let z = w / 2;
    for (const size of sizes) {
      const wide = size * fit;
      const s = dice(n++);
      const h = (row - 0.14) * (0.88 + 0.12 * dice(n * 5));
      const mid = z - wide / 2;
      f.at(-0.1 * dice(n * 2), y + 0.08, mid, (dice(n * 7) - 0.5) * 0.14, () =>
        oldTv(f, screens, {
          w: wide - 0.09,
          h,
          seed: s,
          on: LISTING[n % LISTING.length],
          wall: [(-mid / w) * 2, ((y + row / 2) / all) * 2 - 1, (wide / w) * 2, (h / all) * 2],
          ears: j === rows.length - 1,
        }),
      );
      z -= wide;
    }
    f.box([0.95, 0.07, w], [-0.5, y, 0], 'iron');
    y += row;
  });
  for (const s of [-1, 1])
    for (const x of [-0.06, -0.92]) f.box([0.08, all + 0.1, 0.08], [x, 0, s * (w / 2)], 'iron');
}

/** The light of a wall of sets on what stands round it: its middle, the way it looks, its size. */
export interface Glow {
  at: THREE.Vector3;
  way: THREE.Vector3;
  power: number;
}

/** Lays that light over a metal's own, flickering as the pictures change. */
export function inTvLight<M extends THREE.MeshStandardMaterial>(mat: M, glows: readonly Glow[]): M {
  const own = mat.onBeforeCompile;
  const key = `${mat.customProgramCacheKey()}-tv${glows.length}`;
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (s, r) => {
    own.call(mat, s, r);
    s.uniforms.uTvAt = { value: glows.map((g) => g.at) };
    s.uniforms.uTvWay = {
      value: glows.map(({ way: w, power }) => new THREE.Vector4(w.x, w.y, w.z, power)),
    };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTvP; varying vec3 vTvN;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvTvP = position; vTvN = normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uTvAt[${glows.length}]; uniform vec4 uTvWay[${glows.length}]; varying vec3 vTvP; varying vec3 vTvN;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        for (int i = 0; i < ${glows.length}; i++) {
          vec3 d = uTvAt[i] - vTvP; float l = length(d) + 0.01; d /= l;
          float k = max(0.0, 0.15 + 0.85 * dot(normalize(vTvN), d)) * smoothstep(-0.1, 0.5, -dot(d, uTvWay[i].xyz));
          float beat = 0.84 + 0.16 * airNoise(vec2(uAirT * 3.1, float(i) * 9.0));
          totalEmissiveRadiance += (diffuseColor.rgb * 0.85 + 0.03) * vec3(1.0, 0.52, 0.2) * k * uTvWay[i].w * beat / (1.0 + 0.09 * l * l);
        }`,
      );
  };
  return mat;
}

/** The colour that light has where it lies on the sand. */
export const TV_GLOW = '#c27a34';
