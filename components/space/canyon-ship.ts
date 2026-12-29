/**
 * The middle of the broken mothership, drawn (docs/specs/drive-canyon-race.md, "Through the broken
 * ship"): two pieces of its drum lying along the way, green and red paint outside, dark plates and
 * ribs inside, a floor half under sand, and the sun falling through round windows in slanting shafts.
 * Where they lie and how you ride them: lib/art/space-canyon-ship.ts.
 */

import * as THREE from 'three';
import { deckRise } from '@/lib/art/race-decks';
import { MARS_GROUND } from '@/lib/art/space';
import type { Spot3 } from '@/lib/art/space-canyon-land';
import {
  HULL,
  HULLS,
  type Hull,
  hullAt,
  hullMiddle,
  isClosed,
  ROWS,
  type Row,
  windowsOf,
} from '@/lib/art/space-canyon-ship';
import { boarded } from './boarded';
import { CANYON_SUN } from './canyon-land';
import { RUST, settle, V } from './canyon-mine';
import { Forge, halos } from './copper';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';
import { shaftGrains, sunShafts } from './sun-shafts';

const f1 = (n: number) => n.toFixed(3);
const TAU = Math.PI * 2;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ALONG = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
/** 0 where a row's window at a place along the hull is closed, 1 where it is open. */
function shut(h: Hull, row: Row, z: string): string {
  const all = windowsOf(h, row).filter((way) => isClosed(h, row, way));
  if (!all.length) return '1.0';
  const [a, b] = [all[0] - row.every / 2, all[all.length - 1] + row.every / 2];
  return `(1.0 - step(${f1(a)}, ${z}) * step(${z}, ${f1(b)}))`;
}
/** Half the width of the round of its floor; from there a ledge goes out to the walls. */
const FLOOR = 17.6;
/** How high the ledge lies over the middle of the hull. */
const LEDGE = -1.6;

/** The sun as a hull sees it at a place along it: left, up, along. */
export function sunIn(h: Hull, way: number): Spot3 {
  const { yaw } = hullMiddle(h, way);
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  const s = CANYON_SUN;
  return [s.x * c - s.z * n, s.y, s.x * n + s.z * c];
}
/** How far the sun's light goes from a window to the floor, or null where it does not come in. */
export function sunFar(h: Hull, way: number, round: number): number | null {
  const s = sunIn(h, way);
  const [x, y] = [Math.cos(round), Math.sin(round)];
  if (s[0] * x + s[1] * y < 0.18) return null;
  const down = (HULL.r * y + HULL.lift - 3) / s[1];
  // Low light meets the other wall before the floor.
  const [a, b] = [s[0] ** 2 + s[1] ** 2, HULL.r * (x * s[0] + y * s[1])];
  return Math.min(down, (2 * b) / a);
}

const VARY = 'varying vec3 vIn; varying vec3 vSun;';
/** Whether the sun reaches a place (`p` is left, up, along) through one of its windows: 0 to 1. */
const shone = (h: Hull) => `
  float row(vec3 p, vec3 sun, float soft, float round1, float every, float r){
    vec2 n = vec2(cos(round1), sin(round1)); float to = dot(sun.xy, n);
    if (to < 0.18) return 0.0;
    float t = (${f1(HULL.r)} - dot(p.xy, n)) / to;
    if (t < 0.5) return 0.0;
    vec3 q = p + sun * t; float k = floor(q.z / every);
    if (k < 0.0 || k >= floor(${f1(h.long)} / every)) return 0.0;
    return smoothstep(r + soft, r - soft, length(vec2(q.z - (k + 0.5) * every, dot(q.xy, vec2(-n.y, n.x)))));
  }
  float shone(vec3 p, vec3 sun, float soft){
    return max(${ROWS.map((r) => `${shut(h, r, 'p.z')} * row(p, sun, soft, ${f1(r.round)}, ${f1(r.every)}, ${f1(r.r)})`).reduce((a, b) => `max(${a}, ${b})`)}, 0.0);
  }
  float line1(float v, float w){ float f = abs(fract(v) - 0.5); return smoothstep(0.5 - w, 0.5, f); }
  // The light inside: little of its own, the day at both ends, and the sun where it falls.
  vec3 inside(vec3 p, vec3 sun){
    float end = max(0.0, min(p.z, ${f1(h.long)} - p.z) - 8.0);
    return vec3(1.0, 0.72, 0.47) * (0.31 + 0.8 * exp(-end / 15.0)) + vec3(2.7, 1.95, 1.25) * shone(p, sun, 0.3);
  }`;

/** A sheet in a hull's own measures: `place` gives left and up for each column. */
function sheet(
  h: Hull,
  [w0, w1]: [number, number],
  rows: number,
  cols: number,
  place: (way: number, u: number) => [number, number],
) {
  const [pos, own, sun, index]: number[][] = [[], [], [], []];
  for (let j = 0; j <= rows; j++) {
    const way = w0 + ((w1 - w0) * j) / rows;
    const { at, yaw } = hullMiddle(h, way);
    const s = sunIn(h, way);
    for (let i = 0; i <= cols; i++) {
      const [left, up] = place(way, (i / cols) * 2 - 1);
      pos.push(at[0] + Math.cos(yaw) * left, at[1] + up, at[2] - Math.sin(yaw) * left);
      own.push(left, up, way);
      sun.push(...s);
      if (!i || !j) continue;
      const b = j * (cols + 1) + i;
      const a = b - cols - 1;
      index.push(a - 1, a, b - 1, a, b, b - 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aIn', new THREE.Float32BufferAttribute(own, 3));
  g.setAttribute('aSun', new THREE.Float32BufferAttribute(sun, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function skin(h: Hull, what: string, colour: string) {
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: true });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec3 aIn; attribute vec3 aSun; ${VARY}`,
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = aIn; vSun = aSun;');
  };
  const key = `canyon-ship-${what}-${h.id}`;
  mat.customProgramCacheKey = () => key;
  return inAir(mat, { key, ownSand: true, pars: `${VARY} ${shone(h)}`, colour });
}

/** The drum: its plates, torn back at both ends, its windows cut out. */
function drum(h: Hull): THREE.Mesh {
  const R = f1(HULL.r);
  const seed = f1(h.from % 37);
  const windows = ROWS.map(
    (r) => `{
      float k = floor(vIn.z / ${f1(r.every)});
      float d = length(vec2(vIn.z - (k + 0.5) * ${f1(r.every)}, (a - ${f1(r.round)}) * ${R}));
      if (k < floor(${f1(h.long)} / ${f1(r.every)}) && d < ${f1(r.r)} * ${shut(h, r, 'vIn.z')}) discard;
      rim = max(rim, smoothstep(${f1(r.r + 1.1)}, ${f1(r.r + 0.7)}, d)); halo += exp(-max(0.0, d - ${f1(r.r)}) / 2.4);
    }`,
  ).join('\n');
  const mesh = new THREE.Mesh(
    sheet(h, [0, h.long], Math.round(h.long / 3), 60, (_, u) => {
      const a = Math.PI / 2 - u * Math.PI;
      return [Math.cos(a) * HULL.r, Math.sin(a) * HULL.r];
    }),
    skin(
      h,
      'drum',
      `
      float a = atan(vIn.y, vIn.x); vec2 ring = vec2(cos(a), sin(a));
      // Torn back by plates and by teeth, never the same at both ends.
      vec2 e0 = ring * 2.6 + ${seed}; vec2 e1 = ring * 2.9 - ${seed};
      float t0 = 26.0 * pow(airNoise(e0), 1.7) + 9.0 * airNoise(e0 * 3.1) + 5.0 * airNoise(e0 * 9.0);
      float t1 = 30.0 * pow(airNoise(e1), 1.7) + 9.0 * airNoise(e1 * 3.1) + 5.0 * airNoise(e1 * 9.0);
      if (vIn.z < t0 || ${f1(h.long)} - vIn.z < t1) discard;
      vec2 q = vec2(vIn.z, a * ${R});
      vec2 cell = vec2(floor(q.x / 7.5), floor(q.y / 5.76));
      float own = fract(sin(dot(cell, vec2(127.1, 311.7)) + ${seed}) * 43758.55);
      // A few whole plates are gone.
      if (own > 0.955 && vIn.y > -4.0) discard;
      float rim = 0.0; float halo = 0.0;
      ${windows}
      float big = airNoise(q * 0.06 + 3.0); float mid = airNoise(q * 0.24); float fine = airNoise(q * 1.5);
      float seam = max(line1(q.x / 7.5, 0.022), line1(q.y / 5.76, 0.026));
      vec2 bolt = vec2(fract(q.x / 0.94) - 0.5, min(fract(q.y / 5.76), 1.0 - fract(q.y / 5.76)) * 5.76 - 0.5);
      float rivet = smoothstep(0.26, 0.14, length(bolt * vec2(0.94, 1.0)));
      float torn1 = smoothstep(4.0, 0.0, min(vIn.z - t0, ${f1(h.long)} - vIn.z - t1));
      vec3 c; vec3 light;
      if (gl_FrontFacing) {
        c = mix(vec3(0.105, 0.066, 0.045), vec3(0.235, 0.140, 0.085), 0.5 * big + 0.5 * mid) * (0.72 + 0.5 * own);
        c = mix(c, vec3(0.30, 0.105, 0.045), 0.7 * smoothstep(0.55, 0.75, airNoise(q * vec2(0.13, 0.05) + 9.0)));
        // Sand blown up against the walls.
        float dune = smoothstep(3.0, -4.5, vIn.y + 5.0 * (airNoise(vec2(vIn.z * 0.09, sign(vIn.x) * 4.0)) - 0.4));
        c = mix(c, vec3(0.50, 0.325, 0.195), dune);
        light = inside(vIn, vSun) + vec3(1.0, 0.72, 0.45) * 0.55 * halo;
      } else {
        // Green over red lead, gone dull; bare rust where the paint has blown off.
        c = mix(vec3(0.36, 0.39, 0.29), vec3(0.45, 0.155, 0.085), smoothstep(0.02, -0.02, vIn.y + 4.0 + 3.0 * (mid - 0.5)));
        c = mix(c, vec3(0.42, 0.15, 0.08), 0.8 * smoothstep(0.50, 0.70, big));
        c = mix(c, vec3(0.46, 0.29, 0.18), 0.85 * smoothstep(0.55, 0.72, airNoise(q * vec2(0.4, 0.11) + 5.0)));
        c *= 0.72 + 0.5 * own;
        c = mix(c, vec3(0.62, 0.42, 0.25), 0.7 * smoothstep(0.72, 1.0, ring.y + 0.3 * mid));
        float sun = max(0.0, dot(ring, vSun.xy));
        light = vec3(0.62, 0.45, 0.34) * (0.42 + 0.34 * ring.y) + vec3(1.75, 1.30, 0.88) * sun;
      }
      c *= (1.0 - 0.55 * seam) * (0.84 + 0.32 * fine) * (1.0 + 0.35 * rivet);
      c = mix(c, vec3(0.27, 0.15, 0.085), rim);
      c *= 1.0 - 0.55 * torn1;
      diffuseColor.rgb = c * marsLit(light);`,
    ),
  );
  mesh.userData.hull = h.id;
  return mesh;
}

/** The floor you ride: iron plates with sand blown over them, the sun lying on it in discs. */
function floor(h: Hull): THREE.Mesh {
  return new THREE.Mesh(
    sheet(h, [-1, h.deck.to - h.from], Math.round(h.long / 3), 44, (way, u) => {
      const a = Math.abs(u) / 0.86;
      if (a > 1) return [Math.sign(u) * mix(FLOOR, 21.8, (a - 1) / 0.163), LEDGE];
      const left = Math.sign(u) * a * FLOOR;
      const up = deckRise(h.deck, h.from + way, left) - HULL.lift;
      return [left, Math.min(LEDGE, up)];
    }),
    skin(
      h,
      'floor',
      `
      vec2 q = vIn.zx; float mid = airNoise(q * 0.16); float fine = airNoise(q * 1.2);
      vec3 iron = mix(vec3(0.15, 0.088, 0.055), vec3(0.27, 0.155, 0.09), airNoise(q * 0.5 + 4.0));
      iron *= 1.0 - 0.6 * max(line1(q.x / 5.0, 0.03), line1(q.y / 4.2, 0.03));
      float sand = smoothstep(0.34, 0.56, mid + 0.55 * smoothstep(11.0, 3.0, abs(q.y)) + 0.25 * (fine - 0.5));
      vec3 c = mix(iron, vec3(0.53, 0.345, 0.205) * (0.86 + 0.28 * airNoise(q * vec2(0.8, 0.25))), sand) * (0.86 + 0.28 * fine);
      vec3 light = gl_FrontFacing ? inside(vIn, vSun) : vec3(0.4, 0.29, 0.2);
      diffuseColor.rgb = c * marsLit(light);`,
    ),
  );
}

/** Its sunlit windows, for the shafts in the dust. */
function lights(h: Hull) {
  return ROWS.flatMap((row) =>
    windowsOf(h, row).flatMap((way) => {
      const far = sunFar(h, way, row.round);
      // Where its ends are torn open there is no window, so no shaft of its own.
      const torn = Math.min(way, h.long - way) < 20;
      if (far === null || torn || isClosed(h, row, way)) return [];
      const [c, n] = [Math.cos(row.round), Math.sin(row.round)];
      const at = V(...hullAt(h, way, c * HULL.r, n * HULL.r));
      return {
        at,
        across: V(...hullAt(h, way + 1, c * HULL.r, n * HULL.r))
          .sub(at)
          .normalize(),
        up: V(...hullAt(h, way, c * HULL.r - n, n * HULL.r + c)).sub(at),
        r: row.r,
        far,
      };
    }),
  );
}

/** Ribs, window rims, beams torn out of both ends, cables, and what is left along its walls. */
function bones(f: Forge, h: Hull) {
  const c = chance(Math.round(h.from));
  const R = HULL.r;
  const at = (way: number, build: () => void) => {
    const { at: p, yaw } = hullMiddle(h, way);
    f.at(...p, yaw, build);
  };
  const spot = (way: number, round: number, r: number) =>
    V(...hullAt(h, way, Math.cos(round) * r, Math.sin(round) * r));
  for (let way = 6.25; way < h.long; way += 12.5) {
    // Whole inside; near the ends only the part that still holds.
    const near = Math.min(way, h.long - way) < 16;
    const [from, arc] = near ? [c() * TAU, 3.4 + 1.6 * c()] : [0, TAU];
    at(way, () =>
      f.at(0, 0, 0, ALONG, () => {
        f.hoop(R - 0.8, 0.62, 0, 'burnt', from, arc, 48);
        f.hoop(R - 1.9, 0.26, 0, 'iron', from, arc, 48);
      }),
    );
  }
  // Long beams under its skin, sticking out where it tore.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.12;
    const [w0, w1] = [-7 * c() + 4, h.long - 4 + 9 * c()];
    const pts = Array.from({ length: 9 }, (_, k): Spot3 => {
      const p = spot(
        w0 + ((w1 - w0) * k) / 8,
        a + (k === 0 || k === 8 ? 0.06 * (c() - 0.5) : 0),
        R - 0.9,
      );
      return [p.x, p.y, p.z];
    });
    f.pipe(pts, 0.34, i % 3 ? 'iron' : 'copper', 5);
  }
  // A lip round every window.
  for (const row of ROWS)
    for (const way of windowsOf(h, row)) {
      if (Math.min(way, h.long - way) < 14) continue;
      at(way, () => {
        const [x, y] = [Math.cos(row.round), Math.sin(row.round)];
        const out = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(x, y, 0));
        f.at(x * R, y * R, 0, out, () => {
          f.hoop(row.r + 0.35, 0.42, -0.2, 'copper', 0, TAU, 28);
          f.round(8, () => f.box([0.5, 0.5, 0.5], [row.r + 0.9, -0.6, 0], 'iron'));
          if (isClosed(h, row, way)) boarded(f, row.r, -0.35, c, c() < 0.6 ? 'planks' : 'scrap');
        });
      });
    }
  // A walk along one wall, broken off in places, and pipes along the other.
  for (let way = 18; way < h.long - 22; way += 6)
    if (c() < 0.75)
      at(way, () => {
        f.at(16.6, 5 + 0.4 * c(), 0, 0, () => {
          f.box([4.4, 0.35, 5.8], [0, 0, 0], 'burnt', { plate: 2 });
          f.bar(V(-2, 0.3, -2.9), V(-2, 2.1, -2.9), 0.16, 'iron');
          f.bar(V(-2, 2, -2.9), V(-2, 1.9, 2.9), 0.14, 'iron');
          f.bar(V(-1.6, 0, 0), V(2.4, -4, 0), 0.3, 'iron');
        });
      });
  for (const [round, r] of [
    // High up, clear of the wall you ride.
    [2.02, 0.7],
    [2.13, 0.45],
  ])
    f.pipe(
      Array.from({ length: 8 }, (_, k): Spot3 => {
        const p = spot(12 + ((h.long - 30) * k) / 7, round, R - 1.9);
        return [p.x, p.y, p.z];
      }),
      r,
      'copper',
      9,
    );
  // Cables hanging from its roof, high enough to ride under; two old lamps still flicker.
  for (let i = 0; i < 8; i++) {
    const way = 16 + (h.long - 34) * c();
    const [p, q] = [spot(way, 1.2 + 0.8 * c(), R - 1), spot(way + 9 * c(), 1.3 + 0.7 * c(), R - 1)];
    f.cable([p.x, p.y, p.z], [q.x, q.y, q.z], 2 + 4 * c(), 0.14);
  }
  for (const u of [0.32, 0.68]) {
    const p = spot(h.long * u, 2.1, R - 2.2);
    f.shaft([0.55, 0.4, 0.9], [p.x, p.y - 0.9, p.z], 'neon', { seg: 9 });
    f.lamp(p.x, p.y - 0.5, p.z, 26, 1.2, 8, 1.4);
  }
  // Crates, seats and barrels thrown against its inner wall: the other one is for riding.
  const side = -(h.deck.wall ?? 1);
  for (let i = 0; i < 16; i++) {
    const way = 14 + (h.long - 30) * c();
    at(way, () =>
      f.at(side * (19.2 + 0.8 * c()), LEDGE, 0, c() * 6, () => {
        if (i % 3 === 0) f.shaft([0.9, 0.9, 2.4], [0, 0, 0], 'burnt', { seg: 12, plate: 1.4 });
        else if (i % 3 === 1) f.box([2.4, 1.6 + c(), 2], [0, 0, 0], 'copper', { plate: 1.4 });
        else {
          f.box([1.7, 0.5, 1.6], [0, 0.6, 0], 'burnt');
          f.box([1.7, 2, 0.4], [0, 0.8, -0.8], 'burnt');
        }
      }),
    );
  }
  // It came to rest with its nose up: cradles of its own beams under it, down into the sand.
  for (let way = 10; way < h.long * 0.7; way += 21)
    at(way, () => {
      for (const k of [-1, 1]) {
        f.bar(V(k * 16, -14.6, -2), V(k * 21 + c(), -34, 3 - 6 * c()), 0.9, 'iron');
        f.bar(V(k * 7, -20.6, 0), V(k * 15, -36, 2), 0.8, 'burnt');
      }
      f.box([30, 0.9, 1.6], [0, -22.6, 0], 'iron');
    });
  // Under its floor's torn end: the beams it lay on.
  for (let x = -14; x <= 14; x += 4) {
    const long = 3 + 6 * c();
    const [p, q] = [
      V(
        ...hullAt(
          h,
          h.deck.to - h.from - 14,
          x,
          deckRise(h.deck, h.deck.to - 14, x) - HULL.lift - 0.9,
        ),
      ),
      V(
        ...hullAt(
          h,
          h.deck.to - h.from + long,
          x + c() - 0.5,
          deckRise(h.deck, h.deck.to, x) - HULL.lift - 1.4 - 2 * c(),
        ),
      ),
    ];
    f.bar(p, q, 0.6, x % 8 ? 'iron' : 'burnt');
  }
}

/** `hulls`: the canyon's own, or the wrecks along the Mars Rally. */
export function shipView(hulls = HULLS): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  for (const h of hulls) {
    later(() => group.add(drum(h)));
    later(() => group.add(floor(h)));
    later(() => {
      const f = new Forge(false, RUST);
      bones(f, h);
      spills.push(...settle(group, f, h.id));
    });
  }
  later(() => {
    const holes = hulls.flatMap(lights);
    group.add(sunShafts(holes), shaftGrains(holes));
  });
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
