/**
 * What people built in the canyon (docs/specs/drive-canyon-race.md): the shack with the orange sign
 * by the start, the bridges and stands, the workings on the walls, and the old mine in the cave with
 * its tubes of bright liquid (its frames and lamps are canyon-frames.ts). Asked 2026-12-27: "like abandoned mines vibes", "the
 * shack at some point in the start when it's still friendly", "once you get into the old mine, you
 * get the tubes with the liquid". The wrecks and the round gates are canyon-wreck.ts.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { FRAMES, orderAt } from '@/lib/art/space-canyon-frames';
import {
  besideCanyon,
  CANYON_BRIDGES,
  CANYON_LENGTH,
  CANYON_START,
  CAVE,
  type CanyonBridge,
  canyonAt,
  canyonHalf,
  canyonProfile,
  caveHalf,
  caveRoof,
  DECK,
  deckAt,
  drift,
  faceAt,
  inCave,
  onCanyon,
  ROUND,
  ROUNDS,
  SHACK,
  type Side,
  STAND_OUT,
  STANDS,
  STARTER,
  type Stand,
  standAt,
  WRECK,
  wallHigh,
} from '@/lib/art/space-canyon-land';
import { canyonLight, vaultAt } from './canyon-land';
import { copperSkin, Forge, halos, type Paint, type Tone } from './copper';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { flagsAt, gateLines } from './rally-way';
import { later } from './slices';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Old timber and rust: darker and browner than the copper towns. */
export const RUST: Record<Tone, string> = {
  sand: '#b08a62',
  copper: '#8a5636',
  burnt: '#5c3524',
  iron: '#2c1f18',
};

let metal: THREE.Material | null = null;
type Light = ReturnType<typeof canyonLight>;
/** Corners lit in one turn: a big thing made in one go would stop the page. */
const LIT_AT_ONCE = 1500;
/** Lays the canyon's own light over what a Forge worked out: shade, the cave's dark, its warmth. */
export function relight(mesh: THREE.Mesh) {
  const bake = mesh.geometry.attributes.aBake;
  if (!bake) return;
  const p = mesh.geometry.attributes.position;
  // Faces that meet in a corner are lit the same there: worked out once. By x, then the ones there.
  const known = new Map<number, { y: number; z: number; light: Light }[]>();
  const lightOn = (x: number, y: number, z: number): Light => {
    const there = known.get(x) ?? [];
    for (const k of there) if (k.y === y && k.z === z) return k.light;
    const { s, off } = onCanyon(x, z);
    const light = canyonLight([x, y, z], s, off, 0);
    if (!there.length) known.set(x, there);
    if (there.length < 64) there.push({ y, z, light });
    return light;
  };
  const band = (from: number) => {
    for (let i = from; i < Math.min(p.count, from + LIT_AT_ONCE); i++) {
      const [sun, sky, warm] = lightOn(p.getX(i), p.getY(i), p.getZ(i));
      bake.setXYZW(
        i,
        bake.getX(i) * Math.min(1.3, 0.12 + sky),
        bake.getY(i) * sun,
        Math.min(4, bake.getZ(i) + warm * 0.55),
        0,
      );
    }
  };
  for (let from = 0; from < p.count; from += LIT_AT_ONCE) later(() => band(from));
}

let liquid: THREE.MeshBasicMaterial | null = null;
/** The tubes: dusty glass, most of the way full of bright liquid that runs in slugs and froth. A
 * Forge's conduit gives metres along it (uv.x) and how far round (uv.y). */
function liquidSkin(): THREE.MeshBasicMaterial {
  if (liquid) return liquid;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vRun; varying vec3 vOut; varying vec3 vEye;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvRun = uv; vOut = normal; vEye = cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz;',
      );
  };
  mat.customProgramCacheKey = () => 'canyon-liquid';
  liquid = inAir(mat, {
    key: 'canyon-liquid',
    pars: 'varying vec2 vRun; varying vec3 vOut; varying vec3 vEye;',
    colour: `
      vec3 n = normalize(vOut); float facing = abs(dot(n, normalize(vEye)));
      float run = vRun.x * 0.16 - uAirT * 0.9;
      float slug = airNoise(vec2(run * 0.35, 2.0));
      // Its level rises and falls as it is pumped along.
      float level = -0.1 + 1.1 * slug + 0.09 * sin(run * 7.0);
      float full = smoothstep(level + 0.05, level - 0.05, n.y);
      float froth = airNoise(vec2(run * 6.0, n.y * 5.0)) * 0.6 + airNoise(vec2(run * 15.0, n.y * 11.0)) * 0.4;
      vec3 hot = mix(vec3(0.85, 0.24, 0.03), vec3(1.0, 0.70, 0.22), smoothstep(0.3, 0.75, froth * 0.6 + facing * 0.45));
      hot += vec3(0.35, 0.30, 0.18) * smoothstep(0.62, 0.8, froth) * facing;
      vec3 empty = mix(vec3(0.20, 0.085, 0.035), vec3(0.46, 0.25, 0.12), pow(1.0 - facing, 2.0));
      vec3 c = mix(empty, hot, full);
      // The surface line, and one long shine on the glass.
      c += vec3(0.55, 0.36, 0.16) * smoothstep(0.09, 0.0, abs(n.y - level));
      c += vec3(0.5, 0.42, 0.32) * smoothstep(0.06, 0.0, abs(n.y - 0.72)) * 0.6;
      diffuseColor.rgb = c;`,
  });
  return liquid;
}

/** Turns what a Forge collected into meshes in the canyon's light and air. Its lamps come back. */
export function settle(group: THREE.Group, f: Forge, name: string): Forge['spills'] {
  metal ??= inAir(copperSkin(), { key: 'canyon-metal', ownSand: true });
  const made = f.finish(V(...MARS_LIGHT), [], f.spills, metal);
  made.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.userData.pulse) o.material = liquidSkin();
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: `canyon-${m.type}`, ownSand: true });
    later(() => relight(o));
  });
  made.userData.canyon = name;
  group.add(made);
  return f.spills;
}

/** Stands something beside the loop: +z runs along the way, +x to its left. `up` from the dirt there,
 * or from the middle's when `flat`. */
export function beside(
  f: Forge,
  s: number,
  off: number,
  up: number,
  turn: number,
  build: () => void,
  flat = false,
) {
  const [x, z] = besideCanyon(s, off);
  f.at(x, canyonProfile(s, flat ? 0 : off) + up, z, canyonAt(s).yaw + turn, build);
}

/* ── The sign ──────────────────────────────────────────────── */

/** Letters as strokes on a board one wide and 1.5 high, each with small feet, as on old signs. */
export const LETTERS: Record<string, [number, number, number, number][]> = {
  A: [
    [0, 0, 0.5, 1.5],
    [0.5, 1.5, 1, 0],
    [0.2, 0.55, 0.8, 0.55],
    [-0.12, 0, 0.18, 0],
    [0.82, 0, 1.12, 0],
  ],
  B: [
    [0.1, 0, 0.1, 1.5],
    [-0.05, 1.5, 0.6, 1.5],
    [0.6, 1.5, 0.84, 1.3],
    [0.84, 1.3, 0.84, 1],
    [0.84, 1, 0.6, 0.8],
    [0.1, 0.8, 0.65, 0.8],
    [0.65, 0.8, 0.95, 0.55],
    [0.95, 0.55, 0.95, 0.25],
    [0.95, 0.25, 0.65, 0],
    [0.65, 0, -0.05, 0],
  ],
  W: [
    [0, 1.5, 0.25, 0],
    [0.25, 0, 0.5, 1.1],
    [0.5, 1.1, 0.75, 0],
    [0.75, 0, 1, 1.5],
    [-0.12, 1.5, 0.15, 1.5],
    [0.85, 1.5, 1.12, 1.5],
  ],
  F: [
    [0.1, 0, 0.1, 1.5],
    [-0.05, 1.5, 0.9, 1.5],
    [0.1, 0.78, 0.65, 0.78],
    [-0.05, 0, 0.3, 0],
    [0.9, 1.5, 0.9, 1.25],
  ],
  O: [
    [0.3, 0, 0.7, 0],
    [0.7, 0, 1, 0.4],
    [1, 0.4, 1, 1.1],
    [1, 1.1, 0.7, 1.5],
    [0.7, 1.5, 0.3, 1.5],
    [0.3, 1.5, 0, 1.1],
    [0, 1.1, 0, 0.4],
    [0, 0.4, 0.3, 0],
  ],
  P: [
    [0.1, 0, 0.1, 1.5],
    [-0.05, 1.5, 0.65, 1.5],
    [0.65, 1.5, 0.92, 1.3],
    [0.92, 1.3, 0.92, 0.95],
    [0.92, 0.95, 0.65, 0.72],
    [0.65, 0.72, 0.1, 0.72],
    [-0.05, 0, 0.3, 0],
  ],
  S: [
    [0.95, 1.25, 0.7, 1.5],
    [0.7, 1.5, 0.3, 1.5],
    [0.3, 1.5, 0.05, 1.2],
    [0.05, 1.2, 0.2, 0.9],
    [0.2, 0.9, 0.8, 0.65],
    [0.8, 0.65, 0.95, 0.35],
    [0.95, 0.35, 0.7, 0],
    [0.7, 0, 0.3, 0],
    [0.3, 0, 0.05, 0.25],
  ],
  T: [
    [0.5, 0, 0.5, 1.5],
    [0, 1.5, 1, 1.5],
    [0, 1.5, 0, 1.25],
    [1, 1.5, 1, 1.25],
    [0.3, 0, 0.7, 0],
  ],
  C: [
    [0.95, 1.2, 0.7, 1.5],
    [0.7, 1.5, 0.3, 1.5],
    [0.3, 1.5, 0, 1.15],
    [0, 1.15, 0, 0.35],
    [0, 0.35, 0.3, 0],
    [0.3, 0, 0.7, 0],
    [0.7, 0, 0.95, 0.3],
  ],
  D: [
    [0.1, 0, 0.1, 1.5],
    [-0.05, 1.5, 0.6, 1.5],
    [0.6, 1.5, 0.95, 1.1],
    [0.95, 1.1, 0.95, 0.4],
    [0.95, 0.4, 0.6, 0],
    [0.6, 0, -0.05, 0],
  ],
  E: [
    [0.1, 0, 0.1, 1.5],
    [-0.05, 1.5, 0.9, 1.5],
    [0.1, 0.78, 0.65, 0.78],
    [-0.05, 0, 0.9, 0],
    [0.9, 1.5, 0.9, 1.25],
    [0.9, 0, 0.9, 0.25],
  ],
  I: [
    [0.5, 0, 0.5, 1.5],
    [0.2, 1.5, 0.8, 1.5],
    [0.2, 0, 0.8, 0],
  ],
  K: [
    [0.1, 0, 0.1, 1.5],
    [0.1, 0.65, 0.85, 1.5],
    [0.35, 0.95, 0.9, 0],
    [-0.05, 0, 0.28, 0],
    [-0.05, 1.5, 0.28, 1.5],
  ],
  L: [
    [0.1, 0, 0.1, 1.5],
    [-0.05, 1.5, 0.3, 1.5],
    [-0.05, 0, 0.9, 0],
    [0.9, 0, 0.9, 0.3],
  ],
  M: [
    [0.05, 0, 0.05, 1.5],
    [0.05, 1.5, 0.5, 0.6],
    [0.5, 0.6, 0.95, 1.5],
    [0.95, 1.5, 0.95, 0],
  ],
  N: [
    [0.08, 0, 0.08, 1.5],
    [0.08, 1.5, 0.92, 0],
    [0.92, 0, 0.92, 1.5],
  ],
  R: [
    [0.1, 0, 0.1, 1.5],
    [-0.05, 1.5, 0.65, 1.5],
    [0.65, 1.5, 0.92, 1.3],
    [0.92, 1.3, 0.92, 0.95],
    [0.92, 0.95, 0.65, 0.75],
    [0.65, 0.75, 0.1, 0.75],
    [0.5, 0.75, 0.95, 0],
    [-0.05, 0, 0.28, 0],
  ],
  U: [
    [0.05, 1.5, 0.05, 0.35],
    [0.05, 0.35, 0.3, 0],
    [0.3, 0, 0.7, 0],
    [0.7, 0, 0.95, 0.35],
    [0.95, 0.35, 0.95, 1.5],
  ],
  Y: [
    [0, 1.5, 0.5, 0.75],
    [1, 1.5, 0.5, 0.75],
    [0.5, 0.75, 0.5, 0],
    [0.25, 0, 0.75, 0],
  ],
};
export const MINE_NAME = 'DRY LUCK MINE';

/** Words on the wall facing -x, `h` high, from the middle. (Seen from there, +z is to the right.) */
export function words(
  f: Forge,
  text: string,
  h: number,
  x: number,
  y: number,
  paint: Paint = 'iron',
  thick = 0.1,
) {
  const k = h / 1.5;
  const step = 1.42 * k;
  const from = (-(text.length - 1) * step - k) / 2;
  [...text].forEach((c, i) => {
    for (const [a, b, d, e] of LETTERS[c] ?? [])
      f.bar(
        V(x, y + b * k, from + i * step + a * k),
        V(x, y + e * k, from + i * step + d * k),
        h * thick,
        paint,
      );
  });
}

/* ── The start ─────────────────────────────────────────────── */

/** Stairs down from (x, y) toward -x, `wide` along z. */
export function stairs(f: Forge, x: number, y: number, z: number, wide: number, low = 0) {
  const n = Math.max(3, Math.round((y - low) / 0.9));
  for (let i = 0; i < n; i++)
    f.box([1.1, 0.25, wide], [x - i * 1.05, y - (i * (y - low)) / n - 0.3, z], 'burnt', {
      plate: 3,
    });
  for (const k of [-1, 1]) {
    const [a, b] = [V(x, y, z + (k * wide) / 2), V(x - n * 1.05, low, z + (k * wide) / 2)];
    f.bar(a, b, 0.35, 'iron');
    f.bar(a.clone().add(V(0, 2.2, 0)), b.clone().add(V(0, 2.2, 0)), 0.16, 'copper');
    for (const u of [0, 0.5, 1]) {
      const p = a.clone().lerp(b, u);
      f.bar(p, p.clone().add(V(0, 2.2, 0)), 0.16, 'copper');
    }
  }
}

/** A railing along z at x. */
export function rail(f: Forge, x: number, y: number, z0: number, z1: number) {
  const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 4));
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    f.bar(V(x, y, z), V(x, y + 2.3, z), 0.16, 'iron');
  }
  for (const h of [1.2, 2.3]) f.bar(V(x, y + h, z0), V(x, y + h, z1), 0.13, 'copper');
}

/** The mine's own house: up on legs against the rock, a long roof of pipes and tanks over its deck,
 * and the big orange sign with the light behind it. It looks out over the way (-x). */
export function shack(f: Forge) {
  const long = 33;
  const deck = 8;
  // Legs, braced, and the deck they carry.
  for (const x of [-13, 0, 13])
    for (let i = 0; i <= 5; i++) {
      const z = -long + (i * 2 * long) / 5;
      f.bar(V(x, -16, z), V(x, deck, z), 1.1, 'burnt');
      if (x < 0 && i < 5) {
        const z1 = z + (2 * long) / 5;
        if (i !== 2) f.bar(V(x, -3, z), V(x, deck, z1), 0.4, 'iron');
        if (i !== 2) f.bar(V(x, deck, z), V(x, -3, z1), 0.4, 'iron');
      }
    }
  f.box([30, 1.4, long * 2 + 4], [0, deck, 0], 'burnt', { plate: 5 });
  rail(f, -14.4, deck + 1.4, -long, -7);
  rail(f, -14.4, deck + 1.4, 7, long);
  stairs(f, -15.4, deck + 1.2, 0, 11, -5);
  stairs(f, -15.4, deck + 1.2, -26, 5, -5);
  // Two houses on the deck with warm windows, and a round door between.
  const house = (z: number, w: number, h: number) => {
    f.box([17, h, w], [6, deck + 1.4, z], 'copper', { taper: 0.96, plate: 5 });
    f.box([20, 1, w + 3], [5.4, deck + 1.4 + h, z], 'iron', { plate: 6 });
    const n = Math.round(w / 7);
    for (let i = 0; i < n; i++) {
      const q = z + (i - (n - 1) / 2) * 6.4;
      f.box([0.5, 3.6, 3.2], [-2.7, deck + 5, q], 'window');
      for (const k of [-1, 0, 1]) f.box([0.8, 3.8, 0.25], [-2.85, deck + 4.9, q + k * 1.5], 'iron');
      f.box([0.8, 0.3, 3.4], [-2.85, deck + 6.6, q], 'iron');
    }
    f.lamp(-6, deck + 8, z, 26, 1.1, 8);
  };
  house(-20, 24, 13);
  house(19, 27, 11);
  f.at(-2.4, deck + 8, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), () => {
    f.hoop(6, 0.8, 0, 'burnt', 0, Math.PI * 2, 28);
    f.pane(5.4, -1.4, 24);
    f.hoop(5.2, 0.16, 0.8, 'neon', 0, Math.PI * 2, 28);
  });
  f.lamp(-9, deck + 8, 0, 34, 1.4, 14);
  // The long roof: beams, pipes, a catwalk, and at one end the great tank of the works.
  const top = deck + 17;
  f.box([25, 1.6, long * 2 + 14], [-3, top, 2], 'burnt', { plate: 6 });
  for (let i = 0; i <= 8; i++) f.box([28, 1, 1], [-4, top - 1, -long + i * 9], 'iron');
  for (const [x, y, r, t] of [
    [-12, 3.4, 1.5, 'copper'],
    [-8.6, 3, 1, 'sand'],
    [-5.4, 4.6, 1.9, 'burnt'],
  ] as const)
    f.pipe(
      [
        [x, top + y, -long - 6],
        [x, top + y + 0.3, -10],
        [x, top + y, 14],
        [x, top + y, long + 3],
      ],
      r,
      t,
      12,
    );
  for (let i = 0; i < 7; i++) f.box([14, 6, 1.3], [-8.4, top + 1, -long + 2 + i * 10], 'iron');
  const lay = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
  f.at(-7, top + 7.5, long - 1, lay, () => {
    f.turned(
      [
        [0.01, 0],
        [7, 0],
        [7, 0],
        [8.2, 2],
        [8.2, 8],
        [8.2, 8],
        [7.4, 8.4],
        [7.4, 15],
        [7.4, 15],
        [8.2, 15.4],
        [8.2, 20],
        [6, 23.5],
        [0.01, 24.6],
      ],
      [0, 0, 0],
      'copper',
      { seg: 30, plate: 4 },
    );
    f.hoop(8.4, 0.5, 5, 'iron');
    f.hoop(8.4, 0.5, 17, 'iron');
  });
  f.shaft([3, 2.4, 14], [7, top + 1, -16], 'burnt', { seg: 16 });
  f.shaft([1.6, 1.6, 20], [9, top + 1, -9], 'iron', { seg: 12 });
  f.lamp(9, top + 22, -9, 16, 0.8, 7, 2.6);
  // Legs under the far end of the roof, down to the sand.
  for (const z of [-long - 4, long + 7]) {
    f.shaft([2, 1.7, top + 16], [-12.5, -15, z], 'copper', { seg: 14, plate: 3 });
    f.box([7, 6, 7], [-12.5, -9, z], 'burnt', { taper: 0.8 });
    f.bar(V(-12.5, top - 9, z), V(-12.5, top, z + (z < 0 ? 9 : -9)), 0.9, 'iron');
  }
  // The sign, hung from the roof's edge where everybody lines up.
  const [w, h] = [45, 8.4];
  f.at(-16.6, top - 8.4, -7, 0, () => {
    f.box([1.4, h + 1.6, w + 1.6], [0.8, -0.8, 0], 'iron', { plate: 5 });
    f.box([0.5, h, w], [0, 0, 0], 'neon');
    // Two thin rules, as painters draw them, and the name.
    for (const y of [1, h - 1]) f.box([0.5, 0.22, w - 2.4], [-0.2, y, 0], 'iron');
    words(f, MINE_NAME, 3.5, -0.42, 2.45);
    for (const z of [-w / 2 + 3, w / 2 - 3]) f.bar(V(0.8, h, z), V(3, h + 6, z), 0.5, 'iron');
    f.lamp(-6, h / 2, -9, 46, 2.2, 0);
    f.lamp(-6, h / 2, 9, 46, 2.2, 0);
  });
  // What lies about under it.
  for (const [x, z, r] of [
    [-7, -14, 1.7],
    [-9.5, -12, 1.4],
    [-6, 22, 1.8],
    [-9, 25, 1.5],
  ])
    f.shaft([r, r, r * 2.2], [x, -4.5, z], z < 0 ? 'copper' : 'burnt', { seg: 14, plate: 2 });
}

/** The start: two leaning mine towers and a truss across that bows, hung with lamps. */
function startGate(f: Forge) {
  const half = canyonHalf(CANYON_START) + 13;
  const y = (off: number) => canyonProfile(CANYON_START, off) - canyonProfile(CANYON_START, 0);
  beside(f, CANYON_START, 0, 0, 0, () => {
    const top = [44, 37];
    [-1, 1].forEach((side, i) => {
      const x = side * half;
      const h = top[i];
      for (const z of [-5, 5])
        for (const k of [-1, 1])
          f.bar(V(x + k * 5.5, y(x) - 5, z * 1.3), V(x + k * 2.2, h, z * 0.6), 1.1, 'burnt');
      for (let j = 0; j < 4; j++) {
        const u = y(x) + ((h - y(x)) * (j + 0.4)) / 4;
        f.box([9 - j * 1.3, 0.7, 11 - j * 1.6], [x, u, 0], 'iron');
      }
      f.box([8, 5, 9], [x, h, 0], 'copper', { plate: 3 });
      f.box([10, 0.8, 11], [x, h + 5, 0], 'iron');
      f.box([0.4, 1.8, 4], [x - side * 4.2, h + 1.6, 0], 'window');
      f.lamp(x - side * 7, h + 2, 0, 30, 1.2, 10);
      f.at(x, h + 9, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), () => {
        f.hoop(4.4, 0.4, 0, 'copper');
        for (let j = 0; j < 3; j++)
          f.at(0, 0, 0, (j * Math.PI) / 3, () => f.bar(V(-4.4, 0, 0), V(4.4, 0, 0), 0.25, 'iron'));
      });
    });
    const line = (u: number, lift = 0) =>
      V(
        -half + 2 * half * u,
        top[0] + (top[1] - top[0]) * u + 13 * 4 * u * (1 - u) * 0.6 + lift,
        0,
      );
    const n = 9;
    for (let i = 0; i < n; i++) f.truss(line(i / n), line((i + 1) / n), 4.4, 0.7, 'burnt');
    for (let i = 1; i < 16; i++) {
      const p = line(i / 16, -2.4);
      f.bar(p, p.clone().add(V(0, -1.6 - (i % 3) * 0.7, 0)), 0.12, 'iron');
      f.shaft([0.7, 0.4, 0.9], [p.x, p.y - 2.6 - (i % 3) * 0.7, 0], 'neon', { seg: 8 });
      if (i % 3 === 0) f.lamp(p.x, p.y - 3, 0, 22, 0.8, 7);
    }
  });
}

/* ── The bridges ───────────────────────────────────────────── */

function bridge(f: Forge, b: CanyonBridge) {
  const yaw = canyonAt(b.s).yaw;
  const wide = DECK[b.kind];
  const side = V(Math.sin(yaw), 0, Math.cos(yaw));
  const p = (u: number, k = 0, up = 0) =>
    V(...deckAt(b, u))
      .addScaledVector(side, k * wide)
      .add(V(0, up, 0));
  const r = chance(400 + b.gate);
  const n = 44;
  const pole = (u: number, h: number) => {
    for (const k of [-1, 1]) f.bar(p(u, k, -2), p(u, k * 1.05, h), 0.6, 'burnt');
    f.bar(p(u, -1.3, h - 0.6), p(u, 1.3, h - 0.6), 0.5, 'iron');
    const l = p(u, -1.1, h - 1.6);
    f.lamp(l.x, l.y, l.z, 24, 1.1, 8);
    f.shaft([0.5, 0.35, 0.9], [l.x, l.y - 0.5, l.z], 'neon', { seg: 8 });
  };
  const hang = (u0: number, u1: number, k: number, up: number, sag: number, t: number) => {
    const pts = Array.from({ length: 5 }, (_, i): [number, number, number] => {
      const u = i / 4;
      const q = p(u0 + (u1 - u0) * u, k, up - sag * 4 * u * (1 - u));
      return [q.x, q.y, q.z];
    });
    f.pipe(pts, t, 'iron', 4);
  };
  if (b.kind === 'rope') {
    for (let i = 0; i < n * 2; i++) {
      // Some boards are long gone.
      if (r() < 0.07) continue;
      const u = 0.03 + (0.94 * i) / (n * 2 - 1);
      f.bar(
        p(u, -1 - 0.2 * r(), -0.15),
        p(u, 1 + 0.2 * r(), -0.15),
        0.62,
        r() < 0.5 ? 'burnt' : 'copper',
      );
    }
    for (const k of [-1, 1]) {
      hang(0, 1, k, 0, 0, 0.22);
      for (let i = 0; i < 6; i++) hang(i / 6, (i + 1) / 6, k * 1.08, 2.7, 0.4, 0.17);
      for (let i = 1; i < 30; i++) f.bar(p(i / 30, k, 0), p(i / 30, k * 1.08, 2.4), 0.09, 'iron');
    }
    pole(0.09, 9);
    pole(0.91, 9);
    // From the poles' tops the ropes that hold it up.
    for (const k of [-1, 1]) hang(0.09, 0.91, k * 1.1, 8.4, 5.4, 0.2);
  } else if (b.kind === 'scrap') {
    const m = 13;
    for (let i = 0; i < m; i++)
      f.truss(
        p(i / m, 0, -2.2),
        p((i + 1) / m, 0, -2.2),
        3.4,
        0.6,
        i % 4 === 1 ? 'copper' : 'burnt',
      );
    // Plates off other machines, no two alike.
    for (let i = 0; i < 26; i++) {
      const u = (i + 0.5) / 26;
      const [a, q] = [p(u - 0.02, 0, -0.3), p(u + 0.02, 0, -0.3)];
      const d = q.clone().sub(a);
      const mid = a.add(q).multiplyScalar(0.5);
      const flat = Math.hypot(d.x, d.z);
      const turn = new THREE.Quaternion()
        .setFromAxisAngle(V(0, 1, 0), Math.atan2(d.x, d.z))
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.atan2(d.y, flat)));
      f.at(mid.x, mid.y, mid.z, turn, () =>
        f.box(
          [wide * (2 + 0.5 * r()), 0.3, d.length() * 1.04],
          [0, 0, 0],
          (['sand', 'copper', 'burnt', 'iron'] as const)[Math.floor(r() * 4)],
          { plate: 2.4 },
        ),
      );
    }
    for (const k of [-1, 1])
      for (let i = 0; i < 20; i++) {
        if (r() < 0.12) continue;
        f.bar(p(i / 20, k, 0), p(i / 20, k, 2.5), 0.2, 'iron');
        f.bar(p(i / 20, k, 2.5), p((i + 1) / 20, k, 2.5), 0.17, 'copper');
      }
    pole(0.3, 8);
    pole(0.74, 7);
    // Braces down into the walls.
    for (const [u, e] of [
      [0.2, 0],
      [0.8, 1],
    ])
      f.truss(p(u, 0, -3), p(e, 0, -18), 2.6, 0.5, 'burnt');
  } else {
    for (const k of [-1, 1])
      for (let i = 1; i < 18; i++) {
        if (r() < 0.2) continue;
        f.bar(p(i / 18, k * 0.95, -1), p(i / 18, k * 0.95, 2.6 + 0.4 * r()), 0.5, 'burnt');
        if (r() < 0.8) hang(i / 18, (i + 1) / 18, k * 0.95, 2.4, 0.5, 0.14);
      }
    pole(0.24, 8);
    pole(0.78, 9);
  }
}

/** A stand hung on the wall: boards on slanting legs, a rail, and a patched awning at some. */
function stand(f: Forge, p: Stand, i: number) {
  const [x, y, z] = standAt(p, 0, 0.5);
  f.at(x, y, z, canyonAt(p.s).yaw, () => {
    // Its rail is toward the way: -x on the left wall.
    const out = -p.side;
    const n = Math.round(p.half * 1.3);
    for (let k = 0; k < n; k++)
      f.box(
        [STAND_OUT + 2, 0.35, (2 * p.half) / n - 0.12],
        [-out, -0.35, -p.half + ((k + 0.5) * 2 * p.half) / n],
        k % 3 ? 'burnt' : 'copper',
        { plate: 3 },
      );
    rail(f, (out * STAND_OUT) / 2, 0, -p.half, p.half);
    const m = Math.max(2, Math.round(p.half / 5));
    for (let k = 0; k <= m; k++) {
      const q = -p.half + (k * 2 * p.half) / m;
      f.bar(V((out * STAND_OUT) / 2, -0.4, q), V(-out * 5, -9, q), 0.55, 'burnt');
      f.bar(
        V((out * STAND_OUT) / 2, 0, q),
        V((out * STAND_OUT) / 2, 6.4 + (i % 2), q),
        0.32,
        'burnt',
      );
    }
    if (i % 3 !== 1) {
      const roof = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), out * 0.2);
      f.at(0, 6.8 + (i % 2), 0, roof, () => {
        for (let k = 0; k < 5; k++)
          f.box(
            [STAND_OUT + 3, 0.18, (2 * p.half) / 5 - 0.1],
            [0, 0.1 * (k % 2), -p.half + ((k + 0.5) * 2 * p.half) / 5],
            (['copper', 'sand', 'burnt'] as const)[(k + i) % 3],
            { plate: 2 },
          );
      });
    }
    for (const e of [-0.7, 0.7]) {
      f.shaft([0.45, 0.3, 0.8], [out * 2.2, 5.4, e * p.half], 'neon', { seg: 8 });
      f.lamp(out * 2.2, 5.6, e * p.half, 22, 1.2, 7);
    }
  });
}

/* ── The old workings on the walls ─────────────────────────── */

/** Where miners once hung their sheds, ladders, chutes and winding towers. */
export const WORKINGS: { s: number; side: Side; kind: 'shed' | 'tower' | 'chute' }[] = [
  { s: 420, side: -1, kind: 'chute' },
  { s: 660, side: 1, kind: 'tower' },
  { s: 805, side: -1, kind: 'shed' },
  { s: 1030, side: 1, kind: 'chute' },
  { s: 1840, side: -1, kind: 'shed' },
  { s: 2130, side: -1, kind: 'tower' },
  { s: 2290, side: 1, kind: 'shed' },
  { s: 5030, side: 1, kind: 'shed' },
  { s: 5180, side: -1, kind: 'tower' },
  { s: 5440, side: -1, kind: 'chute' },
  { s: 5910, side: -1, kind: 'shed' },
  { s: 6130, side: 1, kind: 'tower' },
];

function working(f: Forge, w: (typeof WORKINGS)[number], i: number) {
  const { s, side } = w;
  const r = chance(70 + i);
  const face = (y: number) => faceAt(s, side, y);
  if (w.kind === 'tower') {
    // A winding tower on the rim, its rope still hanging down the wall.
    const off = canyonHalf(s) + 26 + 24 + 14;
    beside(f, s, side * off, -3, 0, () => {
      const h = 34;
      for (const x of [-1, 1])
        for (const z of [-1, 1]) f.bar(V(x * 8, -4, z * 7), V(x * 1.8, h, z * 3), 0.9, 'burnt');
      for (const u of [0.25, 0.5, 0.75])
        for (const k of [-1, 1]) {
          const [a, c] = [8 - 6.2 * u, 7 - 4 * u];
          f.bar(V(-a, h * u, k * c), V(a, h * u, k * c), 0.45, 'iron');
          f.bar(V(k * a, h * u, -c), V(k * a, h * u, c), 0.45, 'iron');
          f.bar(V(-a, h * u, k * c), V(a - 1.2, h * (u + 0.22), k * (c - 0.8)), 0.35, 'iron');
        }
      f.at(0, h + 3, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), () => {
        f.hoop(4.6, 0.45, 0, 'copper');
        for (let j = 0; j < 4; j++)
          f.at(0, 0, 0, (j * Math.PI) / 4, () => f.bar(V(-4.6, 0, 0), V(4.6, 0, 0), 0.22, 'iron'));
      });
      f.box([12, 9, 12], [side * 13, -3, 0], 'copper', { plate: 4 });
      f.box([14, 0.8, 14], [side * 13, 6, 0], 'iron');
      f.lamp(0, h - 3, 0, 30, 1, 12, i % 2 ? 0 : 3);
      f.bar(V(-side * 4.4, h + 3, 0), V(-side * 26, -46, 0), 0.16, 'iron');
    });
    return;
  }
  if (w.kind === 'shed') {
    const y = 27 + 8 * r();
    const x = face(y) - 1;
    beside(
      f,
      s,
      side * x,
      0,
      0,
      () => {
        const out = -side;
        f.at(0, y, 0, 0, () => {
          f.box([14, 0.8, 22], [0, -0.8, 0], 'burnt', { plate: 4 });
          rail(f, out * 6.8, 0, -11, 11);
          f.box([8, 8, 13], [-out * 2, 0, -3], 'copper', { taper: 0.95, plate: 3 });
          const lid = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), out * 0.2);
          f.at(-out * 1.4, 8.4, -3, lid, () =>
            f.box([11.5, 0.5, 15.5], [0, 0, 0], 'burnt', { plate: 3 }),
          );
          for (const z of [-6.4, 0]) {
            f.box([0.4, 2.4, 2.8], [out * 2.1, 3, z], 'window');
            f.box([0.7, 2.6, 0.22], [out * 2.2, 2.9, z], 'iron');
            f.box([0.7, 0.22, 3], [out * 2.2, 4.1, z], 'iron');
          }
          f.lamp(out * 5, 5, -3, 26, 1.3, 9);
          f.shaft([1.5, 1.5, 5], [out * 1, 0, 7], 'burnt', { seg: 14, plate: 2 });
          for (const z of [-9, 0, 9]) f.bar(V(out * 6, -0.8, z), V(-out * 5, -13, z), 0.6, 'burnt');
          f.pipe(
            [
              [-out * 3, 8, 6],
              [-out * 3, 16, 7],
              [-out * 6, 34, 9],
              [-out * 14, 52, 10],
            ],
            0.8,
            'copper',
            8,
          );
        });
        // A ladder down to the scree.
        const foot = canyonProfile(s, side * (x - 10)) - canyonProfile(s, 0);
        const [a, b] = [
          V(out * 7.4, y + 1, 8),
          V(out * 11, canyonProfile(s, side * (x - 11)) - canyonProfile(s, side * x), 8),
        ];
        if (foot > -100) {
          for (const z of [-0.7, 0.7])
            f.bar(a.clone().add(V(0, 0, z)), b.clone().add(V(0, 0, z)), 0.18, 'burnt');
          const n = Math.round(a.distanceTo(b) / 1.1);
          for (let k = 1; k < n; k++) {
            const q = a.clone().lerp(b, k / n);
            f.bar(q.clone().add(V(0, 0, -0.7)), q.clone().add(V(0, 0, 0.7)), 0.12, 'iron');
          }
        }
      },
      true,
    );
    return;
  }
  // A chute: ore once slid down it from the rim into carts below.
  beside(f, s, 0, 0, 0, () => {
    const base = canyonProfile(s, 0);
    const at = (y: number, lift: number) => V(side * (face(y) - lift), y, 0);
    const low = canyonHalf(s) + 14;
    const pts = [
      V(side * low, canyonProfile(s, side * low) - base + 7, -7),
      at(38, 4),
      at(62, 3),
      at(Math.min(88, wallHigh(s, side) - 8), 1),
    ];
    for (let k = 0; k < 3; k++) {
      const [a, b] = [pts[k], pts[k + 1]];
      for (const z of [-1.6, 1.6])
        f.bar(a.clone().add(V(0, 0, z)), b.clone().add(V(0, 0, z)), 0.5, 'burnt');
      for (let j = 0; j < 7; j++) {
        const q = a.clone().lerp(b, (j + 0.5) / 7);
        f.bar(
          q.clone().add(V(0, -0.3, -1.6)),
          q.clone().add(V(0, -0.3, 1.6)),
          0.9,
          j % 3 ? 'burnt' : 'copper',
        );
      }
      if (k < 2) {
        const q = b.clone();
        for (const z of [-2, 2])
          f.bar(
            q.clone().add(V(0, 0, z)),
            V(side * low, canyonProfile(s, side * low) - base - 3, z * 2.2 - 3),
            0.5,
            'iron',
          );
      }
    }
    f.box([7, 4.6, 7], [side * low, canyonProfile(s, side * low) - base + 1.6, -8], 'copper', {
      taper: 1.2,
      plate: 3,
    });
    f.lamp(side * (low - 4), canyonProfile(s, side * low) - base + 9, -8, 24, 1, 8);
  });
}

/* ── The old mine in the cave ──────────────────────────────── */

/** Where the mine's own works end and the bare cave begins. */
export const MINE = { from: CAVE.from + 22, to: 3890 };

/** A place under the vault, `u` from wall to wall, `inn` metres in from the rock's plan. */
export function under(s: number, u: number, inn: number): [number, number, number] {
  const off = Math.sin((u * Math.PI) / 2) * (caveHalf(s) - inn);
  const [x, z] = besideCanyon(s, off);
  return [x, Math.max(canyonProfile(s, off) - 2, caveRoof(s, off * 1.02) - inn), z];
}

/** The tubes down each wall: how high over the scree, how far in from the rock, how thick, how far
 * they run. The first two and the third lie in one rack, the last under the frames' shoulders. */
const TUBES = [
  { up: 6.5, inn: 5.4, r: 1, to: MINE.to + 26 },
  { up: 9.6, inn: 5.4, r: 0.7, to: MINE.to },
  { up: 24, inn: 5.6, r: 1.1, to: MINE.to + 60 },
];

/** Where a tube runs: straight, clamped to every frame, and loose where there are none to hold it. */
export function tubeAt(k: number, side: Side, s: number): [number, number, number] {
  const t = TUBES[k];
  const loose = 1 - orderAt(s);
  const y =
    canyonProfile(s, side * (canyonHalf(s) + 13)) +
    t.up +
    loose * (3 * Math.sin(s * 0.11 + k * 2 + side) - 2 * k);
  // In from the vault at that height.
  const [floor, roof] = [canyonProfile(s, 0), caveRoof(s, 0)];
  const u = Math.min(0.999, Math.max(0, (y - floor) / (roof - floor)));
  const off = side * (caveHalf(s) * (1 - u ** 2) ** (1 / 2.4) - t.inn);
  const [x, z] = besideCanyon(s, off);
  return [x, y, z];
}

function mine(f: Forge) {
  // The tubes: glass, with bright liquid beating along them, three down each wall in straight rows
  // from frame to frame. Where the timber ends they come loose and run on into the bare cave.
  const hung = FRAMES.map((m) => m.s).filter((s) => s < MINE.to);
  for (const side of [-1, 1] as const)
    TUBES.forEach((t, k) => {
      const stops = [MINE.from - 4, ...hung];
      for (let s = hung[hung.length - 1] + 9; s <= t.to; s += 9) stops.push(s);
      f.conduit(
        stops.map((s) => tubeAt(k, side, s)),
        t.r,
        { from: k * 40, every: 15 },
      );
      // A clamp at every frame.
      for (const s of hung) {
        const [x, y, z] = tubeAt(k, side, s);
        const [ox, oz] = besideCanyon(s, side * caveHalf(s));
        const d = V(ox - x, 0, oz - z).setLength(t.inn - 1.6);
        f.bar(V(x, y, z), V(x, y, z).add(d), 0.5, 'iron');
      }
    });
  // Two climb over the roof, each along its own frame.
  for (const [s, d] of [
    [hung[4], 1],
    [hung[hung.length - 5], -1],
  ] as const) {
    const skew = (FRAMES.find((m) => m.s === s)?.skew ?? 0) / 2;
    const us = Array.from({ length: 13 }, (_, k) => d * (-0.97 + (k * 1.94) / 12));
    f.conduit(
      us.map((u) => under(s + 1.6 + skew * u, u, 5.4)),
      1.1,
      { every: 13 },
    );
  }
  // Tall glasses of it along the walls, in copper cages.
  for (let i = 0; i < 9; i++) {
    const s = MINE.from + 24 + i * 35;
    const side = i % 2 ? 1 : -1;
    beside(f, s, side * (canyonHalf(s) + 15.4), 0, 0, () => {
      f.shaft([3.2, 2.8, 2.4], [0, -1.5, 0], 'copper', { seg: 16, plate: 2 });
      f.shaft([1.5, 1.5, 9.6], [0, 0.9, 0], i % 3 ? 'neon' : 'deep', { seg: 12 });
      f.shaft([2.2, 2.2, 10], [0, 0.8, 0], 'amber', { seg: 18 });
      f.shaft([2.8, 1.2, 2.4], [0, 10.6, 0], 'copper', { seg: 16, plate: 2 });
      for (let k = 0; k < 4; k++)
        f.at(0, 0, 0, (k * Math.PI) / 2, () => f.bar(V(2.5, 0, 0), V(2.5, 11, 0), 0.22, 'iron'));
      f.hoop(2.6, 0.2, 4.2, 'burnt');
      f.hoop(2.6, 0.2, 7.6, 'burnt');
      f.lamp(-side * 4, 6, 0, 30, 1.7, 12);
      f.pipe(
        [
          [0, 13, 0],
          [side * 1, 16, 0],
          [side * 1.5, 24, 1],
        ],
        0.5,
        'copper',
        8,
      );
    });
  }
  // The miners' round rooms, bolted high in the rock, their windows still warm.
  for (let i = 0; i < 7; i++) {
    const s = MINE.from + 40 + i * 44;
    const u = (i % 2 ? -1 : 1) * (0.74 - 0.05 * (i % 3));
    const [x, y, z] = vaultAt(s, u);
    const [mx, mz] = besideCanyon(s, 0);
    const look = V(mx - x, -4, mz - z).normalize();
    f.at(x, y, z, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), look), () => {
      f.turned(
        [
          [5, -6],
          [5.4, -1],
          [5.4, 3.4],
          [5.4, 3.4],
          [4.6, 4.8],
          [3.9, 5],
          [3.9, 5],
          [3.6, 4.4],
        ],
        [0, 0, 0],
        'copper',
        { seg: 24, plate: 3 },
      );
      f.pane(3.7, 4.5, 20);
      f.hoop(4.7, 0.4, 4.7, 'sand', 0, Math.PI * 2, 24);
      f.hoop(5.6, 0.5, 0.5, 'iron', 0, Math.PI * 2, 24);
      f.lamp(0, 9, 0, 26, 1.4, 10);
    });
  }
  // Rails along the right wall, and carts left on them.
  const off = (s: number) => -(canyonHalf(s) + 5);
  const on = (s: number, d: number, up: number) => {
    const o = off(s) + d;
    const [x, z] = besideCanyon(s, o);
    return V(x, canyonProfile(s, off(s)) + up, z);
  };
  for (let s = MINE.from; s < MINE.to; s += 9)
    for (const d of [-1.1, 1.1]) f.bar(on(s, d, 0.5), on(s + 9, d, 0.5), 0.2, 'iron');
  for (let s = MINE.from; s < MINE.to; s += 2.6)
    f.bar(on(s, -1.9, 0.2), on(s, 1.9, 0.2), 0.36, 'burnt');
  [58, 63.4, 190, 292].forEach((d, i) => {
    const s = MINE.from + d;
    const p = on(s, 0, 0.6);
    f.at(p.x, p.y, p.z, canyonAt(s).yaw + (i === 3 ? 0.5 : 0), () => {
      f.box([2.6, 2.2, 4], [0, 0.8, 0], 'burnt', { taper: 1.3, plate: 1.6 });
      f.box([3.2, 0.3, 5], [0, 0.6, 0], 'iron');
      // Heaped with what they came for.
      f.shaft([1.5, 0.5, 0.9], [0, 2.9, 0], i % 2 ? 'neon' : 'copper', { seg: 7 });
      for (const x of [-1.1, 1.1])
        for (const z of [-1.4, 1.4])
          f.at(x, 0.4, z, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), () =>
            f.shaft([0.6, 0.6, 0.25], [0, 0, 0], 'iron', { seg: 10 }),
          );
    });
  });
}

/** Lamps along the bank, so the way reads far ahead: metres apart. */
function posts(f: Forge) {
  for (let s = 40; s < CANYON_LENGTH; s += 86) {
    if (inCave(s) > -30 || Math.abs(s - CANYON_START) < 40) continue;
    const side = Math.round(s / 86) % 2 ? 1 : -1;
    beside(f, s, side * (canyonHalf(s) + 15), 0, 0, () => {
      const lean = 1.2 * (drift(s, 1) - 0.5);
      f.bar(V(0, -2, 0), V(lean, 7.5, 0), 0.4, 'burnt');
      f.bar(V(lean, 7, 0), V(lean - side * 2.2, 7.4, 0), 0.28, 'iron');
      f.shaft([0.65, 0.4, 1], [lean - side * 2.2, 5.9, 0], 'neon', { seg: 8 });
      f.lamp(lean - side * 2.2, 6.2, 0, 20, 1, 7);
    });
  }
}

/** The old ore crate the starter stands on, a plank step behind it. */
function crate(f: Forge) {
  const { half, high } = STARTER;
  beside(f, STARTER.s, STARTER.off, 0, 0, () => {
    f.box([half * 2, high - 0.3, half * 2], [0, -0.3, 0], 'burnt', { plate: 2, taper: 0.94 });
    f.box([half * 2 + 0.7, 0.35, half * 2 + 0.7], [0, high - 0.35, 0], 'iron');
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        f.bar(V(x * half, -1, z * half), V(x * half, high, z * half), 0.4, 'copper');
    f.box([2, 0.3, 1.6], [0, high * 0.45, half + 0.9], 'burnt');
  });
}

/* ── All of it ─────────────────────────────────────────────── */

export interface MineView {
  group: THREE.Group;
  /** Which gate is next for you, or -1. */
  update(next: number): void;
}

/** The line of light each gate carries. */
export function canyonLines(): { gate: number; line: [number, number, number][] }[] {
  const lines = CANYON_BRIDGES.map((b) => ({
    gate: b.gate,
    line: Array.from({ length: 13 }, (_, i): [number, number, number] => {
      const [x, y, z] = deckAt(b, 0.08 + (0.84 * i) / 12);
      return [x, y - (b.kind === 'stone' ? 9 : b.kind === 'scrap' ? 4.6 : 1.4), z];
    }),
  }));
  // Between the two halves of the ship a cable hangs, wound with light.
  const from = canyonProfile(WRECK.s, 0);
  lines.push({
    gate: 4,
    line: Array.from({ length: 13 }, (_, i): [number, number, number] => {
      const u = i / 12;
      const [x, z] = besideCanyon(WRECK.s, (2 * u - 1) * (WRECK.gap + 7));
      return [x, from + WRECK.high - 12 - 16 * 4 * u * (1 - u) + 5 * u, z];
    }),
  });
  // Round the inside of the middle one of the round gates.
  const at = ROUNDS[1];
  lines.push({
    gate: 5,
    line: Array.from({ length: 25 }, (_, i): [number, number, number] => {
      const a = -0.35 + (i / 24) * (Math.PI + 0.7);
      const [x, z] = besideCanyon(at, Math.cos(a) * (ROUND.radius - 1.2));
      return [x, canyonProfile(at, 0) + ROUND.lift + Math.sin(a) * (ROUND.radius - 1.2), z];
    }),
  });
  return lines;
}

export function mineView(): MineView {
  const group = new THREE.Group();
  const next = { value: -1 };
  const spills: Forge['spills'] = [];
  const lot = (name: string, build: (f: Forge) => void) =>
    later(() => {
      const f = new Forge(false, RUST);
      build(f);
      spills.push(...settle(group, f, name));
    });
  lot('start', (f) => {
    beside(f, SHACK.s, SHACK.side * (canyonHalf(SHACK.s) + 21), 1, -0.1, () => shack(f), true);
    startGate(f);
    crate(f);
  });
  for (const b of CANYON_BRIDGES) lot(`bridge ${b.gate}`, (f) => bridge(f, b));
  for (let k = 0; k < 3; k++)
    lot('stands', (f) =>
      STANDS.forEach((p, i) => {
        if (Math.floor((i * 3) / STANDS.length) === k) stand(f, p, i);
      }),
    );
  for (let k = 0; k < 3; k++)
    lot('workings', (f) =>
      WORKINGS.forEach((w, i) => {
        if (Math.floor((i * 3) / WORKINGS.length) === k) working(f, w, i);
      }),
    );
  lot('mine', mine);
  lot('posts', posts);
  later(() => {
    group.add(gateLines(canyonLines(), next, 0.5), halos(spills, AIR.uAirT));
    const poles = CANYON_BRIDGES.filter((b) => inCave(b.s) < 0).flatMap((b) =>
      (b.kind === 'rope' ? [0.09, 0.91] : b.kind === 'scrap' ? [0.3, 0.74] : [0.24, 0.78]).map(
        (u) => {
          const [x, y, z] = deckAt(b, u);
          return V(x, y + (b.kind === 'scrap' ? 6.4 : 7.4), z);
        },
      ),
    );
    const start = [-1, 1].map((k) => {
      const [x, z] = besideCanyon(CANYON_START, k * (canyonHalf(CANYON_START) + 13));
      return V(x, canyonProfile(CANYON_START, 0) + (k < 0 ? 54 : 47), z);
    });
    group.add(flagsAt([...poles, ...start], 8));
  });
  group.position.y = MARS_GROUND;
  return {
    group,
    update(n) {
      next.value = n;
    },
  };
}
