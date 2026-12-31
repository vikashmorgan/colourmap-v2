/**
 * The Canyon Race's rock and sand (docs/specs/drive-canyon-race.md): the two walls and the dirt
 * between them, the bridge of stone, the cave, and the scree and dry bushes at the
 * foot of it all. The plan is lib/art/space-canyon-land.ts; the light is worked out once here,
 * from a sun high enough to reach the canyon's floor.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { onCommune } from '@/lib/art/space-canyon-commune';
import { blackAt } from '@/lib/art/space-canyon-dark';
import {
  besideCanyon,
  CANYON_BRIDGES,
  CANYON_LAND,
  CANYON_LENGTH,
  CAVE,
  type CanyonBridge,
  CLIFF,
  canyonAt,
  canyonEdge,
  canyonFloor,
  canyonHalf,
  canyonProfile,
  canyonReach,
  caveHalf,
  caveRoof,
  caveTop,
  clearOfWall,
  DECK,
  deckAt,
  drift,
  EXIT,
  GAP,
  HALL,
  hallAt,
  inCave,
  inPits,
  PASSAGE,
  PORTALS,
  passageRoof,
  roughAt,
  roundCanyon,
  SCREE,
  SHACK,
  type Side,
  SKYLIGHTS,
  SPLITS,
  type Split,
  STREAM,
  streamAt,
  streamShore,
  WATER,
  wallFoot,
  wallHigh,
} from '@/lib/art/space-canyon-land';
import { CROSSINGS, crossingLines } from '@/lib/art/space-canyon-pipes';
import { HULL, HULLS, hullMiddle, inHull } from '@/lib/art/space-canyon-ship';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';
import { chance } from './mars-land';
import { later } from './slices';

/** The canyon's own sun: the real one's bearing, but high enough to send shafts to the floor. */
const HIGH = 0.72;
export const CANYON_SUN = new THREE.Vector3(0.95, HIGH, -0.42).normalize();

const { lerp } = THREE.MathUtils;
/** 0 to 1 as x goes from a to b, whichever is the bigger. */
const smoothstep = (x: number, a: number, b: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const ridge = (x: number, z: number) => 1 - Math.abs(2 * drift(x, z) - 1);

/* ── The light, worked out once ────────────────────────────── */

const CELL = 10;
let tops: { w: number; h: number; at: Float32Array } | null = null;
/** How high the land stands in squares, for the shadows it throws. */
function topsOf() {
  if (tops) return tops;
  const { x0, x1, z0, z1 } = CANYON_LAND;
  const [w, h] = [Math.ceil((x1 - x0) / CELL), Math.ceil((z1 - z0) / CELL)];
  const at = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      at[j * w + i] = canyonFloor(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL) ?? 0;
  tops = { w, h, at };
  return tops;
}

/** What stands over the way and throws a shadow on it, as balls, laid out as the sun sees them. */
const ACROSS_SUN = new THREE.Vector3(0, 1, 0).cross(CANYON_SUN).normalize();
const UP_SUN = CANYON_SUN.clone().cross(ACROSS_SUN);
const SUN_CELL = 24;
type Ball = [number, number, number, number];
let balls: Map<number, Ball[]> | null = null;
function ballsOf() {
  if (balls) return balls;
  const all: Ball[] = [];
  for (const c of CROSSINGS)
    for (const line of crossingLines(c))
      for (let i = 1; i < line.length; i++) {
        const [p, q] = [line[i - 1], line[i]];
        const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / (c.r * 1.4));
        for (let k = 0; k < n; k++)
          all.push([
            lerp(p[0], q[0], k / n),
            lerp(p[1], q[1], k / n),
            lerp(p[2], q[2], k / n),
            c.r * 1.15,
          ]);
      }
  for (const p of SPLITS) {
    if (inCave(p.from) > 0) continue;
    for (let s = p.from; s <= p.to; s += p.half)
      for (let y = 0; y < p.high * 0.95; y += p.half * 0.8) {
        const [x, z] = besideCanyon(s, p.off);
        all.push([x, canyonProfile(s, p.off) + y, z, p.half * 0.95]);
      }
  }
  for (const b of CANYON_BRIDGES)
    for (let i = 0; i <= 40; i++) {
      const [x, y, z] = deckAt(b, i / 40);
      all.push([x, y - 1, z, b.kind === 'stone' ? 6.5 : 2.6]);
    }
  for (const h of HULLS)
    for (let way = 12; way < h.long; way += 10) all.push([...hullMiddle(h, way).at, HULL.r - 1]);
  const made = new Map<number, Ball[]>();
  for (const b of all) {
    const v = new THREE.Vector3(b[0], b[1], b[2]);
    const [u, w] = [v.dot(ACROSS_SUN), v.dot(UP_SUN)];
    const far = b[3] + 6;
    for (let i = Math.floor((u - far) / SUN_CELL); i <= Math.floor((u + far) / SUN_CELL); i++)
      for (let j = Math.floor((w - far) / SUN_CELL); j <= Math.floor((w + far) / SUN_CELL); j++) {
        const k = i * 4099 + j;
        made.set(k, [...(made.get(k) ?? []), b]);
      }
  }
  balls = made;
  return made;
}
/** How much of the sun gets past the pipes, pillars and bridges to a point. */
function pastBalls(x: number, y: number, z: number): number {
  const u = x * ACROSS_SUN.x + y * ACROSS_SUN.y + z * ACROSS_SUN.z;
  const w = x * UP_SUN.x + y * UP_SUN.y + z * UP_SUN.z;
  let free = 1;
  for (const [bx, by, bz, r] of ballsOf().get(
    Math.floor(u / SUN_CELL) * 4099 + Math.floor(w / SUN_CELL),
  ) ?? []) {
    const on = (bx - x) * CANYON_SUN.x + (by - y) * CANYON_SUN.y + (bz - z) * CANYON_SUN.z;
    // What stands inside or on the ball is the thing itself.
    if (on < r * 1.9) continue;
    const d = Math.hypot(
      bx * ACROSS_SUN.x + by * ACROSS_SUN.y + bz * ACROSS_SUN.z - u,
      bx * UP_SUN.x + by * UP_SUN.y + bz * UP_SUN.z - w,
    );
    free = Math.min(free, smoothstep(d, r - 2, r + 3));
  }
  return free;
}

const FLAT = Math.hypot(CANYON_SUN.x, CANYON_SUN.z);
/** The way to the sun, for each metre along the ground. */
const SUN_X = CANYON_SUN.x / FLAT;
const SUN_Z = CANYON_SUN.z / FLAT;
const SUN_UP = CANYON_SUN.y / FLAT;
/** How much of the sun reaches a point over the desert floor, 0 to 1, soft at the shadow's edge. */
function sunAt(x: number, y: number, z: number): number {
  const { w, h, at } = topsOf();
  let free = pastBalls(x, y, z);
  for (let d = 14; d < 330; d += 9) {
    const u = (x + SUN_X * d - CANYON_LAND.x0) / CELL - 0.5;
    const v = (z + SUN_Z * d - CANYON_LAND.z0) / CELL - 0.5;
    const i = Math.floor(u);
    const j = Math.floor(v);
    if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) break;
    const a = u - i;
    const b = v - j;
    const k = j * w + i;
    const top = lerp(lerp(at[k], at[k + 1], a), lerp(at[k + w], at[k + w + 1], a), b);
    free = Math.min(free, 0.5 + (y + SUN_UP * d - top) / (4 + d * 0.09));
    if (free <= 0) return 0;
  }
  return Math.min(1, free);
}

/** The sun as it falls into the cave: steeper, so its rays reach the floor. */
export const CAVE_SUN = new THREE.Vector3(0.62, 1, -0.4).normalize();
/** Each hole in the roof: its middle there, and how wide. */
export const HOLES = SKYLIGHTS.map((h) => {
  const [x, z] = besideCanyon(h.s, h.off);
  return { x, y: caveRoof(h.s, h.off), z, r: h.r };
});
/** The sun through the holes on a place in the cave, and the light it throws round where it lands. */
function raysAt(x: number, y: number, z: number): [number, number] {
  let [sun, near] = [0, 0];
  for (const h of HOLES) {
    const down = (h.y - y) / CAVE_SUN.y;
    const d = Math.hypot(h.x - CAVE_SUN.x * down - x, h.z - CAVE_SUN.z * down - z);
    if (d > 90) continue;
    sun = Math.max(sun, smoothstep(d, h.r * 1.25, h.r * 0.75));
    near += 0.5 * (h.r / 10) * Math.exp(-Math.max(0, d - h.r) / 17);
  }
  return [sun, near];
}

/** The warm light of the stream, the miners' lamps and the yellow crystals on a place. */
function warmAt(s: number, off: number, up: number): number {
  const deep = inCave(s);
  if (deep < -60) return 0;
  const near = Math.hypot(Math.max(0, streamShore(s, off)), up);
  const stream = 0.95 * Math.exp(-near / 8) + 0.13 * Math.exp(-near / 26);
  const edge = Math.max(0, caveHalf(s) - Math.abs(off));
  // Pools of lamplight with the dark between them.
  const pool = 0.5 + 0.5 * Math.cos(((s - CAVE.from - 42) / 41) * Math.PI * 2);
  const lamps =
    smoothstep(s, CAVE.from - 10, CAVE.from + 40) *
    (1 - smoothstep(s, 4420, 4500)) *
    (0.01 + (0.04 + 0.34 * pool ** 2) * Math.exp(-edge / 13));
  const hall = hallAt(s) * (0.09 + 0.36 * Math.exp(-edge / 13));
  let tunnels = 0;
  for (const p of PORTALS) {
    const along = Math.abs(s - p.s);
    if (along > 90) continue;
    const across = Math.abs(off - p.side * (canyonHalf(s) + 9));
    tunnels += 0.55 * Math.exp(-Math.hypot(along, across, up * 0.7) / 15);
  }
  return smoothstep(deep, -60, 30) * (stream + lamps + hall + tunnels);
}

/** The light on a place: sun, sky, warm. `open`: 1 out under the sky, 0 where the cave covers it. */
export function canyonLight(
  p: readonly [number, number, number],
  s: number,
  off: number,
  open: number,
): [number, number, number] {
  const roof = passageRoof(s, off);
  if (roof !== null && p[1] < roof) {
    // In the abandoned passage: the sun in there is drawn by itself (canyon-passage.ts).
    const end = Math.min(s - PASSAGE.from, PASSAGE.to - s);
    return [0, 0.34 + 0.6 * Math.exp(-end / 15), 0.05];
  }
  // In the broken ship too (canyon-ship.ts).
  if (inHull(s, off, p[1])) return [0, 0.3, 0.05];
  const deep = inCave(s);
  if (deep <= 0 || open >= 1) return [sunAt(p[0], p[1] + 1, p[2]), 1, warmAt(s, off, p[1])];
  const up = p[1] - canyonProfile(s, 0);
  const shut = Math.exp(-deep / 42) * 0.8 + 0.022 + 0.023 * hallAt(s);
  // Its far mouth looks into bright dust, which shines in a little way.
  const out = 0.5 * Math.exp(-(CAVE.to - s) / 55);
  const [sun, near] = raysAt(...p);
  // The dark passage is painted as if it were lit: the air puts it out again, all but your own lamp
  // (mars-air.ts), so what the lamp finds has its full colour.
  const bare = 0.85 * blackAt(s);
  return [sun, lerp(Math.min(1.2, shut + near + out + bare), 1, open), warmAt(s, off, up)];
}
const lightAt = canyonLight;

/* ── The skin ──────────────────────────────────────────────── */

/**
 * For what still water mirrors: it lies upside down under the water, with the ground of the desert in
 * between. So it is told to be as near as the water's own skin (`w` is its place in the world),
 * keeping its order among itself.
 */
export const MIRRORED = `
  {
    float over = cameraPosition.y - (${(MARS_GROUND + WATER).toFixed(1)});
    float down = cameraPosition.y - w.y;
    if (gl_Position.w > 0.0 && over > 0.0 && down > over) {
      vec4 onSkin = projectionMatrix * viewMatrix * vec4(mix(cameraPosition, w.xyz, over / down), 1.0);
      float near = onSkin.z / onSkin.w;
      gl_Position.z = gl_Position.w * (near + 0.05 * max(0.0, gl_Position.z / gl_Position.w - near) + 1e-6);
    }
  }`;

const skins: {
  land?: THREE.MeshLambertMaterial;
  over?: THREE.MeshLambertMaterial;
  under?: THREE.MeshLambertMaterial;
} = {};

/**
 * Sandstone and dirt in one. `aLit` is the light on a corner (sun, sky, warm); `aKind.x` metres to
 * the side of the way, `aKind.y` 0 on the dirt to 1 on bare rock.
 */
/** `under`: for the copy the water mirrors. */
export function canyonSkin(lies: 'land' | 'over' | 'under' = 'over'): THREE.MeshLambertMaterial {
  const was = skins[lies];
  if (was) return was;
  const mat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    side: lies === 'land' ? THREE.FrontSide : THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aLit; attribute vec2 aKind; varying vec3 vLit; varying vec2 vKind;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit; vKind = aKind;');
    if (lies === 'under')
      s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>\n{ vec4 w = modelMatrix * vec4(transformed, 1.0); ${MIRRORED} }`,
      );
  };
  mat.customProgramCacheKey = () => `canyon-rock-${lies}`;
  const skin = inAir(mat, {
    key: 'canyon',
    ownSand: true,
    flat: true,
    uniforms: {
      uCanyonSun: { value: CANYON_SUN },
      uDunes: SAND.uDunes,
      uHoles: {
        value: HOLES.map((h) => new THREE.Vector4(h.x, h.y - WATER, h.z, h.r)),
      },
    },
    pars: `varying vec3 vLit; varying vec2 vKind; float vOpen = 0.0; uniform vec3 uCanyonSun; uniform vec4 uHoles[${HOLES.length}]; ${SAND_GLSL}
      float ridged(vec2 p){ return 1.0 - abs(2.0 * airNoise(p) - 1.0); }
      vec2 loose(vec2 c){ return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 437.585); }
      // Broken stones lying side by side: how far from a stone's middle (0) to its edge (1), which
      // stone, and which way from its middle.
      vec4 stones(vec2 p){
        vec2 c = floor(p - 0.5); vec4 best = vec4(9.0, 0.0, 0.0, 0.0);
        for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
          vec2 g = c + vec2(float(i), float(j)); vec2 o = loose(g);
          vec2 d = p - g - 0.25 - 0.5 * o; float a = o.x * 6.3; vec2 e = mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
          e.x *= 1.0 + 0.8 * o.y;
          // Flat sides and corners, no two alike.
          float l = max(max(abs(e.x) + 0.2 * e.y, abs(e.y) - 0.25 * e.x), 0.74 * abs(e.x - e.y * (0.6 + 0.6 * o.y))) / (0.2 + 0.34 * o.x);
          if (l < best.x) best = vec4(l, o.y, d);
        }
        return best;
      }`,
    colour: `
      float overWater = vAirP.y - (${(MARS_GROUND + WATER).toFixed(1)});
      // Under still water there is no floor to see, only what the water mirrors.
      if (vKind.y < -0.25 && abs(overWater) < 2.0 && overWater * sign(uCanyonSun.y) < 0.0) discard;
      // The sky falls in through the holes in the cave's roof.
      if (vKind.x > 150.0 && abs(overWater) > 24.0) for (int i = 0; i < ${HOLES.length}; i++) {
        vec4 h = uHoles[i];
        float over = abs(overWater) - h.y;
        if (over < -24.0) continue;
        float wide = h.w * (over > 14.0 ? 2.4 : 1.0) * (0.72 + 0.55 * airNoise(vAirP.xz * 0.23));
        if (distance(vAirP.xz, h.xz) < wide) ${lies === 'under' ? 'vOpen = 1.0' : 'discard'};
      }`,
    emissive: `
      vec3 geo = normalize((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz) * (gl_FrontFacing ? 1.0 : -1.0);
      float far = length(vAirP - cameraPosition);
      float near = smoothstep(420.0, 60.0, far);
      float steep = 1.0 - smoothstep(0.55, 0.86, abs(geo.y));
      // Read across the face, so nothing smears down it.
      vec2 run = abs(geo.x) > abs(geo.z) ? vec2(vAirP.z, vAirP.y) : vec2(vAirP.x, vAirP.y);
      // Long beds, broad and fine, a little tilted.
      float lay = vAirP.y + 0.05 * vAirP.x - 0.035 * vAirP.z + 5.0 * airNoise(vAirP.xz * 0.02);
      float bed = airNoise(vec2(lay * 0.075, 3.0)) * 0.55 + airNoise(vec2(lay * 0.33, run.x * 0.006)) * 0.3 + airNoise(vec2(lay * 1.3, run.x * 0.02)) * 0.15;
      // On a ceiling a bed is one broad patch, not a line.
      float lines = 0.35 + 0.65 * smoothstep(0.35, 0.8, steep);
      float patches = airNoise(vAirP.xz * 0.045 + vAirP.y * 0.02);
      float layer = mix(0.25 + 0.5 * patches, mix(0.46, bed, 0.58), lines);
      vec3 rock = mix(vec3(0.135, 0.068, 0.040), vec3(0.265, 0.152, 0.092), smoothstep(0.22, 0.60, layer));
      rock = mix(rock, vec3(0.375, 0.245, 0.158), smoothstep(0.54, 0.80, layer));
      // The face stands in tall blocks, each its own brown.
      float col = run.x * 0.055 + 1.3 * airNoise(vec2(run.x * 0.02, run.y * 0.011));
      float block = fract(sin(floor(col) * 12.99 + floor(run.y * 0.021 + 3.0 * fract(floor(col) * 0.618)) * 78.2) * 437.6);
      rock *= mix(1.0, 0.66 + 0.62 * block, steep);
      // Tall joints down the walls, and dark varnish washed down from the rim.
      float joint = ridged(vec2(run.x * 0.075 + 0.6 * airNoise(run * 0.03), run.y * 0.006));
      float thin = ridged(vec2(run.x * 0.31 + airNoise(run * 0.08), run.y * 0.022 + 7.0));
      float crack = smoothstep(0.86, 1.0, joint) * smoothstep(0.3, 0.7, airNoise(run * vec2(0.05, 0.03) + 3.0)) + 0.5 * smoothstep(0.88, 1.0, thin) * near * smoothstep(0.35, 0.7, airNoise(run * 0.06));
      float wash = smoothstep(0.50, 0.80, airNoise(vec2(run.x * 0.16, run.y * 0.012 + 5.0)) * 0.65 + airNoise(vec2(run.x * 0.6, run.y * 0.03)) * 0.35);
      float seam = smoothstep(0.10, 0.0, min(fract(col), 1.0 - fract(col))) * smoothstep(0.25, 0.6, airNoise(run * 0.04 + 11.0));
      rock *= 1.0 - steep * min(0.86, 0.42 * wash + 0.55 * min(1.0, crack) + 0.45 * seam);
      float grit = airNoise(run * 0.9) * 0.5 + airNoise(run * 2.7 + 9.0) * 0.5;
      rock *= mix(1.0, 0.70 + 0.6 * grit, smoothstep(170.0, 25.0, far));
      // The dirt: the desert's sand, beaten pale where they race, stony along the walls.
      vec3 sand = mix(marsSand(vAirP.xz, far), vec3(0.30, 0.182, 0.112), 0.35) * 0.72;
      float way = smoothstep(40.0, 16.0, abs(vKind.x) + 9.0 * (airNoise(vAirP.xz * 0.05) - 0.5));
      sand = mix(sand, vec3(0.235, 0.140, 0.087), 0.55);
      sand = mix(sand, vec3(0.285, 0.182, 0.118) * (0.62 + 0.5 * airNoise(vAirP.xz * 0.35) * airNoise(vAirP.xz * 0.06 + 4.0) * 2.0), 0.78 * way);
      // Ruts, long along the way.
      float rut = ridged(vec2(vKind.x * 0.16 + 0.8 * airNoise(vAirP.xz * 0.02), 2.0));
      sand *= 1.0 - 0.34 * way * smoothstep(0.80, 1.0, rut) * near;
      float gravel = airNoise(vAirP.xz * 1.7) * 0.6 + airNoise(vAirP.xz * 4.1) * 0.4;
      sand *= mix(1.0, 0.72 + 0.56 * gravel, (1.0 - 0.6 * way) * smoothstep(130.0, 15.0, far));
      // Rubble: thick at the foot of the walls, thinning out toward the way.
      float foot = smoothstep(-0.02, 0.34, vKind.y + 0.55 * (airNoise(vAirP.xz * 0.055 + 8.0) - 0.42)) * step(vKind.y, 0.98);
      float px0 = length(fwidth(vAirP.xz));
      vec4 st1 = stones(vAirP.xz * 0.36); vec4 st2 = stones(vAirP.xz * 0.95 + 5.0);
      float lies1 = step(1.0 - 0.8 * foot, st1.y) * (1.0 - smoothstep(0.9, 1.0, st1.x)) * smoothstep(1.5, 0.4, px0);
      float lies2 = step(1.0 - 0.04 - 0.72 * foot, st2.y) * (1.0 - smoothstep(0.86, 1.0, st2.x)) * smoothstep(0.55, 0.15, px0);
      vec4 st = lies1 > 0.0 ? st1 : st2;
      float tilt = dot(normalize(st.zw + 1e-4), normalize(uCanyonSun.xz));
      sand *= 1.0 - 0.5 * foot * smoothstep(0.75, 0.3, airNoise(vAirP.xz * 0.5)) * near;
      // Each throws a little shade away from the sun.
      sand *= 1.0 - 0.45 * foot * near * smoothstep(1.7, 1.0, st1.x) * step(1.0 - 0.8 * foot, st1.y) * max(0.0, -tilt);
      vec3 slab = mix(vec3(0.13, 0.078, 0.05), vec3(0.33, 0.225, 0.152), fract(st.y * 17.3)) * (1.0 + 0.45 * tilt * smoothstep(0.35, 0.95, st.x));
      sand = mix(sand, slab, max(lies1, lies2 * 0.8));
      float ragged = airNoise(vAirP.xz * 0.12) * 0.6 + airNoise(vAirP.xz * 0.5) * 0.4;
      float bare = smoothstep(0.35, 0.65, vKind.y + 0.5 * (ragged - 0.5)) * (1.0 - 0.75 * smoothstep(0.80, 0.97, geo.y));
      diffuseColor.rgb = mix(sand, rock, bare);
      // Relief too fine to be cut: beds, joints and grit catch the light.
      // (Only as fine as this picture can hold, or it breaks into squares.)
      float px1 = length(fwidth(vAirP));
      float fine1 = smoothstep(0.34, 0.08, px1);
      float mid1 = smoothstep(1.4, 0.3, px1);
      float high = bare * (1.3 * (bed - 0.5) * lines * mid1 + 0.9 * airNoise(run * 0.35) * mid1 - 1.5 * seam * steep * mid1 + 1.1 * block * steep * mid1 + 0.34 * (grit - 0.5) * fine1)
        + (1.0 - bare) * (0.10 * gravel * fine1 - 0.22 * way * rut * mid1);
      // Where the face it reads across changes, the slope between two pixels means nothing.
      float across = step(abs(geo.z), abs(geo.x));
      vec3 px = dFdx(-vViewPosition); vec3 py = dFdy(-vViewPosition);
      vec3 r1 = cross(py, normal); vec3 r2 = cross(normal, px); float det = dot(px, r1);
      vec3 grad = sign(det) * (dFdx(high) * r1 + dFdy(high) * r2);
      // Edge-on, a slope this small would be read as a wall.
      grad *= step(fwidth(across), 0.0);
      grad *= min(1.0, 0.9 * abs(det) / max(length(grad), 1e-6));
      // (Never nothing at all: that is a black dot.)
      normal = normalize((abs(det) + 1e-7) * normal - grad);`,
    light: `
      vec3 cn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
      float face = max(dot(cn, uCanyonSun), 0.0);
      // The sun and the sky go with the hour; lamps burn on.
      vec3 hour = marsLit(vec3(1.0));
      vec3 sky = mix(vec3(0.36, 0.225, 0.16), vec3(0.80, 0.575, 0.42), 0.5 + 0.5 * cn.y);
      // Lit rock throws its own warm light across onto the shaded side.
      vec3 bounce = vec3(0.34, 0.155, 0.075) * (0.55 - 0.45 * cn.y);
      // The sun's share is worked out per corner; what is left over are the lamps of the bikes.
      vec3 lamps = reflectedLight.directDiffuse;
      #if NUM_DIR_LIGHTS > 0
        lamps -= saturate(dot(normal, directionalLights[0].direction)) * directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb);
      #endif
      reflectedLight.directDiffuse = max(lamps, 0.0) + diffuseColor.rgb * vec3(2.65, 1.98, 1.30) * face * smoothstep(0.0, 1.0, vLit.x) * (1.0 - 0.6 * uLate) * hour;
      reflectedLight.indirectDiffuse = diffuseColor.rgb * ((sky + bounce) * vLit.y * (1.0 - 0.45 * uLate) * hour + vec3(3.1, 1.45, 0.52) * vLit.z);
      if (vOpen > 0.5) { reflectedLight.directDiffuse = vec3(0.0); reflectedLight.indirectDiffuse = vec3(0.5, 0.17, 0.03); }`,
  });
  skins[lies] = skin;
  return skin;
}

/** A surface built corner by corner, each with its light. */
class Sheet {
  pos: number[] = [];
  lit: number[] = [];
  kind: number[] = [];
  index: number[] = [];

  put(p: readonly [number, number, number], lit: readonly number[], off: number, rock: number) {
    this.pos.push(...p);
    this.lit.push(lit[0], lit[1], lit[2]);
    this.kind.push(off, rock);
  }

  /** Joins rows of `n` corners each, laid one after the other from corner `from`. */
  weave(rows: number, n: number, from = 0, round = false) {
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < (round ? n : n - 1); i++) {
        const a = from + j * n + i;
        const b = from + j * n + ((i + 1) % n);
        this.index.push(a, b, a + n, b, b + n, a + n);
      }
  }

  mesh(skinned = canyonSkin()): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aLit', new THREE.Float32BufferAttribute(this.lit, 3));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.kind, 2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return new THREE.Mesh(g, skinned);
  }
}

/* ── The walls and the dirt ────────────────────────────────── */

const ROWS = {
  floor: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.72, 0.86, 1],
  scree: [0.2, 0.42, 0.68, 1],
  cliff: [0.08, 0.16, 0.24, 0.32, 0.36, 0.45, 0.56, 0.62, 0.68, 0.75, 0.82, 0.9, 1],
  top: [0.04, 0.12, 0.25, 0.45, 0.7, 1],
};

/** How far the wall's face stands back from its plan here (m): buttresses, joints and ledges. */
function carve(x: number, y: number, z: number): number {
  const big = 21 * (drift(x * 0.021 + 5, z * 0.021) - 0.42);
  // Blocks have come away along straight joints, leaving corners.
  const block = 7 * smoothstep(drift(x * 0.047 + 3, z * 0.047 + 20), 0.44, 0.56);
  const joint = 9 * smoothstep(ridge(x * 0.05, z * 0.05 + 9), 0.8, 1);
  const small = 4 * (drift(x * 0.13, z * 0.13 + y * 0.018) - 0.5);
  const beds = 3.4 * (drift(y * 0.11, 4) - 0.5) + 2 * (drift(y * 0.31, 8) - 0.5);
  return Math.max(-7, big) - 2 + block * 0.8 + joint + small + beds;
}

/** The stretch of the cave where still water lies. */
/** The stretch of cave whose still water mirrors it. */
export const MIRROR = { from: 4330, to: 5160 };

/** A corner of the land beside the loop: where it is, and how bare the rock is there. */
function corner(s: number, off: number): { p: [number, number, number]; rock: number } {
  const side = off < 0 ? -1 : 1;
  const d = Math.abs(off);
  const w = canyonHalf(s);
  const [a, b] = wallFoot(s, side);
  const y = canyonProfile(s, off);
  const wall = smoothstep(d, a - 10, a + 5) * (1 - smoothstep(d, b, b + 60));
  const [x, z] = besideCanyon(s, off);
  const back = wall * carve(x, y, z) * smoothstep(wallHigh(s, side), 10, 60);
  const [px, pz] = besideCanyon(s, off + side * back);
  const lumps = d > w * 0.9 && d < a ? 2.6 * (drift(x * 0.16, z * 0.16) - 0.45) : 0;
  const mesa =
    d > b ? 9 * (drift(x * 0.03, z * 0.03) - 0.5) * smoothstep(d, b, b + 30) * roughAt(s, off) : 0;
  // Marked under 0 where still water may lie.
  const wet = s > MIRROR.from && s < HALL.to + 30 && d < w ? 1 : 0;
  // Where the floor breaks off under the mine's mouth the bare rock shows.
  const broken =
    smoothstep(s, GAP.from - 5, GAP.from) * (1 - smoothstep(s, GAP.from + 12, GAP.from + 34));
  return {
    p: [px, y + lumps + mesa, pz],
    rock: Math.max(broken, smoothstep(d, w + 4, a + 2)) - wet,
  };
}

/** Metres of canyon to one drawing, so what is behind you costs nothing. */
const PIECE = 505;

export function walls(step = 6): THREE.Group {
  const group = new THREE.Group();
  const pieces = Math.round(CANYON_LENGTH / PIECE);
  for (let k = 0; k < pieces; k++)
    later(() => {
      const from = (k / pieces) * CANYON_LENGTH;
      const long = CANYON_LENGTH / pieces;
      const cols = Math.round(long / step);
      const sheet = new Sheet();
      let n = 0;
      for (let c = 0; c <= cols; c++) {
        const s = from + (c / cols) * long;
        const w = canyonHalf(s);
        const row = (side: Side) => {
          const far = canyonReach(s, side);
          const [a, b] = wallFoot(s, side);
          return [
            ...ROWS.floor.map((u) => u * w),
            ...ROWS.scree.map((u) => lerp(w, a, u)),
            ...ROWS.cliff.map((u) => lerp(a, b, u)),
            ...ROWS.top.map((u) => lerp(b, far + 8, u)),
          ].map((d) => d * side);
        };
        const offs = [...row(-1).reverse(), 0, ...row(1)];
        n = offs.length;
        for (const off of offs) {
          const { p, rock } = corner(s, off);
          sheet.put(p, lightAt(p, s, off, Math.abs(off) > caveHalf(s) + 4 ? 1 : 0), off, rock);
        }
      }
      sheet.weave(cols + 1, n);
      // Seen from the canyon's side only.
      sheet.index.reverse();
      const m = sheet.mesh(canyonSkin('land'));
      m.userData.canyon = k;
      group.add(m);
    });
  return group;
}

/* ── The bridge of stone ───────────────────────────────────── */

const AROUND = 14;
/**
 * A beam of living rock from wall to wall: `line` is its middle by u (0 right, 1 left), `size` half
 * its height and half its depth there. `flat` cuts its top off for people to stand on.
 */
function beam(
  s: number,
  line: (u: number) => [number, number, number],
  size: (u: number) => [number, number],
  flat?: (u: number) => number,
  n = 40,
): THREE.Mesh {
  const yaw = canyonAt(s).yaw;
  const sheet = new Sheet();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const [x, y, z] = line(u);
    const [x1, y1, z1] = line(Math.min(1, u + 0.02));
    const [x0, y0, z0] = line(Math.max(0, u - 0.02));
    const run = Math.hypot(x1 - x0, z1 - z0, y1 - y0) || 1;
    const flatRun = Math.hypot(x1 - x0, z1 - z0) / run;
    const lift = (y1 - y0) / run;
    const across = [(x1 - x0) / run, (z1 - z0) / run];
    const [tall, deep] = size(u);
    for (let k = 0; k < AROUND; k++) {
      const a = (k / AROUND) * Math.PI * 2;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      // Squarer than round, as broken stone is.
      const q = 1 / (Math.abs(ca) ** 3 + Math.abs(sa) ** 3) ** (1 / 3);
      const seed = [x * 0.09 + ca * 1.4, z * 0.09 + sa * 1.4 + y * 0.05];
      const worn =
        0.76 + 0.52 * drift(seed[0], seed[1]) - 0.16 * ridge(seed[0] * 2.1, seed[1] * 2.1);
      const up = sa * q * tall * worn;
      const out = ca * q * deep * worn;
      const px = x + Math.sin(yaw) * out - across[0] * lift * up;
      const pz = z + Math.cos(yaw) * out - across[1] * lift * up;
      let py = y + up * flatRun;
      if (flat) py = Math.min(py, flat(u) + 0.25 * (drift(px * 0.5, pz * 0.5) - 0.8));
      const p: [number, number, number] = [px, py, pz];
      const under = smoothstep(-sa, -0.2, 0.9);
      sheet.put(p, [under > 0.5 ? 0 : sunAt(px, py + 2, pz), 0.95 - 0.35 * under, 0], 200, 1);
    }
  }
  sheet.weave(n + 1, AROUND, 0, true);
  const m = sheet.mesh();
  m.userData.arch = s;
  return m;
}

/** A bridge of stone: an arch with a worn way over its back. */
export function stoneBridge(b: CanyonBridge): THREE.Mesh {
  const thick = 9;
  const wide = DECK.stone * 1.9;
  const line = (u: number): [number, number, number] => {
    // On into the rock at both ends.
    const v = -0.12 + 1.24 * u;
    const [x, y, z] = deckAt(b, v);
    return [x, y - thick * (0.42 + 1.5 * Math.abs(v * 2 - 1) ** 3), z];
  };
  const size = (u: number): [number, number] => {
    const k = Math.abs((-0.12 + 1.24 * u) * 2 - 1);
    return [thick * (0.62 + 1.6 * k ** 3), wide * (1 + 0.5 * k ** 3)];
  };
  return beam(b.s, line, size, (u) => deckAt(b, -0.12 + 1.24 * u)[1]);
}

/* ── What stands in the middle ─────────────────────────────── */

/** A fin or a pillar of rock left standing in the way: cut like the walls, and thicker at its foot. */
export function split(p: Split): THREE.Mesh {
  const sheet = new Sheet();
  const inside = inCave(p.from) > 0;
  const long = p.to - p.from;
  const n = Math.max(34, Math.round((long * 2 + p.half * 6.3) / 3.4));
  const run = long * 2 + p.half * Math.PI * 2;
  const rows = 17;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i < n; i++) {
      // Round its outline: up one side, round the end, down the other.
      let d = (i / n) * run;
      let [ds, dw, ns, no] = [0, 0, 0, 0];
      const cap = p.half * Math.PI;
      if (d < long) [ds, dw, ns, no] = [d, 1, 0, 1];
      else if (d < long + cap) {
        const a = (d - long) / p.half;
        [ds, dw, ns, no] = [long, Math.cos(a), Math.sin(a), Math.cos(a)];
      } else if (d < 2 * long + cap) [ds, dw, ns, no] = [2 * long + cap - d, -1, 0, -1];
      else {
        d -= 2 * long + cap;
        const a = d / p.half;
        [ds, dw, ns, no] = [0, -Math.cos(a), -Math.sin(a), -Math.cos(a)];
      }
      const s0 = p.from + ds;
      const base = canyonProfile(s0, p.off);
      const [x0, z0] = besideCanyon(s0, p.off + dw * p.half);
      const roof = inside ? caveRoof(s0, p.off) + 5 - base : 0;
      const tall = inside ? roof : p.high * (0.78 + 0.44 * drift(x0 * 0.05, z0 * 0.05));
      const y = base - 3 + (tall + 3) * v ** 0.9;
      // A wide foot, a waist where the wind has cut it, and shoulders; columns open into the roof.
      const waist = inside
        ? 2.6 * Math.abs(v - 0.5) ** 2.2 * 2.4
        : 0.24 * (1 - v) ** 4 - 0.2 * Math.sin(v * 3.1) * (0.5 + drift(p.from, 2));
      const worn =
        11 * (drift(x0 * 0.09 + 4, z0 * 0.09 + y * 0.035) - 0.5) +
        5 * (smoothstep(drift(x0 * 0.15 + y * 0.02, z0 * 0.15), 0.42, 0.58) - 0.5) +
        3.4 * (drift(y * 0.13, 3 + p.from) - 0.5) -
        3 * smoothstep(ridge(x0 * 0.16, z0 * 0.16), 0.7, 1);
      const shut = !inside && j === rows ? -p.half * 0.55 : 0;
      const out = Math.max(-p.half * 0.6, p.half * waist + worn * Math.min(1, p.half / 9) + shut);
      const [x, z] = besideCanyon(s0 + ns * (p.half + out), p.off + no * (p.half + out));
      const sunk = canyonProfile(s0 + ns * (p.half + out), p.off + no * (p.half + out)) - 4;
      const at: [number, number, number] = [x, lerp(Math.min(y, sunk), y, Math.min(1, v * 5)), z];
      // It stands in its own shade on the side away from the sun; the shader's own face does that.
      sheet.put(at, lightAt(at, s0, p.off, inside ? 0 : 1), 200, 1);
    }
  }
  sheet.weave(rows + 1, n, 0, true);
  if (!inside) {
    // Its top: every corner to the middle line.
    const last = rows * n;
    const top = sheet.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const k = (last + i) * 3;
      const at = onCanyonLine(p, sheet.pos[k], sheet.pos[k + 2]);
      const c: [number, number, number] = [at[0], sheet.pos[k + 1] + 1.5, at[1]];
      sheet.put(c, [1, 1, 0], 200, 1);
    }
    for (let i = 0; i < n; i++) {
      const j2 = (i + 1) % n;
      sheet.index.push(last + i, last + j2, top + i, last + j2, top + j2, top + i);
    }
  }
  const m = sheet.mesh();
  m.userData.split = p.from;
  return m;
}
/** The nearest place on a split's own middle line. */
function onCanyonLine(p: Split, x: number, z: number): [number, number] {
  let best: [number, number] = [x, z];
  let d = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= 12; i++) {
    const q = besideCanyon(lerp(p.from, p.to, i / 12), p.off);
    const l = Math.hypot(q[0] - x, q[1] - z);
    if (l < d) [best, d] = [q, l];
  }
  return best;
}

/* ── The cave ──────────────────────────────────────────────── */

/** A place on the cave's vault, `u` from its right foot (-1) to its left (1): hung with rough rock. */
export function vaultAt(s: number, u: number): [number, number, number] {
  // Even steps round the curve, not along the floor.
  const k = Math.sin((u * Math.PI) / 2);
  const off = k * caveHalf(s);
  const y = caveRoof(s, off);
  const [x, z] = besideCanyon(s, off);
  const rough =
    13 * (drift(x * 0.045, z * 0.045 + y * 0.03) - 0.5) +
    8 * (ridge(x * 0.09 + y * 0.05, z * 0.09) - 0.6) +
    5 * (smoothstep(drift(x * 0.1 + 7, z * 0.1 + y * 0.09), 0.42, 0.58) - 0.5) +
    2.6 * (drift(x * 0.32, z * 0.32 + y * 0.25) - 0.5);
  // The miners cut their part smooth, and the last of it is hidden behind the tunnel's plates.
  const plated = 0.92 * smoothstep(s, EXIT.from - 26, EXIT.from + 4);
  const cut = (0.3 + 0.7 * smoothstep(s, 4420, 4500)) * (1 - plated);
  const r = rough * cut * smoothstep(1 - Math.abs(u), 0, 0.22);
  const [px, pz] = besideCanyon(s, off + k * r);
  return [px, y - 1 + r * (1 - Math.abs(k)), pz];
}

const ACROSS = 34;
function vault(from: number, to: number, step: number): THREE.Mesh {
  const cols = Math.round((to - from) / step);
  const sheet = new Sheet();
  for (let c = 0; c <= cols; c++) {
    const s = lerp(from, to, c / cols);
    for (let i = 0; i <= ACROSS; i++) {
      const u = (i / ACROSS) * 2 - 1;
      const p = vaultAt(s, u);
      sheet.put(p, lightAt(p, s, Math.sin((u * Math.PI) / 2) * caveHalf(s), 0), 200, 1);
    }
  }
  sheet.weave(cols + 1, ACROSS + 1);
  const m = sheet.mesh();
  m.userData.cave = true;
  return m;
}

/** What the still water mirrors, lying upside down under it: the cave's own walls, roof and banks. */
export function mirrored(step: number): THREE.Group {
  const group = new THREE.Group();
  const under = (m: THREE.Mesh) => {
    m.material = canyonSkin('under');
    group.add(m);
  };
  later(() => under(vault(MIRROR.from, CAVE.to, step * 1.5)));
  later(() => {
    const sheet = new Sheet();
    const cols = Math.round((MIRROR.to - MIRROR.from) / step);
    const us = [
      -1.42, -1.3, -1.15, -1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1, 1.15, 1.3, 1.42,
    ];
    for (let c = 0; c <= cols; c++) {
      const s = lerp(MIRROR.from, MIRROR.to, c / cols);
      for (const u of us) {
        const { p, rock } = corner(s, u * canyonHalf(s));
        // The bed of a pool is not mirrored: it would stand up out of the water.
        const bed = p[1] < WATER + 0.1;
        if (bed) p[1] = WATER + 0.1;
        sheet.put(
          p,
          lightAt(p, s, u * canyonHalf(s), 0),
          u * canyonHalf(s),
          bed ? rock : Math.max(0, rock),
        );
      }
    }
    sheet.weave(cols + 1, us.length);
    under(sheet.mesh());
    // The bright day outside its far mouth.
    const day = new Sheet();
    for (const y of [0, 90])
      for (const u of [-1.6, 1.6]) {
        const [x, z] = besideCanyon(CAVE.to + 6, u * canyonHalf(CAVE.to));
        day.put([x, WATER + y, z], [1, 2.4, 0], 0, 1);
      }
    day.weave(2, 2);
    under(day.mesh());
  });
  group.scale.y = -1;
  group.position.y = WATER * 2;
  group.userData.mirror = true;
  return group;
}

/** The roof over the cave, inside and out, and its two mouths. */
export function cave(step = 6): THREE.Group {
  const group = new THREE.Group();
  const parts = 4;
  for (let k = 0; k < parts; k++)
    later(() =>
      group.add(
        vault(lerp(CAVE.from, CAVE.to, k / parts), lerp(CAVE.from, CAVE.to, (k + 1) / parts), step),
      ),
    );
  later(() => {
    const cols = Math.round((CAVE.to - CAVE.from) / (step * 2));
    const top = new Sheet();
    const wide = (s: number) => canyonHalf(s) + SCREE + CLIFF + 12;
    const cap = (s: number, u: number): [number, number, number] => {
      const [x, z] = besideCanyon(s, u * wide(s));
      return [x, caveTop(s) + 12 * (drift(x * 0.035, z * 0.035) - 0.5), z];
    };
    for (let c = 0; c <= cols; c++) {
      const s = lerp(CAVE.from, CAVE.to, c / cols);
      for (let i = 0; i <= 14; i++) {
        const p = cap(s, (i / 14) * 2 - 1);
        top.put(p, [sunAt(...p), 1, 0], 200, 0.7);
      }
    }
    top.weave(cols + 1, 15);
    // The faces of its two mouths: from the vault's lip up to the top, leaning back as they climb.
    for (const [s, way] of [
      [CAVE.from, -1],
      [CAVE.to, 1],
    ] as const) {
      const from = top.pos.length / 3;
      const rows = 12;
      const c = canyonAt(s);
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        for (let i = 0; i <= ACROSS; i++) {
          const u = (i / ACROSS) * 2 - 1;
          const [lx, ly, lz] = vaultAt(s, u);
          const [tx, ty, tz] = cap(s, u);
          const p: [number, number, number] = [lerp(lx, tx, v), lerp(ly, ty, v), lerp(lz, tz, v)];
          const cut =
            16 * (drift(p[0] * 0.05 + 2, p[2] * 0.05 + p[1] * 0.012) - 0.4) +
            7 * smoothstep(drift(p[0] * 0.09, p[2] * 0.09 + p[1] * 0.02), 0.44, 0.56) +
            3 * (drift(p[1] * 0.13, 6) - 0.5);
          const bulge = way * (12 * Math.sin(v * Math.PI) + cut) * Math.min(1, v * 6);
          p[0] += Math.sin(c.yaw) * bulge;
          p[2] += Math.cos(c.yaw) * bulge;
          top.put(p, [sunAt(...p), 0.55 + 0.4 * v, j === 0 ? 0.2 : 0], 200, 1);
        }
      }
      top.weave(rows + 1, ACROSS + 1, from);
    }
    const m = top.mesh();
    m.userData.cave = true;
    group.add(m);
  });
  return group;
}

/** The bright stream through the cave: molten light, running toward its far mouth. */
export function stream(): THREE.Mesh {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const n = Math.round((STREAM.to - STREAM.from) / 4);
  for (let i = 0; i <= n; i++) {
    const s = lerp(STREAM.from, STREAM.to, i / n);
    const half = -Math.min(0, streamShore(s, streamAt(s)));
    for (const k of [-1, 0, 1]) {
      const off = streamAt(s) + k * (half + 1.5);
      const [x, z] = besideCanyon(s, off);
      pos.push(x, canyonProfile(s, off) + (k ? -0.25 : 0.35), z);
      uv.push(k, s);
    }
    if (i < n)
      for (const k of [0, 1]) {
        const a = i * 3 + k;
        index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.0003 * gl_Position.w; }`,
      fragmentShader: `varying vec2 vU; varying vec3 vP; ${AIR_GLSL}
        void main(){
          float x = abs(vU.x);
          vec2 q = vec2(vU.x * 2.2, vU.y * 0.14 - uAirT * 1.1);
          float n = airNoise(q) * 0.55 + airNoise(q * vec2(2.3, 2.9) + 4.0) * 0.3 + airNoise(q * vec2(5.0, 7.0)) * 0.15;
          float bank = x + 0.5 * (airNoise(vP.xz * 0.5) - 0.5) + 0.25 * (airNoise(vP.xz * 1.6) - 0.5);
          if (bank > 0.97) discard;
          // Silver and gold: dark gold in the hollows, pale on the crests, glints that come and go.
          vec3 c = mix(vec3(0.62, 0.33, 0.13), vec3(1.0, 0.76, 0.42), smoothstep(0.22, 0.52, n));
          c = mix(c, vec3(1.0, 0.95, 0.82), smoothstep(0.44, 0.66, n) * smoothstep(0.95, 0.2, x));
          float glint = airNoise(q * vec2(17.0, 21.0)) * airNoise(vP.xz * 2.6 + uAirT * 0.7);
          c += vec3(1.3, 1.1, 0.8) * smoothstep(0.44, 0.60, glint);
          // Dark wet stones along its banks.
          c = mix(c, vec3(0.26, 0.125, 0.06), smoothstep(0.60, 0.92, bank));
          gl_FragColor = vec4(marsAir(c, vP), 1.0);
        }`,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.userData.stream = true;
  return m;
}

/* ── What lies and grows at the foot of the walls ──────────── */

const STRETCHES = 12;
/** Cuts what is strewn along the whole loop into stretches, so only those in view are drawn. */
function stretches(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  all: { s: number; at: THREE.Matrix4; lit: readonly number[] }[],
  name: string,
): THREE.Group {
  const group = new THREE.Group();
  for (let k = 0; k < STRETCHES; k++) {
    const some = all.filter((o) => Math.floor((o.s / CANYON_LENGTH) * STRETCHES) === k);
    if (!some.length) continue;
    const own = new THREE.BufferGeometry();
    for (const [key, a] of Object.entries(geo.attributes)) own.setAttribute(key, a);
    own.setIndex(geo.index);
    own.setAttribute(
      'aLit',
      new THREE.InstancedBufferAttribute(new Float32Array(some.flatMap((o) => [...o.lit])), 3),
    );
    const m = new THREE.InstancedMesh(own, mat, some.length);
    some.forEach((o, i) => {
      m.setMatrixAt(i, o.at);
    });
    m.computeBoundingSphere();
    m.userData[name] = some.length;
    group.add(m);
  }
  group.userData[name] = all.length;
  return group;
}

/** Fallen stones: thick on the scree, thin on the way, none big where you race. `small`: the many
 * little ones, cut simply. */
export function fallen(n = 900, small = false): THREE.Group {
  const geo = new THREE.IcosahedronGeometry(1, small ? 0 : 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 0.7 + 0.55 * drift(x * 2.3 + 9, y * 2.3 + z * 3.1);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  geo.computeVertexNormals();
  // Each stone lies in one light: it is worked out for its place, and shared by all its corners.
  geo.setAttribute(
    'aKind',
    new THREE.Float32BufferAttribute(
      Array.from({ length: p.count * 2 }, (_, i) => (i % 2 ? 1 : 200)),
      2,
    ),
  );
  const all: Parameters<typeof stretches>[2] = [];
  const r = chance(small ? 92 : 91);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const s = r() * CANYON_LENGTH;
    const side = r() < 0.5 ? -1 : 1;
    const w = canyonHalf(s);
    const on = r() < (small ? 0.4 : 0.12);
    // Only small ones lie where the shack and the headquarters are looked at, and none big in the yellow hall.
    const open =
      (side === SHACK.side && Math.abs(s - SHACK.s) < 75) || hallAt(s) > 0 || onCommune(s, side);
    const size = small
      ? 0.3 + 1.5 * r() ** 2.6
      : on || open
        ? 0.3 + 0.8 * r() ** 3
        : 0.8 + 6.2 * r() ** 3;
    // On the way they gather toward its edges; the big ones keep off all
    // of it that can be ridden, up to the foot of the wall, and out of the camera's way.
    const off = clearOfWall(
      s,
      side *
        (on
          ? w * (0.25 + 0.75 * r() ** 0.5)
          : Math.max(
              size > 1.2 ? canyonEdge(s) + 1 + size * 1.5 : 0,
              w - 6 + (SCREE + 4) * r() ** 0.9,
            )),
    );
    const [x, z] = besideCanyon(s, off);
    const y = canyonProfile(s, off);
    o.position.set(x, y + size * 0.22, z);
    o.rotation.set(r() * 6, r() * 6, r() * 6);
    // Broken off the beds, so most are slabs.
    o.rotation.x *= 0.12;
    o.rotation.z *= 0.12;
    o.scale.set(size, size * (0.38 + 0.42 * r()), size * (0.8 + 0.6 * r()));
    o.updateMatrix();
    if (inPits(s, off)) continue;
    all.push({ s, at: o.matrix.clone(), lit: lightAt([x, y + 1, z], s, off, 0) });
  }
  return stretches(geo, canyonSkin(), all, 'stones');
}

/** Dry bushes, as in his picture: thin straw-coloured twigs, in clumps along the scree. */
export function bushes(n = 420): THREE.Group {
  const twigs = 40;
  const r = chance(37);
  const pos: number[] = [];
  const nor: number[] = [];
  const tip: number[] = [];
  const v = new THREE.Vector3();
  const side = new THREE.Vector3();
  const blade = (from: THREE.Vector3, to: THREE.Vector3, wide: number, t0: number, t1: number) => {
    side
      .subVectors(to, from)
      .cross(v.set(r() - 0.5, 0.4, r() - 0.5))
      .normalize()
      .multiplyScalar(wide);
    for (const [q, k, up] of [
      [from, -1, t0],
      [from, 1, t0],
      [to, 0, t1],
    ] as const) {
      pos.push(q.x + side.x * k, q.y + side.y * k, q.z + side.z * k);
      nor.push(to.x * 0.5, 0.8, to.z * 0.5);
      tip.push(up);
    }
  };
  for (let i = 0; i < twigs; i++) {
    const a = r() * Math.PI * 2;
    const lean = 0.1 + 1.25 * Math.sqrt(r());
    const long = 0.55 + 0.35 * r();
    const go = new THREE.Vector3(
      Math.cos(a) * Math.sin(lean),
      Math.cos(lean) * 0.85,
      Math.sin(a) * Math.sin(lean),
    );
    const root = new THREE.Vector3((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3);
    const end = root.clone().addScaledVector(go, long);
    blade(root, end, 0.02, 0, 0.7);
    // Each forks again and again toward its end, as dry brush does.
    for (let k = 0; k < 3; k++) {
      const from = root.clone().lerp(end, 0.4 + 0.15 * k);
      const out = go
        .clone()
        .add(new THREE.Vector3(r() - 0.5, 0.5 * r(), r() - 0.5).multiplyScalar(1.3));
      blade(from, from.clone().addScaledVector(out, 0.2 + 0.2 * r()), 0.013, 0.45, 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1));
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aTip; attribute vec3 aLit; varying float vTip; varying float vDry; varying vec3 vLit; uniform float uAirT;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTip = aTip; vLit = aLit; vDry = fract(sin(instanceMatrix[3].x * 3.7) * 43.7);
        transformed.x += 0.07 * aTip * sin(uAirT * 2.3 + instanceMatrix[3].x);`,
      );
  };
  mat.customProgramCacheKey = () => 'canyon-bush';
  inAir(mat, {
    key: 'canyon-bush',
    pars: 'varying float vTip; varying float vDry; varying vec3 vLit;',
    colour: `diffuseColor.rgb = mix(vec3(0.10, 0.052, 0.024), mix(vec3(0.24, 0.155, 0.055), vec3(0.50, 0.275, 0.095), vDry), vTip) * (marsLit(vec3(0.34 * vLit.y + 0.95 * vLit.x)) + 0.8 * vLit.z);`,
  });
  const all: Parameters<typeof stretches>[2] = [];
  const o = new THREE.Object3D();
  let i = 0;
  while (i < n) {
    // In clumps, with bare ground between.
    const s = r() * CANYON_LENGTH;
    const which = r() < 0.5 ? -1 : 1;
    if (inCave(s) > -20) continue;
    const base = canyonHalf(s) - 5 + 17 * r() ** 1.4;
    const many = 3 + Math.floor(r() * 7);
    for (let k = 0; k < many && i < n; k++, i++) {
      const at = s + (r() - 0.5) * 15;
      const off = clearOfWall(at, which * Math.max(canyonHalf(at) - 9, base + (r() - 0.5) * 12));
      const [x, z] = besideCanyon(at, off);
      const y = canyonProfile(at, off);
      const size = 1.9 + 3.6 * r() ** 1.4;
      o.position.set(x, y - 0.1, z);
      o.rotation.set(0, r() * 6.28, 0);
      o.scale.set(size, size * (0.8 + 0.4 * r()), size);
      o.updateMatrix();
      if (inPits(at, off)) continue;
      all.push({
        s: roundCanyon(at),
        at: o.matrix.clone(),
        lit: lightAt([x, y + 1, z], at, off, 0),
      });
    }
  }
  return stretches(geo, mat, all, 'bushes');
}

/** All the rock and sand, standing on the desert floor. */
export function canyonRock(phone = false): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const step = phone ? 10 : 6;
  group.add(walls(step), cave(step));
  later(() => group.add(...SPLITS.map(split)));
  group.add(mirrored(step));
  later(() => {
    for (const b of CANYON_BRIDGES) if (b.kind === 'stone') group.add(stoneBridge(b));
  });
  later(() => group.add(bushes(phone ? 400 : 1300)));
  later(() => group.add(stream(), fallen(phone ? 520 : 1300), fallen(phone ? 1600 : 6500, true)));
  return group;
}
