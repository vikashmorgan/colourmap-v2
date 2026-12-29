/**
 * The flags and banners at the start of a race on Mars (docs/specs/drive-race-start.md): each flag is
 * swung over its bearer's head, the cloth trailing behind the pole. One drawing for all of them, swung
 * on the graphics card; only where the bearers are changes.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FLAG_KINDS, type FlagOf } from '@/lib/art/space-race-fans';
import { LETTERS } from './canyon-mine';
import { inAir } from './mars-air';

/** Cloth of old tents and racing suits: paint, and what is painted on it. No white, no black. */
export const PAINTS: [string, string][] = [
  ['#a3140f', '#e8d5ae'],
  ['#c98a2c', '#2b1a14'],
  ['#2b1a14', '#e0c48c'],
  ['#8f1712', '#d99a34'],
];

/** One flag now. `wild` is how hard it is swung: 0 hangs, 1 is a fan at full strength. */
export interface Flying {
  at: THREE.Vector3;
  yaw: number;
  flag: FlagOf;
  wild: number;
  beat: number;
}

/** Cloth is this high for its length, and the pole goes on this far under it (m). */
const HIGH = 0.64;
const GRIP = 2.1;

function shape(): THREE.BufferGeometry {
  const mark = (g: THREE.BufferGeometry, cloth: number) => {
    const n = g.attributes.position.count;
    g.setAttribute('aCloth', new THREE.BufferAttribute(new Float32Array(n).fill(cloth), 1));
    g.deleteAttribute('normal');
    return g;
  };
  const pole = new THREE.CylinderGeometry(0.035, 0.05, 1, 5, 1, true).translate(0, 0.5, 0);
  const cloth = new THREE.PlaneGeometry(1, 1, 14, 5).translate(0.5, 0.5, 0);
  return mergeGeometries([mark(pole, 0), mark(cloth, 1)]);
}

const rgb = (hex: string) => new THREE.Color(hex).toArray() as [number, number, number];

/** How cloth is lit out here: the sun through it, its folds, and the sky. */
const CLOTH = `
  vec3 n = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
  float face = abs(dot(n, uSun));
  float worn = airNoise(vCloth * vec2(6.0, 4.0) + 3.0) * 0.6 + airNoise(vCloth * 23.0) * 0.4;
  c = mix(c, vec3(0.42, 0.24, 0.14), 0.30 * smoothstep(0.45, 0.9, worn));
  c *= marsLit(vec3(0.62, 0.54, 0.46) + vec3(1.35, 1.02, 0.66) * face) * (0.82 + 0.3 * worn);
  diffuseColor.rgb = c;`;

export interface FlagsView {
  mesh: THREE.Mesh;
  update(): void;
}

/** `flags` are looked at each time: whoever moves them changes `at`, `yaw` and `wild`. */
export function flagsView(flags: Flying[]): FlagsView {
  const base = shape();
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a);
  const many = flags.length;
  const attr = (name: string, size: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(many * size), size);
    g.setAttribute(name, a);
    return a;
  };
  const [at, how, one, two] = [attr('aAt', 4), attr('aHow', 4), attr('aOne', 3), attr('aTwo', 3)];
  at.setUsage(THREE.DynamicDrawUsage);
  how.setUsage(THREE.DynamicDrawUsage);
  flags.forEach(({ flag }, i) => {
    const [a, b] = PAINTS[flag.paint % PAINTS.length];
    one.setXYZ(i, ...rgb(flag.kind === 'checks' ? '#2b1a14' : a));
    two.setXYZ(i, ...rgb(flag.kind === 'checks' ? '#e8d5ae' : b));
  });
  g.instanceCount = many;
  const pass =
    'varying vec2 vCloth; varying float vIs; varying float vKind; varying vec3 vOne; varying vec3 vTwo;';
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute float aCloth; attribute vec4 aAt; attribute vec4 aHow; attribute vec3 aOne; attribute vec3 aTwo; uniform float uAirT; ${pass}`,
      )
      .replace(
        '#include <begin_vertex>',
        `float size = aHow.x; float wild = aHow.z; float high = size * ${HIGH};
        float w = uAirT * (1.7 + 1.5 * wild + 0.5 * fract(aHow.w * 7.0)) + aHow.w * 40.0;
        vec3 transformed;
        float up = mix(position.y * (high + ${GRIP}), ${GRIP} + position.y * high, aCloth);
        transformed = vec3(position.x, up, position.z) * vec3(1.0 + 0.25 * size * (1.0 - aCloth), 1.0, 1.0 + 0.25 * size * (1.0 - aCloth));
        if (aCloth > 0.5) {
          // It trails behind the pole, and swings round it as the pole comes back.
          float u = position.x;
          float a = 1.57 + 1.35 * sin(w + 1.57 - 1.0 * u);
          float b = 1.57 + 1.35 * sin(w + 1.57);
          vec2 way = mix(vec2(cos(b), sin(b)), vec2(cos(a), sin(a)), 0.55);
          float fold = sin(u * 8.0 - uAirT * 9.0 + position.y * 2.0 + aHow.w * 30.0);
          transformed.xz = way * u * size + vec2(-way.y, way.x) * (0.085 * size * u * fold);
          transformed.y += size * u * (-0.20 * (1.0 - 0.8 * abs(way.x)) + 0.035 * sin(u * 6.0 - uAirT * 7.0));
        }
        // The pole itself: side to side, and a little fore and back between.
        float lean = (0.14 + 0.46 * wild) * sin(w); float nod = 0.12 + 0.20 * wild * sin(w * 2.0);
        transformed.xy = mat2(cos(lean), -sin(lean), sin(lean), cos(lean)) * transformed.xy;
        transformed.yz = mat2(cos(nod), sin(nod), -sin(nod), cos(nod)) * transformed.yz;
        transformed.xz = mat2(cos(aAt.w), -sin(aAt.w), sin(aAt.w), cos(aAt.w)) * transformed.xz;
        transformed += aAt.xyz;
        vCloth = uv; vIs = aCloth; vKind = aHow.y; vOne = aOne; vTwo = aTwo;`,
      );
  };
  mat.customProgramCacheKey = () => 'race-flags';
  const mesh = new THREE.Mesh(
    g,
    inAir(mat, {
      key: 'race-flags',
      pars: pass,
      colour: `
        vec3 c = vec3(0.16, 0.10, 0.065);
        if (vIs > 0.5) {
          vec2 q = vCloth;
          // Its far edge is frayed.
          if (q.x > 0.985 - 0.09 * airNoise(vec2(q.y * 17.0, vOne.x * 90.0))) discard;
          float on = 0.0;
          if (vKind > 3.5) on = max(step(abs(q.y - 0.5), 0.12), step(abs(q.x - 0.38), 0.08));
          else if (vKind > 2.5) on = step(0.5, fract(q.y * 2.5 + 0.25));
          else if (vKind > 1.5) {
            vec2 d = (q - vec2(0.5)) * vec2(1.0, ${HIGH}); float ang = atan(d.y, d.x);
            float r = length(d);
            on = max(step(r, 0.12), step(r, 0.25) * step(0.155, r) * step(0.0, cos(ang * 12.0)));
          } else if (vKind > 0.5) on = mod(floor(q.x * 6.0) + floor(q.y * 4.0), 2.0);
          c = mix(vOne, vTwo, on);
        }
        ${CLOTH}`,
    }),
  );
  mesh.name = 'fan flags';
  mesh.frustumCulled = false;
  mesh.userData.fanFlags = many;
  return {
    mesh,
    update() {
      flags.forEach((f, i) => {
        at.setXYZW(i, f.at.x, f.at.y, f.at.z, f.yaw);
        how.setXYZW(i, f.flag.size, FLAG_KINDS.indexOf(f.flag.kind), f.wild, f.beat);
      });
      at.needsUpdate = true;
      how.needsUpdate = true;
    },
  };
}

/* ── Banners ───────────────────────────────────────────────── */

/** The letters the shop signs do not have. */
const MORE: typeof LETTERS = {
  G: [
    [1, 1.15, 0.7, 1.5],
    [0.7, 1.5, 0.3, 1.5],
    [0.3, 1.5, 0, 1.1],
    [0, 1.1, 0, 0.4],
    [0, 0.4, 0.3, 0],
    [0.3, 0, 0.7, 0],
    [0.7, 0, 1, 0.35],
    [1, 0.35, 1, 0.7],
    [1, 0.7, 0.55, 0.7],
  ],
  H: [
    [0.05, 0, 0.05, 1.5],
    [0.95, 0, 0.95, 1.5],
    [0.05, 0.78, 0.95, 0.78],
  ],
  V: [
    [0, 1.5, 0.5, 0],
    [0.5, 0, 1, 1.5],
  ],
  X: [
    [0, 0, 1, 1.5],
    [0, 1.5, 1, 0],
  ],
  Z: [
    [0, 1.5, 1, 1.5],
    [1, 1.5, 0, 0],
    [0, 0, 1, 0],
  ],
};
/** A letter is as wide as this for its height of 1.5, with the gap after it. */
const STEP = 1.36;

/** Whether everything in a line can be painted. */
export const canPaint = (says: string) =>
  [...says].every((c) => c === ' ' || !!(LETTERS[c] ?? MORE[c]));

/** How long a banner is for its height. */
export const bannerLong = (says: string) => (says.length * STEP + 1.1) / 2.5;

/** A sheet with a line painted on it by hand, thick brush strokes: 1 where there is paint. */
function painted(says: string): THREE.DataTexture {
  const h = 96;
  const w = Math.round(h * bannerLong(says));
  const px = h / 2.5;
  const out = new Uint8Array(w * h);
  const strokes: number[][] = [...says].flatMap((c, i) =>
    (LETTERS[c] ?? MORE[c] ?? []).map(([a, b, d, e], k) => {
      const wob = (n: number) => 0.05 * Math.sin((i * 7 + k * 3 + n) * 2.3);
      const x = 0.7 + i * STEP;
      return [x + a + wob(1), 0.5 + b + wob(2), x + d + wob(3), 0.5 + e + wob(4)].map(
        (v) => v * px,
      );
    }),
  );
  const thick = 0.17 * px;
  for (const [x0, y0, x1, y1] of strokes) {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const long = dx * dx + dy * dy || 1;
    const lo = (a: number, b: number) => Math.max(0, Math.floor(Math.min(a, b) - thick - 2));
    for (let y = lo(y0, y1); y < Math.min(h, Math.max(y0, y1) + thick + 2); y++)
      for (let x = lo(x0, x1); x < Math.min(w, Math.max(x0, x1) + thick + 2); x++) {
        const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / long));
        const d = Math.hypot(x - x0 - u * dx, y - y0 - u * dy);
        const v = Math.max(0, Math.min(1, (thick - d) / 1.6 + 0.5)) * 255;
        out[y * w + x] = Math.max(out[y * w + x], v);
      }
  }
  const map = new THREE.DataTexture(out, w, h, THREE.RedFormat);
  // Rows of any width, not only of fours.
  map.unpackAlignment = 1;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** A banner between two poles, `high` metres of cloth, its foot at the group's own place; it is read
 * from its +z side. */
export function banner(says: string, high: number, paint: number): THREE.Group {
  const group = new THREE.Group();
  group.name = says;
  const long = bannerLong(says) * high;
  const [one, two] = PAINTS[paint % PAINTS.length];
  const lift = 3.4;
  const poles = [-1, 1].map((k) =>
    new THREE.CylinderGeometry(0.07, 0.1, lift + high + 1, 6).translate(
      (k * long) / 2,
      (lift + high) / 2,
      0,
    ),
  );
  group.add(
    new THREE.Mesh(
      mergeGeometries(poles),
      inAir(new THREE.MeshLambertMaterial({ color: 0x3a2618 }), { key: 'race-pole' }),
    ),
  );
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCloth; uniform float uAirT;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCloth = uv;
        // Held at both ends, it bellies out and shakes between.
        float free = 4.0 * uv.x * (1.0 - uv.x);
        transformed.z += free * (0.5 + 0.35 * sin(uAirT * 2.3 + uv.x * 9.0) + 0.16 * sin(uAirT * 6.1 - uv.x * 23.0 + uv.y * 3.0));
        transformed.y -= 0.35 * free * (1.0 + 0.3 * sin(uAirT * 1.7));`,
      );
  };
  mat.customProgramCacheKey = () => 'race-banner';
  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(long, high, 40, 6).translate(0, lift + high / 2, 0),
    inAir(mat, {
      key: 'race-banner',
      pars: 'varying vec2 vCloth; uniform sampler2D uSays; uniform vec3 uOne; uniform vec3 uTwo;',
      uniforms: {
        uSays: { value: painted(says) },
        uOne: { value: new THREE.Color(one) },
        uTwo: { value: new THREE.Color(two) },
      },
      colour: `
        float on = texture2D(uSays, vCloth).r;
        // Dry brush: the paint is thin in places.
        on *= 0.80 + 0.35 * airNoise(vCloth * vec2(90.0, 14.0));
        vec3 c = mix(uOne, uTwo, clamp(on, 0.0, 1.0));
        ${CLOTH}`,
    }),
  );
  cloth.userData.says = says;
  group.add(cloth);
  return group;
}
