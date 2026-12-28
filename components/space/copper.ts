/**
 * Worn sand copper (docs/specs/drive-space.md, "Round 21: copper domes and mining stations"): the
 * metal, the rock and the warm light the outposts are made of. Asked 2026-12-24: "use those worn
 * sand copper tones to create domes and some buildings … some sort of warm neon lights … subtle ones".
 *
 * A Forge collects many small pieces and gives back a few meshes. The light that would cost a phone
 * dearly live is worked out once for every corner: the shadows the domes throw, the dark where
 * things meet, and the warm pools round each lamp.
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AMBER, amberGlass, GATE_NEON } from './amber';
import { NOISE } from './hull-skin';
import { later } from './slices';

/** The copper family, light to dark: one tone, worn four ways. */
export const COPPER = {
  sand: '#d3b084',
  copper: '#bd8559',
  burnt: '#85543a',
  iron: '#3b271b',
} as const;
export type Tone = keyof typeof COPPER;
/** The same four tones in worn gold, for the oasis on Mars (oasis.ts). */
export const GOLD: Record<Tone, string> = {
  sand: '#ffdc8a',
  copper: '#f0a92c',
  burnt: '#b0742a',
  iron: '#4a321d',
};
/** The same four tones in sun-baked clay: plaster, bare mud brick, dyed cloth and old timber. */
export const CLAY: Record<Tone, string> = {
  sand: '#d8b080',
  copper: '#bd8250',
  burnt: '#8f4a2c',
  iron: '#38241a',
};
/** The same four tones in soot and umber, for the mines by the rally's track (rally-mines.ts). */
export const UMBER: Record<Tone, string> = {
  sand: '#9a6a44',
  copper: '#55331f',
  burnt: '#3f2517',
  iron: '#25170f',
};
/** One gold for a whole golden dome: shell, ribs, rims and what shows through its gaps. */
export const ONE_GOLD = '#f2b440';
/** Gold takes more of the sky than worn copper does. */
export const GOLD_SHINE = 2.2;
/** What settles on a metal and what shows where it is rubbed bare (linear red, green, blue), and
 * how much of the dust and of the dark stains it takes. `patchy`: how far the dust dulls whole flanks;
 * `glow`: the colour lamps give it. `gilt` is the even gold of a golden dome. */
const WEAR = {
  copper: {
    dust: '0.60, 0.40, 0.235',
    bare: '0.86, 0.52, 0.29',
    settled: '0.55',
    stain: '0.34',
    patchy: '1.0',
    glow: '1.0, 0.37, 0.1',
  },
  umber: {
    dust: '0.30, 0.165, 0.085',
    bare: '0.62, 0.33, 0.16',
    settled: '0.4',
    stain: '0.42',
    patchy: '0.8',
    glow: '2.6, 1.0, 0.27',
  },
  gold: {
    dust: '0.95, 0.62, 0.22',
    bare: '1.0, 0.76, 0.34',
    settled: '0.3',
    stain: '0.2',
    patchy: '1.0',
    glow: '1.0, 0.37, 0.1',
  },
  gilt: {
    dust: '0.95, 0.62, 0.22',
    bare: '0.95, 0.62, 0.22',
    settled: '0.1',
    stain: '0.08',
    patchy: '0.25',
    glow: '1.0, 0.62, 0.2',
  },
} as const;
/** Light: the thin neon, a dimmer window, a deep glow seen through a gap. */
export const GLOW = {
  neon: [GATE_NEON, 1.25],
  window: [AMBER.body, 0.95],
  deep: [AMBER.deep, 0.85],
} as const;
export type Glow = keyof typeof GLOW;
export type Paint = Tone | Glow | 'amber' | 'pulse';

/** A lamp: it lights what is round it, and shows as a soft halo. */
export interface Spill {
  at: THREE.Vector3;
  /** How far its warmth reaches (m), and how strong it is. */
  reach: number;
  power: number;
  /** The halo's size (0: none), and seconds it takes to blink (0: steady). */
  halo: number;
  blink: number;
}

/** A ball standing in for something big, to throw a shadow. */
export type Shade = [number, number, number, number];

/** The pulse's clock (s), shared by every rock with ore and every conduit, so they beat as one. */
export const PULSE = { value: 0 };

/** The worked-out light, laid over three's own: sun shadow, closeness, warm spill. */
export function withBake(
  mat: THREE.MeshStandardMaterial,
  key: string,
  surface: string,
  glow = '1.0, 0.37, 0.1',
): THREE.MeshStandardMaterial {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uPulse = PULSE;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aBake; varying vec4 vBake; varying vec3 vOwn; varying vec2 vPlate;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBake = aBake; vOwn = position; vPlate = uv;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uPulse;
        varying vec4 vBake; varying vec3 vOwn; varying vec2 vPlate; float cRough; float cMetal; float cHigh; vec3 cGlow;
        ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        cHigh = 0.0; cGlow = vec3(0.0);
        ${surface}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = cRough;',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = cMetal;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, cHigh);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vBake.z * vec3(${glow}) + cGlow;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= vBake.y; reflectedLight.directSpecular *= vBake.y;
        reflectedLight.indirectDiffuse *= vBake.x; reflectedLight.indirectSpecular *= vBake.x * vBake.x;`,
      );
  };
  mat.customProgramCacheKey = () => `outpost-${key}`;
  return mat;
}

/**
 * The metal: plates with dark seams, bare bright copper where the edges have worn, long stains and
 * pale sand settled over it. The plates come from each piece's uv, one unit a plate.
 */
export function copperSkin(metal: keyof typeof WEAR = 'copper'): THREE.MeshStandardMaterial {
  const { dust, bare, settled, stain, patchy, glow } = WEAR[metal];
  return withBake(
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.55 }),
    metal,
    `
    // Broad sheets, three plates by three, laid square: metal panels, never bricks.
    vec2 pl = vPlate / vec2(2.0, 3.0);
    vec2 pw = fwidth(pl); float wide1 = max(pw.x, pw.y); float near = 1.0 - smoothstep(0.1, 0.4, wide1);
    vec2 pe = min(fract(pl), 1.0 - fract(pl)); float edge = min(pe.x, pe.y);
    float seam = (1.0 - smoothstep(0.006, 0.006 + max(wide1, 0.006) * 1.2, edge)) * near;
    float tone = cHash(vec3(floor(pl), 3.0));
    float wide = cFbm(vOwn * 0.03 + 11.0); float fine = cFbm(vOwn * 0.4);
    float brushed = cNoise(vec3(vPlate.x * 7.0, vPlate.y * 0.35, 5.0));
    vec3 base = diffuseColor.rgb * mix(1.0, 0.9 + 0.2 * tone, near);
    // Long soft stains, then sand blown pale over whole flanks, then copper rubbed bare by the seams.
    base *= 1.0 - ${stain} * smoothstep(0.5, 0.85, brushed * 0.6 + fine * 0.4);
    // (Dark iron takes far less of both, so it stays one quiet tone.)
    float pale = 0.12 + 0.88 * smoothstep(0.03, 0.16, dot(diffuseColor.rgb, vec3(0.33)));
    float sand = smoothstep(0.4, 0.68, wide * 0.8 + fine * 0.25) * pale * ${patchy};
    base = mix(base, vec3(${dust}), sand * ${settled});
    float worn = smoothstep(0.09, 0.0, edge) * smoothstep(0.45, 0.62, fine) * near * pale;
    base = mix(base, vec3(${bare}), worn * 0.55);
    diffuseColor.rgb = base * (1.0 - 0.5 * seam);
    cRough = clamp(0.40 + 0.08 * tone + 0.26 * sand + 0.12 * fine - 0.1 * worn, 0.28, 1.0);
    cMetal = clamp(0.74 - 0.45 * sand, 0.1, 0.8);
    cHigh = fine * 0.05 * near;`,
    glow,
  );
}

/** Clay plaster, laid on by hand: soft bumps, long rain streaks, damp-dark at the foot. */
export function claySkin(): THREE.MeshStandardMaterial {
  return withBake(
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.95 }),
    'clay',
    `
    float wide = cFbm(vOwn * 0.035 + 3.0); float mid = cFbm(vOwn * 0.16); float fine = cFbm(vOwn * 0.7 + 5.0);
    float px = 1.0 - smoothstep(0.3, 1.4, length(fwidth(vOwn)));
    float run = cNoise(vec3(vOwn.x * 0.5, vOwn.y * 0.035, vOwn.z * 0.5));
    vec3 base = diffuseColor.rgb * (0.80 + 0.42 * wide);
    // Plaster gone in places, the browner brick showing; rain has drawn long streaks down it.
    base = mix(base, base * vec3(0.78, 0.66, 0.56), smoothstep(0.54, 0.68, mid * 0.7 + wide * 0.3));
    base *= 1.0 - 0.24 * smoothstep(0.5, 0.85, run);
    base *= mix(1.0, 0.84 + 0.32 * fine, px);
    diffuseColor.rgb = base;
    cRough = 0.95; cMetal = 0.0;
    cHigh = mid * 0.7 + fine * 0.22 * px;`,
  );
}

/** The rock: warm grey-brown stone under sand, with ore that glows deep in a fresh cut. */
export function rockSkin(color = 0x67523f): THREE.MeshStandardMaterial {
  return withBake(
    new THREE.MeshStandardMaterial({ color, metalness: 0.02, roughness: 0.95 }),
    'rock',
    `
    float wide = cFbm(vOwn * 0.022); float mid = cFbm(vOwn * 0.09 + 4.0); float fine = cFbm(vOwn * 0.42);
    float bands = cNoise(vec3(vOwn.y * 0.16 + wide * 5.0, wide * 3.0, 1.0));
    vec3 base = diffuseColor.rgb * (0.55 + 0.9 * mid);
    base = mix(base, vec3(0.30, 0.17, 0.10), 0.5 * smoothstep(0.45, 0.75, bands));
    base = mix(base, vec3(0.34, 0.23, 0.145), 0.6 * smoothstep(0.5, 0.72, wide));
    float px = 1.0 - smoothstep(0.4, 1.6, length(fwidth(vOwn)));
    base *= mix(1.0, 0.62 + 0.76 * fine, px);
    // Ore: thin branching veins, only where the rock was cut open.
    float v1 = abs(cFbm(vOwn * 0.021 + 2.0) - 0.5); float v2 = abs(cFbm(vOwn * 0.05 + 9.0) - 0.5);
    float vein = smoothstep(0.011, 0.0, v1) + 0.25 * smoothstep(0.007, 0.0, v2) * smoothstep(0.12, 0.02, v1);
    float bed = smoothstep(0.1, 0.0, v1);
    // The pulse: a front of heat runs up through the veins and dies away behind itself, with thin
    // side veins that only light as it passes, like current.
    float ahead = fract(uPulse * 0.16 - vOwn.y * 0.0035 - wide * 2.6);
    float beat = exp(-ahead * 5.0) + smoothstep(0.965, 1.0, ahead);
    float spark = smoothstep(0.008, 0.0, v2) * smoothstep(0.22, 0.03, v1);
    cGlow = vBake.w * (mix(vec3(1.0, 0.30, 0.07), vec3(1.0, 0.40, 0.09), beat) * vein * (0.5 + 0.75 * beat)
      + vec3(1.0, 0.34, 0.07) * spark * beat * 0.7 + vec3(0.09, 0.02, 0.004) * bed * (0.7 + 2.0 * beat));
    diffuseColor.rgb = base * (1.0 - 0.35 * vBake.w);
    cRough = 0.95; cMetal = 0.02;
    cHigh = mid * 3.2 + fine * 0.8 * px;`,
  );
}

/**
 * A conduit's glass: deep amber with bright beats running along it (docs/specs/drive-space.md,
 * "Round 24: the pulse"). Its uv.x is metres along the run, so a beat keeps its pace round a bend.
 * Where uv.y is 50 or more it is the pulse laid bare (a crack in the land, the reactor): molten all
 * the time, hottest down its middle, and hotter still as the beat goes by.
 */
export function conduitSkin(): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uPulse = PULSE;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRun;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRun = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uPulse; varying vec2 vRun;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float u = fract(uPulse * 0.55 - vRun.x / 120.0);
        float beat = exp(-u * 7.0) + smoothstep(0.97, 1.0, u);
        float small = exp(-fract(uPulse * 1.1 - vRun.x / 46.0 + 0.3) * 9.0) * 0.35;
        float core = 0.6 + 0.4 * sin(vRun.y * 6.2832);
        diffuseColor.rgb = vec3(0.13, 0.022, 0.004) * (0.6 + 0.6 * core)
          + vec3(1.25, 0.43, 0.08) * (beat + small);
        if (vRun.y >= 50.0) {
          float mid = 1.0 - abs(fract(vRun.y) * 2.0 - 1.0);
          diffuseColor.rgb = vec3(0.62, 0.115, 0.015) * (0.35 + mid)
            + vec3(0.75, 0.34, 0.07) * (0.35 * mid * mid + (beat + small) * (0.3 + 0.7 * mid));
        }`,
      );
  };
  mat.customProgramCacheKey = () => 'conduit';
  return mat;
}

/** Works out the light at every corner of a piece: closeness, sun, warm spill, and ore. */
export function bakeLight(
  geo: THREE.BufferGeometry,
  sun: THREE.Vector3,
  shades: Shade[],
  spills: Spill[],
  ore?: (i: number) => number,
) {
  for (const band of bakeBands(geo, sun, shades, spills, ore)) band();
}

/** How many corners are lit at a time when a build is sliced. */
const BAND = 12000;

interface Lamp {
  x: number;
  y: number;
  z: number;
  reach: number;
  power: number;
}

/** The same light as one job for each band of corners, to be done in any number of turns. */
function bakeBands(
  geo: THREE.BufferGeometry,
  sun: THREE.Vector3,
  shades: Shade[],
  spills: Spill[],
  ore?: (i: number) => number,
): (() => void)[] {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const out = new Float32Array(p.count * 4);
  // Lamps by the squares of ground they reach, so each point looks only at the few near it.
  const lamps = new Map<number, Lamp[]>();
  const square = (x: number, z: number) => Math.floor(x / 64) * 100003 + Math.floor(z / 64);
  for (const { at, reach, power } of spills)
    for (let i = Math.floor((at.x - reach) / 64); i <= Math.floor((at.x + reach) / 64); i++)
      for (let j = Math.floor((at.z - reach) / 64); j <= Math.floor((at.z + reach) / 64); j++) {
        const k = i * 100003 + j;
        const here = lamps.get(k);
        const lamp = { x: at.x, y: at.y, z: at.z, reach, power };
        if (here) here.push(lamp);
        else lamps.set(k, [lamp]);
      }
  // Asked hundreds of thousands of times for a place: plain numbers, and nothing made on the way.
  const balls = Float64Array.from(shades.flat());
  const { x: sunX, y: sunY, z: sunZ } = sun;
  const none: Lamp[] = [];
  const light = (i: number) => {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const nx = n.getX(i);
    const ny = n.getY(i);
    const nz = n.getZ(i);
    let near = 1;
    let lit = 1;
    for (let b = 0; b < balls.length; b += 4) {
      const r = balls[b + 3];
      const dx = balls[b] - x;
      const dy = balls[b + 1] - y;
      const dz = balls[b + 2] - z;
      const dd = dx * dx + dy * dy + dz * dz;
      const d = Math.sqrt(dd);
      // What stands inside or on the ball is the thing itself.
      if (d < r * 1.12) continue;
      const facing = dx * nx + dy * ny + dz * nz;
      if (facing > 0) near *= 1 - (0.85 * facing * r * r) / (d * dd);
      const along = dx * sunX + dy * sunY + dz * sunZ;
      if (along <= 0) continue;
      const soft = 2 + along * 0.04;
      const past = dd - along * along;
      // Well clear of its shadow, as nearly all of them are.
      if (past >= (r + soft) * (r + soft)) continue;
      const off = Math.sqrt(Math.max(0, past));
      const k = Math.min(1, Math.max(0, (off - r + soft) / (2 * soft)));
      lit *= k * k * (3 - 2 * k);
    }
    let warm = 0;
    for (const s of lamps.get(square(x, z)) ?? none) {
      const dx = s.x - x;
      const dz = s.z - z;
      const flat = dx * dx + dz * dz;
      if (flat > s.reach * s.reach) continue;
      const dy = s.y - y;
      const d = Math.sqrt(flat + dy * dy) + 0.01;
      if (d > s.reach) continue;
      const face = Math.max(0, 0.3 + (0.7 * (dx * nx + dy * ny + dz * nz)) / d);
      warm += (s.power * face * (1 - d / s.reach) ** 2) / (1 + (4 * d) / s.reach);
    }
    out[i * 4] = near;
    out[i * 4 + 1] = lit;
    out[i * 4 + 2] = Math.min(warm, 4);
    out[i * 4 + 3] = ore?.(i) ?? 0;
  };
  geo.setAttribute('aBake', new THREE.BufferAttribute(out, 4));
  return Array.from({ length: Math.ceil(p.count / BAND) }, (_, k) => () => {
    for (let i = k * BAND; i < Math.min(p.count, (k + 1) * BAND); i++) light(i);
  });
}

/** Soft warm halos on every lamp, one drawing. */
export function halos(
  spills: Spill[],
  time: { value: number },
  colour: string = GATE_NEON,
): THREE.Mesh {
  const shown = spills.filter((s) => s.halo > 0);
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.instanceCount = shown.length;
  const at = new Float32Array(shown.flatMap((s) => [s.at.x, s.at.y, s.at.z, s.halo]));
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  const look = new Float32Array(shown.flatMap((s, i) => [s.blink, (i * 0.618) % 1]));
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 2));
  const c = new THREE.Color(colour).convertLinearToSRGB();
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: time, uC: { value: new THREE.Vector3(c.r, c.g, c.b) } },
      vertexShader: `attribute vec4 aAt; attribute vec2 aLook; uniform float uT; varying vec2 vU; varying float vOn; varying float vDot;
        void main(){
          vDot = step(aAt.w, 24.0);
          vU = uv - 0.5;
          float u = fract(uT / max(aLook.x, 0.01) + aLook.y);
          vOn = aLook.x > 0.0 ? smoothstep(0.0, 0.1, u) * smoothstep(0.6, 0.4, u) : 0.94 + 0.06 * sin(uT * 0.8 + aLook.y * 30.0);
          vec4 v = modelViewMatrix * vec4(aAt.xyz, 1.0);
          float big = length(modelMatrix[0].xyz);
          v.xy += position.xy * max(aAt.w * big, -v.z * 0.004);
          v.z += min(aAt.w * 0.3, 5.0) * big;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `uniform vec3 uC; varying vec2 vU; varying float vOn; varying float vDot;
        void main(){
          float r = min(length(vU) * 2.0, 1.0);
          float a = pow(1.0 - r, 3.0) * 0.42 + smoothstep(0.12, 0.0, r) * 0.5 * vDot;
          gl_FragColor = vec4(uC * a * vOn, 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.userData.halos = shown.length;
  return m;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

/** Collects pieces, then gives them back as one mesh for each kind of surface. */
export class Forge {
  /**
   * A plain Forge draws everything. A `coarse` one is given the same thing to build and leaves out
   * what is too small to see from far away, for the copy that stands in at a distance. `tones` is
   * the metal it works in, copper unless told otherwise.
   */
  constructor(
    readonly coarse = false,
    private tones: Record<Tone, string> = COPPER,
  ) {}
  spills: Spill[] = [];
  private lots: Record<'metal' | 'gold' | 'light' | 'amber' | 'pulse', THREE.BufferGeometry[]> = {
    metal: [],
    gold: [],
    light: [],
    amber: [],
    pulse: [],
  };
  protected here = new THREE.Matrix4();
  private gilding = false;

  /** Everything `build` adds stands at this spot, turned by `turn` about up (or by `q`). */
  at(x: number, y: number, z: number, turn: number | THREE.Quaternion, build: () => void) {
    const back = this.here.clone();
    const q =
      typeof turn === 'number' ? new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn) : turn;
    this.here.multiply(new THREE.Matrix4().compose(V(x, y, z), q, V(1, 1, 1)));
    build();
    this.here = back;
  }

  /** Everything `build` adds comes out in one gold, glass and glowing gaps too: an accent among the
   * copper. Only the iron stays dark, and thin neon and windows stay lit. */
  gilded(build: () => void) {
    const back = this.gilding;
    this.gilding = true;
    build();
    this.gilding = back;
  }

  /** The same thing n times round the middle, each facing out along +x. */
  round(n: number, build: (i: number) => void, from = 0) {
    for (let i = 0; i < n; i++) this.at(0, 0, 0, from + (i / n) * TAU, () => build(i));
  }

  /** Puts a piece in, in one paint, or in colours of its own point by point. */
  add(geo: THREE.BufferGeometry, asked: Paint, own?: Float32Array) {
    // A golden dome is one gold all over: its glass and the glow in its gaps are gold too.
    const paint = this.gilding && (asked === 'amber' || asked === 'deep') ? 'copper' : asked;
    const g = geo.index ? geo : mergeVertices(geo);
    g.applyMatrix4(this.here);
    for (const k of Object.keys(g.attributes))
      if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (paint === 'amber' || paint === 'pulse') {
      this.lots[paint].push(g);
      return;
    }
    const light = paint in GLOW;
    const c = light
      ? new THREE.Color(GLOW[paint as Glow][0]).multiplyScalar(GLOW[paint as Glow][1])
      : new THREE.Color(this.gilding && paint !== 'iron' ? ONE_GOLD : this.tones[paint as Tone]);
    const col = own ?? new Float32Array(g.attributes.position.count * 3);
    if (!own) for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.lots[light ? 'light' : this.gilding ? 'gold' : 'metal'].push(g);
  }

  lamp(x: number, y: number, z: number, reach = 30, power = 1, halo = 9, blink = 0) {
    this.spills.push({ at: V(x, y, z).applyMatrix4(this.here), reach, power, halo, blink });
  }

  /** A box standing on y, its top drawn in by `taper` (1: straight). */
  box(
    [w, h, d]: [number, number, number],
    [x, y, z]: [number, number, number],
    paint: Paint,
    { taper = 1, plate = 6 }: { taper?: number; plate?: number } = {},
  ) {
    if (this.coarse && Math.max(w, h, d) < 9) return;
    const cut = (l: number) => (this.coarse ? 1 : Math.max(1, Math.min(5, Math.ceil(l / 14))));
    const g = new THREE.BoxGeometry(w, h, d, cut(w), cut(h), cut(d));
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const across = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i);
      const up = Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i);
      uv.setXY(i, across / plate, up / (plate * 0.7));
      const k = 1 + (taper - 1) * (p.getY(i) / h + 0.5);
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    }
    if (taper !== 1) g.computeVertexNormals();
    g.translate(x, y + h / 2, z);
    this.add(g, paint);
  }

  /** A round shaft standing on y: its foot's radius, its top's, its height. */
  shaft(
    [foot, top, h]: [number, number, number],
    [x, y, z]: [number, number, number],
    paint: Paint,
    { seg = 28, plate = 6 }: { seg?: number; plate?: number } = {},
  ) {
    this.turned(
      [
        [0.01, 0],
        [foot, 0],
        [foot, 0],
        [top, h],
        [top, h],
        [0.01, h],
      ],
      [x, y, z],
      paint,
      { seg, plate },
    );
  }

  /**
   * A round pane of warm glass `r` across the middle, facing +y at height y. Dust has settled round
   * its edge, and lies thicker at the foot (+x), so it glows clear only in the middle.
   */
  pane(r: number, y: number, seg = 14) {
    if (this.coarse && r < 3) return;
    const rings = this.coarse ? 1 : seg > 20 ? 9 : 2;
    const g = new THREE.RingGeometry(0.001, r, this.coarse ? 8 : seg, rings);
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    const p = g.attributes.position;
    const [colour, k] = GLOW.window;
    const warm = new THREE.Color(colour).multiplyScalar(k);
    const dust = new THREE.Color(COPPER.sand).multiplyScalar(0.5);
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i) / r, p.getZ(i) / r];
      const a = Math.atan2(z, x);
      const drift = 0.1 * Math.sin(a * 3 + 1.3) + 0.06 * Math.sin(a * 7.0 + 0.4);
      const d = Math.hypot(x, z) + 0.2 * Math.max(0, x) + drift;
      const t = Math.min(1, Math.max(0, (d - 0.66) / 0.42));
      // Hotter in the middle, where the lamp behind it is.
      c.copy(warm)
        .multiplyScalar(1.22 - 0.4 * Math.min(1, d))
        .lerp(dust, 0.82 * t * t * (3 - 2 * t));
      col.set([c.r, c.g, c.b], i * 3);
    }
    this.add(g, 'window', col);
  }

  /** A shape turned on a lathe, from [radius, height] points; doubled points keep an edge hard. */
  turned(
    pts: [number, number][],
    [x, y, z]: [number, number, number],
    paint: Paint,
    {
      seg = 36,
      plate = 6,
      from = 0,
      arc = TAU,
    }: { seg?: number; plate?: number; from?: number; arc?: number } = {},
  ) {
    if (this.coarse && Math.max(...pts.map((q) => q[0])) < 3) return;
    const round = this.coarse ? Math.max(7, Math.round(seg * 0.32)) : seg;
    // Each run between hard edges is its own lathe, so its normals stay its own.
    const runs: [number, number][][] = [[]];
    pts.forEach((q, i) => {
      const last = pts[i - 1];
      if (last && last[0] === q[0] && last[1] === q[1]) runs.push([]);
      runs[runs.length - 1].push(q);
    });
    for (const all of runs) {
      if (all.length < 2) continue;
      const run = this.coarse
        ? all.filter((_, i) => i % 3 === 0 || i === all.length - 1 || all.length < 5)
        : all;
      const g = new THREE.LatheGeometry(
        run.map(([r, h]) => new THREE.Vector2(r, h)),
        round,
        from,
        arc,
      );
      const wide = Math.max(...run.map((q) => q[0]));
      const long = run.reduce(
        (l, q, i) => (i ? l + Math.hypot(q[0] - run[i - 1][0], q[1] - run[i - 1][1]) : 0),
        0,
      );
      // Whole plates round it and up it, so no plate is cut.
      const nu = Math.max(3, Math.round((wide * arc) / plate));
      const nv = Math.max(1, Math.round(long / (plate * 0.8)));
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * nu, uv.getY(i) * nv);
      g.translate(x, y, z);
      this.add(g, paint);
    }
  }

  /** Points up a dome's side from one height angle to another (0 at its foot, 90° at its top). */
  static curve(r: number, squash: number, a0: number, a1: number, n = 14): [number, number][] {
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [Math.max(0.01, Math.cos(a) * r), Math.sin(a) * r * squash];
    });
  }

  /** A hoop lying flat at y. */
  hoop(r: number, t: number, y: number, paint: Paint, from = 0, arc = TAU, seg = 56) {
    // From far away only the lines of light still read.
    if (this.coarse && (!(paint in GLOW) || r < 14)) return;
    const g = new THREE.TorusGeometry(r, t, this.coarse ? 3 : 5, this.coarse ? 16 : seg, arc);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * r * arc) / 5, uv.getY(i));
    g.rotateX(Math.PI / 2);
    g.rotateY(-from);
    g.translate(0, y, 0);
    this.add(g, paint);
  }

  /** A rib up a dome's side at an angle round it, standing on y. */
  rib(
    r: number,
    t: number,
    squash: number,
    y: number,
    angle: number,
    paint: Paint,
    top = Math.PI / 2,
  ) {
    if (this.coarse) return;
    const g = new THREE.TorusGeometry(r, t, 4, r < 24 ? 8 : 14, top);
    g.scale(1, squash, 1);
    g.rotateY(-angle);
    g.translate(0, y, 0);
    g.computeVertexNormals();
    this.add(g, paint);
  }

  /** A square bar (or a round pipe) from a to b. */
  bar(a: THREE.Vector3, b: THREE.Vector3, w: number, paint: Paint, sides = 4) {
    if (this.coarse && w < 1.5 && !(paint in GLOW)) return;
    const l = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(
      w * 0.7,
      w * 0.7,
      l,
      this.coarse ? 4 : sides,
      this.coarse ? 1 : Math.ceil(l / 40),
    );
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, (uv.getY(i) * l) / 6);
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()),
    );
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    this.add(g, paint);
  }

  /** A round pipe bending through every point, in the space it is built in. */
  pipe(pts: [number, number, number][], r: number, paint: Paint, sides = 9) {
    if (this.coarse && r < 1.2) return;
    const line = new THREE.CatmullRomCurve3(
      pts.map((q) => V(...q)),
      false,
      'centripetal',
    );
    const l = line.getLength();
    const g = new THREE.TubeGeometry(
      line,
      this.coarse ? pts.length * 2 : Math.max(6, pts.length * 4),
      r,
      this.coarse ? 4 : sides,
      false,
    );
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (l / 5), uv.getY(i) * 2);
    this.add(g, paint);
  }

  /**
   * A glass conduit the pulse runs through, held in copper rings. `from` is how far along its line
   * it starts (m), so one run can carry on where another ends. Returns where it leaves off.
   */
  conduit(pts: [number, number, number][], r: number, { from = 0, every = r * 9 } = {}): number {
    const line = new THREE.CatmullRomCurve3(
      pts.map((q) => V(...q)),
      false,
      'centripetal',
    );
    const l = line.getLength();
    const g = new THREE.TubeGeometry(
      line,
      this.coarse ? pts.length * 2 : Math.max(6, pts.length * 3, Math.round(l / 24)),
      r,
      this.coarse ? 4 : 7,
      false,
    );
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, from + uv.getX(i) * l);
    this.add(g, 'pulse');
    if (this.coarse) return from + l;
    const n = Math.max(1, Math.round(l / every));
    for (let i = 0; i <= n; i++) {
      const p = line.getPointAt(i / n);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), line.getTangentAt(i / n));
      this.at(p.x, p.y, p.z, q, () => {
        this.shaft([r * 1.55, r * 1.55, r * 1.1], [0, -r * 0.55, 0], i % 2 ? 'burnt' : 'sand', {
          seg: 10,
        });
        if (i % 2) this.lamp(r * 2.4, 0, 0, r * 13, 0.5, 0);
      });
    }
    return from + l;
  }

  /** A thin cable hanging between two places. */
  cable(a: [number, number, number], b: [number, number, number], sag: number, t = 0.28) {
    const mid = (u: number): [number, number, number] => [
      a[0] + (b[0] - a[0]) * u,
      a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u),
      a[2] + (b[2] - a[2]) * u,
    ];
    this.pipe([a, mid(0.25), mid(0.5), mid(0.75), b], t, 'iron', 4);
  }

  /** A braced square truss from a to b, `w` wide. */
  truss(a: THREE.Vector3, b: THREE.Vector3, w: number, t: number, paint: Paint) {
    if (this.coarse) {
      this.bar(a, b, w * 0.7, paint);
      return;
    }
    const along = b.clone().sub(a);
    const n = Math.max(2, Math.round(along.length() / (w * 1.1)));
    const dir = along.clone().normalize();
    const side = V(0, 1, 0).cross(dir);
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.normalize().multiplyScalar(w / 2);
    const up = dir
      .clone()
      .cross(side)
      .normalize()
      .multiplyScalar(w / 2);
    const corner = (u: number, k: number) => {
      const p = a.clone().addScaledVector(along, u);
      return p
        .addScaledVector(side, k === 0 || k === 3 ? 1 : -1)
        .addScaledVector(up, k < 2 ? 1 : -1);
    };
    for (let k = 0; k < 4; k++) {
      this.bar(corner(0, k), corner(1, k), t, paint);
      for (let i = 0; i < n; i++)
        this.bar(
          corner((i + (i % 2)) / n, k),
          corner((i + 1 - (i % 2)) / n, (k + 1) % 4),
          t * 0.6,
          paint,
        );
    }
  }

  /** The finished pieces, with their light worked out. */
  finish(sun: THREE.Vector3, shades: Shade[], spills: Spill[], metal: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const { metal: solid, gold, light, amber, pulse } = this.lots;
    if (solid.length) {
      const one = mergeGeometries(solid) as THREE.BufferGeometry;
      for (const band of bakeBands(one, sun, shades, spills)) later(band);
      g.add(new THREE.Mesh(one, metal));
    }
    if (gold.length) {
      const one = mergeGeometries(gold) as THREE.BufferGeometry;
      for (const band of bakeBands(one, sun, shades, spills)) later(band);
      const skin = copperSkin('gilt');
      skin.envMapIntensity = GOLD_SHINE;
      const m = new THREE.Mesh(one, skin);
      m.userData.gold = true;
      g.add(m);
    }
    if (light.length) {
      const m = new THREE.Mesh(
        mergeGeometries(light) as THREE.BufferGeometry,
        new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      );
      m.userData.light = true;
      g.add(m);
    }
    if (amber.length)
      g.add(new THREE.Mesh(mergeGeometries(amber) as THREE.BufferGeometry, amberGlass(0.8)));
    if (pulse.length) {
      const m = new THREE.Mesh(mergeGeometries(pulse) as THREE.BufferGeometry, conduitSkin());
      m.userData.pulse = pulse.length;
      g.add(m);
    }
    for (const lot of Object.values(this.lots)) for (const x of lot) x.dispose();
    return g;
  }
}

/** How far past a place's own edge its finest pieces are still worth drawing (m). */
const FINE = 900;

/**
 * Builds the same works twice, whole and coarse, and shows the one the distance asks for, so a
 * phone never draws the portholes of a town a mile away. `middle` and `reach` are where the town
 * stands and how wide it is; `dress` puts its materials in the air. Its lamps come back too.
 */
export function nearAndFar(
  build: (f: Forge) => void,
  sun: THREE.Vector3,
  shades: Shade[],
  metal: THREE.Material,
  middle: THREE.Vector3,
  reach: number,
  dress: (m: THREE.Material) => void,
  tones: Record<Tone, string> = COPPER,
): { works: THREE.LOD; spills: Spill[] } {
  const works = new THREE.LOD();
  works.position.copy(middle);
  const [fine, coarse] = [new Forge(false, tones), new Forge(true, tones)];
  const level = (f: Forge) => {
    const g = f.finish(sun, shades, fine.spills, metal);
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) dress(o.material as THREE.Material);
    });
    g.position.copy(middle).negate();
    works.addLevel(g, f.coarse ? reach + FINE : 0, 0.05);
  };
  // The lamps are wanted at once by whoever asked; the rest can wait its turn.
  build(fine);
  later(() => level(fine));
  later(() => build(coarse));
  later(() => level(coarse));
  return { works, spills: fine.spills };
}

/* ── The rock ──────────────────────────────────────────────── */

const hash = (x: number, y: number, z: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

function noise(x: number, y: number, z: number): number {
  const i = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = [x - i[0], y - i[1], z - i[2]].map((v) => v * v * (3 - 2 * v));
  let s = 0;
  for (let k = 0; k < 8; k++) {
    const [a, b, c] = [k & 1, (k >> 1) & 1, k >> 2];
    s +=
      hash(i[0] + a, i[1] + b, i[2] + c) *
      (a ? f[0] : 1 - f[0]) *
      (b ? f[1] : 1 - f[1]) *
      (c ? f[2] : 1 - f[2]);
  }
  return s;
}

/** A flat face cut in the rock: which way it looks, how far out, and whether ore shows in it. */
export interface Cut {
  n: THREE.Vector3;
  h: number;
  ore?: boolean;
}

export interface RockLook {
  r: number;
  seed: number;
  /** Stretch along x, y, z. */
  shape?: [number, number, number];
  cuts?: Cut[];
}

/** How far out the rock's face is along a direction, and how much of it is a cut there (0..1). */
export function rockFace(
  look: RockLook,
  d: THREE.Vector3,
): { r: number; cut: number; ore: number } {
  const { r, seed, shape = [1, 1, 1], cuts = [] } = look;
  let out = r / Math.hypot(d.x / shape[0], d.y / shape[1], d.z / shape[2]);
  const big = noise(d.x * 1.6 + seed, d.y * 1.6, d.z * 1.6) - 0.5;
  const mid = Math.abs(noise(d.x * 3.7, d.y * 3.7 + seed, d.z * 3.7) - 0.5);
  const small = noise(d.x * 9 + seed, d.y * 9, d.z * 9) - 0.5;
  out *= 1 + 0.4 * big - 0.34 * mid + 0.09 * small;
  // Craters: bowls with a raised lip.
  for (let k = 0; k < 11; k++) {
    const u = hash(k, seed, 1) * 2 - 1;
    const a = hash(k, seed, 2) * TAU;
    const s = Math.sqrt(1 - u * u);
    const wide = 0.12 + 0.26 * hash(k, seed, 3) ** 2;
    const off =
      Math.acos(
        Math.min(1, Math.max(-1, d.x * s * Math.cos(a) + d.y * u + d.z * s * Math.sin(a))),
      ) / wide;
    if (off < 1.5)
      out += r * wide * (off < 1 ? 0.34 * (off * off - 1) + 0.07 : 0.07 * (3 - 2 * off));
  }
  let cut = 0;
  let ore = 0;
  for (const c of cuts) {
    const to = d.dot(c.n);
    if (to <= 0.02) continue;
    // The cut's face keeps a little of the rock's roughness.
    const flat = (c.h * (1 + (c.ore ? 0.16 * big + 0.05 * small : 0.012 * small))) / to;
    if (flat < out) {
      cut = Math.min(1, (out - flat) / (r * 0.06));
      ore = c.ore ? cut : 0;
      out = flat;
    }
  }
  return { r: out, cut, ore };
}

/** The rock's surface as drawn: how fine it is, and where its ore lies. */
export function rockShape(
  look: RockLook,
  detail: number,
  at = new THREE.Vector3(),
): { geo: THREE.BufferGeometry; ore: Float32Array } {
  const ball = new THREE.IcosahedronGeometry(1, detail);
  ball.deleteAttribute('normal');
  ball.deleteAttribute('uv');
  const geo = mergeVertices(ball, 1e-5);
  const p = geo.attributes.position;
  const ore = new Float32Array(p.count);
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const f = rockFace(look, d);
    ore[i] = f.ore;
    d.multiplyScalar(f.r).add(at);
    p.setXYZ(i, d.x, d.y, d.z);
  }
  geo.computeVertexNormals();
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  return { geo, ore };
}

/** The rock, its light worked out. */
export function rockBody(
  look: RockLook,
  at: THREE.Vector3,
  sun: THREE.Vector3,
  shades: Shade[],
  spills: Spill[],
  mat: THREE.Material,
): THREE.Mesh {
  const { geo, ore } = rockShape(look, 34, at);
  bakeLight(geo, sun, shades, spills, (i) => ore[i]);
  const m = new THREE.Mesh(geo, mat);
  m.userData.rock = true;
  return m;
}
