/**
 * A cape that moves (docs/specs/drive-robot-builder.md). Asked 2026-12-27: "make a cool cape in the wind
 * or cape in motion when walking option." It hangs from two clasps on the shoulders, behind the arms, and
 * is worked out as real cloth: the wind lifts it, the legs push it, a quick turn leaves it behind.
 *
 *   const cape = buildCape('torncape', site, body, wear, weave); // once the body is dressed
 *   cape.go(dt, { wind: 3, spin: 0 });                           // every frame, after the pose
 *
 * The kinds are in CAPES ("the ability to wear different capes that work well with the movement",
 * 2026-12-27): a new one is a new line there. `new Cape(…, 1.1)` is a plain one, that long.
 *
 * For the bones of components/mothership/cowboy.ts. The cloth lives in the space of `body.root`, so it
 * comes along wherever its owner goes.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import type { Dressed } from '@/components/mothership/cowboy';
import { sheet, type Wear } from '@/components/mothership/tailor';
import { join } from '@/components/pirates/paint';
import { bar, hang, pipe, type Site } from './kit';
import { behind } from './packs';

type Body = Pick<Dressed, 'root' | 'chest' | 'legs' | 'arms'>;

/** How fine the cloth is: across and down. */
const [NU, NV] = [30, 24];
const N = (NU + 1) * (NV + 1);
const STEP = 1 / 60;
/** Half the width at the shoulders (m). */
const SHOULDERS = 0.215;
/** How deep the folds are at the hem (m). */
const DEEP = 0.05;
const GRAVITY = 7.5;
/** The part of the back that is felt: half its width and its height (m), and in how many places. */
const [HALF, TALL, COLS, ROWS] = [0.28, 0.6, 6, 9];
/** Where round each place it is felt: in columns, and up and down (m). */
const NEAR = [
  [0, 0],
  [-0.5, 0],
  [0.5, 0],
  [0, -0.02],
  [0, 0.02],
];
/** Closer together toward the shoulders, where the back is roundest. */
const heightOf = (j: number) => TALL * (1 - (1 - j / (ROWS - 1)) ** 1.8);
const rowOf = (y: number) => (ROWS - 1) * (1 - Math.max(0, 1 - y / TALL) ** (1 / 1.8));
/** How far a limb keeps the cloth off: thigh, shin, upper arm, forearm (m). */
const ROOM = [0.135, 0.13, 0.085, 0.085];

export interface CapeCut {
  /** From the shoulders to the hem, where it is longest (m). */
  long: number;
  /** Where it is held, from its right shoulder to its left (m). */
  over?: [number, number];
  /** How much wider the hem is on each side (m), and how many folds run down to it. */
  flare?: number;
  folds?: number;
  /** How much of its length it has at `u`, 0 to 1 across. */
  hem?: (u: number) => number;
  /** Cut open from the hem up: where across, and from how far down (both 0 to 1). */
  slits?: [number, number][];
  /** How much each part between the slits narrows toward its end (0 to 1). */
  taper?: number;
  /** How far the hem is torn, as a part of the length, and holes: across, down, how big (m). */
  torn?: number;
  holes?: [number, number, number][];
  /** Woven bands of the paler thread: from and to, 0 to 1 down. */
  bands?: [number, number][];
  /** A hood, down on the shoulders. */
  hood?: boolean;
}

/** From 1 at `at` to 0 at `wide` away from it. */
const peak = (u: number, at: number, wide: number) => Math.max(0, 1 - Math.abs(u - at) / wide);

export const CAPES = {
  cape: { long: 1.14 },
  halfcape: { long: 0.62 },
  // Over the left shoulder only, longest on the outside.
  sidecape: {
    long: 0.86,
    over: [-0.1, 0.24],
    flare: 0.2,
    folds: 3,
    hem: (u) => 0.72 + 0.28 * u,
  },
  // Two tails, each with a point of its own.
  splitcape: {
    long: 1.16,
    slits: [[0.5, 0.26]],
    taper: 0.35,
    hem: (u) => 0.8 + 0.2 * Math.max(peak(u, 0.24, 0.24), peak(u, 0.76, 0.24)),
  },
  torncape: {
    long: 1.16,
    torn: 0.2,
    slits: [
      [0.2, 0.66],
      [0.43, 0.5],
      [0.8, 0.58],
    ],
    holes: [
      [0.32, 0.5, 0.032],
      [0.63, 0.68, 0.045],
      [0.7, 0.36, 0.02],
    ],
  },
  // For a leader: wide, heavy, almost on the ground.
  greatcape: { long: 1.25, over: [-0.24, 0.24], flare: 0.36, folds: 7 },
  hoodcape: { long: 0.96, flare: 0.22, hood: true },
  stripedcape: {
    long: 1.02,
    bands: [
      [0.62, 0.635],
      [0.66, 0.74],
      [0.765, 0.78],
      [0.9, 0.915],
    ],
  },
} satisfies Record<string, CapeCut>;
export type CapeKind = keyof typeof CAPES;

/** Any of them, by name, on anybody with these bones. */
export const buildCape = (
  kind: CapeKind,
  site: Omit<Site, 'g'>,
  body: Body,
  wear: Wear,
  weave: THREE.Material,
) => new Cape(site, body, wear, weave, CAPES[kind]);

export interface Weather {
  /** The wind from in front of it (m/s), its own walking with it. */
  wind: number;
  /** How far its owner turned since the last frame (radians). */
  spin: number;
  /** What the cloth lies on, in the space of `body.root` (m): the ground, or the back of what it rides. */
  floor?: number | ((x: number, z: number) => number);
}

/** The cloth has some thickness, and is not quite on the ground (m). */
const GROUND = 0.03;

export class Cape {
  readonly mesh: THREE.Mesh;
  private at = new Float32Array(N * 3);
  private was = new Float32Array(N * 3);
  /** Pairs that keep their distance: which two, and how far. */
  private pairs: Uint16Array;
  private far: Float32Array;
  /** The top edge, in the chest's own space. */
  private pins: THREE.Vector3[];
  /** The back it lies against (z in the chest's space). */
  private back: number;
  /** How far back it reaches at each place (z, chest's space), COLS across from the middle, ROWS up. */
  private hump = new Float32Array(COLS * ROWS);
  private t = 0;
  private left = 0;
  private limbs: Float32Array = new Float32Array(8 * 6);

  /** `cut`: one of CAPES, or how long a plain one is (m). The clasps go on the chest. */
  constructor(
    s: Omit<Site, 'g'>,
    private body: Body,
    wear: Wear,
    weave: THREE.Material,
    cut: number | CapeCut,
  ) {
    const own: CapeCut = typeof cut === 'number' ? { long: cut } : cut;
    const { long, over = [-SHOULDERS, SHOULDERS], flare = 0.2, folds = 5, hem = () => 1 } = own;
    const { slits: cuts = [], taper = 0 } = own;
    /** How far a thread is drawn in, toward the outside of its own part. */
    const drawn = (u: number, v: number) => {
      const i = Math.round(u * NU);
      const cols = cuts.map(([at]) => Math.round(at * NU));
      const left = Math.max(0, ...cols.filter((c) => c < i).map((c) => c + 1));
      const right = Math.min(NU, ...cols.filter((c) => c >= i));
      const from = Math.min(1, ...cuts.map(([, down]) => down));
      return (
        ((((left + right < NU ? left : right) - i) / NU) * taper * Math.max(0, v - from)) /
        (1 - from || 1)
      );
    };
    const { chest, root } = body;
    this.back = behind(chest) - 0.012;
    this.pins = this.shoulders(over);
    this.feelBack();
    this.clasps(s, over[0] > -0.15);
    root.updateWorldMatrix(true, true);
    const into = root.matrixWorld.clone().invert().multiply(chest.matrixWorld);
    const top = this.pins.map((p) => p.clone().applyMatrix4(into));
    const cloth = (u: number, v: number) => {
      const p = top[Math.round(u * NU)];
      const side = u * 2 - 1;
      const down = v * long * hem(u);
      const fold = Math.sin(side * folds * Math.PI + 0.6) * DEEP * Math.min(1, v * 3);
      return V(
        p.x + side * flare * v + drawn(u, v) * (over[1] - over[0] + 2 * flare * v),
        p.y - down,
        Math.min(p.z, this.back) - 0.03 - 0.12 * v + fold,
      ).lerp(p, Math.max(0, 1 - v * 14));
    };
    const g = sheet(cloth, [NU, NV], {
      ...wear,
      folds: 0.7,
      // Dusty from the hem up.
      dust: (p) => 0.5 * THREE.MathUtils.smoothstep(top[0].y - p.y, long * 0.72, long * 1.05),
    });
    const on = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) on.set([(i % (NU + 1)) / NU, Math.floor(i / (NU + 1)) / NV], i * 2);
    g.setAttribute('aOn', new THREE.BufferAttribute(on, 2));
    this.at.set(g.attributes.position.array);
    this.was.set(this.at);
    const slits = cuts.map(([u, v]) => [Math.round(u * NU), Math.round(v * NV)]);
    open(g, slits);
    [this.pairs, this.far] = sewn(this.at, slits);
    this.mesh = new THREE.Mesh(g, skin(weave, own, wear, over[1] - over[0] + flare));
    if (own.hood) chest.add(this.hood(wear, weave));
    this.mesh.name = 'cape';
    // It is where its owner is: never looked for on its own.
    this.mesh.frustumCulled = false;
    root.add(this.mesh);
    // Let it fall into place before anybody sees it.
    for (let i = 0; i < 100; i++) this.step(3);
    this.show();
  }

  /** From one clasp over the shoulder, round behind the neck, to the other, on whatever is worn. */
  private shoulders([from, to]: [number, number]): THREE.Vector3[] {
    const { chest } = this.body;
    chest.updateWorldMatrix(true, true);
    const ray = new THREE.Raycaster();
    const down = V(0, -1, 0).transformDirection(chest.matrixWorld);
    return Array.from({ length: NU + 1 }, (_, i) => {
      const x = THREE.MathUtils.lerp(from, to, i / NU);
      const out = Math.min(1, Math.abs(x) / SHOULDERS);
      const z = THREE.MathUtils.lerp(this.back + 0.05, 0.03, out ** 3);
      ray.set(chest.localToWorld(V(x, 1, z)), down);
      const hit = ray
        .intersectObject(chest, true)
        .map((h) => chest.worldToLocal(h.point.clone()).y);
      // Never on the head or a tall collar.
      const y = hit.find((h) => h < 0.64) ?? 0.54;
      return V(x, THREE.MathUtils.clamp(y, 0.5, 0.62) + 0.028, z);
    });
  }

  /**
   * How far back everything on the chest reaches: each of its triangles is laid over the places where
   * the back is felt. Much quicker than looking along a ray at every place.
   */
  private feelBack() {
    const { chest } = this.body;
    const into = chest.matrixWorld.clone().invert();
    const spots: [number, number, number][] = [];
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < COLS; i++)
        // The furthest back of what is near it, so that no edge between two places comes through.
        for (const [du, dv] of NEAR)
          spots.push([((i + du) / (COLS - 1)) * HALF, heightOf(j) + dv, j * COLS + i]);
    const region = new THREE.Box3(V(-HALF, -0.1, -9), V(HALF * 1.2, TALL + 0.1, 9));
    const box = new THREE.Box3();
    const m = new THREE.Matrix4();
    const [a, b, c] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
    chest.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const { position } = o.geometry.attributes;
      const index = o.geometry.index;
      m.multiplyMatrices(into, o.matrixWorld);
      // Not a hand, the head or anything else away from the back.
      o.geometry.computeBoundingBox();
      if (!region.intersectsBox(box.copy(o.geometry.boundingBox as THREE.Box3).applyMatrix4(m)))
        return;
      const corner = (p: THREE.Vector3, k: number) =>
        p.fromBufferAttribute(position, index ? index.getX(k) : k).applyMatrix4(m);
      for (let k = 0; k < (index ?? position).count; k += 3) {
        corner(a, k);
        corner(b, k + 1);
        corner(c, k + 2);
        const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
        const x0 = Math.min(a.x, b.x, c.x);
        const x1 = Math.max(a.x, b.x, c.x);
        const y0 = Math.min(a.y, b.y, c.y);
        const y1 = Math.max(a.y, b.y, c.y);
        if (!area) continue;
        for (const [x, y, at] of spots) {
          if (x < x0 || x > x1 || y < y0 || y > y1) continue;
          const u = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / area;
          const v = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          this.hump[at] = Math.min(this.hump[at], a.z + u * (b.z - a.z) + v * (c.z - a.z));
        }
      }
    });
  }

  /** The back at a place, smooth between where it was felt. */
  private backAt(x: number, y: number): number {
    const a = Math.min(COLS - 1.001, (Math.abs(x) / HALF) * (COLS - 1));
    const b = Math.min(ROWS - 1.001, Math.max(0, rowOf(y)));
    const i = Math.floor(a);
    const u = a - i;
    const v = b - Math.floor(b);
    const { hump } = this;
    const low = Math.floor(b) * COLS + i;
    const high = low + COLS;
    return (
      (hump[low] * (1 - u) + hump[low + 1] * u) * (1 - v) +
      (hump[high] * (1 - u) + hump[high + 1] * u) * v
    );
  }

  /** Clasps and what goes from one to the other: a cord, or a strap `across` to the other hip. */
  private clasps(s: Omit<Site, 'g'>, across: boolean) {
    const { chest } = this.body;
    const g = new THREE.Group();
    const site = { ...s, g };
    const trim = s.p.worn(s.t.trim);
    const ends = [this.pins[0], this.pins[NU]];
    for (const p of across ? [ends[1]] : ends) {
      const disc = hang(g, p.clone().add(V(0, 0.002, 0.004)), V(0, 0.75, 0.66));
      bar(site, disc, 0.036, -0.012, 0.01, trim, 36);
      bar(site, disc, 0.02, 0.008, 0.016, s.p.worn(s.t.dark), 28);
    }
    const ray = new THREE.Raycaster();
    if (across) {
      // Round the body: down over the chest, under the other arm, and up over the back.
      const [cy, sy] = [0.33, 0.24];
      const arms = new Set<THREE.Object3D>(this.body.arms.map((arm) => arm.group));
      const trunk = chest.children.filter((o) => !arms.has(o));
      const ring = Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2;
        // From above its left shoulder to its right side.
        const [x, z] = [Math.cos(a), Math.sin(a)];
        const from = V(x * 0.6, cy + sy * x, z * 0.6);
        const to = V(-x, 0, -z).transformDirection(chest.matrixWorld);
        ray.set(chest.localToWorld(from), to);
        const hit = ray.intersectObjects(trunk, true)[0];
        const r = (hit ? chest.worldToLocal(hit.point).setY(0).length() : 0.2) + 0.008;
        return V(x * r, cy + sy * x, z * r);
      });
      pipe(site, g, [...ring, ring[0]], 0.014, s.p.pad('#2b1a12'));
      chest.add(join(g));
      return;
    }
    // A cord from one to the other, over the chest.
    const way = V(0, 0, -1).transformDirection(chest.matrixWorld);
    const line = [-1, -0.5, 0, 0.5, 1].map((k, i) => {
      if (i === 0) return ends[0].clone().add(V(0, 0, 0.02));
      if (i === 4) return ends[1].clone().add(V(0, 0, 0.02));
      const p = V(k * SHOULDERS, 0.5 + 0.05 * k * k, 1);
      ray.set(chest.localToWorld(p.clone()), way);
      const hit = ray.intersectObject(chest, true)[0];
      p.z = (hit ? chest.worldToLocal(hit.point.clone()).z : 0.15) + 0.012;
      return p;
    });
    pipe(site, g, line, 0.0085, s.p.pad('#2b1a12'));
    chest.add(join(g));
  }

  /** Thick cloth round the neck, falling to a point behind. */
  private hood(wear: Wear, weave: THREE.Material): THREE.Mesh {
    const y = this.pins.reduce((s, p) => s + p.y, 0) / this.pins.length;
    const g = sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const b = v * Math.PI * 2;
        const rear = Math.max(0, -Math.cos(a)) ** 1.5;
        const crumple = 0.007 * Math.sin(a * 9 + b * 2) + 0.005 * Math.sin(a * 5 - b * 3);
        const thick = 0.036 + 0.032 * rear + crumple;
        const r = 0.135 + 0.045 * rear + thick * Math.cos(b);
        const low = Math.max(0, -Math.sin(b)) * rear * 0.1;
        return V(
          Math.sin(a) * r * 1.08,
          y + 0.02 + 0.02 * rear + thick * Math.sin(b) - low,
          Math.cos(a) * r - 0.01,
        );
      },
      [48, 14],
      { ...wear, folds: 1 },
      true,
    );
    const m = weave.clone() as THREE.MeshStandardMaterial;
    m.map = null;
    m.color.setScalar(0.85);
    m.side = THREE.DoubleSide;
    const hood = new THREE.Mesh(g, m);
    hood.name = 'hood';
    hood.castShadow = true;
    hood.receiveShadow = true;
    return hood;
  }

  /** Takes the cloth along by `dt` seconds, once its owner stands in the new pose. */
  go(dt: number, { wind, spin, floor = GROUND }: Weather) {
    const turn = THREE.MathUtils.clamp(spin, -0.35, 0.35) * 0.8;
    if (turn) {
      // It stays behind when its owner turns.
      const [s, c] = [Math.sin(-turn), Math.cos(-turn)];
      for (const a of [this.at, this.was])
        for (let i = (NU + 1) * 3; i < a.length; i += 3) {
          const [x, z] = [a[i], a[i + 2]];
          a[i] = c * x + s * z;
          a[i + 2] = c * z - s * x;
        }
    }
    this.left = Math.min(this.left + dt, STEP * 3);
    let moved = false;
    for (; this.left >= STEP; this.left -= STEP) {
      this.step(wind, floor);
      moved = true;
    }
    if (moved || turn) this.show();
  }

  /** Where the limbs are now, each from one end to the other, in the root's space. */
  private feel(into: THREE.Matrix4) {
    const { legs, arms } = this.body;
    const p = new THREE.Vector3();
    [...legs, ...arms].forEach((limb, k) => {
      const [a, b, c] = [limb.group, limb.low, limb.tip].map((o) =>
        p.setFromMatrixPosition(o.matrixWorld).applyMatrix4(into).toArray(),
      );
      // Thighs and shins first, then the arms.
      this.limbs.set([...a, ...b, ...b, ...c], k * 12);
    });
  }

  private step(wind: number, floor: NonNullable<Weather['floor']> = GROUND) {
    const { at, was, pairs, far, limbs } = this;
    const { root, chest } = this.body;
    this.t += STEP;
    const t = this.t;
    root.updateWorldMatrix(true, true);
    const out = root.matrixWorld.clone().invert();
    const into = out.clone().multiply(chest.matrixWorld);
    this.feel(out);
    const nor = this.mesh?.geometry.attributes.normal.array;
    const row = (NU + 1) * 3;
    const gust = 1 + 0.3 * Math.sin(t * 0.9) + 0.2 * Math.sin(t * 2.1 + 1);
    // No arrays are made in these loops: they run for every thread of the cloth, many times a second.
    const drag = STEP * 0.992;
    const push = STEP * STEP;
    const drift = 0.12 * wind * Math.sin(t * 0.7 + 1);
    for (let i = row; i < at.length; i += 3) {
      const x = at[i];
      const y = at[i + 1];
      const z = at[i + 2];
      const vx = (x - was[i]) / STEP;
      const vy = (y - was[i + 1]) / STEP;
      const vz = (z - was[i + 2]) / STEP;
      // Ripples run down it and across.
      const blow = wind * gust * (1 + 0.45 * Math.sin(t * 6.3 + y * 7) * Math.sin(t * 2.9 + x * 6));
      const ax = drift - vx;
      const ay = 0.05 * blow - vy;
      const az = -blow - vz;
      const nx = nor ? nor[i] : 0;
      const ny = nor ? nor[i + 1] : 0;
      const nz = nor ? nor[i + 2] : 0;
      const flat = (nx * ax + ny * ay + nz * az) * 1.5;
      at[i] = x + vx * drag + (nx * flat + ax * 0.35) * push;
      at[i + 1] = y + vy * drag + (ny * flat + ay * 0.35 - GRAVITY) * push;
      at[i + 2] = z + vz * drag + (nz * flat + az * 0.35) * push;
      was[i] = x;
      was[i + 1] = y;
      was[i + 2] = z;
    }
    const pin = new THREE.Vector3();
    this.pins.forEach((p, i) => {
      pin
        .copy(p)
        .applyMatrix4(into)
        .toArray(at, i * 3);
    });
    for (let round = 0; round < 7; round++)
      for (let k = 0; k < far.length; k++) {
        const a = pairs[k * 2] * 3;
        const b = pairs[k * 2 + 1] * 3;
        // The top edge is held fast: what hangs from it does all the moving.
        const ma = a < row ? 0 : 1;
        const mb = b < row ? 0 : 1;
        if (!(ma + mb)) continue;
        const x = at[b] - at[a];
        const y = at[b + 1] - at[a + 1];
        const z = at[b + 2] - at[a + 2];
        const d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        const m = (d - far[k]) / d / (ma + mb);
        at[a] += x * m * ma;
        at[a + 1] += y * m * ma;
        at[a + 2] += z * m * ma;
        at[b] -= x * m * mb;
        at[b + 1] -= y * m * mb;
        at[b + 2] -= z * m * mb;
      }
    // Kept off the body: behind the back, outside the limbs, over the ground.
    const waist = into.elements[13];
    for (let i = row; i < at.length; i += 3) {
      const high = at[i + 1] - waist;
      if (high > -0.1 && high < TALL && Math.abs(at[i]) < HALF)
        at[i + 2] = Math.min(
          at[i + 2],
          this.backAt(at[i], high) - (high > 0.38 ? 0.045 : 0.03) + into.elements[14],
        );
      for (let k = 0; k < 8; k++) {
        const j = k * 6;
        const r = ROOM[k < 4 ? k % 2 : 2 + (k % 2)];
        const ax = limbs[j];
        const ay = limbs[j + 1];
        const az = limbs[j + 2];
        const bx = limbs[j + 3] - ax;
        const by = limbs[j + 4] - ay;
        const bz = limbs[j + 5] - az;
        const px = at[i] - ax;
        // Quite beside it: nothing to keep off.
        if (px < Math.min(0, bx) - r || px > Math.max(0, bx) + r) continue;
        const py = at[i + 1] - ay;
        const pz = at[i + 2] - az;
        const s = Math.min(
          1,
          Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)),
        );
        const x = px - bx * s;
        const y = py - by * s;
        const z = pz - bz * s;
        const d = Math.sqrt(x * x + y * y + z * z);
        if (d >= r) continue;
        // Always out at the back, never through to the front.
        const away = Math.sqrt(Math.max(0, r * r - x * x - y * y));
        at[i + 2] += -away - z;
      }
      const low = typeof floor === 'number' ? floor : floor(at[i], at[i + 2]);
      if (at[i + 1] < low) at[i + 1] = low;
    }
  }

  private show() {
    const g = this.mesh.geometry;
    (g.attributes.position.array as Float32Array).set(this.at);
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  }
}

/** Takes the cloth out where it is slit: one column wide, from a row down to the hem. */
function open(g: THREE.BufferGeometry, slits: number[][]) {
  if (!slits.length) return;
  const kept: number[] = [];
  const index = Array.from(g.index?.array ?? []);
  for (let f = 0; f < index.length; f += 3) {
    const face = index.slice(f, f + 3);
    const col = Math.min(...face.map((i) => i % (NU + 1)));
    const row = Math.min(...face.map((i) => Math.floor(i / (NU + 1))));
    if (!slits.some(([c, r]) => c === col && row >= r)) kept.push(...face);
  }
  g.setIndex(kept);
}

/** Who holds whom: along the threads, across them, and over one, so that it does not crumple. */
function sewn(at: Float32Array, slits: number[][]): [Uint16Array, Float32Array] {
  const pairs: number[] = [];
  const far: number[] = [];
  const n = NU + 1;
  for (let j = 0; j <= NV; j++)
    for (let i = 0; i <= NU; i++)
      for (const [di, dj] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
        [2, 0],
        [0, 2],
      ]) {
        if (i + di > NU || i + di < 0 || j + dj > NV) continue;
        const [left, right] = [Math.min(i, i + di), Math.max(i, i + di)];
        if (slits.some(([c, r]) => left <= c && right > c && j + dj > r)) continue;
        const [a, b] = [j * n + i, (j + dj) * n + i + di];
        pairs.push(a, b);
        far.push(
          Math.hypot(
            at[a * 3] - at[b * 3],
            at[a * 3 + 1] - at[b * 3 + 1],
            at[a * 3 + 2] - at[b * 3 + 2],
          ),
        );
      }
  return [new Uint16Array(pairs), new Float32Array(far)];
}

const glsl = (x: number) => x.toFixed(4);

/** Plain heavy cloth: its hem worn ragged or torn, its holes, its bands. `wide` across, about (m). */
function skin(weave: THREE.Material, cut: CapeCut, wear: Wear, wide: number): THREE.Material {
  const { long, torn = 0.035, holes = [], bands = [] } = cut;
  const m = weave.clone() as THREE.MeshStandardMaterial;
  m.map = null;
  m.color.setScalar(0.85);
  m.side = THREE.DoubleSide;
  const pale = new THREE.Color(wear.worn ?? wear.base).lerp(new THREE.Color('#e2cfa6'), 0.5);
  const cuts = holes
    .map(
      ([u, v, r]) => `{
        vec2 d = (vOn - vec2(${glsl(u)}, ${glsl(v)})) * vec2(${glsl(wide)}, ${glsl(long)});
        float a = atan(d.y, d.x);
        if (length(d) < ${glsl(r)} * (1. + .22 * sin(a * 3. + 1.) + .14 * sin(a * 7.))) discard;
      }`,
    )
    .join('\n');
  const woven = bands
    .map(([a, b]) => `band = max(band, step(${glsl(a)}, vOn.y) * step(vOn.y, ${glsl(b)}));`)
    .join('\n');
  m.onBeforeCompile = (s) => {
    s.uniforms.uPale = { value: pale };
    s.vertexShader = `attribute vec2 aOn;\nvarying vec2 vOn;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvOn = aOn;',
    );
    s.fragmentShader = `varying vec2 vOn;
      uniform vec3 uPale;
      float torn(float x){ return fract(sin(x * 91.7) * 4375.5); }
      float rip(float x){ float i = floor(x); return mix(torn(i), torn(i + 1.), fract(x)); }
      ${s.fragmentShader}`.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
        float jag = ${
          torn > 0.05
            ? 'mix(rip(vOn.x * 90.), rip(vOn.x * 13. + 3.), .75)'
            : 'mix(torn(floor(vOn.x * 260.)), torn(floor(vOn.x * 34.) + 3.), .6)'
        };
        if (vOn.y > 1. - ${glsl(torn)} * jag) discard;
        ${cuts}
        ${woven && `float band = 0.;\n${woven}\ndiffuseColor.rgb = mix(diffuseColor.rgb, uPale, band * .6);`}`,
    );
  };
  const key = `robot-cape ${JSON.stringify([long, wide, torn, holes, bands])}`;
  m.customProgramCacheKey = () => key;
  return m;
}
