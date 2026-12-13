/**
 * The lake and the city on its far shore (lib/art/lake-city.ts), drawn: dark water and a skyline of
 * lit towers, every tower and its lights mirrored under the water, dimmer, so the lake carries the
 * city upside down. One group per Undertown run, in the road's frame at the city's anchor; placed
 * relative to the camera each frame like the track's chunks.
 */

import * as THREE from 'three';
import {
  LAKE_CITY,
  LIFE,
  type LakeTower,
  type LakeWorks,
  lakePipes,
  lakeTowers,
  lakeWorks,
  WORKS,
} from '@/lib/art/lake-city';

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
/** Lit windows: how bright (the share of them lit is the tower's life's, LIFE.LIT). */
const WINDOWS = { GLOW: 0.85 } as const;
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

/** The ruins' last lights: few, cold and dim, against the warm city further on. */
const RUIN_LIGHT: V3 = [0.32, 0.4, 0.48];
/** Rust on the dead and waking towers' faces, and moss creeping up from the water. */
const RUST_FOOT: V3 = [0.12, 0.045, 0.018];
const MOSS: V3 = [0.035, 0.07, 0.03];
/** How far up the moss climbs (share of the tower), by life. */
const MOSS_UP: Record<LakeTower['life'], number> = { ruin: 0.22, waking: 0.08, alive: 0 };
/** Waking towers light from the top down: their lowest share of floors stays dark. */
const WAKING_DARK = 0.3;
/** A searchlight: how long (m), how wide at its far end (m), how far it leans off upright (rad),
 * its light at the roof (it fades to nothing at its end). */
const BEAM = { LENGTH: 280, SPREAD: 26, LEAN: 0.35, COLOR: [0.55, 0.42, 0.24] as V3 };

type P3 = (a: number, b: number, h: number) => V3;

/** The four walls of a block from z0 to z1 (heights already through H), shaded lo to hi. */
function walls(
  corners: [number, number][],
  P: P3,
  z0: number,
  z1: number,
  lo: V3,
  hi: V3,
  m: Mesh,
) {
  for (let j = 0; j < 4; j++) {
    const [a0, b0] = corners[j];
    const [a1, b1] = corners[(j + 1) % 4];
    m.shade(P(a0, b0, z0), P(a1, b1, z0), P(a1, b1, z1), P(a0, b0, z1), lo, hi);
  }
}

function box(a: number, b: number, w: number, d: number): [number, number][] {
  return [
    [a - w, b - d],
    [a + w, b - d],
    [a + w, b + d],
    [a - w, b + d],
  ];
}

/**
 * One tower and its reflection into `body` (dark faces) and `lit` (window bands, crown). `P` maps
 * (a, b, height) in the anchor's frame to scene coordinates. Its life (lib/art/lake-city.ts) sets
 * how many windows burn, how much rust and moss it wears, and whether it stands whole.
 */
function tower(t: LakeTower, i: number, P: P3, body: Mesh, lit: Mesh, TONES: V3[] = CITY_TONES) {
  const L = LAKE_CITY.LEVEL;
  const corners = box(t.a, t.b, t.w, t.d);
  const tone = TONES[t.tone];
  // A broken ruin stands lower, with a stub of its upper floors left on one corner.
  const top = t.h * (1 - t.broken);
  const stub = t.broken > 0 ? box(t.a - t.w * 0.45, t.b - t.d * 0.4, t.w * 0.5, t.d * 0.55) : null;
  const stubTop = top + t.h * t.broken * 0.45;
  const lived = t.life !== 'alive';
  const mossTop = t.h * MOSS_UP[t.life];
  for (const m of [1, -1]) {
    // Up from the water, or its mirror down into it.
    const H = (h: number) => L + m * h;
    const k = m > 0 ? 1 : MIRROR;
    const dim = (c: V3, f = 1): V3 => [c[0] * k * f, c[1] * k * f, c[2] * k * f];
    // Warm at the foot (rust on the dead and waking), fading to dark amber by a tall tower's top.
    const foot = lived ? RUST_FOOT : BODY_FOOT;
    const up = Math.min(1, 60 / t.h);
    const crown: V3 = BODY_TOP.map((c, n) => c + (foot[n] - c) * (1 - up) * 0.15) as V3;
    if (mossTop > 0) {
      walls(corners, P, H(0), H(mossTop), dim(MOSS), dim(foot), body);
      walls(corners, P, H(mossTop), H(top), dim(foot), dim(crown), body);
    } else {
      walls(corners, P, H(0), H(top), dim(foot), dim(crown), body);
    }
    // Floors every 4.2 m: lit bands, broken into lit and dark windows, a hair off the face.
    const share = LIFE.LIT[t.life];
    const floors = Math.floor(top / 4.2);
    const firstLit = t.life === 'waking' ? Math.ceil(floors * WAKING_DARK) : 1;
    for (let j = 0; j < 4; j++) {
      const [a0, b0] = corners[j];
      const [a1, b1] = corners[(j + 1) % 4];
      const out = 0.15;
      const na = (b1 - b0) / (Math.hypot(a1 - a0, b1 - b0) || 1);
      const nb = -(a1 - a0) / (Math.hypot(a1 - a0, b1 - b0) || 1);
      for (let f = firstLit; f < floors; f++) {
        const seg = 4;
        for (let q = 0; q < seg; q++) {
          if (hash(i * 977 + j * 131 + f * 17 + q) > share) continue;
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
          const warm = t.life === 'ruin' ? RUIN_LIGHT : hash(i * 31 + f) < 0.25 ? TONES[0] : tone;
          lit.quad(
            P(pa, pb, H(z0)),
            P(qa, qb, H(z0)),
            P(qa, qb, H(z1)),
            P(pa, pb, H(z1)),
            dim(warm, t.life === 'ruin' ? 0.5 : WINDOWS.GLOW),
          );
        }
      }
    }
    // The roof; a broken ruin's stub of upper floors, jagged against the sky.
    const [c0, c1, c2, c3] = corners;
    body.quad(
      P(c0[0], c0[1], H(top)),
      P(c1[0], c1[1], H(top)),
      P(c2[0], c2[1], H(top)),
      P(c3[0], c3[1], H(top)),
      dim(BODY_TOP),
    );
    if (stub) {
      walls(stub, P, H(top), H(stubTop), dim(crown), dim(BODY_TOP), body);
      const [s0, s1, s2, s3] = stub;
      // Its top slants: one side higher than the other, torn off.
      body.quad(
        P(s0[0], s0[1], H(stubTop * 0.92)),
        P(s1[0], s1[1], H(stubTop)),
        P(s2[0], s2[1], H(stubTop)),
        P(s3[0], s3[1], H(stubTop * 0.92)),
        dim(BODY_TOP),
      );
    }
    if (t.crown) {
      walls(corners, P, H(t.h), H(t.h + 2.2), dim(tone, 1.4), dim(tone, 1.4), lit);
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

/**
 * A searchlight leaning up from an alive tower's roof into the haze, and its mirror in the lake:
 * two crossed sheets of light, narrow at the roof and wide at the far end, bright at the roof and
 * gone by its end, so you see the light through the fog (additive, into the haze's mesh).
 */
function beam(t: LakeTower, i: number, P: P3, glow: Mesh) {
  const L = LAKE_CITY.LEVEL;
  // It leans a little along the shore and back from the water, the same way every time.
  const lean = (hash(i * 53 + 7) * 2 - 1) * BEAM.LEAN;
  const back = hash(i * 29 + 3) * BEAM.LEAN * 0.5;
  const da = Math.sin(lean) * BEAM.LENGTH;
  const db = Math.sin(back) * BEAM.LENGTH;
  const dz = Math.cos(lean) * Math.cos(back) * BEAM.LENGTH;
  const off: V3 = [0, 0, 0];
  for (const m of [1, -1]) {
    const k = m > 0 ? 1 : MIRROR;
    const c: V3 = [BEAM.COLOR[0] * k, BEAM.COLOR[1] * k, BEAM.COLOR[2] * k];
    const z0 = L + m * (t.h + 1);
    const z1 = L + m * (t.h + 1 + dz);
    const s = BEAM.SPREAD;
    // Across the shore, and across the beam's other axis.
    glow.shade(
      P(t.a - 0.8, t.b, z0),
      P(t.a + 0.8, t.b, z0),
      P(t.a + da + s, t.b + db, z1),
      P(t.a + da - s, t.b + db, z1),
      c,
      off,
    );
    glow.shade(
      P(t.a, t.b - 0.8, z0),
      P(t.a, t.b + 0.8, z0),
      P(t.a + da, t.b + db + s, z1),
      P(t.a + da, t.b + db - s, z1),
      c,
      off,
    );
  }
}

/** The works' hall windows when they still work, the red lamp atop each chimney, and the smoke:
 * lit warm from the works below, gone by its top (drifting downwind, along the shore). */
const WORKS_LIT: V3 = [1.5, 0.62, 0.2];
const STACK_LAMP: V3 = [1.6, 0.12, 0.08];
const SMOKE = { HIGH: 150, DRIFT: 90, WIDE: [10, 46] as const, FOOT: [0.2, 0.12, 0.07] as V3 };
const PILE = 0.9;

/** An upright prism (`sides` faces) round (a, b) from z0 to z1 (heights already through H). */
function prism(
  a: number,
  b: number,
  r: number,
  z0: number,
  z1: number,
  P: P3,
  lo: V3,
  hi: V3,
  m: Mesh,
  sides = 6,
) {
  for (let j = 0; j < sides; j++) {
    const t0 = (j / sides) * Math.PI * 2;
    const t1 = ((j + 1) / sides) * Math.PI * 2;
    const p0: [number, number] = [a + Math.cos(t0) * r, b + Math.sin(t0) * r];
    const p1: [number, number] = [a + Math.cos(t1) * r, b + Math.sin(t1) * r];
    m.shade(
      P(p0[0], p0[1], z0),
      P(p1[0], p1[1], z0),
      P(p1[0], p1[1], z1),
      P(p0[0], p0[1], z1),
      lo,
      hi,
    );
  }
}

/**
 * One factory on the water and its reflection: piles down into the lake, a deck, a hall, its
 * chimneys; lit and smoking if it still works, dark rust if not. Smoke goes into the haze's mesh.
 */
function works(f: LakeWorks, i: number, P: P3, body: Mesh, lit: Mesh, glow: Mesh) {
  const L = LAKE_CITY.LEVEL;
  const D = WORKS.DECK;
  const deck = box(f.a, f.b, f.w, f.d);
  const off: V3 = [0, 0, 0];
  for (const m of [1, -1]) {
    const H = (h: number) => L + m * h;
    const k = m > 0 ? 1 : MIRROR;
    const dim = (c: V3, x = 1): V3 => [c[0] * k * x, c[1] * k * x, c[2] * k * x];
    const foot = f.working ? BODY_FOOT : RUST_FOOT;
    // Piles at the deck's corners and midpoints, green with weed at the waterline.
    for (const [pa, pb] of [...deck, [f.a, f.b - f.d], [f.a, f.b + f.d]] as [number, number][]) {
      prism(pa, pb, PILE, H(0), H(D), P, dim(MOSS), dim(foot), body, 4);
    }
    // The deck's edge, then the hall on it.
    walls(deck, P, H(D - 1), H(D), dim(foot), dim(foot), body);
    const hall = box(f.a, f.b, f.w * 0.92, f.d * 0.85);
    walls(hall, P, H(D), H(D + f.h), dim(foot), dim(BODY_TOP), body);
    const [c0, c1, c2, c3] = hall;
    body.quad(
      P(c0[0], c0[1], H(D + f.h)),
      P(c1[0], c1[1], H(D + f.h)),
      P(c2[0], c2[1], H(D + f.h)),
      P(c3[0], c3[1], H(D + f.h)),
      dim(BODY_TOP),
    );
    // A working hall: one long band of lit windows facing the road.
    if (f.working) {
      const z = D + f.h * 0.55;
      const fb = f.b - f.d * 0.85 - 0.15;
      lit.quad(
        P(f.a - f.w * 0.8, fb, H(z)),
        P(f.a + f.w * 0.8, fb, H(z)),
        P(f.a + f.w * 0.8, fb, H(z + 2.4)),
        P(f.a - f.w * 0.8, fb, H(z + 2.4)),
        dim(WORKS_LIT, 0.8),
      );
    }
    for (let s = 0; s < f.stacks.length; s++) {
      const st = f.stacks[s];
      const top = D + st.h;
      prism(st.a, st.b, st.r, H(D), H(top), P, dim(foot), dim(BODY_TOP), body);
      if (!f.working) continue;
      // The red lamp at its lip, and its smoke rising and drifting, lit warm from below.
      const lamp = dim(STACK_LAMP);
      prism(st.a, st.b, st.r * 1.05, H(top - 1.2), H(top), P, lamp, lamp, lit);
      const drift = SMOKE.DRIFT * (0.6 + hash(i * 13 + s) * 0.8);
      const [w0, w1] = SMOKE.WIDE;
      const sm = dim(SMOKE.FOOT);
      glow.shade(
        P(st.a - w0 / 2, st.b, H(top)),
        P(st.a + w0 / 2, st.b, H(top)),
        P(st.a + drift + w1 / 2, st.b, H(top + SMOKE.HIGH)),
        P(st.a + drift - w1 / 2, st.b, H(top + SMOKE.HIGH)),
        sm,
        off,
      );
      glow.shade(
        P(st.a, st.b - w0 / 2, H(top)),
        P(st.a, st.b + w0 / 2, H(top)),
        P(st.a + drift, st.b + w1 / 2, H(top + SMOKE.HIGH)),
        P(st.a + drift, st.b - w1 / 2, H(top + SMOKE.HIGH)),
        sm,
        off,
      );
    }
  }
}

/** A pipe between two factories at one height over their decks, and its reflection. */
function pipe(e: [[number, number, number], [number, number, number]], P: P3, body: Mesh) {
  const L = LAKE_CITY.LEVEL;
  const r = WORKS.PIPE_R;
  const [p, q] = e;
  for (const m of [1, -1]) {
    const k = m > 0 ? 1 : MIRROR;
    const c: V3 = [RUST_FOOT[0] * k, RUST_FOOT[1] * k, RUST_FOOT[2] * k];
    const t: V3 = [BODY_TOP[0] * k, BODY_TOP[1] * k, BODY_TOP[2] * k];
    const z = (h: number) => L + m * (WORKS.DECK + h);
    // A square tube: top, bottom and both sides.
    for (const [db0, dz0, db1, dz1] of [
      [-r, r, r, r],
      [-r, -r, r, -r],
      [-r, -r, -r, r],
      [r, -r, r, r],
    ]) {
      body.shade(
        P(p[0], p[1] + db0, z(p[2] + dz0)),
        P(q[0], q[1] + db0, z(q[2] + dz0)),
        P(q[0], q[1] + db1, z(q[2] + dz1)),
        P(p[0], p[1] + db1, z(p[2] + dz1)),
        c,
        t,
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
  const towers = lakeTowers(seed);
  towers.forEach((t, i) => {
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
  // The works on the water and the pipes between them; their smoke into the haze.
  lakeWorks(seed).forEach((f, i) => {
    works(f, i, P, b, l, glow);
  });
  for (const e of lakePipes(seed)) pipe(e, P, b);
  // Searchlights from the living towers, into the same haze.
  towers.forEach((t, i) => {
    if (t.beam) beam(t, i, P, glow);
  });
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
