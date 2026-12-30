/**
 * What the lizard men hide under (docs/specs/drive-story.md, "The ambush"): a stiff wrinkled cloth in the
 * colours of the stones, drawn tight over whoever crouches there, so that it looks like one more rock. He
 * stands up under it, takes hold of it and throws it off, and it falls and stays lying on the sand.
 */

import * as THREE from 'three';
import { inAir } from '@/components/space/mars-air';

type Floor = (x: number, z: number) => number;

/** Seconds: he stands up; takes hold of the cloth, has it over his head, lets go of it; it lies still. */
export const RISE = { up: 0.8, grab: 0.42, over: 0.8, off: 1.12, still: 4.5 };
/** Half as wide as the cloth is, and as high as the rock (m), for one of size 1. */
const WIDE = 1.7;
const HIGH = 1.3;
const TICK = 1 / 60;
const FALL = 11;
/** The sand under it is measured this far round, at this many places a side (m). */
const PATCH = { half: 5.5, n: 12 };

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Smooth noise, -1 to 1. */
function noise(x: number, y: number, seed: number) {
  const h = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [smooth(0, 1, x - i), smooth(0, 1, y - j)];
  const a = h(i, j) + (h(i + 1, j) - h(i, j)) * u;
  const b = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * u;
  return a + (b - a) * v;
}

/** The rock it pretends to be: where the corner (u, v) of the cloth lies, each -1 to 1 (m). */
export function rockAt(u: number, v: number, seed: number): [number, number, number] {
  const a = Math.atan2(v, u);
  // The square of cloth, drawn in to a round heap: steep sides, a crooked top, and a hem on the sand.
  const r = Math.max(Math.abs(u), Math.abs(v));
  const lump = 1 + 0.24 * noise(Math.cos(a) * 1.6 + 4, Math.sin(a) * 1.6, seed);
  const fold = Math.sin(a * 11 + seed + 2.6 * noise(a * 2, r * 2, seed + 3));
  const side = smooth(0.5, 0.86, r);
  const out =
    WIDE * lump * (r < 0.5 ? 1.15 * r : 0.575 + 0.35 * (r - 0.5) + 0.95 * Math.max(0, r - 0.8));
  const wide = out * (1 + 0.1 * fold * side);
  const [x, z] = [Math.cos(a) * wide * 1.14, Math.sin(a) * wide * 0.9];
  // Its top is broken into a few flat faces, as stone is.
  const face = (k: number) => {
    const way = seed * 2.3 + k * 2.1;
    return (Math.cos(way) * x + Math.sin(way) * z) * (0.42 + 0.1 * Math.sin(seed + k * 3)) + 0.16;
  };
  const cut = Math.max(0, face(0), face(1), face(2));
  const crag = 0.12 * noise(x * 2.6, z * 2.6, seed + 7) + 0.07 * noise(x * 6, z * 6, seed + 9);
  const up = (HIGH * (1.16 - cut) + crag) * (1 - smooth(0.5, 0.9, r));
  const wrinkle = 0.07 * Math.abs(fold) * side * (1 - 0.5 * smooth(0.92, 1, r));
  return [x, Math.max(0.02, up + wrinkle + 0.03), z];
}

/** Stone on both sides, with the grain of a rough weave. One for all of them. */
export function rockClothMaterial(): THREE.MeshStandardMaterial {
  const n = 128;
  const grain = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const [x, y] = [i % n, Math.floor(i / n)];
    const big = noise(x / 9, y / 9, 2) * 0.5 + noise(x / 4, y / 4, 5) * 0.3;
    const crack = 1 - smooth(0, 0.09, Math.abs(noise(x / 14, y / 14, 8)));
    const v = 176 + 44 * big - 70 * crack + ((x + y) % 2) * 10;
    grain.set([v, v, v, 255], i * 4);
  }
  const map = new THREE.DataTexture(grain, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.repeat.set(2.5, 2.5);
  map.needsUpdate = true;
  return inAir(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map,
      bumpMap: map,
      bumpScale: 3,
      roughness: 1,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
    { ownSand: true },
  );
}

/** Whoever stands under it: the way from its middle to him, his feet and the top of his head (m). */
export interface Under {
  feet: number;
  top: number;
}

export class RockCloth {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  /** Seconds since he began to stand up; null while it lies there as a rock. */
  t: number | null = null;
  private readonly n: number;
  private rest: Float32Array;
  private now: Float32Array;
  private was: Float32Array;
  private ties: { a: number; b: number; long: number }[] = [];
  /** The corners he has in his fist, and where each was when he took hold. */
  private fist: number[] = [];
  private sand = new Float32Array(PATCH.n * PATCH.n);
  private owed = 0;
  private yaw = 0;

  constructor(
    material: THREE.MeshStandardMaterial,
    private seed: number,
    readonly size = 1,
    fine = true,
  ) {
    const n = fine ? 31 : 21;
    this.n = n;
    const count = n * n;
    this.rest = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    const colour = new Float32Array(count * 3);
    const index: number[] = [];
    const [dark, light, c] = ['#3f2016', '#a8623c', '#000000'].map((h) => new THREE.Color(h));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        const [u, v] = [(i / (n - 1)) * 2 - 1, (j / (n - 1)) * 2 - 1];
        const p = rockAt(u, v, seed).map((x) => x * size);
        this.rest.set(p, k * 3);
        uv.set([u, v], k * 2);
        const r = Math.max(Math.abs(u), Math.abs(v));
        // Beds of light and dark stone, and dust from the sand on its hem.
        const bed = 0.2 * Math.sin(p[1] * 7 + 3 * noise(p[0], p[2], seed + 4));
        const tint =
          0.4 + bed + 0.4 * noise(p[0] * 2.4, p[2] * 2.4, seed + 1) + 0.2 * smooth(0.8, 1, r);
        c.copy(dark).lerp(light, Math.max(0, Math.min(1, tint)));
        colour.set([c.r, c.g, c.b], k * 3);
        if (i < n - 1 && j < n - 1) index.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
        if (Math.hypot(u, v) < 0.2) this.fist.push(k);
      }
    this.now = this.rest.slice();
    this.was = this.rest.slice();
    const tie = (a: number, b: number) => {
      const [p, q] = [a * 3, b * 3];
      const r = this.rest;
      this.ties.push({
        a: p,
        b: q,
        long: Math.hypot(r[p] - r[q], r[p + 1] - r[q + 1], r[p + 2] - r[q + 2]),
      });
    };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        if (i < n - 1) tie(k, k + 1);
        if (j < n - 1) tie(k, k + n);
        if (i < n - 1 && j < n - 1) {
          tie(k, k + n + 1);
          tie(k + 1, k + n);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.now, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.name = 'rock cloth';
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    // Thrown, it goes well out of the ball it had as a rock.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 6 * size);
    this.mesh.visible = false;
  }

  /** It lies at a place, as a rock on the sand there; whoever is under it will face `yaw`. */
  lay(at: readonly [number, number], yaw: number, floor: Floor) {
    const base = floor(...at);
    this.mesh.position.set(at[0], base, at[1]);
    this.yaw = yaw;
    this.t = null;
    this.owed = 0;
    const { half, n } = PATCH;
    for (let i = 0; i < n * n; i++) {
      const [x, z] = [i % n, Math.floor(i / n)].map((v) => (v / (n - 1)) * 2 * half - half);
      this.sand[i] = floor(at[0] + x, at[1] + z) - base;
    }
    const [s, c] = [Math.sin(this.seed), Math.cos(this.seed)];
    for (let i = 0; i < this.rest.length; i += 3) {
      const [x, y, z] = [this.rest[i], this.rest[i + 1], this.rest[i + 2]];
      const [rx, rz] = [x * c + z * s, z * c - x * s];
      this.now.set([rx, y + this.sandAt(rx, rz), rz], i);
    }
    this.was.set(this.now);
    this.mesh.visible = true;
    this.drawn();
  }

  hide() {
    this.mesh.visible = false;
    this.t = null;
  }

  /** The sand under a corner, against the sand at its middle. */
  private sandAt(x: number, z: number) {
    const { half, n } = PATCH;
    const at = (v: number) => Math.max(0, Math.min(n - 1.001, ((v + half) / (2 * half)) * (n - 1)));
    const [u, v] = [at(x), at(z)];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const s = (a: number, b: number) => this.sand[b * n + a];
    const k = u - i;
    const near = s(i, j) + (s(i + 1, j) - s(i, j)) * k;
    const far = s(i, j + 1) + (s(i + 1, j + 1) - s(i, j + 1)) * k;
    return near + (far - near) * (v - j);
  }

  /** Where his fist is: up over his head, and then out to his left and behind him. */
  private hand(t: number, top: number): [number, number, number] {
    const up = smooth(RISE.grab, RISE.over, t);
    const out = smooth(RISE.over - 0.1, RISE.off, t);
    const [left, back] = [2.3 * out * this.size, 1.7 * out * this.size];
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const y = top + 0.1 + (0.55 * up - 0.3 * out) * this.size;
    return [c * left - s * back, y, -s * left - c * back];
  }

  /** He stands up under it. `under`: his feet and his head, over the sand at its middle. */
  step(dt: number, under: Under | null) {
    if (this.t === null || !this.mesh.visible) return;
    if (this.t > RISE.still) return;
    this.owed = Math.min(this.owed + dt, TICK * 4);
    while (this.owed >= TICK) {
      this.owed -= TICK;
      this.t += TICK;
      this.tick(this.t, under);
    }
    this.drawn();
  }

  private tick(t: number, under: Under | null) {
    const { now, was, size } = this;
    for (let i = 0; i < now.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = (now[i + k] - was[i + k]) * 0.982;
        was[i + k] = now[i + k];
        now[i + k] += v - (k === 1 ? FALL * TICK * TICK : 0);
      }
    }
    const held = under && t >= RISE.grab && t < RISE.off;
    const hand = held ? this.hand(t, under.top) : null;
    for (let turn = 0; turn < 5; turn++) {
      for (const { a, b, long } of this.ties) {
        const [x, y, z] = [now[b] - now[a], now[b + 1] - now[a + 1], now[b + 2] - now[a + 2]];
        const d = Math.hypot(x, y, z) || 1;
        const k = ((d - long) / d) * 0.5;
        now[a] += x * k;
        now[a + 1] += y * k;
        now[a + 2] += z * k;
        now[b] -= x * k;
        now[b + 1] -= y * k;
        now[b + 2] -= z * k;
      }
      if (hand)
        for (const [i, k] of this.fist.entries()) {
          const p = k * 3;
          // Gathered in his fist.
          now[p] = hand[0] + 0.05 * Math.sin(i * 2.4);
          now[p + 1] = hand[1] + 0.05 * Math.cos(i * 1.7);
          now[p + 2] = hand[2] + 0.05 * Math.cos(i * 2.4);
        }
    }
    const tall = under ? under.top - under.feet : 0;
    const balls = under
      ? [
          [under.top - 0.24 * size, 0.34 * size],
          [under.top - 0.3 * tall, 0.5 * size],
          [under.top - 0.52 * tall, 0.46 * size],
        ]
      : [];
    for (let i = 0; i < now.length; i += 3) {
      for (const [y, r] of balls) {
        const [dx, dy, dz] = [now[i], now[i + 1] - y, now[i + 2]];
        const d = Math.hypot(dx, dy, dz);
        if (d >= r || d === 0) continue;
        now[i] = (dx / d) * r;
        now[i + 1] = y + (dy / d) * r;
        now[i + 2] = (dz / d) * r;
      }
      const low = this.sandAt(now[i], now[i + 2]) + 0.03 + 0.03 * Math.abs(Math.sin(i * 1.3));
      if (now[i + 1] >= low) continue;
      now[i + 1] = low;
      // The sand holds it.
      was[i] += (now[i] - was[i]) * 0.6;
      was[i + 2] += (now[i + 2] - was[i + 2]) * 0.6;
      was[i + 1] = low;
    }
  }

  private drawn() {
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
