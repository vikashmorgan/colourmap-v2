/**
 * The copper outposts in the asteroid field (docs/specs/drive-space.md, "Round 21: copper domes and
 * mining stations"): a town of domes on a flat-topped rock, a drill over a glowing bore, a ring
 * round a great copper building (metal-core.ts), and a rock split open on its ore. A few simple shapes, worn sand copper,
 * and thin warm light. Where they stand and what is solid is lib/art/space-outposts.ts.
 */

import * as THREE from 'three';
import type { Vec3 } from '@/lib/art/space';
import {
  DRILL,
  OUTPOSTS,
  type OutpostChoice,
  type OutpostKind,
  type OutpostPlan,
  outpostAxes,
  RING,
  RING_SIDE,
  SPLIT,
  TOWN,
} from '@/lib/art/space-outposts';
import { cowl } from './carrier-hulls';
import {
  copperSkin,
  Forge,
  halos,
  PULSE,
  type RockLook,
  rockBody,
  rockFace,
  rockSkin,
} from './copper';
import { type CrystalField, crystalField, sprout } from './crystal-land';
import {
  antennaMast,
  bandDome,
  cup,
  domeCluster,
  domeTower,
  eyeDome,
  pipeRun,
  porthole,
  portholeDome,
  stackDome,
  walkway,
  whips,
} from './flat-domes';
import { bodyOut, facing, metalCore } from './metal-core';
import { SUN_DIR } from './props';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const HALF = Math.PI / 2;

/* ── The domes ─────────────────────────────────────────────── */

/** The low drum a dome stands on: a plinth, pilasters, small windows, a thin line of light. */
function drum(f: Forge, r: number, h: number) {
  f.shaft([r * 1.17, r * 1.14, h * 0.3], [0, 0, 0], 'iron', { seg: 48 });
  f.shaft([r * 1.05, r * 1.03, h * 0.8], [0, h * 0.2, 0], 'burnt', { seg: 48, plate: r * 0.16 });
  f.round(16, (i) => {
    f.box([r * 0.07, h * 0.72, r * 0.1], [r * 1.06, h * 0.28, 0], 'copper');
    if (i % 2 === 0)
      f.at(0, 0, 0, TAU / 32, () =>
        f.box([0.6, h * 0.22, r * 0.13], [r * 1.045, h * 0.5, 0], 'window'),
      );
  });
  f.hoop(r * 1.075, r * 0.022, h, 'sand');
  f.hoop(r * 1.085, Math.max(0.22, r * 0.007), h - r * 0.035, 'neon');
}

/** The shell dome: ribbed copper plates, two collars, and a lit lantern on top. */
export function shellDome(f: Forge, r: number) {
  const h = r * 0.24;
  const sq = 0.86;
  drum(f, r, h);
  f.turned(Forge.curve(r, sq, 0, HALF * 0.86), [0, h, 0], 'copper', { seg: 48, plate: r * 0.26 });
  f.round(12, () => f.rib(r * 1.004, r * 0.02, sq, h, 0, 'sand', HALF * 0.86));
  for (const a of [0.52, 0.98])
    f.hoop(Math.cos(a) * r * 1.01, r * 0.016, h + Math.sin(a) * r * sq, 'burnt');
  // The lantern: a lit gap under a little cap.
  const top = h + Math.sin(HALF * 0.86) * r * sq;
  f.shaft([r * 0.25, r * 0.23, r * 0.05], [0, top - r * 0.02, 0], 'iron');
  f.shaft([r * 0.15, r * 0.15, r * 0.1], [0, top + r * 0.02, 0], 'window');
  f.round(6, () => f.box([r * 0.03, r * 0.1, r * 0.03], [r * 0.17, top + r * 0.02, 0], 'iron'));
  f.turned(Forge.curve(r * 0.21, 0.6, 0, HALF, 6), [0, top + r * 0.12, 0], 'sand');
  f.lamp(0, top + r * 0.08, 0, r * 0.9, 1.1, r * 0.55);
  f.round(4, () => f.lamp(r * 1.2, h * 0.7, 0, r * 0.8, 0.7, 0), TAU / 32);
}

/** The split dome: a copper shell with one great slice left open on amber glass. */
export function splitDome(f: Forge, r: number, open = 1.25) {
  const h = r * 0.2;
  drum(f, r, h);
  // The slice opens toward +x.
  const from = HALF + open / 2;
  f.turned(Forge.curve(r, 1, 0, HALF, 20), [0, h, 0], 'copper', {
    seg: 56,
    plate: r * 0.24,
    from,
    arc: TAU - open,
  });
  f.turned(Forge.curve(r * 0.93, 1, 0, HALF, 18), [0, h, 0], 'amber', { seg: 48 });
  // Dark glazing bars over the glass.
  for (let i = 1; i < 5; i++) f.rib(r * 0.935, r * 0.008, 1, h, -open / 2 + (open * i) / 5, 'iron');
  for (const a of [0.28, 0.58, 0.9, 1.2])
    f.hoop(
      Math.cos(a) * r * 0.935,
      r * 0.008,
      h + Math.sin(a) * r * 0.935,
      'iron',
      -open / 2,
      open,
      20,
    );
  // The slice's two edges: a thick sand frame, a thin line of light inside it.
  for (const s of [-1, 1]) {
    f.rib(r * 1.01, r * 0.034, 1, h, (s * open) / 2, 'sand');
    f.rib(r * 0.968, r * 0.009, 1, h, s * (open / 2 - 0.035), 'neon');
  }
  // Ribs round the closed back, and one collar.
  const n = 9;
  for (let i = 1; i < n; i++)
    f.rib(r * 1.003, r * 0.015, 1, h, open / 2 + ((TAU - open) * i) / n, 'burnt');
  f.hoop(Math.cos(0.7) * r * 1.008, r * 0.014, h + Math.sin(0.7) * r, 'sand', open / 2, TAU - open);
  f.shaft([r * 0.13, r * 0.1, r * 0.07], [0, h + r * 0.98, 0], 'iron');
  f.shaft([r * 0.012, r * 0.006, r * 0.4], [0, h + r * 1.04, 0], 'iron', { seg: 6 });
  f.lamp(0, h + r * 1.45, 0, 6, 0.4, r * 0.12, 2.8);
  f.lamp(r * 1.35, h + r * 0.35, 0, r * 2.1, 2.4, 0);
  f.lamp(r * 0.95, h + r * 0.35, 0, r * 0.5, 0.2, r * 1.5);
}

/** The lantern dome: stacked copper tiers with warm light leaking out between them. */
export function tierDome(f: Forge, r: number) {
  const h = r * 0.14;
  const sq = 0.92;
  f.shaft([r * 1.14, r * 1.1, h], [0, 0, 0], 'iron', { seg: 48 });
  f.turned(Forge.curve(r * 0.9, sq, 0, HALF * 0.94), [0, h, 0], 'deep', { seg: 40 });
  const n = 5;
  const top = HALF * 0.93;
  for (let i = 0; i < n; i++) {
    const a0 = (top * i) / n + 0.045;
    const a1 = (top * (i + 1)) / n - 0.03;
    const out = r * (1.05 - i * 0.008);
    const at = (a: number, k: number): [number, number] => [Math.cos(a) * k, Math.sin(a) * k * sq];
    const lip = at(a0, out);
    const brow = at(a0 + 0.05, out);
    // Lip, face, and the ledge back in at the top.
    f.turned(
      [
        at(a0, r * 0.86),
        lip,
        lip,
        brow,
        brow,
        ...Forge.curve(r * 0.985, sq, a0 + 0.07, a1, 5),
        at(a1, r * 0.985),
        at(a1, r * 0.86),
      ],
      [0, h, 0],
      i % 2 ? 'sand' : 'copper',
      { seg: 48, plate: r * 0.2 },
    );
    f.round(10, () => f.lamp(at(a0, r * 1.02)[0], h + at(a0, r)[1], 0, r * 0.28, 0.55, 0));
  }
  f.turned(Forge.curve(r * 0.13, 0.8, 0, HALF, 6), [0, h + r * 0.92, 0], 'iron');
  f.lamp(0, h + r * 0.3, 0, r * 1.7, 0.9, 0);
  f.lamp(0, h + r * 0.45, 0, 1, 0, r * 2.6);
}

/* ── The buildings ─────────────────────────────────────────── */

/** A tall round tower: fins up its sides, thin light between them, a crown with a lit gap. */
export function finTower(f: Forge, r: number, h: number) {
  f.shaft([r * 1.5, r * 1.3, h * 0.07], [0, 0, 0], 'iron');
  f.shaft([r, r * 0.72, h], [0, 0, 0], 'burnt', { seg: 32, plate: r * 0.6 });
  f.round(8, (i) => {
    f.bar(V(r * 1.08, 0, 0), V(r * 0.8, h * 0.93, 0), r * 0.11, 'copper');
    if (i % 2 === 0)
      f.at(0, 0, 0, TAU / 16, () => {
        f.bar(V(r * 0.96, h * 0.2, 0), V(r * 0.78, h * 0.84, 0), r * 0.035, 'neon');
        f.lamp(r * 1.2, h * 0.5, 0, r * 2, 0.5, 0);
      });
  });
  f.shaft([r * 0.82, r * 0.82, h * 0.035], [0, h, 0], 'window');
  f.shaft([r * 1.02, r * 0.94, h * 0.06], [0, h * 1.03, 0], 'sand');
  f.turned(Forge.curve(r * 0.86, 0.5, 0, HALF, 8), [0, h * 1.09, 0], 'copper', { plate: r * 0.4 });
  f.shaft([r * 0.05, r * 0.02, h * 0.28], [0, h * 1.1, 0], 'iron', { seg: 6 });
  f.lamp(0, h * 1.015, 0, r * 2.6, 0.9, r * 3);
  f.lamp(0, h * 1.38, 0, 5, 0.4, r * 0.7, 2.4);
}

/** A long vaulted hall, its lit mouth toward +x. */
export function vaultHall(f: Forge, l: number, r: number) {
  const g = new THREE.CylinderGeometry(r, r, l, 24, 4, true, 0, Math.PI);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * Math.round(l / 8));
  // Half a drum lying along x, its open side down.
  g.rotateZ(HALF);
  g.translate(0, r * 0.25, 0);
  f.add(g, 'copper');
  f.box([l, r * 0.27, r * 2.12], [0, 0, 0], 'iron');
  const arch = (x: number, rr: number, t: number, paint: 'sand' | 'neon' | 'burnt') => {
    const a = new THREE.TorusGeometry(rr, t, 5, 24, Math.PI);
    a.rotateY(HALF);
    a.translate(x, r * 0.25, 0);
    f.add(a, paint);
  };
  for (let x = -l / 2; x <= l / 2 + 0.1; x += l / 5) arch(x, r * 1.01, r * 0.05, 'sand');
  arch(l / 2 + r * 0.05, r * 0.9, r * 0.018, 'neon');
  for (const [x, s] of [
    [l / 2 - r * 0.08, 1],
    [-l / 2, -1],
  ]) {
    const wall = new THREE.CircleGeometry(r * 0.98, 24, 0, Math.PI);
    wall.rotateY(s * HALF);
    wall.translate(x, r * 0.25, 0);
    f.add(wall, 'burnt');
  }
  f.box([0.5, r * 0.62, r * 0.8], [l / 2 - r * 0.05, r * 0.27, 0], 'window');
  for (const z of [-0.2, 0, 0.2])
    f.box([0.7, r * 0.62, r * 0.03], [l / 2 - r * 0.02, r * 0.27, z * r], 'iron');
  f.lamp(l / 2 + r * 0.7, r * 0.5, 0, r * 2.6, 2, r * 1.3);
}

/** Round tanks under one pipe, a thin ring of light on the tallest. */
export function silos(f: Forge, r: number, n = 3) {
  for (let i = 0; i < n; i++) {
    const h = r * (2.7 - 0.45 * i);
    const x = (i - (n - 1) / 2) * r * 2.3;
    f.shaft([r * 1.1, r * 1.1, r * 0.2], [x, 0, 0], 'iron');
    f.shaft([r, r, h], [x, r * 0.1, 0], i % 2 ? 'sand' : 'copper', { plate: r * 0.8 });
    f.turned(Forge.curve(r, 0.55, 0, HALF, 8), [x, h + r * 0.1, 0], 'burnt', { plate: r * 0.6 });
    f.at(x, 0, 0, 0, () => {
      f.hoop(r * 1.03, r * 0.05, h * 0.42, 'iron', 0, TAU, 28);
      f.hoop(r * 1.03, i ? r * 0.05 : r * 0.03, h * 0.94, i ? 'iron' : 'neon', 0, TAU, 28);
    });
    if (i)
      f.bar(
        V(x - r * 2.3, r * (2.7 - 0.45 * (i - 1)) + r * 0.5, 0),
        V(x, h + r * 0.5, 0),
        r * 0.13,
        'sand',
        8,
      );
    else f.lamp(x, h, 0, r * 2.4, 0.6, 0);
  }
}

/** A sloped block, stepped once, with one thin line of light round its shoulder. */
export function mesaBlock(f: Forge, w: number, h: number, d: number) {
  f.box([w, h * 0.62, d], [0, 0, 0], 'burnt', { taper: 0.88, plate: 5 });
  f.box([w * 0.885, h * 0.05, d * 0.885], [0, h * 0.62, 0], 'neon');
  f.box([w * 0.92, h * 0.07, d * 0.92], [0, h * 0.66, 0], 'sand');
  f.box([w * 0.62, h * 0.32, d * 0.62], [w * 0.08, h * 0.7, 0], 'copper', {
    taper: 0.9,
    plate: 5,
  });
  f.box([w * 0.2, h * 0.12, d * 0.2], [w * 0.1, h, d * 0.1], 'iron');
  for (const s of [-1, 1]) {
    f.box([w * 0.42, h * 0.07, 0.5], [0, h * 0.3, s * d * 0.485], 'window');
    f.lamp(0, h * 0.4, s * d * 0.75, w * 0.8, 0.7, 0);
  }
}

/** A landing pad on a short leg: a dark disc, a thin ring of light, small lamps round it. */
export function landingPad(f: Forge, r: number, h: number) {
  f.shaft([r * 0.3, r * 0.5, h], [0, 0, 0], 'burnt');
  f.shaft([r * 0.8, r, r * 0.12], [0, h, 0], 'iron', { seg: 40, plate: r * 0.3 });
  f.hoop(r, r * 0.03, h + r * 0.13, 'sand');
  f.hoop(r * 0.68, r * 0.014, h + r * 0.13, 'neon');
  f.box([r * 0.7, 0.3, r * 0.05], [0, h + r * 0.12, 0], 'neon');
  f.round(8, () => f.lamp(r * 0.98, h + r * 0.17, 0, r * 0.5, 0.5, r * 0.24));
  f.lamp(0, h + r * 0.3, 0, r, 0.6, 0);
}

/** A listening dish on a mast, tipped back. */
export function dishMast(f: Forge, r: number, h: number) {
  f.shaft([r * 0.4, r * 0.3, h * 0.16], [0, 0, 0], 'iron');
  f.truss(V(0, 0, 0), V(0, h, 0), r * 0.28, r * 0.035, 'burnt');
  const tip = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.9);
  f.at(0, h, 0, tip, () => {
    f.turned(
      [
        [r * 0.08, 0],
        [r * 0.5, r * 0.09],
        [r * 0.8, r * 0.24],
        [r, r * 0.42],
        [r, r * 0.42],
        [r * 0.97, r * 0.44],
        [r * 0.78, r * 0.27],
        [r * 0.48, r * 0.12],
        [0.01, r * 0.04],
      ],
      [0, 0, 0],
      'sand',
      { seg: 40, plate: r * 0.3 },
    );
    f.round(3, () => f.bar(V(r * 0.85, r * 0.34, 0), V(0, r * 0.85, 0), r * 0.025, 'iron'));
    f.shaft([r * 0.07, r * 0.05, r * 0.12], [0, r * 0.8, 0], 'neon', { seg: 8 });
    f.lamp(0, r * 0.75, 0, r * 1.1, 0.8, r * 0.7);
  });
}

/** A ribbed tube on the ground between two places. */
function tube(f: Forge, a: [number, number], b: [number, number], r: number) {
  const p = V(a[0], r * 0.5, a[1]);
  const q = V(b[0], r * 0.5, b[1]);
  f.bar(p, q, r * 1.43, 'burnt', 14);
  const n = Math.max(2, Math.round(p.distanceTo(q) / (r * 2.2)));
  const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize());
  for (let i = 1; i < n; i++) {
    const c = p.clone().lerp(q, i / n);
    f.at(c.x, c.y, c.z, turn, () => f.hoop(r * 1.05, r * 0.1, 0, 'sand', 0, TAU, 16));
  }
}

/** A mine mouth in the rock's side, facing +x: a thick copper ring round a deep warm glow. */
function mineMouth(f: Forge, r: number) {
  f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF), () => {
    f.turned(
      [
        [r * 1.35, -r * 1.6],
        [r * 1.35, r * 0.1],
        [r * 1.35, r * 0.1],
        [r * 1.2, r * 0.32],
        [r * 1.2, r * 0.32],
        [r * 0.98, r * 0.32],
        [r * 0.98, r * 0.32],
        [r * 0.86, 0],
      ],
      [0, 0, 0],
      'copper',
      { seg: 32, plate: 5 },
    );
    f.shaft([r * 0.9, r * 0.9, 0.6], [0, 0, 0], 'deep', { seg: 32 });
    f.hoop(r * 1.08, r * 0.028, r * 0.33, 'neon', 0, TAU, 40);
    for (const x of [-0.42, 0, 0.42])
      f.box([r * 0.07, r * 0.1, r * 1.74 * Math.sqrt(1 - x * x)], [x * r, 0.5, 0], 'iron');
  });
  f.lamp(r * 1.1, 0, 0, r * 4.5, 2, r * 2.6);
}

/* ── The four stations ─────────────────────────────────────── */

interface Body {
  look: RockLook;
  at: THREE.Vector3;
}

interface Station {
  still: Forge;
  bodies: Body[];
  /** Pieces that turn about the station's own up, and how fast (radians a second). */
  turning?: { forge: Forge; speed: number };
}

function town(): Station {
  const f = new Forge();
  // Every slice, mouth and pad looks out to where you come from (-z, and a little to +x).
  f.at(0, 0, 0, 1.05, () => f.gilded(() => splitDome(f, TOWN.main)));
  f.at(-96, 0, 52, 0.4, () => tierDome(f, 36));
  f.at(84, 0, 84, 0, () => shellDome(f, 30));
  f.at(104, 0, -62, 0.3, () => finTower(f, 12, 92));
  f.at(128, 0, -28, 0.3, () => finTower(f, 8, 52));
  f.at(-60, 0, -108, 1.35, () => vaultHall(f, 58, 17));
  f.at(-128, 0, -28, 0.5, () => silos(f, 9));
  f.at(38, 0, -128, 0.25, () => mesaBlock(f, 40, 24, 28));
  f.at(96, 0, -112, -0.2, () => shellDome(f, 13));
  f.at(-128, 0, -82, 0, () => shellDome(f, 12));
  f.at(-8, 0, 128, 0.2, () => mesaBlock(f, 44, 30, 32));
  f.at(-62, 0, 126, 0, () => shellDome(f, 15));
  f.at(140, 0, 36, -0.6, () => mesaBlock(f, 26, 18, 34));
  f.at(-156, 0, 20, 2.4, () => dishMast(f, 19, 40));
  f.at(-8, -8, -186, 0, () => landingPad(f, 30, 12));
  tube(f, [-60, 32], [-40, 22], 6);
  tube(f, [30, 55], [62, 68], 6);
  tube(f, [56, -34], [92, -54], 5);
  tube(f, [-18, -66], [-44, -84], 5);
  // The mine under the town: lit mouths set in the rock's own face.
  const look: RockLook = {
    r: 212,
    seed: 7,
    shape: [1, 0.86, 1],
    cuts: [{ n: V(0, 1, 0), h: 92 }],
  };
  for (const [a, y, w] of [
    [1.2, -44, 15],
    [1.95, -40, 10],
    [0.5, -52, 9],
    [2.75, -46, 11],
  ]) {
    // The face at that height, found by walking out along the level.
    let r = 120;
    const d = V(0, 0, 0);
    while (r < 260) {
      d.set(Math.cos(a) * r, y + 92, -Math.sin(a) * r);
      const l = d.length();
      if (rockFace(look, d.normalize()).r < l) break;
      r += 2;
    }
    f.at(Math.cos(a) * (r - 1), y, -Math.sin(a) * (r - 1), a, () => mineMouth(f, w));
  }
  return { still: f, bodies: [{ look, at: V(0, -92, 0) }] };
}

function drill(): Station {
  const f = new Forge();
  const { tower: H, bore } = DRILL;
  // The bore: a stepped copper throat round a bright pit.
  f.shaft([bore * 1.75, bore * 1.6, 5], [0, -1, 0], 'iron', { seg: 48 });
  f.turned(
    [
      [bore * 1.5, 4],
      [bore * 1.4, 11],
      [bore * 1.4, 11],
      [bore * 1.05, 11],
      [bore * 1.05, 11],
      [bore, 3],
    ],
    [0, 0, 0],
    'copper',
    { seg: 48 },
  );
  f.shaft([bore, bore, 1], [0, 5, 0], 'window', { seg: 40 });
  f.hoop(bore * 1.22, 0.5, 11.4, 'neon');
  f.lamp(0, 16, 0, 120, 3.4, bore * 4.6);
  // Four legs leaning in, braced, with two rings and a cap.
  const leg = (y: number, k: number) => {
    const r = 46 - (46 - 13) * (y / H) ** 0.8;
    const a = TAU / 8 + (k * TAU) / 4;
    return V(Math.cos(a) * r, y, Math.sin(a) * r);
  };
  const levels = [0, 30, 58, 84, 108, 130, H];
  for (let k = 0; k < 4; k++) {
    f.box([12, 8, 12], [leg(0, k).x, -2, leg(0, k).z], 'iron', { taper: 0.7 });
    for (let i = 1; i < levels.length; i++) {
      const [y0, y1] = [levels[i - 1], levels[i]];
      f.bar(leg(y0, k), leg(y1, k), 3.4, 'copper');
      f.bar(leg(y1, k), leg(y1, k + 1), 1.7, 'sand');
      f.bar(leg(y0, k), leg(y1, k + 1), 1.1, 'burnt');
      f.bar(leg(y0, k + 1), leg(y1, k), 1.1, 'burnt');
    }
    f.bar(leg(6, k).multiplyScalar(0.97), leg(128, k).multiplyScalar(0.97), 0.5, 'neon');
  }
  for (const y of [58, 108]) {
    const r = Math.hypot(leg(y, 0).x, leg(y, 0).z);
    f.at(0, y, 0, 0, () => f.hoop(r * 1.12, 1.5, 0, 'sand'));
  }
  f.shaft([19, 17, 9], [0, H, 0], 'copper', { plate: 5 });
  f.shaft([15, 15, 3], [0, H + 9, 0], 'window');
  f.turned(Forge.curve(18, 0.6, 0, HALF, 8), [0, H + 12, 0], 'sand', { plate: 5 });
  f.shaft([0.8, 0.3, 26], [0, H + 20, 0], 'iron', { seg: 6 });
  f.lamp(0, H + 10, 0, 46, 1.2, 38);
  f.lamp(0, H + 47, 0, 5, 0.4, 9, 2.2);
  // The belt out to the loading arm, and what stands round the works.
  f.at(0, 0, 0, 0.9, () => {
    f.truss(V(38, 12, 0), V(138, 40, 0), 8, 0.9, 'burnt');
    f.bar(V(38, 12.5, 0), V(138, 40.5, 0), 1.4, 'deep');
    f.bar(V(98, -14, 0), V(98, 26, 0), 3, 'iron');
    f.turned(
      [
        [4, 0],
        [13, 14],
        [13, 14],
        [13, 24],
        [13, 24],
        [0.01, 26],
      ],
      [140, 22, 0],
      'copper',
      { plate: 5 },
    );
    f.at(140, 0, 0, 0, () => f.hoop(13.4, 0.35, 45, 'neon', 0, TAU, 28));
    f.lamp(140, 20, 0, 34, 1.4, 22);
  });
  f.at(-80, 0, 34, 1.6, () => shellDome(f, 25));
  f.at(-74, 0, -38, 1.1, () => mesaBlock(f, 30, 19, 24));
  f.at(-34, 0, -84, 0.3, () => silos(f, 7.5));
  f.at(16, 0, 88, 0, () => tierDome(f, 15));
  // The drill string, turning in the tower.
  const s = new Forge();
  s.shaft([4.2, 4.2, H - 8], [0, 6, 0], 'sand', { seg: 14, plate: 4 });
  for (const y of [40, 76, 112]) s.shaft([8, 8, 9], [0, y, 0], 'copper', { seg: 8, plate: 4 });
  s.round(3, () => s.bar(V(5, 34, 0), V(14, 9, 0), 2.6, 'copper'));
  return {
    still: f,
    bodies: [
      {
        look: { r: DRILL.r, seed: 23, shape: [1, 0.85, 0.98], cuts: [{ n: V(0, 1, 0), h: 72 }] },
        at: V(0, -72, 0),
      },
    ],
    turning: { forge: s, speed: 0.7 },
  };
}

function ring(): Station {
  const f = new Forge();
  const { r: R, w } = RING;
  // The ring: a dark core with copper blocks threaded on it, a line of light down its inner face.
  f.turned(
    [
      [R - w * 0.6, -w * 0.5],
      [R + w * 0.6, -w * 0.5],
      [R + w * 0.6, -w * 0.5],
      [R + w * 0.6, w * 0.5],
      [R + w * 0.6, w * 0.5],
      [R - w * 0.6, w * 0.5],
      [R - w * 0.6, w * 0.5],
      [R - w * 0.6, -w * 0.5],
    ],
    [0, 0, 0],
    'iron',
    { seg: 96 },
  );
  f.hoop(R - w * 0.64, 0.7, 0, 'neon', 0, TAU, 120);
  // Sixteen long curved hulls threaded on it, a flange at each end.
  const n = 16;
  const arc = (TAU / n) * 0.84;
  const [i0, o0, c, hh] = [R - w * 0.62, R + w * 0.95, w * 0.34, w * 0.8];
  const hull: [number, number][] = [
    [i0, -hh + c],
    [i0 + c, -hh],
    [i0 + c, -hh],
    [o0 - c, -hh],
    [o0 - c, -hh],
    [o0, -hh + c],
    [o0, -hh + c],
    [o0, hh - c],
    [o0, hh - c],
    [o0 - c, hh],
    [o0 - c, hh],
    [i0 + c, hh],
    [i0 + c, hh],
    [i0, hh - c],
  ];
  f.round(n, (i) => {
    // A lathe starts at +z, a quarter turn from +x.
    f.turned(hull, [0, 0, 0], i % 4 === 2 ? 'sand' : 'copper', {
      seg: 10,
      plate: 5,
      from: HALF - arc / 2,
      arc,
    });
    for (const e of [-1, 1])
      f.at(0, 0, 0, (e * arc) / 2, () =>
        f.box([w * 1.72, w * 1.76, 2.4], [R + w * 0.165, -w * 0.88, 0], 'burnt'),
      );
    f.box([0.6, w * 0.09, R * arc * 0.5], [o0, w * 0.1, 0], 'window');
    if (i % 4 === 0) {
      f.at(R + w * 0.16, hh, 0, 0, () => shellDome(f, w * 0.72));
    }
    f.lamp(R - w * 1.7, 0, 0, 44, 0.8, 0);
    f.lamp(R + w * 1.8, 0, 0, 34, 0.6, 0);
  });
  // Four arms reaching in, each let into the heart through a thick copper collar.
  f.round(
    4,
    () => {
      f.box([w * 1.9, w * 1.9, w * 2.8], [R + w * 0.16, -w * 0.95, 0], 'sand', { plate: 5 });
      f.truss(V(R - w, 0, 0), V(104, 0, 0), 11, 1.2, 'sand');
      f.bar(V(R - w, 0, 0), V(94, 0, 0), 4.4, 'copper', 10);
      f.at(96, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF), () => {
        f.shaft([15, 13.5, 6], [0, -1, 0], 'burnt', { seg: 28 });
        f.shaft([11, 9.5, 7], [0, 5, 0], 'copper', { seg: 28 });
        f.hoop(12.4, 0.35, 5.2, 'neon', 0, TAU, 28);
      });
      f.lamp(108, 0, 0, 34, 1.1, 0);
    },
    TAU / 8,
  );
  metalCore(f, RING_SIDE);
  // A quarter of flat domes on the side you come to, where the rock is cut level for them
  // (asked 2026-12-24: "an area of domes on one side of this").
  const { n: face, h: level } = RING_SIDE;
  const out = V(...face);
  f.at(
    out.x * level,
    out.y * level,
    out.z * level,
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out),
    () => {
      // The round deck they stand on, let into the heart's flat side.
      f.shaft([57, 57, 13], [0, -16, 0], 'burnt', { seg: 64 });
      f.shaft([54, 54, 2], [0, -3, 0], 'iron', { seg: 64 });
      f.shaft([56, 55, 1.2], [0, -1.2, 0], 'copper', { seg: 64, plate: 9 });
      f.round(28, (i) => {
        if (i % 7 < 5) f.box([0.5, 2.6, 6.5], [57, -11, 0], 'window');
      });
      for (const r of [22, 38]) f.hoop(r, 0.5, 0, 'burnt', 0, TAU, 28);
      f.hoop(55.4, 0.9, -0.2, 'sand', 0, TAU, 48);
      f.hoop(54.6, 0.28, -2, 'neon', 0, TAU, 48);
      f.at(-6, 0, 0, 0, () => domeTower(f, 19, 50));
      f.at(24, 0, -13, 0.4, () => bandDome(f, 14));
      f.at(21, 0, 18, 5.6, () => eyeDome(f, 14));
      f.at(-13, 0, -29, 0, () => bandDome(f, 13));
      f.at(-35, 0, -9, 0, () => portholeDome(f, 12, 10));
      f.at(-27, 0, 22, 0, () => bandDome(f, 14));
      f.at(-3, 0, 32, 0, () => portholeDome(f, 9, 8));
      f.at(41, 0, 3, 2, () => antennaMast(f, 17, 5));
      f.at(-43, 0, 9, 0, () => whips(f, 14));
      walkway(
        f,
        [
          [11, -7],
          [16, -9],
        ],
        2.4,
      );
      walkway(
        f,
        [
          [-22, 12],
          [-19, 9],
        ],
        2.4,
      );
      f.cable([-6, 48, 0], [41, 17, 3], 5, 0.2);
      f.cable([-6, 48, 0], [-43, 13, 9], 4, 0.2);
      pipeRun(
        f,
        [
          [26, 2, 30],
          [31, 2, 40],
          [34, -5, 49],
          [34, -24, 56],
        ],
        1.1,
      );
    },
  );
  // Two domes on the rock's poles.
  f.at(0, 74, 0, 0.6, () => f.gilded(() => splitDome(f, 25, 1.4)));
  f.at(0, -74, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI), () =>
    tierDome(f, 20),
  );
  // Works along its shoulders, so the roofs read as a town and not as bare ledges.
  for (const [a, y, inset, build] of [
    [0.3, 75, 14, () => mesaBlock(f, 18, 12, 15)],
    [1.2, 75, 11, () => mesaBlock(f, 12, 7, 20)],
    [2.45, 75, 14, () => finTower(f, 4.6, 28)],
    [3.4, 75, 14, () => mesaBlock(f, 17, 15, 13)],
    [4.4, 75, 13, () => mesaBlock(f, 15, 9, 22)],
    [5.4, 75, 13, () => mesaBlock(f, 13, 18, 12)],
  ] as [number, number, number, () => void][]) {
    const [x, z] = facing(a);
    const r = bodyOut(a, y, RING_SIDE) - inset;
    f.at(x * r, y, z * r, a, build);
  }
  // Domes growing out of its other flanks.
  for (const [a, y, build] of [
    [-HALF, 14, () => bandDome(f, 17)],
    [-HALF + 0.42, -14, () => bandDome(f, 11)],
    [0.1, 12, () => bandDome(f, 14)],
  ] as [number, number, () => void][]) {
    const [x, z] = facing(a);
    const r = bodyOut(a, y, RING_SIDE) + 2.5;
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(x, 0, z));
    f.at(x * r, y, z * r, q, build);
  }
  return { still: f, bodies: [] };
}

function split(): Station {
  const f = new Forge();
  const { gap, core, out } = SPLIT;
  // The smelter: a copper ball held in the middle of the split.
  for (const s of [0, 1])
    f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), s * Math.PI), () => {
      f.turned(Forge.curve(core, 1, 0.1, HALF, 12), [0, 0, 0], 'copper', { seg: 40, plate: 6 });
      f.round(8, () => f.rib(core * 1.01, 0.5, 1, 0, 0, 'sand'));
      f.hoop(core * 1.04, 1.1, core * 0.1, 'sand');
      f.shaft([5, 3.6, 7], [0, core - 1.5, 0], 'iron');
    });
  f.turned(
    [
      [core * 0.97, -3],
      [core * 0.97, 3],
    ],
    [0, 0, 0],
    'window',
    { seg: 40 },
  );
  f.lamp(0, 0, 0, 1, 0, core * 5);
  f.round(6, () => f.lamp(core * 1.4, 0, 0, 80, 0.75, 0));
  // Bridges: one carries the smelter, two more cross high and low.
  const wall = gap + 14;
  for (const s of [-1, 1]) {
    f.truss(V(s * core, 0, 0), V(s * wall, 0, 0), 9, 1.1, 'burnt');
    f.bar(V(s * core, 5.6, 0), V(s * wall, 5.6, 0), 0.5, 'neon');
    f.box([14, 26, 26], [s * (gap + 6), -13, 0], 'iron', { plate: 5 });
  }
  for (const [y, z] of [
    [70, -58],
    [-58, -30],
  ]) {
    const wall = gap - 0.55 * z + 16;
    f.truss(V(-wall, y, z), V(wall, y, z), 10, 1.1, 'copper');
    for (const s of [-1, 1])
      f.bar(V(-wall, y + 5.7, z + s * 4.4), V(wall, y + 5.7, z + s * 4.4), 0.45, 'neon');
    f.lamp(0, y + 8, z, 40, 0.6, 0);
  }
  // Cutters hung on the open faces.
  for (const [s, y, z] of [
    [1, 34, -66],
    [-1, 40, -40],
    [1, -44, -34],
    [-1, -46, -74],
  ]) {
    const x = s * (gap - 0.55 * z);
    f.box([15, 13, 17], [x, y - 6, z], 'copper', { plate: 4 });
    f.box([19, 2, 21], [x, y - 9, z], 'iron');
    f.box([15.6, 3, 9], [x, y, z], 'window');
    f.lamp(x - s * 13, y, z, 42, 1.6, 20);
  }
  // On top: a dome on each half.
  f.at(-out - 32, 86, -2, 1, () => shellDome(f, 44));
  f.at(-out - 92, 86, -30, 0, () => finTower(f, 8, 66));
  f.at(-out - 4, 86, -66, 0.3, () => silos(f, 7));
  f.at(out + 36, 86, 8, 2.1, () => f.gilded(() => tierDome(f, 40)));
  f.at(out + 22, 86, -62, 1.3, () => vaultHall(f, 42, 13));
  f.at(out + 88, 86, -36, 0.7, () => dishMast(f, 17, 32));
  const half = (s: number, seed: number): Body => ({
    look: {
      r: SPLIT.r,
      seed,
      shape: [0.9, 0.86, 0.95],
      cuts: [
        // The split opens like a book toward where you come from, so both ore faces show.
        { n: V(-s, 0, -0.55).normalize(), h: (out - gap) / Math.hypot(1, 0.55), ore: true },
        { n: V(0, 1, 0), h: 100 },
      ],
    },
    at: V(s * out, -14, 0),
  });
  return { still: f, bodies: [half(-1, 3), half(1, 12)] };
}

/** The flat domes clustered on their own rock, round a tower that grows out of one of them. */
function flats(): Station {
  const f = new Forge();
  f.at(0, 0, 0, 1.2, () => domeTower(f, 50, 128));
  f.at(-92, 0, -20, 1.9, () => domeCluster(f, 32));
  f.at(66, 0, -56, 1.3, () => eyeDome(f, 40));
  f.at(80, 0, 36, 0.3, () => f.gilded(() => stackDome(f, 38)));
  f.at(-40, 0, 80, 0, () => stackDome(f, 34));
  f.at(12, 0, -78, 1.5, () => bandDome(f, 23));
  f.at(-22, 0, -94, 1.5, () => portholeDome(f, 17, 10));
  f.at(26, 0, 92, 0, () => bandDome(f, 26));
  f.at(-122, 0, 50, 0.8, () => antennaMast(f, 58, 16));
  f.at(120, 0, -22, 2.3, () => antennaMast(f, 44, 13));
  f.at(34, 0, -116, 1.9, () => antennaMast(f, 26, 9));
  f.at(-54, 0, -86, 0, () => whips(f, 40));
  f.at(56, 0, 88, 0, () => whips(f, 30));
  // Tubes you could walk through, dome to dome.
  walkway(
    f,
    [
      [-44, -16],
      [-54, -24],
      [-66, -20],
    ],
    6,
  );
  walkway(
    f,
    [
      [-26, -84],
      [-44, -70],
      [-62, -46],
    ],
    5,
  );
  walkway(
    f,
    [
      [100, -44],
      [116, -4],
      [106, 22],
    ],
    5,
  );
  walkway(
    f,
    [
      [-22, 44],
      [-28, 52],
    ],
    6,
  );
  // Pipes from the domes over the edge and down into the rock.
  pipeRun(
    f,
    [
      [54, 4, -90],
      [62, 5, -112],
      [66, 2, -136],
      [68, -18, -160],
      [66, -56, -164],
      [56, -86, -138],
    ],
    2.4,
  );
  pipeRun(
    f,
    [
      [-22, 4, -108],
      [-22, 5, -126],
      [-24, 0, -146],
      [-26, -20, -166],
      [-30, -58, -168],
      [-34, -86, -140],
    ],
    2.2,
  );
  // Cables from the tower to everything round it.
  for (const to of [
    [-122, 44, 50],
    [120, 34, -22],
    [-92, 22, -20],
    [66, 26, -56],
    [34, 20, -116],
    [-40, 27, 80],
  ] as [number, number, number][])
    f.cable([0, 124, 0], to, 9);
  return {
    still: f,
    bodies: [
      {
        look: { r: 184, seed: 31, shape: [1, 0.82, 0.98], cuts: [{ n: V(0, 1, 0), h: 82 }] },
        at: V(0, -82, 0),
      },
    ],
  };
}

/** A freighter with flat domes along its back: a long copper hull, prow toward +x. */
function ship(): Station {
  const f = new Forge();
  const flat = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF);
  // The hull, turned on a lathe and laid along x.
  f.at(0, 0, 0, flat, () => {
    f.turned(
      [
        [15, -128],
        [21, -112],
        [21, -112],
        [21, -70],
        [21, -70],
        [18, -68],
        [18, -62],
        [18, -62],
        [23, -60],
        [23, -60],
        [23, 40],
        [23, 40],
        [19, 42],
        [19, 48],
        [19, 48],
        [22, 50],
        [22, 50],
        [20, 84],
        [15, 108],
        [11, 116],
      ],
      [0, 0, 0],
      'copper',
      { seg: 40, plate: 7 },
    );
    for (const y of [-65, 45]) {
      f.hoop(19, 0.7, y, 'neon', 0, TAU, 48);
      f.at(0, y, 0, 0, () => f.round(8, () => f.lamp(26, 0, 0, 22, 0.8, 0)));
    }
    for (const y of [-112, -60, -26, 8, 40, 84]) f.hoop(y > 80 ? 20.4 : 22.6, 1.1, y, 'sand');
  });
  // The prow: one great round window.
  f.at(116, 0, 0, 0, () => {
    porthole(f, 10.5, true);
    f.lamp(16, 0, 0, 44, 1.6, 40);
  });
  // Round windows down both sides.
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++)
      f.at(-50 + i * 10.4, 5, s * 22.6, s * -HALF, () => porthole(f, 1.9));
  for (const x of [-30, 10]) for (const s of [-1, 1]) f.lamp(x, 6, s * 34, 36, 0.6, 0);
  // Flat domes along its back and one hung beneath, each on a neck.
  const neck = (x: number, r: number) => f.shaft([r * 0.62, r * 0.8, 14], [x, 12, 0], 'burnt');
  neck(-34, 40);
  f.at(-34, 25, 0, 0, () => stackDome(f, 40));
  neck(32, 26);
  f.at(32, 25, 0, 0, () => portholeDome(f, 26, 14));
  neck(78, 16);
  f.at(78, 22, 0, 0, () => bandDome(f, 17));
  f.at(-8, -22, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI), () => {
    f.shaft([20, 24, 5], [0, -4, 0], 'burnt');
    bandDome(f, 31);
    f.at(0, 17, 0, 0, () => whips(f, 30));
  });
  // The stern: the hull swells into a round copper shoulder and closes like a dome, and three
  // engines stand clustered in it, each in a cowl of its own (asked 2026-12-24: "not that square").
  f.at(0, 0, 0, flat, () => {
    f.turned(
      [
        [21, -108],
        [25, -114],
        [29, -122],
        [30.5, -130],
        [30.5, -130],
        [30, -136],
        [27, -143],
        [21, -149],
        [12, -153],
        [0.01, -154],
      ],
      [0, 0, 0],
      'copper',
      { seg: 44, plate: 7 },
    );
    f.hoop(30.8, 1.3, -130, 'sand', 0, TAU, 52);
    f.hoop(25.4, 0.7, -114, 'neon', 0, TAU, 48);
    f.at(0, -122, 0, 0, () => f.round(12, () => f.rib(29.4, 0.7, 0.4, 0, 0, 'burnt', 0.5)));
  });
  for (const a of [HALF, HALF + TAU / 3, HALF - TAU / 3])
    f.at(
      -139,
      Math.sin(a) * 16,
      Math.cos(a) * 16,
      new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF),
      () => cowl(f, 12.8),
    );
  // Cups, masts, pipes along the flanks and cables between the domes.
  f.at(-96, 20, 0, 2.2, () => antennaMast(f, 46, 13));
  f.at(108, 8, 0, 0, () => whips(f, 20));
  f.at(-86, -20, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI - 0.5), () =>
    cup(f, 12),
  );
  for (const s of [-1, 1])
    f.at(0, 0, 0, 0, () =>
      pipeRun(
        f,
        [
          [-108, 9, s * 22],
          [-76, 13, s * 23],
          [-50, 14, s * 24],
          [0, 14, s * 24],
          [44, 13, s * 22],
          [62, 8, s * 21],
        ],
        1.1,
        s * 0.2,
      ),
    );
  f.cable([-96, 60, 0], [-34, 62, 0], 7);
  f.cable([-34, 62, 0], [32, 48, 0], 8);
  f.cable([32, 48, 0], [78, 38, 0], 5);
  return { still: f, bodies: [] };
}

const BUILD: Record<OutpostKind, () => Station> = { town, drill, ring, split, flats, ship };

/* ── In the field ──────────────────────────────────────────── */

export interface OutpostsView {
  group: THREE.Group;
  /** Shows the chosen stations only, building each the first time it is wanted. */
  choose(choice: OutpostChoice): void;
  update(t: number, camera?: THREE.Camera): void;
}

/**
 * The crystals breaking out of the stations' rocks: warm yellow on the split rock, red on the
 * drill's. Which rock, which side of it, and how big, in the station's own space.
 */
const COPPER = ['copper-stone'];
const GEMS: Partial<
  Record<OutpostKind, (Parameters<typeof sprout>[3] & { body: number; toward: Vec3 })[]>
> = {
  split: [
    {
      body: 0,
      toward: [-0.8, -0.25, -0.75],
      size: 62,
      looks: COPPER,
      seed: 5,
    },
    { body: 0, toward: [-0.4, -0.9, 0.35], size: 44, looks: COPPER, seed: 17 },
    {
      body: 1,
      toward: [0.85, 0.05, -0.7],
      size: 54,
      looks: COPPER,
      seed: 29,
    },
    { body: 1, toward: [0.3, -0.95, -0.2], size: 40, looks: COPPER, seed: 41 },
  ],
  drill: [
    { body: 0, toward: [0.7, -0.55, 0.6], size: 60, looks: COPPER, seed: 53 },
    {
      body: 0,
      toward: [-0.6, -0.8, 0.1],
      size: 46,
      looks: COPPER,
      seed: 67,
    },
    { body: 0, toward: [0.1, -0.6, -0.9], size: 40, looks: COPPER, seed: 79 },
  ],
};

/** One station, standing where its plan puts it. */
function raise(
  o: OutpostPlan,
  metal: THREE.Material,
  stone: THREE.Material,
  time: { value: number },
): { group: THREE.Group; gems: CrystalField[]; turn: (t: number) => void } {
  const group = new THREE.Group();
  group.userData.outpost = o.kind;
  const [x, y, z] = outpostAxes(o).map((v) => V(...v));
  group.position.set(...o.pos);
  group.scale.setScalar(o.scale);
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  // The sun, seen from the station's own space.
  const sun = SUN_DIR.clone().applyQuaternion(group.quaternion.clone().invert());
  const { still, bodies, turning } = BUILD[o.kind]();
  const spills = [...still.spills, ...(turning?.forge.spills ?? [])];
  group.add(still.finish(sun, o.balls, spills, metal));
  const gems: CrystalField[] = [];
  bodies.forEach((b, i) => {
    const rock = rockBody(b.look, b.at, sun, o.balls, spills, stone);
    group.add(rock);
    const grown = (GEMS[o.kind] ?? [])
      .filter((g) => g.body === i)
      .flatMap((g) => sprout(rock, b.at, V(...g.toward), g));
    if (!grown.length) return;
    const field = crystalField(grown, { sun: SUN_DIR });
    gems.push(field);
    group.add(field.group);
  });
  group.add(halos(spills, time));
  const spin = turning?.forge.finish(sun, [], spills, metal);
  if (spin) group.add(spin);
  return {
    group,
    gems,
    turn: (t) => {
      if (spin && turning) spin.rotation.y = t * turning.speed;
    },
  };
}

export function outposts(): OutpostsView {
  const group = new THREE.Group();
  const time = { value: 0 };
  const metal = copperSkin();
  const stone = rockSkin();
  const up = new Map<OutpostKind, ReturnType<typeof raise>>();
  return {
    group,
    choose(choice) {
      for (const o of OUTPOSTS) {
        const on = choice === 'all' || choice === o.kind;
        if (on && !up.has(o.kind)) {
          const s = raise(o, metal, stone, time);
          up.set(o.kind, s);
          group.add(s.group);
        }
        const s = up.get(o.kind);
        if (s) s.group.visible = on;
      }
    },
    update(t, camera) {
      time.value = t;
      PULSE.value = t;
      for (const s of up.values()) {
        s.turn(t);
        if (camera && s.group.visible) for (const g of s.gems) g.update(t, camera);
      }
    },
  };
}
