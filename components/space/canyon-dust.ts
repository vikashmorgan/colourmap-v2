/**
 * The dust of the canyon that never lies still (docs/specs/drive-canyon-race.md, "Dust and light").
 * Asked 2026-12-28: "improve the feeling of dustiness and light in the dustiness … to give it a dynamic
 * or fogginess or elements like this in a subtle way". Four thin things, each one draw: grains in the
 * air round you, that whirl where a bike has passed; haze creeping low where the sun does not reach; sand
 * coming off the edges of the walls in gusts; and the grains in the shafts of light (sun-shafts.ts).
 * All of it moves in the shaders, so it costs the race nothing to speak of.
 */

import * as THREE from 'three';
import { deckRise } from '@/lib/art/race-decks';
import { MARS_GROUND } from '@/lib/art/space';
import {
  besideCanyon,
  canyonHalf,
  canyonProfile,
  faceAt,
  GRAVES,
  PASSAGE,
  type Side,
  type Spot3,
} from '@/lib/art/space-canyon-land';
import { HULL, HULLS, type Hull, hullAt } from '@/lib/art/space-canyon-ship';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';
import { WAKE, WAKE_GLSL } from './sun-shafts';

const f1 = (n: number) => n.toFixed(3);
/** The box of grains round your eye (m): beyond it they are too small to see. */
const BOX = [76, 34, 76] as const;

/** Grains hanging in the air round the eye. */
export function grains(n: number): THREE.Points {
  const c = chance(77);
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      Array.from({ length: n * 3 }, () => c()),
      3,
    ),
  );
  const box = `vec3(${BOX.map(f1).join(', ')})`;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR, ...WAKE },
    vertexShader: `varying float vA; ${AIR_GLSL} ${WAKE_GLSL}
      void main(){
        float own = fract(position.x * 71.3 + position.y * 13.7);
        // Down the wind, and up and down a little, each at its own pace.
        vec3 blown = vec3(uBlown * (0.022 + 0.02 * own), 0.02 * sin(uAirT * (0.4 + own) + own * 40.0) - uAirT * 0.004, uBlown * 0.013);
        vec3 p = cameraPosition + (fract(position + blown - cameraPosition / ${box}) - 0.5) * ${box};
        p += whirl(p);
        vec4 v = viewMatrix * vec4(p, 1.0); float d = -v.z;
        vec3 to = normalize(p - cameraPosition);
        float glow = 0.35 + 1.6 * pow(max(dot(to, uSun), 0.0), 4.0);
        // They come in thin clouds.
        float cloud = smoothstep(0.35, 0.8, airNoise(p.xz * 0.05 + uAirT * 0.05));
        vA = max(uCanyon, 0.8 * uRally) * (glow + 0.9 * uGale) * (0.25 + 0.75 * max(cloud, uGale)) * smoothstep(1.5, 5.0, d) * smoothstep(38.0, 14.0, d) * 0.7 * (1.0 - 0.75 * uMine);
        gl_PointSize = clamp((26.0 + 34.0 * own) / max(d, 1.0), 1.0, 7.0);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `varying float vA; ${AIR_GLSL}
      void main(){
        float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5)) * vA;
        if (a < 0.004) discard;
        gl_FragColor = vec4(marsLit(vec3(1.0, 0.80, 0.52)) * a, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  p.renderOrder = 7;
  p.userData.dust = 'grains';
  return p;
}

/** Soft, dim cloth of dust with the way's own haze for a colour. `alpha` is GLSL over `vU`: across,
 * along, layer and a number of its own. */
export function haze(g: THREE.BufferGeometry, alpha: string, name: string): THREE.Mesh {
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, ...WAKE },
      vertexShader: `attribute vec4 aU; varying vec4 vU; varying vec3 vP;
        void main(){ vU = aU; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec4 vU; varying vec3 vP; ${AIR_GLSL} ${WAKE_GLSL}
        void main(){
          vec3 to = vP - cameraPosition; float d = length(to); to /= d;
          float a = 0.0;
          ${alpha}
          a *= max(uCanyon, uRally) * smoothstep(620.0, 260.0, d);
          if (a < 0.004) discard;
          float sun = pow(0.5 + 0.5 * dot(to, uSun), 3.0);
          vec3 c = mix(vec3(0.60, 0.42, 0.27), vec3(1.0, 0.79, 0.50), 0.35 + 0.65 * sun);
          gl_FragColor = vec4(marsLit(c), a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.renderOrder = 5;
  m.userData.dust = name;
  return m;
}

export class Sheets {
  pos: number[] = [];
  u: number[] = [];
  index: number[] = [];
  /** A sheet of rows and columns: `place` gives a corner and its four numbers. */
  add(rows: number, cols: number, place: (j: number, i: number) => [Spot3, number[]]) {
    const from = this.pos.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [p, u] = place(j / rows, i / cols);
        this.pos.push(...p);
        this.u.push(...u);
        if (!i || !j) continue;
        const b = from + j * (cols + 1) + i;
        const a = b - cols - 1;
        this.index.push(a - 1, a, b - 1, a, b, b - 1);
      }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(this.u, 4));
    g.setIndex(this.index);
    return g;
  }
}

/** One layer of haze over the round floor of a hull, `up` metres over it. */
export function inHulls(all: Sheets, h: Hull, layer: number, up: number) {
  all.add(Math.round(h.long / 7), 10, (v, u) => {
    const way = 6 + (h.long - 22) * v;
    const left = (u * 2 - 1) * 15;
    return [
      hullAt(h, way, left, deckRise(h.deck, h.from + way, left) - HULL.lift + up),
      [u * 2 - 1, Math.min(1, v * 5, (1 - v) * 5), layer, 1.1],
    ];
  });
}
/** How it drifts, and how a bike tears it open. */
export const CREEPS = `vec2 q = vP.xz + whirl(vP).xz * 3.0; vec2 blow = vec2(uBlown * 1.5, uBlown * 0.8) * (1.0 + 0.35 * vU.z);
     float n = airNoise(q * 0.045 - blow * 0.045 + vU.z * 7.0) * 0.62 + airNoise(q * 0.15 - blow * 0.17 + vU.z * 3.0) * 0.38;
     a = (0.44 + 0.2 * uGale) * vU.w * smoothstep(0.38, 0.80, n) * clamp(vU.y, 0.0, 1.0) * smoothstep(1.0, 0.55, abs(vU.x)) * smoothstep(3.0, 26.0, d) * (1.0 - 0.6 * wake(vP));`;

/** Where haze creeps along the floor: the abandoned passage, both halves of the ship, and the sand in
 * the shade of the graveyard. */
function creeping(): THREE.Mesh {
  const all = new Sheets();
  for (const layer of [0, 1, 2]) {
    const up = 0.7 + layer * 1.25;
    for (const [from, to, thick] of [
      [PASSAGE.from - 20, PASSAGE.to + 20, 1],
      [GRAVES.from + 20, GRAVES.to - 20, 0.55],
    ])
      all.add(Math.round((to - from) / 9), 8, (v, u) => {
        const s = from + (to - from) * v;
        const off = (u * 2 - 1) * (canyonHalf(s) + 4);
        const [x, z] = besideCanyon(s, off);
        return [
          [x, canyonProfile(s, off) + up, z],
          [u * 2 - 1, Math.min(1, (s - from) / 40, (to - s) / 40), layer, thick],
        ];
      });
    for (const h of HULLS) inHulls(all, h, layer, up);
  }
  return haze(all.geometry(), CREEPS, 'haze');
}

/** Edges the wind takes sand off: how many, both sides, all round the open part of the loop. */
export const GUSTS: { s: number; side: Side; up: number; wide: number; high: number }[] = (() => {
  const c = chance(9);
  const out: { s: number; side: Side; up: number; wide: number; high: number }[] = [];
  for (const [from, to] of [
    [420, 2150],
    [3260, 3920],
    [6260, 6500],
    [7100, 7540],
  ])
    for (let s = from; s < to; s += 62 + 34 * c())
      out.push({
        s,
        side: c() < 0.5 ? -1 : 1,
        up: 44 + 34 * c(),
        wide: 26 + 26 * c(),
        high: 24 + 18 * c(),
      });
  return out;
})();

function gusts(): THREE.Mesh {
  const all = new Sheets();
  GUSTS.forEach((g, k) => {
    all.add(5, 6, (v, u) => {
      const s = g.s + (u - 0.5) * g.wide;
      // Off the edge, out over the way, and down.
      const off = faceAt(s, g.side, g.up) - 1 - 9 * Math.sin(v * Math.PI * 0.5) - 3 * v;
      const [x, z] = besideCanyon(s + 10 * v, g.side * off);
      return [
        [x, canyonProfile(g.s, 0) + g.up + 2 * Math.sin(v * Math.PI) - g.high * v * v, z],
        [u * 2 - 1, v, k * 1.7, g.high],
      ];
    });
  });
  return haze(
    all.geometry(),
    `// Each lets go in its own time: a breath, then nothing for a while.
     float beat = max(uGale, pow(max(0.0, sin(uAirT * 0.42 + vU.z * 2.3)), 2.5));
     float n = airNoise(vec2(vU.x * 7.0 + vU.z * 9.0 + 0.6 * vU.y, vU.y * 2.2 - uBlown * 0.55)) * 0.6 + airNoise(vec2(vU.x * 19.0 + vU.z, vU.y * 5.0 - uBlown * 1.25)) * 0.4;
     a = (0.40 + 0.3 * uGale) * (0.12 + 0.88 * beat) * smoothstep(0.38, 0.82, n) * smoothstep(1.0, 0.4, abs(vU.x)) * smoothstep(0.0, 0.08, vU.y) * smoothstep(1.0, 0.25, vU.y) * smoothstep(12.0, 50.0, d);`,
    'gusts',
  );
}

export interface DustView {
  group: THREE.Group;
  /** Where the bike is, and how fast it goes: what it whirls up behind it. */
  update(you: { pos: readonly number[]; yaw: number; speed: number } | null): void;
}

/** Sets where a bike whirls the dust up, or that none does. */
export const stir: DustView['update'] = (you) => {
  const w = WAKE.uWake.value;
  if (!you) {
    w.w = 0;
    return;
  }
  w.set(you.pos[0], you.pos[1], you.pos[2], Math.min(1, you.speed / 110));
  WAKE.uWakeTo.value.set(Math.sin(you.yaw), 0, Math.cos(you.yaw));
};

export function dustView(phone = false): DustView {
  const group = new THREE.Group();
  later(() => group.add(grains(phone ? 320 : 900)));
  const over = new THREE.Group();
  over.position.y = MARS_GROUND;
  group.add(over);
  later(() => over.add(creeping()));
  later(() => over.add(gusts()));
  return {
    group,
    update: stir,
  };
}
