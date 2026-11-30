/**
 * The lake and the city on its far shore (lib/art/lake-city.ts), drawn: dark water and a skyline of
 * lit towers, every tower and its lights mirrored under the water, dimmer, so the lake carries the
 * city upside down. One group per Undertown run, in the road's frame at the city's anchor; placed
 * relative to the camera each frame like the track's chunks.
 */

import * as THREE from 'three';
import { LAKE_CITY, type LakeTower, lakeTowers } from '@/lib/art/lake-city';

export type V3 = [number, number, number];

/** The city's lights (linear, bright), all warm (2026-11-30: "make that city in distance above
 * water warm and glowing not grey buildings"): gold, amber, lantern red, rose. */
const CITY_TONES: V3[] = [
  [1.6, 1.05, 0.45],
  [1.7, 0.6, 0.18],
  [1.6, 0.28, 0.1],
  [1.5, 0.7, 0.5],
];
/** The towers' faces: lit warm from the water and the streets at their foot, dark amber at the top
 * (never grey). */
const BODY_FOOT: V3 = [0.26, 0.09, 0.03];
const BODY_TOP: V3 = [0.045, 0.018, 0.014];
/** Lit windows: the share of them, and how bright. */
const WINDOWS = { LIT: 0.78, GLOW: 0.85 } as const;
/** The glow over the city: a warm haze of its light rising this high (m) from the water. */
export const CITY_GLOW = { HIGH: 320, FOOT: [0.42, 0.16, 0.05] as V3 };
/** The mirror's share of the light. */
const MIRROR = 0.38;

class Mesh {
  pos: number[] = [];
  col: number[] = [];
  quad(a: V3, b: V3, c: V3, d: V3, col: V3) {
    this.shade(a, b, c, d, col, col);
  }
  /** A quad whose first edge (a b) is `lo` and far edge (c d) `hi`. */
  shade(a: V3, b: V3, c: V3, d: V3, lo: V3, hi: V3) {
    const cs = [lo, lo, hi, lo, hi, hi];
    [a, b, c, a, c, d].forEach((p, i) => {
      this.pos.push(p[0], p[1], p[2]);
      this.col.push(cs[i][0], cs[i][1], cs[i][2]);
    });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

function hash(n: number): number {
  const s = Math.sin(n * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * One tower and its reflection into `body` (dark faces) and `lit` (window bands, crown). `P` maps
 * (a, b, height) in the anchor's frame to scene coordinates.
 */
function tower(
  t: LakeTower,
  i: number,
  P: (a: number, b: number, h: number) => V3,
  body: Mesh,
  lit: Mesh,
  TONES: V3[] = CITY_TONES,
) {
  const L = LAKE_CITY.LEVEL;
  const corners: [number, number][] = [
    [t.a - t.w, t.b - t.d],
    [t.a + t.w, t.b - t.d],
    [t.a + t.w, t.b + t.d],
    [t.a - t.w, t.b + t.d],
  ];
  const tone = TONES[t.tone];
  for (const m of [1, -1]) {
    // Up from the water, or its mirror down into it.
    const H = (h: number) => L + m * h;
    const k = m > 0 ? 1 : MIRROR;
    const dim = (c: V3, f = 1): V3 => [c[0] * k * f, c[1] * k * f, c[2] * k * f];
    for (let j = 0; j < 4; j++) {
      const [a0, b0] = corners[j];
      const [a1, b1] = corners[(j + 1) % 4];
      // Warm at the foot, fading to dark amber by a tall tower's top.
      const up = Math.min(1, 60 / t.h);
      const top: V3 = BODY_TOP.map((c, n) => c + (BODY_FOOT[n] - c) * (1 - up) * 0.15) as V3;
      body.shade(
        P(a0, b0, H(0)),
        P(a1, b1, H(0)),
        P(a1, b1, H(t.h)),
        P(a0, b0, H(t.h)),
        dim(BODY_FOOT),
        dim(top),
      );
      // Floors every 4.2 m: lit bands, broken into lit and dark windows, a hair off the face.
      const out = 0.15;
      const na = (b1 - b0) / (Math.hypot(a1 - a0, b1 - b0) || 1);
      const nb = -(a1 - a0) / (Math.hypot(a1 - a0, b1 - b0) || 1);
      const floors = Math.floor(t.h / 4.2);
      for (let f = 1; f < floors; f++) {
        const seg = 4;
        for (let q = 0; q < seg; q++) {
          if (hash(i * 977 + j * 131 + f * 17 + q) > WINDOWS.LIT) continue;
          const u0 = q / seg + 0.04;
          const u1 = (q + 1) / seg - 0.04;
          const A = (u: number): [number, number] => [
            a0 + (a1 - a0) * u - na * out,
            b0 + (b1 - b0) * u - nb * out,
          ];
          const [pa, pb] = A(u0);
          const [qa, qb] = A(u1);
          const z0 = f * 4.2;
          const z1 = z0 + 1.4;
          const warm = hash(i * 31 + f) < 0.25 ? TONES[0] : tone;
          lit.quad(
            P(pa, pb, H(z0)),
            P(qa, qb, H(z0)),
            P(qa, qb, H(z1)),
            P(pa, pb, H(z1)),
            dim(warm, WINDOWS.GLOW),
          );
        }
      }
    }
    // The roof, and a crown of light on the tallest.
    body.quad(
      P(corners[0][0], corners[0][1], H(t.h)),
      P(corners[1][0], corners[1][1], H(t.h)),
      P(corners[2][0], corners[2][1], H(t.h)),
      P(corners[3][0], corners[3][1], H(t.h)),
      dim(BODY_TOP),
    );
    if (t.crown) {
      for (let j = 0; j < 4; j++) {
        const [a0, b0] = corners[j];
        const [a1, b1] = corners[(j + 1) % 4];
        lit.quad(
          P(a0, b0, H(t.h)),
          P(a1, b1, H(t.h)),
          P(a1, b1, H(t.h + 2.2)),
          P(a0, b0, H(t.h + 2.2)),
          dim(tone, 1.4),
        );
      }
      // A spire.
      const sw = 0.6;
      lit.quad(
        P(t.a - sw, t.b, H(t.h)),
        P(t.a + sw, t.b, H(t.h)),
        P(t.a, t.b, H(t.h + t.h * 0.12)),
        P(t.a, t.b, H(t.h + t.h * 0.12)),
        dim(tone, 1.2),
      );
    }
  }
}

let glowMat: THREE.MeshBasicMaterial | null = null;
/** The haze's material: additive, unfogged, shared by every city (never disposed with one). */
function glowMaterial(): THREE.MeshBasicMaterial {
  if (!glowMat) {
    glowMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    });
    glowMat.userData.shared = true;
  }
  return glowMat;
}

/**
 * A lake and its city (towers laid out from `seed`), in the road's frame at (x, y) heading h
 * (positions relative to (x, y)), on the road's right (`side` -1, as u) or its left (1), the water
 * from `near` m out.
 */
export function buildLakeCity(
  seed: number,
  h: number,
  water: THREE.Material,
  body: THREE.Material,
  lit: THREE.Material,
  side: 1 | -1 = -1,
  near: number = LAKE_CITY.NEAR,
  /** Its own lights (four tones), and whether it lays its own water (the lake behind Chinatown's
   * start draws its own). */
  opts: { tones?: V3[]; water?: boolean } = {},
): THREE.Group {
  const ca = Math.cos(h);
  const sa = Math.sin(h);
  // Along the heading, and out to its side; scene axes (x, height, -y).
  const P = (a: number, b0: number, z: number): V3 => {
    const b = -side * b0;
    const x = ca * a + sa * b;
    const y = sa * a - ca * b;
    return [x, z, -y];
  };
  const g = new THREE.Group();
  const b = new Mesh();
  const l = new Mesh();
  lakeTowers(seed).forEach((t, i) => {
    tower(t, i, P, b, l, opts.tones);
  });
  g.add(new THREE.Mesh(b.geometry(), body), new THREE.Mesh(l.geometry(), lit));
  // The glow over it: the city's light in the haze, warm at the water, gone by CITY_GLOW.HIGH, and
  // its mirror down into the lake.
  const glow = new Mesh();
  const { FAR: gFar, LENGTH: gLen, LEVEL: gL } = LAKE_CITY;
  const gA = gLen * 0.6;
  const off: V3 = [0, 0, 0];
  for (const bb of [gFar * 0.55, gFar * 0.85]) {
    glow.shade(
      P(-gA, bb, gL),
      P(gA, bb, gL),
      P(gA, bb, gL + CITY_GLOW.HIGH),
      P(-gA, bb, gL + CITY_GLOW.HIGH),
      CITY_GLOW.FOOT,
      off,
    );
    glow.shade(
      P(-gA, bb, gL),
      P(gA, bb, gL),
      P(gA, bb, gL - CITY_GLOW.HIGH * 0.4),
      P(-gA, bb, gL - CITY_GLOW.HIGH * 0.4),
      CITY_GLOW.FOOT.map((c) => c * MIRROR) as V3,
      off,
    );
  }
  const haze = new THREE.Mesh(glow.geometry(), glowMaterial());
  haze.renderOrder = 3;
  g.add(haze);
  if (opts.water === false) return g;
  // The water: a broad sheet from the near shore to past the far one.
  const w = new Mesh();
  const { FAR, SHORE, LENGTH, LEVEL } = LAKE_CITY;
  const deep: V3 = [0.004, 0.006, 0.016];
  const A = LENGTH / 2;
  w.quad(
    P(-A, near, LEVEL),
    P(A, near, LEVEL),
    P(A, FAR + SHORE, LEVEL),
    P(-A, FAR + SHORE, LEVEL),
    deep,
  );
  const wm = new THREE.Mesh(w.geometry(), water);
  wm.renderOrder = 2;
  g.add(wm);
  return g;
}
