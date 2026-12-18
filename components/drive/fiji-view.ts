/**
 * Drive: Fiji's road over the sea (docs/specs/drive-fiji.md, step 1). The track view draws the
 * deck's top; this draws what makes it read as a glass road in the air: its glass rails with a
 * lit top rail and the deck's thick edge; it floats over the sea, no pillars. Coordinates come from the chunk's own `L(s, u, h)` (three's axes,
 * relative to the chunk), so this knows nothing of the world beyond the track.
 */

import * as THREE from 'three';
import { type Island, isleHash } from '@/lib/art/fiji-islands';
import { TUBE, tubeOn } from '@/lib/art/fiji-sea';
import { pointAt, type Track, type TrackDef } from '@/lib/art/track';

type V3 = [number, number, number];

/** The deck's thickness (m), and the rails' height and how far out they stand (m). No pillars
 * (2026-12-05: "no need for pillars below"): the glass road floats over the sea. */
export const FIJI_DECK = { THICK: 1.1, RAIL: 1.1, OUT: 0.9 };

/** Where the rails stand across the road at s (u, m, positive left; the right one negative). */
export function railU(def: TrackDef, s: number): number {
  return def.half(Math.max(0, s)) + FIJI_DECK.OUT;
}

class Mesh {
  pos: number[] = [];
  col: number[] = [];
  quad(a: V3, b: V3, c: V3, d: V3, col: V3) {
    for (const p of [a, b, c, a, c, d]) {
      this.pos.push(p[0], p[1], p[2]);
      this.col.push(col[0], col[1], col[2]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
  get empty() {
    return this.pos.length === 0;
  }
}

/** Triangles with a colour and an alpha at each corner (the lagoons fade out into the sea). */
class AlphaMesh {
  pos: number[] = [];
  col: number[] = [];
  tri(a: V3, b: V3, c: V3, ca: number[], cb: number[], cc: number[]) {
    for (const [p, k] of [
      [a, ca],
      [b, cb],
      [c, cc],
    ] as const) {
      this.pos.push(p[0], p[1], p[2]);
      this.col.push(k[0], k[1], k[2], k[3]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4));
    return g;
  }
  get empty() {
    return this.pos.length === 0;
  }
}

/** The glass road (2026-12-05: "make the track glass or something unique, but still visible, so
 * not completely transparent"): how much of what's under it shows through (1 - OPACITY). One
 * clear sheet, no seams across it (2026-12-06: "no horizontal lines on the glass roads"). */
export const FIJI_GLASS = {
  OPACITY: 0.7,
};

/** The road's deck as tinted glass: the sea and its coral show through it; the low
 * sun catches it in a bright streak. */
export function fijiGlassMaterial(opacity: number = FIJI_GLASS.OPACITY): THREE.Material {
  return new THREE.MeshPhongMaterial({
    vertexColors: true,
    transparent: true,
    opacity,
    shininess: 90,
    specular: new THREE.Color(0.55, 0.6, 0.6),
    depthWrite: true,
    side: THREE.DoubleSide,
  });
}

export interface FijiMaterials {
  /** The deck's edge, and the islands: lit by the sun. */
  solid: THREE.Material;
  /** The glass panes of the rails. */
  glass: THREE.Material;
  /** The lit top rail. */
  glow: THREE.Material;
  /** The lagoons round the islands: pale water fading into the sea. */
  lagoon: THREE.Material;
  /** The road's shadow on the water. */
  shade: THREE.Material;
}

export function fijiMaterials(): FijiMaterials {
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const glass = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glow = new THREE.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const lagoon = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.01, 0.06, 0.1),
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const m of [solid, glass, glow, lagoon, shade]) m.userData.shared = true;
  return { solid, glass, glow, lagoon, shade };
}

const lin = (r: number, g: number, b: number): V3 => [r ** 2.2, g ** 2.2, b ** 2.2];
const EDGE = lin(0.86, 0.82, 0.76);
const PANE = lin(0.6, 0.9, 0.95);
const RAIL: V3 = [1.6, 1.25, 0.85];
const SAND = lin(0.96, 0.87, 0.68);
const WET = lin(0.78, 0.7, 0.55);
const GREEN = lin(0.2, 0.44, 0.22);
const DEEP_GREEN = lin(0.12, 0.3, 0.16);
const TRUNK = lin(0.5, 0.38, 0.26);
const FROND = lin(0.24, 0.52, 0.2);
const LAGOON = lin(0.55, 0.96, 0.88);
const SURFACE = lin(0.12, 0.55, 0.62);
const RIB_GLOW: V3 = [0.7, 1.5, 1.6];

/** The road's shadow on the water: how far it falls from under the deck per m of height (the sun
 * is low), and the most it ever falls (m). */
export const SHADOW = { PER_M: 1.2, MAX: 40 };

/** Where the shadow of a point h m over the water falls, from under it (game-plane m), with the
 * sun at azimuth sunAz: away from the sun. */
export function shadowShift(h: number, sunAz: number): { x: number; y: number } {
  const k = Math.min(SHADOW.MAX, Math.max(0, h) * SHADOW.PER_M);
  return { x: -Math.cos(sunAz) * k, y: -Math.sin(sunAz) * k };
}

/** The height of an island's ground at t (0 its middle, 1 the sand's edge) under a hill `peak`
 * m high: a low beach, then the green hill. */
export function isleHeight(t: number, peak: number): number {
  if (t >= 1) return 0.15 - (t - 1) * 8;
  if (t > 0.8) return 0.15 + (1 - t) * 3;
  const k = (0.8 - t) / 0.8;
  return 0.75 + (peak - 0.75) * Math.sin((k * Math.PI) / 2);
}

/** Where a game-plane point is in a group's frame, and the sea's height. */
interface Place {
  sea: number;
  at: (x: number, y: number, z: number) => V3;
}

/** What the road's shadow needs: the sun. */
export interface FijiPlace {
  sunAz: number;
  /** The chunk is on the island's ground: its rails are a low dark stone kerb carrying the fire
   * barrier (components/drive/track-view.ts `islandFire`), not glass. */
  land?: boolean;
}

/** The island's kerb under the fire barrier (2026-12-18: "make the barrier a fire barrier on the
 * island"): how high it stands (m), and its colour, a scorched basalt. */
export const KERB = { H: 0.45, COLOUR: lin(0.05, 0.035, 0.03) };

/** One island, its palms and its lagoon, as a group centred on the island (place it at
 * (isle.x - ox, 0, -(isle.y - oy))). */
export function fijiIsland(isle: Island, sea: number, mats: FijiMaterials): THREE.Group {
  const g = new THREE.Group();
  const solid = new Mesh();
  const lagoon = new AlphaMesh();
  islandInto(isle, { sea, at: (x, y, z) => [x - isle.x, z, -(y - isle.y)] }, solid, lagoon);
  g.add(new THREE.Mesh(solid.geometry(), mats.solid));
  const m = new THREE.Mesh(lagoon.geometry(), mats.lagoon);
  m.renderOrder = 1;
  g.add(m);
  return g;
}

/** A palm at (bx, by, bz) in the game plane, its trunk curving toward `lean`; h gives its own
 * steady random numbers. */
function palmInto(
  solid: Mesh,
  at: (x: number, y: number, z: number) => V3,
  bx: number,
  by: number,
  bz: number,
  lean: number,
  h: (c: number) => number,
) {
  const place = { at };
  const H = 8 + 7 * h(3);
  const lx = Math.cos(lean);
  const ly = Math.sin(lean);
  const spine: [number, number, number][] = [];
  for (let k = 0; k <= 5; k++) {
    const f = k / 5;
    const off = H * 0.32 * f ** 1.7;
    spine.push([bx + lx * off, by + ly * off, bz + H * f]);
  }
  for (let k = 0; k < 5; k++) {
    const w0 = 0.36 - 0.03 * k;
    const w1 = 0.36 - 0.03 * (k + 1);
    const [x0, y0, z0] = spine[k];
    const [x1, y1, z1] = spine[k + 1];
    const corners = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ];
    for (let c = 0; c < 4; c++) {
      const [ax, ay] = corners[c];
      const [bx2, by2] = corners[(c + 1) % 4];
      solid.quad(
        place.at(x0 + ax * w0, y0 + ay * w0, z0),
        place.at(x0 + bx2 * w0, y0 + by2 * w0, z0),
        place.at(x1 + bx2 * w1, y1 + by2 * w1, z1),
        place.at(x1 + ax * w1, y1 + ay * w1, z1),
        TRUNK,
      );
    }
  }
  const [cx, cy, cz] = spine[5];
  const FRONDS = 8;
  for (let f = 0; f < FRONDS; f++) {
    const fa = (f / FRONDS) * Math.PI * 2 + h(5) * 2;
    const dx = Math.cos(fa);
    const dy = Math.sin(fa);
    const len = 4.5 + 1.5 * h(6 + f);
    const wide = (k: number) => 0.9 * Math.sin(Math.PI * Math.min(0.95, k / 4 + 0.08));
    const pt = (k: number, side: number): V3 => {
      const q = k / 4;
      const out = len * q;
      const z = cz + 0.8 * q - 2.4 * q * q;
      return place.at(cx + dx * out - dy * side * wide(k), cy + dy * out + dx * side * wide(k), z);
    };
    for (let k = 0; k < 4; k++) {
      solid.quad(pt(k, -1), pt(k + 1, -1), pt(k + 1, 0), pt(k, 0), FROND);
      solid.quad(pt(k, 0), pt(k + 1, 0), pt(k + 1, 1), pt(k, 1), FROND);
    }
  }
}

function islandInto(isle: Island, place: Place, solid: Mesh, lagoon: AlphaMesh) {
  const SEG = 28;
  const RINGS = [0, 0.2, 0.42, 0.62, 0.8, 0.9, 1, 1.12];
  const wob = (a: number) =>
    1 +
    0.16 * Math.sin(a * 3 + isle.seed) +
    0.08 * Math.sin(a * 7 + isle.seed * 2.3) +
    0.05 * Math.sin(a * 13 + isle.seed * 0.7);
  const P = (a: number, t: number): V3 => {
    const R = isle.r * t * wob(a);
    return place.at(
      isle.x + Math.cos(a) * R,
      isle.y + Math.sin(a) * R,
      place.sea + isleHeight(t, isle.peak),
    );
  };
  const colour = (t: number, a: number): V3 => {
    if (t >= 1) return WET;
    if (t > 0.79) return SAND;
    const n = 0.5 + 0.5 * Math.sin(a * 5 + t * 9 + isle.seed);
    return GREEN.map((c, i) => c + (DEEP_GREEN[i] - c) * n) as V3;
  };
  for (let i = 0; i < SEG; i++) {
    const a0 = (i / SEG) * Math.PI * 2;
    const a1 = ((i + 1) / SEG) * Math.PI * 2;
    for (let j = 0; j < RINGS.length - 1; j++) {
      const t0 = RINGS[j];
      const t1 = RINGS[j + 1];
      solid.quad(P(a0, t0), P(a1, t0), P(a1, t1), P(a0, t1), colour(t1, a0));
    }
    // The lagoon: pale shallows from the sand out into the sea.
    const L0 = (a: number, t: number): V3 => {
      const R = isle.r * t * wob(a);
      return place.at(isle.x + Math.cos(a) * R, isle.y + Math.sin(a) * R, place.sea + 0.06);
    };
    const inner = [...LAGOON, 0.62];
    const outer = [...LAGOON, 0];
    lagoon.tri(L0(a0, 1), L0(a1, 1), L0(a1, 1.9), inner, inner, outer);
    lagoon.tri(L0(a0, 1), L0(a1, 1.9), L0(a0, 1.9), inner, outer, outer);
  }
  // The palms: a curved trunk leaning out, a crown of drooping fronds.
  for (let n = 0; n < isle.palms; n++) {
    const h = (c: number) => isleHash(isle.seed * 31 + n, c);
    const a = h(1) * Math.PI * 2;
    const t = 0.3 + 0.5 * h(2);
    const R = isle.r * t * wob(a);
    palmInto(
      solid,
      place.at,
      isle.x + Math.cos(a) * R,
      isle.y + Math.sin(a) * R,
      place.sea + isleHeight(t, isle.peak) - 0.3,
      a + (h(4) - 0.5) * 1.2,
      h,
    );
  }
}

/**
 * One chunk's rails, deck edge, tube and shadow, from s0 to s1 in steps of `row` m. `L` places a point
 * at (s, u) and h m over the road; `water` is the sea's height under s in the same frame's metres
 * relative to the road (negative: below it).
 */
export function fijiChunk(
  def: TrackDef,
  s0: number,
  s1: number,
  row: number,
  L: (s: number, u: number, h?: number) => V3,
  waterBelow: (s: number, u: number) => number,
  mats: FijiMaterials,
  place?: FijiPlace,
): THREE.Group {
  const g = new THREE.Group();
  const solid = new Mesh();
  const glass = new Mesh();
  const glow = new Mesh();
  const shade = new Mesh();
  const surface = new AlphaMesh();
  const gap = (s: number) => def.gap?.(Math.max(0, s)) ?? false;
  for (let s = s0; s < s1 - 0.01; s += row) {
    const sb = s + row;
    if (gap(s) || gap(sb)) continue;
    for (const side of [1, -1]) {
      const ua = side * railU(def, s);
      const ub = side * railU(def, sb);
      const ea = side * def.half(Math.max(0, s));
      const eb = side * def.half(Math.max(0, sb));
      // The deck from its edge out to the rail, and its thick face down.
      solid.quad(L(s, ea), L(sb, eb), L(sb, ub), L(s, ua), EDGE);
      solid.quad(
        L(s, ua),
        L(sb, ub),
        L(sb, ub, -FIJI_DECK.THICK),
        L(s, ua, -FIJI_DECK.THICK),
        EDGE,
      );
      if (place?.land) {
        // On the island: a low scorched stone kerb, its top and its face to the road; the fire
        // barrier burns along it.
        solid.quad(L(s, ua), L(sb, ub), L(sb, ub, KERB.H), L(s, ua, KERB.H), KERB.COLOUR);
        solid.quad(
          L(s, ua, KERB.H),
          L(sb, ub, KERB.H),
          L(sb, ub + side * 0.5, KERB.H),
          L(s, ua + side * 0.5, KERB.H),
          KERB.COLOUR,
        );
        continue;
      }
      // The glass pane, and the lit rail along its top.
      glass.quad(L(s, ua), L(sb, ub), L(sb, ub, FIJI_DECK.RAIL), L(s, ua, FIJI_DECK.RAIL), PANE);
      glow.quad(
        L(s, ua, FIJI_DECK.RAIL),
        L(sb, ub, FIJI_DECK.RAIL),
        L(sb, ub, FIJI_DECK.RAIL + 0.09),
        L(s, ua, FIJI_DECK.RAIL + 0.09),
        RAIL,
      );
    }
    // The deck's underside, glass like its top, so it reads from beside and below.
    const ul = railU(def, s);
    const ulb = railU(def, sb);
    // Under the sea: the glass tube over the road, its ribs lit, and the water's surface above,
    // which tints the road seen from over it.
    const depthA = waterBelow(s, 0);
    const depthB = waterBelow(sb, 0);
    if (tubeOn(depthA) && tubeOn(depthB)) {
      const SEG = 12;
      const arch = (ss: number, k: number, ru: number): V3 => {
        const a = (k / SEG) * Math.PI;
        return L(ss, Math.cos(a) * ru, Math.sin(a) * TUBE.H + FIJI_DECK.RAIL * 0.3);
      };
      const rib = ((s % TUBE.RIB) + TUBE.RIB) % TUBE.RIB < row - 1e-6;
      for (let k = 0; k < SEG; k++) {
        glass.quad(
          arch(s, k, ul),
          arch(sb, k, ulb),
          arch(sb, k + 1, ulb),
          arch(s, k + 1, ul),
          PANE,
        );
        if (rib)
          glow.quad(
            arch(s, k, ul),
            arch(s + 0.35, k, ul),
            arch(s + 0.35, k + 1, ul),
            arch(s, k + 1, ul),
            RIB_GLOW,
          );
      }
    }
    if (depthA > 0 || depthB > 0) {
      const W = 140;
      const S = (ss: number, u: number): V3 => L(ss, u, waterBelow(ss, u) + 0.03);
      const solidA = [...SURFACE, 0.55];
      const clear = [...SURFACE, 0];
      for (const side of [1, -1]) {
        const inner = side * (ul + 6);
        const innerB = side * (ulb + 6);
        surface.tri(S(s, inner), S(sb, innerB), S(sb, side * W), solidA, solidA, clear);
        surface.tri(S(s, inner), S(sb, side * W), S(s, side * W), solidA, clear, clear);
      }
      surface.tri(S(s, -ul - 6), S(sb, -ulb - 6), S(sb, ulb + 6), solidA, solidA, solidA);
      surface.tri(S(s, -ul - 6), S(sb, ulb + 6), S(s, ul + 6), solidA, solidA, solidA);
    }
    // Its shadow on the water, cast away from the low sun (none where it runs under the water).
    if (place && depthA < 0 && depthB < 0) {
      const W = (ss: number, u: number): V3 => {
        const down = waterBelow(ss, u);
        const p = L(ss, u, down + 0.04);
        const k = shadowShift(-down, place.sunAz);
        return [p[0] + k.x, p[1], p[2] - k.y];
      };
      shade.quad(W(s, -ul), W(sb, -ulb), W(sb, ulb), W(s, ul), [0, 0, 0]);
    }
    glass.quad(
      L(s, -ul, -FIJI_DECK.THICK),
      L(sb, -ulb, -FIJI_DECK.THICK),
      L(sb, ulb, -FIJI_DECK.THICK),
      L(s, ul, -FIJI_DECK.THICK),
      PANE,
    );
  }
  if (!solid.empty) g.add(new THREE.Mesh(solid.geometry(), mats.solid));
  if (!surface.empty) {
    const m = new THREE.Mesh(surface.geometry(), mats.lagoon);
    m.renderOrder = 5;
    g.add(m);
  }
  if (!shade.empty) {
    const m = new THREE.Mesh(shade.geometry(), mats.shade);
    m.renderOrder = 2;
    g.add(m);
  }
  if (!glass.empty) {
    const m = new THREE.Mesh(glass.geometry(), mats.glass);
    m.renderOrder = 4;
    g.add(m);
  }
  if (!glow.empty) g.add(new THREE.Mesh(glow.geometry(), mats.glow));
  return g;
}

const JUNGLE = lin(0.16, 0.36, 0.17);
const JUNGLE_DARK = lin(0.08, 0.22, 0.11);
const EARTH = lin(0.36, 0.27, 0.18);
const CANOPY = [lin(0.14, 0.4, 0.16), lin(0.22, 0.48, 0.14), lin(0.1, 0.3, 0.13)];

/** How far out the island's ground is drawn either side (m from the rail), row to row (m). */
export const LAND = { OUTS: [0, 3, 8, 16, 28, 44, 64, 90, 125, 170, 230], ROW: 6 };

/** The colour of the island's ground at h m over the sea: wet sand at the water, white sand, then
 * the jungle's greens with patches of earth. */
export function landColour(h: number, n: number): V3 {
  if (h < 0.3) return WET;
  if (h < 2.5) return SAND;
  if (n > 0.82) return EARTH;
  return JUNGLE.map((c, i) => c + (JUNGLE_DARK[i] - c) * n) as V3;
}

/** One chunk of Fiji's jungle island (docs/specs/drive-fiji.md, step 4), from s0 to s1: the ground
 * from under the road's edges down to the beach and the sea, palms and broadleaf trees on it.
 * `edge(s, side)` is the road's edge's height over the sea, `fade(s)` how much island stands there
 * (0 outside it), `at` a game-plane point in the chunk's frame. */
export function fijiLand(
  track: Track,
  s0: number,
  s1: number,
  sea: number,
  edge: (s: number, side: 1 | -1) => number,
  fade: (s: number) => number,
  ground: (edge: number, out: number, fade: number) => number,
  at: (x: number, y: number, z: number) => V3,
  mats: FijiMaterials,
): THREE.Group | null {
  const g = new THREE.Group();
  const solid = new Mesh();
  const { OUTS, ROW } = LAND;
  const noise = (s: number, u: number) =>
    0.5 + 0.3 * Math.sin(s / 23 + u / 17) + 0.2 * Math.sin(s / 7.3 - u / 5.1);
  let any = false;
  for (let s = s0; s < s1 - 0.01; s += ROW) {
    const sb = s + ROW;
    const fa = fade(s);
    const fb = fade(sb);
    if (fa <= 0 && fb <= 0) continue;
    any = true;
    // Under the glass road the island's ground runs on, just below its lower edge.
    {
      const U = (ss: number, side: 1 | -1, f: number): V3 => {
        const u = side * (track.def.half(Math.max(0, ss)) + FIJI_DECK.OUT);
        const p = pointAt(track, ss, u);
        const low = Math.min(edge(ss, 1), edge(ss, -1));
        return at(p.x, p.y, sea + ground(low, 0, f) - 1.2);
      };
      const c = landColour(ground(Math.min(edge(s, 1), edge(s, -1)), 0, fa), noise(s, 0));
      solid.quad(U(s, -1, fa), U(sb, -1, fb), U(sb, 1, fb), U(s, 1, fa), c);
    }
    for (const side of [1, -1] as const) {
      const P = (ss: number, k: number, f: number): V3 => {
        const out = OUTS[k];
        const u = side * (track.def.half(Math.max(0, ss)) + FIJI_DECK.OUT + out);
        const p = pointAt(track, ss, u);
        const h = ground(edge(ss, side), out, f) + (k > 2 ? (noise(ss, u) - 0.5) * 1.5 : 0);
        return at(p.x, p.y, sea + h);
      };
      const C = (ss: number, k: number, f: number): V3 => {
        const out = OUTS[k];
        return landColour(ground(edge(ss, side), out, f), noise(ss, side * out));
      };
      for (let k = 0; k < OUTS.length - 1; k++)
        solid.quad(P(s, k, fa), P(sb, k, fb), P(sb, k + 1, fb), P(s, k + 1, fa), C(s, k + 1, fa));
      // The jungle: a palm or a broadleaf tree in each of a few bands, where it's above the sand.
      for (let band = 0; band < 3; band++) {
        const h = (c: number) =>
          isleHash(Math.round(s / ROW) * 7 + band * 3 + (side > 0 ? 1 : 2), c);
        if (h(0) > 0.55) continue;
        const out = 8 + band * 26 + h(1) * 20;
        const ground0 = ground(edge(s, side), out, fa);
        if (ground0 < 3) continue;
        const u = side * (track.def.half(Math.max(0, s)) + FIJI_DECK.OUT + out);
        const p = pointAt(track, s + h(2) * ROW, u);
        const bz = sea + ground0 - 0.4;
        if (h(3) < 0.45) palmInto(solid, at, p.x, p.y, bz, h(4) * Math.PI * 2, h);
        else treeInto(solid, at, p.x, p.y, bz, h);
      }
    }
  }
  if (!any) return null;
  g.add(new THREE.Mesh(solid.geometry(), mats.solid));
  return g;
}

/** A broadleaf jungle tree: a short trunk and a crown of three low-poly blobs. */
function treeInto(
  solid: Mesh,
  at: (x: number, y: number, z: number) => V3,
  bx: number,
  by: number,
  bz: number,
  h: (c: number) => number,
) {
  const H = 6 + 6 * h(5);
  const w = 0.5;
  const corners = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ];
  for (let c = 0; c < 4; c++) {
    const [ax, ay] = corners[c];
    const [cx2, cy2] = corners[(c + 1) % 4];
    solid.quad(
      at(bx + ax * w, by + ay * w, bz),
      at(bx + cx2 * w, by + cy2 * w, bz),
      at(bx + cx2 * w * 0.7, by + cy2 * w * 0.7, bz + H),
      at(bx + ax * w * 0.7, by + ay * w * 0.7, bz + H),
      TRUNK,
    );
  }
  for (let b = 0; b < 3; b++) {
    const r = 2.6 + 2 * h(6 + b);
    const a = (b / 3) * Math.PI * 2 + h(9);
    const ox = b === 0 ? 0 : Math.cos(a) * r * 0.7;
    const oy = b === 0 ? 0 : Math.sin(a) * r * 0.7;
    const cz = bz + H + (b === 0 ? r * 0.5 : 0);
    const col = CANOPY[(b + Math.floor(h(10) * 3)) % 3];
    // An octahedron: six points, eight faces.
    const top = at(bx + ox, by + oy, cz + r * 0.8);
    const bot = at(bx + ox, by + oy, cz - r * 0.6);
    const ring: V3[] = [0, 1, 2, 3].map((q) => {
      const qa = (q / 4) * Math.PI * 2 + h(11);
      return at(bx + ox + Math.cos(qa) * r, by + oy + Math.sin(qa) * r, cz);
    });
    for (let q = 0; q < 4; q++) {
      const a0 = ring[q];
      const a1 = ring[(q + 1) % 4];
      solid.quad(top, a0, a1, top, col);
      solid.quad(bot, a1, a0, bot, col);
    }
  }
}
