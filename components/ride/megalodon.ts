/**
 * The golden megalodon: a mechanical shark, big enough to ride, with laser eyes. Armour plates over
 * a dark frame with warm light in the gaps, louvred gills, an open jaw on a gear and pistons, and
 * fins of lapping slats. It looks along +z; its middle is the origin; it is about 23 m long.
 */

import * as THREE from 'three';
import { GOLD_SHINE } from '@/components/space/copper';
import { NOISE } from '@/components/space/hull-skin';
import { forge, horn, lathe, loft, moved, type Piece, TAU, V } from './forge';

type V3 = [number, number, number];
const DEG = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** The golds: burnished back, flank, pale belly, rims, and the dark frame under them. */
const BACK = '#a8661c';
const FLANK = '#eda631';
const BELLY = '#ffdf98';
const RIMG = '#ffc65a';
const FRAME = '#2c1b10';
const TOOTH = '#fff0cd';

/* ── Metal ─────────────────────────────────────────────────── */

/** Polished gold, worn a little: grime in the gaps, edges rubbed bright, one engraved line inside
 * each plate, brushed the long way. `aPlate` is how far a point is from its plate's edges (m). */
export function goldSkin(env: THREE.Texture | null): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 0.3,
    envMap: env,
    envMapIntensity: GOLD_SHINE,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aSeed; attribute vec2 aPlate; varying vec3 vOwn; varying vec2 vPlate;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOwn = position + aSeed * vec3(3.7, 1.9, 5.3); vPlate = aPlate;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vOwn; varying vec2 vPlate; float gRough; float gHigh;\n${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float d = min(vPlate.x, vPlate.y); float px = max(max(fwidth(vPlate.x), fwidth(vPlate.y)), 0.002);
        float near = 1.0 - smoothstep(0.03, 0.12, px);
        float broad = cFbm(vOwn * 0.8); float fine = cFbm(vOwn * 5.0);
        float brush = cNoise(vec3(vOwn.x * 26.0, vOwn.y * 26.0, vOwn.z * 1.3));
        float line = (1.0 - smoothstep(0.008, 0.008 + px * 1.4, abs(d - 0.17))) * near;
        float grime = smoothstep(0.045, 0.0, d);
        float worn = smoothstep(0.04, 0.06, d) * smoothstep(0.12, 0.07, d) * smoothstep(0.35, 0.6, fine);
        vec3 base = diffuseColor.rgb * (0.8 + 0.4 * broad);
        float pale = smoothstep(0.02, 0.2, dot(diffuseColor.rgb, vec3(0.33)));
        float stain = smoothstep(0.5, 0.78, broad * 0.6 + fine * 0.45) * pale;
        base = mix(base, base * vec3(0.62, 0.42, 0.26), stain * 0.55);
        base = mix(base, vec3(1.0, 0.80, 0.44), worn * 0.75);
        diffuseColor.rgb = base * (1.0 - 0.8 * grime) * (1.0 - 0.62 * line);
        gRough = clamp(0.2 + 0.16 * fine + 0.1 * brush + 0.26 * stain + 0.3 * grime + 0.25 * (1.0 - pale), 0.16, 0.9);
        gHigh = (fine * 0.004 + brush * 0.0015) * near;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, gHigh);',
      );
  };
  mat.customProgramCacheKey = () => 'megalodon-gold';
  return mat;
}

const light = (colour: string, k = 1) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour).multiplyScalar(k),
    toneMapped: false,
    side: THREE.DoubleSide,
  });

/* ── Plates ────────────────────────────────────────────────── */

/** Set while a plain shark is being made, for phones: the same shapes with fewer corners. */
let plain = false;

/** Where samples go across a plate `long` m wide: close together at its rolled edges. */
function cuts(long: number, n: number): number[] {
  const rim = (plain ? [0, 0.03, 0.08] : [0, 0.02, 0.045, 0.08, 0.14]).filter(
    (v) => v < long * 0.35,
  );
  const last = rim[rim.length - 1];
  const mid = Array.from({ length: n - 1 }, (_, i) => last + ((long - 2 * last) * (i + 1)) / n);
  return [...rim, ...mid, ...rim.map((v) => long - v).reverse()].map((v) => v / long);
}

/**
 * One armour plate over a surface: `at(u, v, h)` gives the place `h` m out of the surface at u, v
 * (0..1). Its edges roll down by `deep`; its far end in v stands `lap` proud.
 */
function plate(
  at: (u: number, v: number, h: number) => V3,
  wide: number,
  long: number,
  { deep = 0.12, lap = 0.05, n = 10, flip = false } = {},
): THREE.BufferGeometry {
  const few = plain ? Math.max(2, Math.round(n * 0.45)) : n;
  const us = cuts(wide, few);
  const vs = cuts(
    long,
    plain ? Math.max(2, Math.round(few * 0.6)) : Math.max(4, Math.round(n * 0.7)),
  );
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (const v of vs)
    for (const u of us) {
      const d = Math.min(Math.min(u, 1 - u) * wide, Math.min(v, 1 - v) * long);
      const h = lap * v - deep * (1 - Math.min(1, d / 0.08)) ** 2;
      pos.push(...at(u, v, h));
      uv.push(Math.min(u, 1 - u) * wide, Math.min(v, 1 - v) * long);
    }
  const w = us.length;
  for (let j = 0; j < vs.length - 1; j++)
    for (let i = 0; i < w - 1; i++) {
      const a = j * w + i;
      const q = [a, a + 1, a + w, a + 1, a + w + 1, a + w];
      index.push(...(flip ? q.reverse() : q));
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** Reads a smooth curve through rows of [z, ...values]. */
function table(rows: number[][]) {
  return (z: number, k: number): number => {
    let i = 0;
    while (i < rows.length - 2 && rows[i + 1][0] > z) i++;
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((o) => rows[clamp(i + o, 0, rows.length - 1)]);
    const t = clamp((z - p1[0]) / (p2[0] - p1[0]), 0, 1);
    const slope = (a: number[], b: number[]) => (b[k] - a[k]) / (b[0] - a[0] || 1);
    const span = p2[0] - p1[0];
    const m1 = slope(p0, p2) * span;
    const m2 = slope(p1, p3) * span;
    const [t2, t3] = [t * t, t * t * t];
    return (
      (2 * t3 - 3 * t2 + 1) * p1[k] +
      (t3 - 2 * t2 + t) * m1 +
      (-2 * t3 + 3 * t2) * p2[k] +
      (t3 - t2) * m2
    );
  };
}

/** The trunk: z, half width, top, bottom. */
const BODY = table([
  [6.2, 1.84, 2.0, -1.8],
  [5.2, 2.1, 2.28, -2.16],
  [3.4, 2.42, 2.62, -2.52],
  [1, 2.52, 2.74, -2.64],
  [-1.6, 2.2, 2.36, -2.28],
  [-4, 1.56, 1.68, -1.6],
  [-6.2, 0.9, 1.0, -0.92],
  [-8, 0.52, 0.6, -0.52],
  [-9.4, 0.42, 0.48, -0.42],
]);
/** The skull over the mouth: z, half width, top, the line of the mouth. */
const SKULL = table([
  [10.35, 0.05, 0.4, 0.28],
  [10.22, 0.4, 0.68, 0.16],
  [9.95, 0.68, 0.9, 0.06],
  [9.5, 0.95, 1.14, 0],
  [8.8, 1.24, 1.42, -0.08],
  [7.8, 1.58, 1.74, -0.22],
  [6.6, 1.9, 2.04, -0.36],
  [5.6, 2.06, 2.22, -0.42],
]);

const pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
/** A place on the trunk, `a` round from the top, `h` out of it. */
const trunk = (a: number, z: number, h: number): V3 => {
  const [w, t, b] = [1, 2, 3].map((k) => BODY(z, k));
  const [mid, half] = [(t + b) / 2, (t - b) / 2];
  // A shark's section: a rounded keel over the back, full flanks, a flat belly.
  const [s, c] = [Math.sin(a), Math.cos(a)];
  return [(w + h) * pow(s, 0.92), mid + (half + h) * (c > 0 ? c : pow(c, 0.86)), z];
};
/** A place on the skull, `a` from the top, a quarter turn being the lip. */
const skull = (a: number, z: number, h: number): V3 => {
  const [w, t, b] = [1, 2, 3].map((k) => SKULL(z, k));
  return [(w + h) * pow(Math.sin(a), 0.86), b + (t - b + h) * pow(Math.cos(a), 0.9), z];
};

const bolts = (at: V3[], r = 0.035): Piece[] =>
  plain ? [] : at.map((p) => ({ geo: moved(new THREE.SphereGeometry(r, 8, 6), p), colour: RIMG }));

/** Plates laid over a round surface: rows of angles (degrees from the top), each with its colour. */
function armour(
  on: (a: number, z: number, h: number) => V3,
  z0: number,
  z1: number,
  rows: [number, number, string][],
  opts: { lap?: number; bolt?: boolean; lift?: number } = {},
): Piece[] {
  const out: Piece[] = [];
  const mid = (z0 + z1) / 2;
  for (const [d0, d1, colour] of rows) {
    const [a0, a1] = [d0 * DEG, d1 * DEG];
    const [p, q] = [V(...on(a0, mid, 0)), V(...on(a1, mid, 0))];
    const wide = Math.max(p.distanceTo(q), 0.2) * 1.05;
    const gap = Math.min(0.07 / wide, 0.12);
    const at = (u: number, v: number, h: number) =>
      on(a0 + (a1 - a0) * (gap / 2 + u * (1 - gap)), z0 + (z1 - z0) * v, h + (opts.lift ?? 0.05));
    out.push({
      geo: plate(at, wide, Math.abs(z1 - z0), { lap: opts.lap ?? 0.07, flip: z1 > z0 }),
      colour,
      plates: true,
    });
    if (opts.bolt !== false && wide > 0.5)
      out.push(
        ...bolts(
          [
            [0.12, 0.14],
            [0.88, 0.14],
          ].map(([u, v]) => at(u, v, 0.012)),
        ),
      );
  }
  return out;
}

/** A plain skin over the same surface, for the dark frame or the light under the plates. */
function under(
  on: (a: number, z: number, h: number) => V3,
  z0: number,
  z1: number,
  a0: number,
  a1: number,
  h: number,
) {
  return plate((u, v) => on((a0 + (a1 - a0) * u) * DEG, z0 + (z1 - z0) * v, h), 4, 4, {
    n: 22,
    deep: 0,
    lap: 0,
    flip: z1 > z0,
  });
}

/* ── Fins ──────────────────────────────────────────────────── */

interface Fin {
  /** The front and back edge at each step out from the root: [span, front, back]. */
  edge: number[][];
  thick: number;
  slats: number;
}

/** A fin standing along +y with its front toward +z: a leading spar, and slats behind it that lap
 * like feathers, over a thin warm light. */
function fin({ edge, thick, slats }: Fin): { gold: Piece[]; glow: THREE.BufferGeometry } {
  const span = edge[edge.length - 1][0];
  const line = table([...edge].reverse());
  const at =
    (side: number) =>
    (c: number, y: number, h: number): V3 => {
      const [f, b] = [line(y, 1), line(y, 2)];
      const k = clamp(c, 0, 1.1);
      const taper = 0.18 + 0.82 * (1 - (y / span) ** 1.4);
      const foil = 2.2 * Math.sqrt(k + 0.004) * (1 - k * 0.82) * 0.62;
      return [side * Math.max(0.004, thick * taper * foil + h), y, f + (b - f) * k];
    };
  const gold: Piece[] = [];
  const chord = (y: number) => Math.abs(line(y, 1) - line(y, 2));
  for (const side of [1, -1]) {
    const on = at(side);
    const cell = (c0: number, c1: number, y0: number, y1: number, colour: string, skew = 0) => {
      const g = 0.03;
      gold.push({
        geo: plate(
          (u, v, h) => {
            const y = y0 + g + (y1 - y0 - 2 * g) * u;
            const c = c0 + (c1 - c0) * v;
            // Slats sweep up toward the tip as they run back.
            const yy = clamp(y + skew * v * (1 - y / span), 0, span * 0.998);
            return on(c, yy, h * Math.min(1, thick * 3) + 0.012);
          },
          y1 - y0,
          Math.max(0.12, chord((y0 + y1) / 2) * (c1 - c0)),
          { deep: thick * 0.4, lap: 0.03, n: 8, flip: side < 0 },
        ),
        colour,
        plates: true,
      });
    };
    const spars = 3;
    for (let i = 0; i < spars; i++)
      cell(0, 0.27, (span * i) / spars, (span * (i + 1)) / spars, i % 2 ? RIMG : FLANK);
    for (let i = 0; i < slats; i++) {
      const [y0, y1] = [(span * i) / slats, (span * (i + 1)) / slats];
      cell(0.29, 1.0 + 0.05 * (i % 2), y0, y1, i % 2 ? BACK : FLANK, span * 0.07);
    }
  }
  const glow = plate(
    (u, v) => {
      const p = at(1)(0.04 + v * 0.93, u * span * 0.985, 0);
      return [0, p[1], p[2]];
    },
    2,
    2,
    { n: 14, deep: 0, lap: 0 },
  );
  // Too narrow for the line engraved inside a body plate.
  for (const { geo } of gold) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, Math.min(uv.getX(i), 0.13));
  }
  return { gold, glow };
}

const FINS = {
  dorsal: {
    edge: [
      [0, 1.9, -1.9],
      [0.8, 1.0, -1.75],
      [1.8, -0.15, -1.75],
      [2.8, -1.25, -2.15],
      [3.4, -2.05, -2.6],
      [3.6, -2.5, -2.75],
    ],
    thick: 0.24,
    slats: 7,
  },
  pectoral: {
    edge: [
      [0, 1.35, -1.25],
      [1, 0.95, -1.35],
      [2.4, -0.1, -1.75],
      [3.8, -1.45, -2.5],
      [4.9, -2.75, -3.3],
      [5.2, -3.25, -3.5],
    ],
    thick: 0.24,
    slats: 9,
  },
  small: {
    edge: [
      [0, 0.55, -0.6],
      [0.5, 0.1, -0.7],
      [1, -0.55, -1.0],
      [1.15, -0.85, -1.1],
    ],
    thick: 0.09,
    slats: 3,
  },
  tailUp: {
    edge: [
      [0, 0.95, -0.55],
      [0.9, 0.1, -0.95],
      [2.2, -1.2, -1.95],
      [3.5, -2.45, -3.0],
      [4.4, -3.35, -3.75],
      [4.7, -3.75, -3.95],
    ],
    thick: 0.2,
    slats: 8,
  },
  tailLow: {
    edge: [
      [0, 0.95, -0.55],
      [0.8, 0.2, -0.9],
      [1.9, -0.9, -1.6],
      [2.9, -1.8, -2.25],
      [3.5, -2.45, -2.65],
    ],
    thick: 0.2,
    slats: 6,
  },
} satisfies Record<string, Fin>;

/* ── The mouth ─────────────────────────────────────────────── */

/** The jaw's hinge. */
const HINGE: V3 = [0, -0.62, 5.5];
/** The arch the teeth stand on: `t` -1..1 from one corner to the other. */
const arch = (t: number, w: number, l: number): V3 => {
  const a = t * Math.PI * 0.5;
  return [w * pow(Math.sin(a), 0.8), 0, l * pow(Math.cos(a), 0.86)];
};

/** A row of teeth on an arch, pointing down: broad blades, biggest in front. */
function teeth(
  n: number,
  w: number,
  l: number,
  big: number,
  lean: number,
  y: (z: number) => number,
): Piece[] {
  return Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * 2 - 1;
    const [x, , z] = arch(t * 0.93, w, l);
    const [bx, , bz] = arch(t * 0.93 + 0.01, w, l);
    const [ax, , az] = arch(t * 0.93 - 0.01, w, l);
    const turn = Math.atan2(-(bz - az), bx - ax);
    const h = big * (1 - 0.55 * Math.abs(t) ** 1.6) * (0.9 + 0.2 * ((i * 7) % 3) * 0.5);
    const wide = h * 0.36;
    const prof: [number, number][] = [
      [0.001, -1],
      [0.17, -0.8],
      [0.42, -0.5],
      [0.7, -0.22],
      [1, 0.05],
      [0.9, 0.2],
    ];
    const geo = lathe(prof, plain ? 7 : 14);
    geo.scale(wide, h, wide * 0.42);
    geo.rotateX(lean);
    geo.rotateY(turn);
    geo.translate(x, y(z), z);
    return { geo, colour: TOOTH };
  });
}

/** A round bar bent along an arch. */
const gum = (w: number, l: number, r: number, y: (z: number) => number) =>
  horn(
    Array.from({ length: 13 }, (_, i) => {
      const [x, , z] = arch(-0.96 + (i / 12) * 1.92, w, l);
      return [x, y(z), z] as V3;
    }),
    r,
    r,
  );

function gear(r: number, n: number, deep: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const steps = n * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU;
    const rr = i % 4 < 2 ? r : r * 0.84;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU;
    const hole = new THREE.Path();
    hole.absarc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.15, 0, TAU, true);
    s.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: deep,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 1,
    curveSegments: 14,
  });
  geo.translate(0, 0, -deep / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/* ── The eyes and their rays ───────────────────────────────── */

const RAY_VERT = /* glsl */ `
uniform vec3 uFrom; uniform vec3 uTo; uniform float uWidth;
varying float vS; varying float vV; varying float vU;
void main() {
  vec3 p = mix(uFrom, uTo, position.x);
  vec3 eye = cameraPosition - p;
  vec3 side = normalize(cross(uTo - uFrom, eye) + vec3(1e-5, 0.0, 0.0));
  p += side * position.y * max(uWidth, length(eye) * 0.0055);
  vS = position.x * distance(uFrom, uTo); vU = position.x; vV = position.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const RAY_FRAG = /* glsl */ `
uniform float uAmount; uniform float uTime;
varying float vS; varying float vV; varying float vU;
void main() {
  float r = abs(vV);
  float beat = 0.9 + 0.1 * sin(vS * 1.7 - uTime * 60.0);
  float core = 1.0 - smoothstep(0.09, 0.17, r * (1.04 - 0.04 * beat));
  float body = exp(-r * r * 22.0) * beat;
  float glow = exp(-r * r * 5.0) * (1.0 - r);
  float a = uAmount * smoothstep(0.0, 0.12, vS);
  vec3 c = vec3(1.0, 0.97, 0.86) * core + vec3(1.0, 0.52, 0.14) * body * 0.95 + vec3(1.0, 0.16, 0.05) * glow * 0.45;
  gl_FragColor = vec4(c * a, min(1.0, core + body * 0.55) * a);
}`;

/** One ray of light from an eye, always turned to face you. In the world's own space. */
class EyeRay {
  readonly mesh: THREE.Mesh;
  readonly u = {
    uFrom: { value: V(0, 0, 0) },
    uTo: { value: V(0, 0, 1) },
    uWidth: { value: 0.42 },
    uAmount: { value: 0 },
    uTime: { value: 0 },
  };

  constructor() {
    const pos: number[] = [];
    const index: number[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) ** 2;
      pos.push(t, -1, 0, t, 1, 0);
      const a = i * 2;
      if (i < steps) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(index);
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        vertexShader: RAY_VERT,
        fragmentShader: RAY_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        toneMapped: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }
}

/** A camera eye that turns in its socket: rings of gold round a deep amber lens, looking along +z. */
function eyeBall(skin: THREE.Material) {
  const g = new THREE.Group();
  const barrel: Piece[] = [
    {
      geo: lathe(
        [
          [0.36, -0.25],
          [0.4, 0],
          [0.42, 0.12],
          [0.4, 0.2],
          [0.33, 0.22],
          [0.31, 0.12],
          [0.3, 0.02],
        ],
        40,
      ).rotateX(Math.PI / 2),
      colour: FLANK,
    },
    { geo: moved(new THREE.TorusGeometry(0.365, 0.035, 10, 44), [0, 0, 0.21]), colour: RIMG },
    { geo: moved(new THREE.TorusGeometry(0.25, 0.022, 8, 40), [0, 0, 0.1]), colour: FRAME },
  ];
  // The blades of its shutter.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    barrel.push({
      geo: moved(
        new THREE.BoxGeometry(0.13, 0.035, 0.02),
        [Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0.08],
        [0, 0, a + 0.5],
      ),
      colour: BACK,
    });
  }
  g.add(new THREE.Mesh(forge(barrel, 3), skin));
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 32, 20, 0, TAU, 0, 1.25).rotateX(Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uHot: { value: 1 } },
      vertexShader:
        'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uHot; varying vec2 vP; void main(){ float r = length(vP) / 0.313;
        vec3 c = mix(vec3(1.0, 0.42, 0.08), vec3(0.62, 0.10, 0.02), smoothstep(0.25, 1.0, r));
        c = mix(c, vec3(1.0, 0.9, 0.62), (1.0 - smoothstep(0.12, 0.42, r)) * uHot);
        c *= 1.0 - 0.45 * smoothstep(0.03, 0.0, abs(r - 0.6)); gl_FragColor = vec4(c, 1.0); }`,
      toneMapped: false,
    }),
  );
  lens.position.z = 0;
  g.add(lens);
  return g;
}

/* ── The whole animal ──────────────────────────────────────── */

export interface Swim {
  t: number;
  /** How hard it swims, 0 to 1. */
  pace: number;
  /** Turning: + curves it to its left. */
  bend: number;
  /** Mouth, 0 shut to 1 wide open. */
  jaw: number;
  /** Fins held out, -1 to 1: how it banks. */
  bank?: number;
}

export interface MegalodonView {
  group: THREE.Group;
  /** Moves with its back: put the rider in here, hips at 0,0,0. */
  seat: THREE.Group;
  /** Where the holding hand goes, in the seat's own space. */
  grip: THREE.Vector3;
  /** The rays: put this in the scene itself, not on the shark. */
  rays: THREE.Group;
  update(s: Swim): void;
  /** Fires both eyes at a place in the world; `amount` 0 is off. Call after update(). */
  look(at: THREE.Vector3, amount: number): void;
  dispose(): void;
}

const SEAT_Z = 3.15;
/** Each trunk ring's front and back. */
const RINGS: [number, number][] = (() => {
  const out: [number, number][] = [];
  let z = 3.7;
  while (z > -9) {
    const l = z > 0 ? 1.42 : Math.max(0.68, 1.42 + z * 0.085);
    out.push([z, z - l]);
    z -= l;
  }
  return out;
})();

/** How far the body swings sideways at `z`, and its slope there. */
function sway(z: number, s: Swim): [number, number] {
  const at = (q: number) => {
    const far = smooth(4, -11, q);
    return (
      (0.12 + 1.25 * far ** 1.5) * (0.35 + 0.65 * s.pace) * Math.sin(s.t * 3.2 + q * 0.42) +
      s.bend * 0.012 * Math.min(0, q - 2) ** 2
    );
  };
  return [at(z), (at(z + 0.3) - at(z - 0.3)) / 0.6];
}

/** `simple` makes it of far fewer triangles, for phones. */
export function buildMegalodon(env: THREE.Texture | null = null, simple = false): MegalodonView {
  plain = simple;
  try {
    return build(env);
  } finally {
    plain = false;
  }
}

function build(env: THREE.Texture | null): MegalodonView {
  const group = new THREE.Group();
  group.name = 'megalodon';
  const skin = goldSkin(env);
  // Redder than the gold, or it would not show against it.
  const seam = light('#ff4d12', 0.95);
  const gillLight = light('#ff5a14', 1.35);
  const hot = light('#ff7a1c', 1.1);

  const bones: { g: THREE.Group; z: number }[] = [];
  /** A part of the body that swings as one, its own zero at `z` along the spine. */
  const bone = (z: number, pieces: Piece[], seed: number, lights: THREE.BufferGeometry[] = []) => {
    const g = new THREE.Group();
    const geo = forge(pieces, seed);
    geo.translate(0, 0, -z);
    g.add(new THREE.Mesh(geo, skin));
    for (const l of lights) {
      l.translate(0, 0, -z);
      g.add(new THREE.Mesh(l, seam));
    }
    group.add(g);
    bones.push({ g, z });
    return g;
  };

  // The trunk: rings of plates that lap toward the tail.
  const parts: THREE.Group[] = RINGS.map(([z0, z1], i) => {
    const thin = z0 < -5.4;
    const shift = i % 2 ? 7 : 0;
    const rows: [number, number, string][] = thin
      ? [
          [-55, 55, BACK],
          [55, 122, FLANK],
          [122, 238, BELLY],
          [238, 305, FLANK],
        ]
      : [
          [-26 + shift / 2, 26 - shift / 2, BACK],
          [26 - shift / 2, 62 + shift, BACK],
          [62 + shift, 104 + shift / 2, FLANK],
          [104 + shift / 2, 140, BELLY],
          [140, 180, BELLY],
          [180, 220, BELLY],
          [220, 256 - shift / 2, BELLY],
          [256 - shift / 2, 298 - shift, FLANK],
          [298 - shift, 334 + shift / 2, BACK],
        ];
    const pieces = armour(trunk, z0 - 0.04, z1 + 0.05, rows);
    pieces.push({ geo: under(trunk, z0 + 0.12, z1 - 0.1, 0, 360, -0.13), colour: FRAME });
    const glow = plate((u, v) => trunk(u * TAU, z1 + 0.05 - v * 0.14, -0.085), 4, 0.14, {
      n: 40,
      deep: 0,
      lap: 0,
    });
    const g = bone((z0 + z1) / 2, pieces, i + 1, [glow]);
    // Round warm windows down the lateral line.
    if (!thin && i > 0)
      for (const x of [1, -1]) {
        const zc = (z0 + z1) / 2;
        const p = V(...trunk(x * 84 * DEG, zc, 0.125));
        const r = 0.21 * (0.6 + 0.4 * smooth(-6, 2, zc));
        const rim = new THREE.Mesh(
          forge(
            [
              { geo: new THREE.TorusGeometry(r, r * 0.27, 10, 30), colour: RIMG },
              { geo: new THREE.TorusGeometry(r * 0.74, r * 0.17, 8, 26), colour: FRAME },
            ],
            i,
          ),
          skin,
        );
        rim.position.copy(p).setZ(p.z - zc);
        rim.rotation.y = (x * Math.PI) / 2;
        const pane = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 24), gillLight);
        pane.position.z = 0.01;
        rim.add(pane);
        g.add(rim);
      }
    return g;
  });

  // The shoulders: five long louvres each side, light behind them: its gills.
  {
    const [z0, z1] = [6.05, 3.66];
    const pieces = armour(trunk, 4.85, z1, [
      [-28, 28, BACK],
      [28, 58, BACK],
      [302, 332, BACK],
      [132, 180, BELLY],
      [180, 228, BELLY],
    ]);
    pieces.push(
      ...armour(trunk, z0, 4.88, [
        [-28, 28, BACK],
        [28, 58, BACK],
        [302, 332, BACK],
        [132, 180, BELLY],
        [180, 228, BELLY],
      ]),
    );
    for (const x of [1, -1])
      for (let k = 0; k < 6; k++) {
        const f = 5.95 - k * 0.4;
        const [a, b] = [59, 131].map((d) => (x > 0 ? d : 360 - d));
        // Each louvre is hinged in front and stands open behind, and leans back as it goes up.
        const at = (u: number, v: number, h: number) => {
          const ang = (a + (b - a) * u) * DEG;
          return trunk(ang, f - v * 0.24 - 0.3 * Math.abs(u - 0.5) ** 2, h - 0.02 + v * 0.1);
        };
        pieces.push({
          geo: plate(at, 2.8, 0.25, { deep: 0.06, lap: 0, n: 16, flip: x < 0 }),
          colour: k % 2 ? FLANK : RIMG,
          plates: true,
        });
      }
    pieces.push({ geo: under(trunk, z0, z1, 0, 360, -0.2), colour: FRAME });
    const glows = [
      under(trunk, z0 - 0.1, z1 + 0.05, 58, 132, -0.12),
      under(trunk, z0 - 0.1, z1 + 0.05, 228, 302, -0.12),
    ];
    const g = bone(5, pieces, 31);
    for (const l of glows) {
      l.translate(0, 0, -5);
      g.add(new THREE.Mesh(l, gillLight));
    }
  }

  /* The head, which moves as one with its own zero at the hinge's z. */
  const Z = HINGE[2];
  const head = new THREE.Group();
  group.add(head);
  bones.push({ g: head, z: Z });
  {
    const steps = [6.15, 7.0, 7.85, 8.65, 9.4];
    const pieces: Piece[] = [];
    for (let i = 0; i < steps.length - 1; i++) {
      // Front to back, so each laps over the one behind it.
      pieces.push(
        ...armour(skull, steps[i + 1], steps[i], [
          [-90, -52, FLANK],
          [-52, -20, BACK],
          [-20, 20, BACK],
          [20, 52, BACK],
          [52, 90, FLANK],
        ]),
      );
    }
    // The nose is one cast cone, with two nostrils.
    pieces.push({
      geo: plate((u, v, h) => skull((-90 + 180 * u) * DEG, 10.34 - v * 0.98, h + 0.05), 2.4, 0.98, {
        n: 26,
        flip: false,
        lap: 0.02,
        deep: 0.05,
      }),
      colour: RIMG,
      plates: true,
    });
    for (const x of [1, -1])
      pieces.push({
        geo: moved(
          new THREE.TorusGeometry(0.1, 0.03, 8, 20),
          skull(x * 70 * DEG, 9.72, 0.06),
          [0, x * 1.15, 0],
          [1.5, 0.7, 1],
        ),
        colour: FRAME,
      });
    pieces.push({ geo: under(skull, 10.3, 5.5, -90, 90, -0.1), colour: FRAME });
    // Under the snout, back to the teeth; then the dark roof of the mouth.
    const roof = (u: number, z: number, h: number): V3 => {
      const [w, b] = [SKULL(z, 1), SKULL(z, 3)];
      return [w * (u * 2 - 1), b - h * (1 - (u * 2 - 1) ** 2), z];
    };
    pieces.push({
      geo: plate((u, v, h) => roof(u, 10.3 - v * 1.45, 0.13 + h), 1.8, 1.45, {
        flip: true,
        lap: 0,
      }),
      colour: BELLY,
      plates: true,
    });
    pieces.push({
      geo: plate((u, v) => roof(u, 9 - v * 3.5, 0), 3, 3.4, { deep: 0, lap: 0, flip: true }),
      colour: FRAME,
    });
    // The upper jaw and its three rows of teeth.
    const lip = (z: number) => SKULL(z + Z, 3) - 0.1;
    const upper: Piece[] = [
      { geo: gum(1.86, 3.5, 0.17, lip), colour: BACK },
      { geo: gum(1.64, 3.25, 0.14, (z) => lip(z) + 0.02), colour: FRAME },
      ...teeth(23, 1.84, 3.47, 0.8, 0.1, (z) => lip(z) - 0.08),
      ...teeth(20, 1.62, 3.19, 0.55, -0.45, (z) => lip(z) - 0.02),
    ];
    // The brows: heavy, low in front. They make it look angry.
    for (const x of [1, -1]) {
      pieces.push({
        geo: plate(
          (u, v, h) => {
            const z = 8.62 - v * 1.75;
            const top = 37 + 12 * (1 - v) + (u - 0.5) * 20;
            return skull(x * top * DEG, z, h + 0.1 + 0.3 * smooth(0, 0.8, u) * smooth(0, 0.3, v));
          },
          0.72,
          1.75,
          { n: 10, flip: x < 0, deep: 0.16, lap: 0.02 },
        ),
        colour: RIMG,
        plates: true,
      });
    }
    // The gear and the cap on the hinge.
    for (const x of [1, -1]) {
      const at: V3 = [x * 2.12, HINGE[1], Z];
      pieces.push({ geo: moved(gear(0.62, 16, 0.14), at), colour: FLANK });
      pieces.push({
        geo: moved(
          lathe([
            [0.001, 0.2],
            [0.16, 0.18],
            [0.25, 0.1],
            [0.28, 0],
          ]),
          [at[0] + x * 0.06, at[1], at[2]],
          [0, 0, (-x * Math.PI) / 2],
        ),
        colour: RIMG,
      });
    }
    const geo = forge(pieces, 40);
    geo.translate(0, 0, -Z);
    head.add(new THREE.Mesh(geo, skin), new THREE.Mesh(forge(upper, 41), skin));
    // The throat: ring after ring of warm light, going down into the dark.
    for (let i = 0; i < 6; i++) {
      const r = 1.42 - i * 0.16;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 48), hot);
      ring.position.set(0, -0.72 + i * 0.05, 0.55 - i * 0.55);
      ring.scale.y = 0.72;
      const rib = new THREE.Mesh(
        forge([{ geo: new THREE.TorusGeometry(r + 0.1, 0.11, 10, 48), colour: BACK }], i),
        skin,
      );
      rib.position.copy(ring.position).setZ(ring.position.z - 0.16);
      rib.scale.y = 0.72;
      head.add(ring, rib);
    }
    const fire = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), hot);
    fire.position.set(0, -0.45, -2.6);
    head.add(fire);
  }
  const glare = new THREE.PointLight('#ff7a2a', 14, 7, 1.6);
  glare.position.set(0, -0.7, 0.9);
  head.add(glare);

  // The lower jaw: a deep scoop that swings on the gear.
  const jaw = new THREE.Group();
  jaw.position.set(0, HINGE[1], 0);
  head.add(jaw);
  {
    const reach = 3.12;
    const scoop = (a: number, z: number, h: number): V3 => {
      const f = clamp(z / reach, -0.2, 1);
      const w = 1.76 * Math.sqrt(Math.max(0, 1 - Math.max(0, f) ** 2.6)) + 0.02;
      const deep = 1.12 - 0.55 * smooth(0, 1, f);
      const end = Math.sqrt(Math.max(0, 1 - Math.max(0, f) ** 7));
      return [(w + h) * Math.sin(a), 0.14 * f - (deep * end + h) * pow(Math.cos(a), 0.8), z];
    };
    const pieces: Piece[] = [];
    const cut = [3.1, 2.25, 1.35, 0.45, -0.35];
    for (let i = 0; i < cut.length - 1; i++)
      pieces.push(
        ...armour(
          scoop,
          cut[i],
          cut[i + 1],
          [
            [-88, -36, FLANK],
            [-36, 0, BELLY],
            [0, 36, BELLY],
            [36, 88, FLANK],
          ],
          { lap: 0.06 },
        ).map((p) => ({ ...p, geo: p.geo.index ? turnOver(p.geo) : p.geo })),
      );
    pieces.push({ geo: under(scoop, 3.05, -0.3, -90, 90, -0.12), colour: FRAME });
    const lip = (z: number) => 0.05 + 0.045 * z;
    pieces.push({ geo: gum(1.74, 3.1, 0.16, lip), colour: BACK });
    // Its tongue: a ridged plate.
    pieces.push({
      geo: loft(
        [
          [2.2, 0.1, -0.12, -0.3],
          [1.9, 0.55, 0, -0.35],
          [1, 0.8, 0.02, -0.4],
          [0, 0.85, 0, -0.4],
        ],
        2.4,
      ),
      colour: '#7a3f1c',
      plates: false,
    });
    const flip = (list: Piece[]) =>
      list.map((p) => ({ ...p, geo: p.geo.applyMatrix4(new THREE.Matrix4()) }));
    pieces.push(
      ...flip(teethUp(20, 1.7, 3.04, 0.7, lip)),
      ...flip(teethUp(17, 1.5, 2.8, 0.48, lip)),
    );
    jaw.add(new THREE.Mesh(forge(pieces, 50), skin));
  }
  // Pistons from cheek to jaw.
  const pistons = [1, -1].map((x) => {
    const tube = new THREE.Mesh(
      forge([
        {
          geo: lathe([
            [0.05, 0],
            [0.12, 0.02],
            [0.12, 0.6],
            [0.145, 0.62],
            [0.145, 0.7],
            [0.06, 0.72],
          ]),
          colour: FLANK,
        },
        { geo: new THREE.SphereGeometry(0.15, 16, 12), colour: RIMG },
      ]),
      skin,
    );
    const rod = new THREE.Mesh(
      forge([
        {
          geo: moved(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 14), [0, 0.55, 0]),
          colour: BELLY,
        },
        { geo: new THREE.SphereGeometry(0.13, 16, 12), colour: RIMG },
      ]),
      skin,
    );
    head.add(tube, rod);
    return { x, tube, rod };
  });

  // The eyes.
  const eyes = [1, -1].map((x) => {
    const g = new THREE.Group();
    const p = skull(x * 62 * DEG, 7.9, 0.02);
    g.position.set(p[0], p[1], p[2] - Z);
    const socket = new THREE.Mesh(
      forge(
        [
          { geo: moved(new THREE.TorusGeometry(0.5, 0.1, 14, 48), [0, 0, 0]), colour: BACK },
          { geo: moved(new THREE.TorusGeometry(0.6, 0.035, 8, 48), [0, 0, -0.02]), colour: RIMG },
          { geo: new THREE.SphereGeometry(0.42, 24, 16), colour: FRAME },
          ...bolts(
            Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * TAU;
              return [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.1] as V3;
            }),
            0.03,
          ),
        ],
        60,
      ),
      skin,
    );
    socket.rotation.set(-0.2, x * 1.12, 0, 'YXZ');
    const ball = eyeBall(skin);
    ball.position.set(x * 0.1, 0.02, 0.1);
    ball.rotation.set(0, x * 0.6, 0);
    const lamp = new THREE.PointLight('#ff6a20', 0, 9, 1.6);
    lamp.position.set(x * 0.5, 0.1, 0.8);
    g.add(socket, ball, lamp);
    head.add(g);
    return { x, g, ball, lamp, ray: new EyeRay() };
  });
  const rays = new THREE.Group();
  for (const e of eyes) rays.add(e.ray.mesh);

  // The fins.
  const addFin = (f: Fin, to: THREE.Group, at: V3, turn: V3, seed: number) => {
    const { gold, glow } = fin(f);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(forge(gold, seed), skin), new THREE.Mesh(glow, seam));
    g.position.set(...at);
    g.rotation.set(...turn);
    to.add(g);
    return g;
  };
  /** The ring that covers `z`, and where that is on it. */
  const on = (z: number) => {
    const i = RINGS.findIndex(([a, b]) => z <= a && z > b);
    const [a, b] = RINGS[i];
    return { g: parts[i], z: z - (a + b) / 2 };
  };
  const D = on(-0.6);
  addFin(FINS.dorsal, D.g, [0, BODY(-0.6, 2) - 0.2, D.z], [-0.03, 0, 0], 70);
  const P = on(2.7);
  const arms = [1, -1].map((x) => {
    const g = addFin(FINS.pectoral, P.g, [x * 1.95, -1.3, P.z], [0, 0, -x * 1.95], 71);
    const boss = new THREE.Mesh(
      forge([
        { geo: new THREE.SphereGeometry(0.42, 26, 18), colour: BACK },
        {
          geo: moved(new THREE.TorusGeometry(0.46, 0.07, 10, 36), [0, 0, 0], [Math.PI / 2, 0, 0]),
          colour: RIMG,
        },
      ]),
      skin,
    );
    boss.position.copy(g.position);
    boss.scale.z = 2.4;
    boss.rotation.z = g.rotation.z;
    P.g.add(boss);
    return { x, g };
  });
  for (const x of [1, -1]) {
    const L = on(-4.4);
    addFin(FINS.small, L.g, [x * 0.86, -1.1, L.z], [0, 0, -x * 2.35], 72);
  }
  const B = on(-6);
  addFin(FINS.small, B.g, [0, BODY(-6, 2) - 0.05, B.z], [0, 0, 0], 73);
  const A = on(-6.4);
  addFin(FINS.small, A.g, [0, BODY(-6.4, 3) + 0.05, A.z], [0, 0, Math.PI], 74);
  // The tail: a crescent on its own joint, with keels each side of the root.
  const tail = new THREE.Group();
  group.add(tail);
  addFin(FINS.tailUp, tail, [0, 0.05, 0], [0.02, 0, 0], 75);
  addFin(FINS.tailLow, tail, [0, 0.05, 0], [-0.02, 0, Math.PI], 76);
  tail.add(
    new THREE.Mesh(
      forge([
        {
          geo: moved(new THREE.SphereGeometry(0.42, 26, 18), [0, 0, 0.2], [0, 0, 0], [1, 1.1, 2]),
          colour: BACK,
        },
        { geo: moved(new THREE.TorusGeometry(0.43, 0.06, 10, 36), [0, 0, 0.55]), colour: RIMG },
      ]),
      skin,
    ),
  );

  // The saddle, on the ring behind the gills.
  const S = on(SEAT_Z);
  const seat = new THREE.Group();
  seat.position.set(0, BODY(SEAT_Z, 2) + 0.34, S.z);
  S.g.add(seat);
  const pieces: Piece[] = [
    {
      geo: loft(
        [
          [-0.95, 0.4, 0.12, -0.45],
          [-0.75, 0.72, 0.06, -0.5],
          [0, 0.74, -0.06, -0.52],
          [0.8, 0.64, 0.02, -0.5],
          [1.05, 0.3, -0.02, -0.45],
        ],
        2.6,
      ),
      colour: BACK,
    },
    {
      geo: loft(
        [
          [-0.72, 0.28, 0.5, -0.1],
          [-0.58, 0.44, 0.4, -0.12],
          [-0.22, 0.42, 0.16, -0.14],
          [0.2, 0.36, 0.11, -0.14],
          [0.5, 0.3, 0.2, -0.12],
          [0.62, 0.14, 0.18, -0.05],
        ],
        2.8,
      ),
      colour: '#5a2f18',
    },
    {
      geo: horn(
        [
          [0, -0.1, 0.72],
          [0, 0.35, 0.86],
          [0, 0.68, 0.78],
        ],
        0.11,
        0.07,
      ),
      colour: FLANK,
    },
    {
      geo: horn(
        [
          [-0.62, 0.86, 0.52],
          [-0.3, 0.74, 0.76],
          [0.3, 0.74, 0.76],
          [0.62, 0.86, 0.52],
        ],
        0.05,
        0.05,
      ),
      colour: RIMG,
    },
  ];
  seat.add(new THREE.Mesh(forge(pieces, 80), skin));
  const grip = V(0.46, 0.8, 0.66);

  const Y = V(0, 1, 0);
  const update = (s: Swim) => {
    for (const { g, z } of bones) {
      const [x, slope] = sway(z, s);
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan(slope);
    }
    const [x, slope] = sway(-9.2, s);
    tail.position.set(x, 0, -9.2);
    // The crescent trails its root by a quarter beat, as a real one does.
    tail.rotation.y =
      Math.atan(slope) * 1.1 + 0.32 * (0.3 + 0.7 * s.pace) * Math.cos(s.t * 3.2 - 9.2 * 0.42 - 0.5);
    for (const { x: side, g } of arms) {
      const flap = 0.07 * Math.sin(s.t * 1.6) + (s.bank ?? 0) * side * 0.25;
      g.rotation.z = -side * (1.95 + flap);
      g.rotation.y = side * 0.06;
    }
    jaw.rotation.x = 0.06 + 0.62 * s.jaw;
    head.rotation.x = -0.13 * s.jaw;
    jaw.updateMatrix();
    for (const p of pistons) {
      const top = V(p.x * 2.02, -0.1, 1.2);
      const low = V(p.x * 1.8, -0.28, 1.55).applyMatrix4(jaw.matrix);
      const way = low.clone().sub(top).normalize();
      p.tube.position.copy(top);
      p.tube.quaternion.setFromUnitVectors(Y, way);
      p.rod.position.copy(low);
      p.rod.quaternion.setFromUnitVectors(Y, way.negate());
      const l = top.distanceTo(low);
      p.tube.scale.set(1, Math.min(1, l / 0.95), 1);
      p.rod.scale.set(1, Math.min(1, l / 1.15), 1);
    }
    for (const e of eyes) e.ray.u.uTime.value = s.t;
  };

  const look = (at: THREE.Vector3, amount: number) => {
    group.updateWorldMatrix(true, true);
    for (const e of eyes) {
      const local = e.g.worldToLocal(at.clone()).sub(e.ball.position);
      const yaw = Math.atan2(local.x, local.z);
      // An eye cannot turn into the skull.
      const y = e.x > 0 ? clamp(yaw, 0.02, 1.4) : clamp(yaw, -1.4, -0.02);
      const pitch = -Math.atan2(local.y, Math.hypot(local.x, local.z));
      e.ball.rotation.set(clamp(pitch, -0.6, 0.6), y, 0, 'YXZ');
      e.ball.updateWorldMatrix(true, false);
      e.ray.u.uFrom.value.copy(e.ball.localToWorld(V(0, 0, 0.3)));
      e.ray.u.uTo.value.copy(at);
      e.ray.u.uAmount.value = amount;
      e.lamp.intensity = 16 * amount;
    }
  };
  update({ t: 0, pace: 0, bend: 0, jaw: 0 });
  const dispose = () => {
    for (const root of [group, rays])
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
  };
  return { group, seat, grip, rays, update, look, dispose };
}

/** Lower teeth: the same blades, pointing up. */
function teethUp(n: number, w: number, l: number, big: number, lip: (z: number) => number) {
  return teeth(n, w, l, big, 0, () => 0).map((p) => {
    const at = p.geo.attributes.position;
    p.geo.scale(1, -1, 1);
    p.geo = turnOver(p.geo);
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + lip(at.getZ(i)) + 0.1);
    return p;
  });
}

/** Turns a mesh's faces the other way out. */
function turnOver(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.index?.array.reverse();
  geo.computeVertexNormals();
  return geo;
}
