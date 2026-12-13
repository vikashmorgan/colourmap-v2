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
  NOVA,
  novaGlow,
  novaThreads,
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

export class Mesh {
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

export type P3 = (a: number, b: number, h: number) => V3;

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
export function tower(
  t: LakeTower,
  i: number,
  P: P3,
  body: Mesh,
  lit: Mesh,
  TONES: V3[] = CITY_TONES,
) {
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
export function beam(t: LakeTower, i: number, P: P3, glow: Mesh) {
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
/** A flare of fire on a chimney (2026-12-13: "fire will be an element of that city … part of the
 * industrial nature"): its height, width (m), its light at the lip. */
const FLARE = { HIGH: 22, WIDE: 7, COLOR: [1.9, 0.75, 0.16] as V3, CORE: [1.8, 1.25, 0.6] as V3 };
/** A great winding wheel over a dead works ("big wheels … industrial things that are moving"):
 * its radius, rim and spoke thickness (m), its spokes. */
const WHEEL = { R: 13, RIM: 1.1, SPOKE: 0.5, SPOKES: 8 };
/** The electric works ("you see the electricity or the plasma"): two pylons over its roof, the
 * arcs between them, their light, the halo round them. */
const PLASMA = { PYLON: 26, KINKS: 7, JITTER: 3.5, COLOR: [0.75, 0.85, 1.9] as V3, HALO: 30 };
const PLASMA_HALO: V3 = [0.12, 0.14, 0.38];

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
export function works(f: LakeWorks, i: number, P: P3, body: Mesh, lit: Mesh, glow: Mesh) {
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
    if (f.kind === 'flare') flare(f, P, H, dim, lit, glow);
    if (f.kind === 'wheel') wheel(f, P, H, dim(RUST_FOOT), body);
    if (f.kind === 'electric') plasma(f, i, P, H, dim, lit, glow);
  }
}

type Dim = (c: V3, x?: number) => V3;

/** A flare of fire on the tallest chimney: a hot core at its lip and two crossed tongues of flame
 * rising, gone by their tip (additive, into the haze). */
function flare(
  f: LakeWorks,
  P: P3,
  H: (h: number) => number,
  dim: Dim,
  lit: Mesh,
  glow: Mesh,
) {
  const st = f.stacks.reduce((x, y) => (y.h > x.h ? y : x));
  const top = WORKS.DECK + st.h;
  const off: V3 = [0, 0, 0];
  lit.quad(
    P(st.a - 1.2, st.b, H(top)),
    P(st.a + 1.2, st.b, H(top)),
    P(st.a + 0.6, st.b, H(top + 3)),
    P(st.a - 0.6, st.b, H(top + 3)),
    dim(FLARE.CORE),
  );
  const w = FLARE.WIDE / 2;
  for (const [da, db] of [
    [w, 0],
    [0, w],
  ]) {
    glow.shade(
      P(st.a - da, st.b - db, H(top)),
      P(st.a + da, st.b + db, H(top)),
      P(st.a + da * 0.2, st.b + db * 0.2, H(top + FLARE.HIGH)),
      P(st.a - da * 0.2, st.b - db * 0.2, H(top + FLARE.HIGH)),
      dim(FLARE.COLOR),
      off,
    );
  }
}
/** A great winding wheel standing over a dead works' road-side end, on an A-frame: a rim, spokes
 * and a hub, facing the road. */
function wheel(f: LakeWorks, P: P3, H: (h: number) => number, c: V3, body: Mesh) {
  const { R, RIM, SPOKE, SPOKES } = WHEEL;
  const ca = f.a + f.w * 0.55;
  const cb = f.b - f.d * 0.95;
  const cz = WORKS.DECK + f.h + R * 0.9;
  const at = (t: number, r: number): [number, number] => [
    ca + Math.cos(t) * r,
    cz + Math.sin(t) * r,
  ];
  const n = 20;
  for (let j = 0; j < n; j++) {
    const t0 = (j / n) * Math.PI * 2;
    const t1 = ((j + 1) / n) * Math.PI * 2;
    const [a0, z0] = at(t0, R);
    const [a1, z1] = at(t1, R);
    const [a2, z2] = at(t1, R - RIM);
    const [a3, z3] = at(t0, R - RIM);
    body.quad(P(a0, cb, H(z0)), P(a1, cb, H(z1)), P(a2, cb, H(z2)), P(a3, cb, H(z3)), c);
  }
  for (let j = 0; j < SPOKES; j++) {
    const t = (j / SPOKES) * Math.PI;
    const dx = Math.cos(t) * (R - RIM);
    const dz = Math.sin(t) * (R - RIM);
    const nx = -Math.sin(t) * SPOKE;
    const nz = Math.cos(t) * SPOKE;
    body.quad(
      P(ca - dx - nx, cb, H(cz - dz - nz)),
      P(ca + dx - nx, cb, H(cz + dz - nz)),
      P(ca + dx + nx, cb, H(cz + dz + nz)),
      P(ca - dx + nx, cb, H(cz - dz + nz)),
      c,
    );
  }
  // The A-frame: two legs from the roof's edge up to the hub.
  const roof = WORKS.DECK + f.h;
  for (const s of [-1, 1]) {
    const foot = ca + s * R * 0.8;
    body.quad(
      P(foot - 0.8, cb + 0.3, H(roof)),
      P(foot + 0.8, cb + 0.3, H(roof)),
      P(ca + 0.5, cb + 0.3, H(cz)),
      P(ca - 0.5, cb + 0.3, H(cz)),
      c,
    );
  }
}

/** The electric works: two pylons over its roof and plasma arcing between their tips, ragged and
 * the same every time, in a cold blue-violet halo against the warm city. */
function plasma(
  f: LakeWorks,
  i: number,
  P: P3,
  H: (h: number) => number,
  dim: Dim,
  lit: Mesh,
  glow: Mesh,
) {
  const roof = WORKS.DECK + f.h;
  const tip = roof + PLASMA.PYLON;
  const b = f.b - f.d * 0.2;
  const ends = [f.a - f.w * 0.6, f.a + f.w * 0.6];
  const dark = dim(BODY_TOP);
  for (const a of ends) {
    prism(a, b, 1.2, H(roof), H(tip), P, dim(BODY_FOOT), dark, lit, 4);
    prism(a, b, 2.4, H(tip), H(tip + 2.4), P, dim(PLASMA.COLOR), dim(PLASMA.COLOR), lit);
  }
  // Two arcs between the tips, kinked like lightning.
  const off: V3 = [0, 0, 0];
  for (let arc = 0; arc < 2; arc++) {
    let pa = ends[0];
    let pz = tip + 1.2;
    for (let q = 1; q <= PLASMA.KINKS; q++) {
      const u = q / PLASMA.KINKS;
      const sag = Math.sin(u * Math.PI) * (arc === 0 ? -4 : 3);
      const jit = q === PLASMA.KINKS ? 0 : (hash(i * 71 + arc * 13 + q) * 2 - 1) * PLASMA.JITTER;
      const na = ends[0] + (ends[1] - ends[0]) * u;
      const nz = tip + 1.2 + sag + jit;
      lit.quad(
        P(pa, b, H(pz - 0.25)),
        P(na, b, H(nz - 0.25)),
        P(na, b, H(nz + 0.25)),
        P(pa, b, H(pz + 0.25)),
        dim(PLASMA.COLOR),
      );
      pa = na;
      pz = nz;
    }
  }
  // The halo: a cold glow round the arcs, gone at its edges.
  const mid = (ends[0] + ends[1]) / 2;
  const hw = (ends[1] - ends[0]) / 2 + PLASMA.HALO * 0.5;
  for (const [z0, z1] of [
    [tip + 1.2, tip + 1.2 + PLASMA.HALO],
    [tip + 1.2, tip + 1.2 - PLASMA.HALO],
  ]) {
    glow.shade(
      P(mid - hw, b - 0.5, H(z0)),
      P(mid + hw, b - 0.5, H(z0)),
      P(mid + hw, b - 0.5, H(z1)),
      P(mid - hw, b - 0.5, H(z1)),
      dim(PLASMA_HALO),
      off,
    );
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
export function glowMaterial(): THREE.MeshBasicMaterial {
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

/** The Nova core's light (linear): the white-gold heart, the fire round it, the halo in the haze,
 * its rings, and the threads it sends to the living towers. */
const NOVA_LIGHT = {
  HEART: [2.4, 1.9, 1.1] as V3,
  FIRE: [1.6, 0.6, 0.16] as V3,
  HALO: [0.36, 0.11, 0.03] as V3,
  RING: [1.3, 0.55, 0.22] as V3,
  THREAD: [0.5, 0.2, 0.06] as V3,
};

let novaMat: THREE.MeshBasicMaterial | null = null;
/** The core's material: additive, unfogged, shared by every city, its colour the heartbeat. */
function novaMaterial(): THREE.MeshBasicMaterial {
  if (!novaMat) {
    novaMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    });
    novaMat.userData.shared = true;
  }
  return novaMat;
}

/** Beat every city's Nova core at time t (s): call once a frame. */
export function pulseNova(t: number) {
  const [r, g, b] = novaGlow(t);
  novaMaterial().color.setRGB(r, g, b);
}

/** A disc of glow round c in the plane of axes u and v (unit (a, b, z) steps), `col` at its middle
 * and nothing at its rim. */
function disc(m: Mesh, P: P3, c: V3, u: V3, v: V3, r: number, col: V3) {
  const off: V3 = [0, 0, 0];
  const n = 18;
  const at = (j: number): V3 => {
    const t = (j / n) * Math.PI * 2;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    return P(c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y);
  };
  const mid = P(c[0], c[1], c[2]);
  for (let j = 0; j < n; j++) m.shade(mid, mid, at(j + 1), at(j), col, off);
}

/** A thin ring of light round c, radius r, in the plane of axes u and v. */
function ring(m: Mesh, P: P3, c: V3, u: V3, v: V3, r: number, col: V3) {
  const n = 48;
  const wide = 0.9;
  const at = (j: number, rr: number): V3 => {
    const t = (j / n) * Math.PI * 2;
    const x = Math.cos(t) * rr;
    const y = Math.sin(t) * rr;
    return P(c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y);
  };
  for (let j = 0; j < n; j++) {
    m.quad(at(j, r - wide), at(j + 1, r - wide), at(j + 1, r + wide), at(j, r + wide), col);
  }
}

/** The Nova core of run `seed`'s lake city (NOVA, novaThreads). */
function nova(seed: number, P: P3): THREE.Mesh {
  return novaMesh({ a: NOVA.A, b: NOVA.B, z: NOVA.Z }, novaThreads(seed), P);
}

/**
 * A Nova core and its reflection, at (a, b) and z m over the water: a heart of glow seen round
 * from every side (discs in three planes), two tilted rings of light round it, and threads of
 * light down to the crowns of the living towers it reaches. One mesh on the beating material.
 */
export function novaMesh(
  at: { a: number; b: number; z: number },
  threads: LakeTower[],
  P: P3,
): THREE.Mesh {
  const m = new Mesh();
  const L = LAKE_CITY.LEVEL;
  const A: V3 = [1, 0, 0];
  const B: V3 = [0, 1, 0];
  const Z: V3 = [0, 0, 1];
  for (const s of [1, -1]) {
    const k = s > 0 ? 1 : MIRROR;
    const dim = (c: V3): V3 => [c[0] * k, c[1] * k, c[2] * k];
    const c: V3 = [at.a, at.b, L + s * at.z];
    for (const [u, v] of [
      [A, Z],
      [B, Z],
      [A, B],
    ] as [V3, V3][]) {
      disc(m, P, c, u, v, NOVA.HALO, dim(NOVA_LIGHT.HALO));
      disc(m, P, c, u, v, NOVA.FIRE, dim(NOVA_LIGHT.FIRE));
      disc(m, P, c, u, v, NOVA.HEART, dim(NOVA_LIGHT.HEART));
    }
    // Two rings, tilted against each other like an armillary sphere.
    const tilt = (x: number): [V3, V3] => [
      [Math.cos(x), 0, Math.sin(x) * s],
      [0, 1, 0],
    ];
    const [u0, v0] = tilt(0.45);
    const [u1, v1] = tilt(-0.8);
    ring(m, P, c, u0, v0, NOVA.RINGS[0], dim(NOVA_LIGHT.RING));
    ring(m, P, c, v1, u1, NOVA.RINGS[1], dim(NOVA_LIGHT.RING));
    // Threads from the heart down to the living towers' crowns, fading as they go.
    const off: V3 = [0, 0, 0];
    for (const t of threads) {
      const top = L + s * (t.h + 2);
      const w = 0.6;
      m.shade(
        P(c[0] - w, c[1], c[2]),
        P(c[0] + w, c[1], c[2]),
        P(t.a + w, t.b, top),
        P(t.a - w, t.b, top),
        dim(NOVA_LIGHT.THREAD),
        off,
      );
    }
  }
  const mesh = new THREE.Mesh(m.geometry(), novaMaterial());
  mesh.renderOrder = 4;
  return mesh;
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
  // The heart of the city, beating (pulseNova).
  g.add(nova(seed, P));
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
