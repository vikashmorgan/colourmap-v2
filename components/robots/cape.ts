/**
 * A cape that moves (docs/specs/drive-robot-builder.md). Asked 2026-12-27: "make a cool cape in the wind
 * or cape in motion when walking option." It hangs from two clasps on the shoulders, behind the arms, and
 * is worked out as real cloth: the wind lifts it, the legs push it, a quick turn leaves it behind.
 *
 *   const cape = new Cape(site, body, wear, weave, 1.12); // once the body is dressed
 *   cape.go(dt, { wind: 3, spin: 0 });                    // every frame, after the pose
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
/** Half the width at the shoulders, and what the hem is wider on each side (m). */
const [SHOULDERS, FLARE] = [0.215, 0.2];
/** Folds from the shoulders down: how many, and how deep at the hem (m). */
const [FOLDS, DEEP] = [5, 0.05];
const GRAVITY = 7.5;
/** The part of the back that is felt: half its width and its height (m), and in how many places. */
const [HALF, TALL, COLS, ROWS] = [0.28, 0.6, 6, 9];
/** Closer together toward the shoulders, where the back is roundest. */
const heightOf = (j: number) => TALL * (1 - (1 - j / (ROWS - 1)) ** 1.8);
const rowOf = (y: number) => (ROWS - 1) * (1 - Math.max(0, 1 - y / TALL) ** (1 / 1.8));
/** How far a limb keeps the cloth off: thigh, shin, upper arm, forearm (m). */
const ROOM = [0.135, 0.13, 0.085, 0.085];

export interface Weather {
  /** The wind from in front of it (m/s), its own walking with it. */
  wind: number;
  /** How far its owner turned since the last frame (radians). */
  spin: number;
}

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

  /** `long` from the shoulders to the hem (m). `s.g` is not used: the clasps go on the chest. */
  constructor(
    s: Omit<Site, 'g'>,
    private body: Body,
    wear: Wear,
    weave: THREE.Material,
    long: number,
  ) {
    const { chest, root } = body;
    this.back = behind(chest) - 0.012;
    this.pins = this.shoulders();
    this.feelBack();
    this.clasps(s);
    root.updateWorldMatrix(true, true);
    const into = root.matrixWorld.clone().invert().multiply(chest.matrixWorld);
    const top = this.pins.map((p) => p.clone().applyMatrix4(into));
    const cloth = (u: number, v: number) => {
      const p = top[Math.round(u * NU)];
      const side = u * 2 - 1;
      const down = v * long;
      const fold = Math.sin(side * FOLDS * Math.PI + 0.6) * DEEP * Math.min(1, v * 3);
      return V(
        p.x + side * FLARE * v,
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
    [this.pairs, this.far] = sewn(this.at);
    this.mesh = new THREE.Mesh(g, skin(weave));
    this.mesh.name = 'cape';
    // It is where its owner is: never looked for on its own.
    this.mesh.frustumCulled = false;
    root.add(this.mesh);
    // Let it fall into place before anybody sees it.
    for (let i = 0; i < 100; i++) this.step(3);
    this.show();
  }

  /** From one clasp over the shoulder, round behind the neck, to the other, on whatever is worn. */
  private shoulders(): THREE.Vector3[] {
    const { chest } = this.body;
    chest.updateWorldMatrix(true, true);
    const ray = new THREE.Raycaster();
    const down = V(0, -1, 0).transformDirection(chest.matrixWorld);
    return Array.from({ length: NU + 1 }, (_, i) => {
      const side = (i / NU) * 2 - 1;
      const x = side * SHOULDERS;
      const z = THREE.MathUtils.lerp(this.back + 0.05, 0.03, Math.abs(side) ** 3);
      ray.set(chest.localToWorld(V(x, 1, z)), down);
      const hit = ray
        .intersectObject(chest, true)
        .map((h) => chest.worldToLocal(h.point.clone()).y);
      // Never on the head or a tall collar.
      const y = hit.find((h) => h < 0.64) ?? 0.54;
      return V(x, THREE.MathUtils.clamp(y, 0.5, 0.62) + 0.02, z);
    });
  }

  private feelBack() {
    const { chest } = this.body;
    const ray = new THREE.Raycaster();
    const way = V(0, 0, 1).transformDirection(chest.matrixWorld);
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < COLS; i++) {
        ray.set(chest.localToWorld(V((i / (COLS - 1)) * HALF, heightOf(j), -1)), way);
        const hit = ray.intersectObject(chest, true)[0];
        this.hump[j * COLS + i] = hit ? chest.worldToLocal(hit.point).z : 0;
      }
  }

  /** The back at a place, smooth between where it was felt. */
  private backAt(x: number, y: number): number {
    const a = Math.min(COLS - 1.001, (Math.abs(x) / HALF) * (COLS - 1));
    const b = Math.min(ROWS - 1.001, Math.max(0, rowOf(y)));
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const [u, v] = [a - i, b - j];
    const at = (di: number, dj: number) => this.hump[(j + dj) * COLS + i + di];
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  }

  private clasps(s: Omit<Site, 'g'>) {
    const { chest } = this.body;
    const g = new THREE.Group();
    const site = { ...s, g };
    const trim = s.p.worn(s.t.trim);
    const ends = [this.pins[0], this.pins[NU]];
    for (const p of ends) {
      const disc = hang(g, p.clone().add(V(0, 0.002, 0.004)), V(0, 0.75, 0.66));
      bar(site, disc, 0.036, -0.012, 0.01, trim, 36);
      bar(site, disc, 0.02, 0.008, 0.016, s.p.worn(s.t.dark), 28);
    }
    // A cord from one to the other, over the chest.
    const ray = new THREE.Raycaster();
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

  /** Takes the cloth along by `dt` seconds, once its owner stands in the new pose. */
  go(dt: number, { wind, spin }: Weather) {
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
      this.step(wind);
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

  private step(wind: number) {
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
    for (let i = row; i < at.length; i += 3) {
      const v = [0, 1, 2].map((k) => (at[i + k] - was[i + k]) / STEP);
      // Ripples run down it and across.
      const blow =
        wind *
        gust *
        (1 + 0.45 * Math.sin(t * 6.3 + at[i + 1] * 7) * Math.sin(t * 2.9 + at[i] * 6));
      const air = [0.12 * wind * Math.sin(t * 0.7 + 1) - v[0], 0.05 * blow - v[1], -blow - v[2]];
      const flat = nor ? nor[i] * air[0] + nor[i + 1] * air[1] + nor[i + 2] * air[2] : 0;
      for (let k = 0; k < 3; k++) {
        const push = (nor ? nor[i + k] : 0) * flat * 1.5 + air[k] * 0.35 - (k === 1 ? GRAVITY : 0);
        const now = at[i + k];
        at[i + k] = now + v[k] * STEP * 0.992 + push * STEP * STEP;
        was[i + k] = now;
      }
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
        const [a, b] = [pairs[k * 2] * 3, pairs[k * 2 + 1] * 3];
        const [x, y, z] = [at[b] - at[a], at[b + 1] - at[a + 1], at[b + 2] - at[a + 2]];
        const d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        // The top edge is held fast: what hangs from it does all the moving.
        const [ma, mb] = [a < row ? 0 : 1, b < row ? 0 : 1];
        if (!(ma + mb)) continue;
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
        at[i + 2] = Math.min(at[i + 2], this.backAt(at[i], high) - 0.03 + into.elements[14]);
      for (let k = 0; k < 8; k++) {
        const j = k * 6;
        const r = ROOM[k < 4 ? k % 2 : 2 + (k % 2)];
        const [ax, ay, az] = [limbs[j], limbs[j + 1], limbs[j + 2]];
        const [bx, by, bz] = [limbs[j + 3] - ax, limbs[j + 4] - ay, limbs[j + 5] - az];
        const [px, py, pz] = [at[i] - ax, at[i + 1] - ay, at[i + 2] - az];
        const s = Math.min(
          1,
          Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)),
        );
        const [x, y, z] = [px - bx * s, py - by * s, pz - bz * s];
        const d = Math.sqrt(x * x + y * y + z * z);
        if (d >= r) continue;
        // Always out at the back, never through to the front.
        const away = Math.sqrt(Math.max(0, r * r - x * x - y * y));
        at[i + 2] += -away - z;
      }
      if (at[i + 1] < 0.03) at[i + 1] = 0.03;
    }
  }

  private show() {
    const g = this.mesh.geometry;
    (g.attributes.position.array as Float32Array).set(this.at);
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  }
}

/** Who holds whom: along the threads, across them, and over one, so that it does not crumple. */
function sewn(at: Float32Array): [Uint16Array, Float32Array] {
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

/** Plain heavy cloth, darker inside, its hem worn ragged. */
function skin(weave: THREE.Material): THREE.Material {
  const m = weave.clone() as THREE.MeshStandardMaterial;
  m.map = null;
  m.color.setScalar(0.85);
  m.side = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec2 aOn;\nvarying vec2 vOn;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvOn = aOn;',
    );
    s.fragmentShader = `varying vec2 vOn;
      float torn(float x){ return fract(sin(x * 91.7) * 4375.5); }
      ${s.fragmentShader}`.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
        float jag = mix(torn(floor(vOn.x * 260.)), torn(floor(vOn.x * 34.) + 3.), .6);
        if (vOn.y > 1. - .035 * jag) discard;`,
    );
  };
  m.customProgramCacheKey = () => 'robot-cape';
  return m;
}
