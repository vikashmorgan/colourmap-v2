/**
 * Drive: Fiji's road over the sea (docs/specs/drive-fiji.md, step 1). The track view draws the
 * deck's top; this draws what makes it read as a glass road in the air: its glass rails with a
 * lit top rail, the deck's thick edge, and the slender pillars down to the water wherever it runs
 * high enough to need them. Coordinates come from the chunk's own `L(s, u, h)` (three's axes,
 * relative to the chunk), so this knows nothing of the world beyond the track.
 */

import * as THREE from 'three';
import type { TrackDef } from '@/lib/art/track';

type V3 = [number, number, number];

/** The deck's thickness (m), the rails' height and how far out they stand (m), how often the
 * pillars stand (m), and the least clearance over the water that needs them (m). */
export const FIJI_DECK = { THICK: 1.1, RAIL: 1.1, OUT: 0.9, PILLAR_EVERY: 36, PILLAR_MIN: 3 };

/** Where the rails stand across the road at s (u, m, positive left; the right one negative). */
export function railU(def: TrackDef, s: number): number {
  return def.half(Math.max(0, s)) + FIJI_DECK.OUT;
}

/** Whether a pillar stands at s: every PILLAR_EVERY m, where the deck is clear enough over the
 * water, never in a jump's gap. */
export function pillarAt(def: TrackDef, s: number, clearance: number): boolean {
  if (clearance < FIJI_DECK.PILLAR_MIN) return false;
  if (def.gap?.(Math.max(0, s))) return false;
  const k = s / FIJI_DECK.PILLAR_EVERY;
  return Math.abs(k - Math.round(k)) < 1e-6;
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

export interface FijiMaterials {
  /** The deck's edge and the pillars: pale stone, lit. */
  solid: THREE.Material;
  /** The glass panes of the rails. */
  glass: THREE.Material;
  /** The lit top rail. */
  glow: THREE.Material;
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
  for (const m of [solid, glass, glow]) m.userData.shared = true;
  return { solid, glass, glow };
}

const lin = (r: number, g: number, b: number): V3 => [r ** 2.2, g ** 2.2, b ** 2.2];
const EDGE = lin(0.86, 0.82, 0.76);
const UNDER = lin(0.3, 0.34, 0.38);
const PANE = lin(0.6, 0.9, 0.95);
const RAIL: V3 = [1.6, 1.25, 0.85];

/**
 * One chunk's rails, deck edge and pillars, from s0 to s1 in steps of `row` m. `L` places a point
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
): THREE.Group {
  const g = new THREE.Group();
  const solid = new Mesh();
  const glass = new Mesh();
  const glow = new Mesh();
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
    // The deck's underside, so it reads from beside and below.
    const ul = railU(def, s);
    const ulb = railU(def, sb);
    solid.quad(
      L(s, -ul, -FIJI_DECK.THICK),
      L(sb, -ulb, -FIJI_DECK.THICK),
      L(sb, ulb, -FIJI_DECK.THICK),
      L(s, ul, -FIJI_DECK.THICK),
      UNDER,
    );
  }
  // The pillars: a slender square column at the middle, from under the deck to the water.
  const first = Math.ceil(s0 / FIJI_DECK.PILLAR_EVERY) * FIJI_DECK.PILLAR_EVERY;
  for (let s = first; s < s1; s += FIJI_DECK.PILLAR_EVERY) {
    const down = -waterBelow(s, 0);
    if (!pillarAt(def, s, down)) continue;
    const w = 1.1;
    const top = -FIJI_DECK.THICK;
    const bottom = -down - 0.5;
    const c = (ds: number, du: number, h: number) => L(s + ds, du, h);
    for (const [a, b] of [
      [
        [-w, -w],
        [w, -w],
      ],
      [
        [w, -w],
        [w, w],
      ],
      [
        [w, w],
        [-w, w],
      ],
      [
        [-w, w],
        [-w, -w],
      ],
    ] as const)
      solid.quad(
        c(a[0], a[1], top),
        c(b[0], b[1], top),
        c(b[0], b[1], bottom),
        c(a[0], a[1], bottom),
        UNDER,
      );
  }
  if (!solid.empty) g.add(new THREE.Mesh(solid.geometry(), mats.solid));
  if (!glass.empty) {
    const m = new THREE.Mesh(glass.geometry(), mats.glass);
    m.renderOrder = 4;
    g.add(m);
  }
  if (!glow.empty) g.add(new THREE.Mesh(glow.geometry(), mats.glow));
  return g;
}
