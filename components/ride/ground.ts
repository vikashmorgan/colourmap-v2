/**
 * The dunes under the lizard's feet (docs/specs/drive-lizard.md). The space game's desert is drawn
 * to be flown over: broad and nearly flat, its dunes only painted. Round the rider the same sand is
 * laid again in small tiles that really rise where the paint shows a dune, and sink back into the
 * desert far off.
 */

import * as THREE from 'three';
import { desert, readDesert } from '@/components/space/mars-land';
import { DUNES, duneLift } from '@/lib/art/lizard-land';
import { CELL, type Gully, type Rocks, readRocks } from '@/lib/art/lizard-rocks';
import { reachOf } from '@/lib/art/mars-formations';
import { MARS_GROUND } from '@/lib/art/space';

export const TILE = 120;
const CELLS = 30;
/** The dunes stand full height this near, and are gone this far off. */
export const NEAR = 250;
export const FAR = 420;
/** This far round a lake the dunes lie down (m). */
const SHORE = 90;
/** Tiles made in one frame at most, so running never stutters. */
const A_FRAME = 2;

/** The desert's own sand, on tiles that sink away from the rider, and taking shadows. */
function nearSand(far: THREE.Material, you: { value: THREE.Vector2 }): THREE.Material {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s, r) => {
    far.onBeforeCompile(s, r);
    s.uniforms.uYou = you;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLow; uniform vec2 uYou;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float gone = smoothstep(${NEAR.toFixed(1)}, ${(FAR - 30).toFixed(1)}, distance((modelMatrix * vec4(position, 1.0)).xz, uYou));
        transformed.y = mix(transformed.y, aLow - 1.5, gone);`,
      );
  };
  mat.customProgramCacheKey = () => `${far.customProgramCacheKey()}-near`;
  return mat;
}

export class Ground {
  readonly group = new THREE.Group();
  private read: ReturnType<typeof readDesert>;
  /** Changes the sand before it is laid (a river's bed, a level valley): its height over the desert's
   * own, and where nothing grows. Set it before the first `around`. */
  shape: {
    high(x: number, z: number, sand: number): number;
    bare(x: number, z: number): boolean;
  } | null = null;
  /** Where people live, and the moss is trodden away: x, z and how wide. */
  private trodden: [number, number, number] | null = null;
  /** A round lake's bed: its middle, how wide its water is, and how high that lies. */
  private pond: { x: number; z: number; r: number; y: number } | null = null;
  private tiles = new Map<string, THREE.Mesh>();
  private spare: THREE.Mesh[] = [];
  private you = { value: new THREE.Vector2() };
  private mat: THREE.Material;
  private index: THREE.BufferAttribute;
  /** The rocks in the dunes: their banked sand is ground too, their faces are walls. */
  readonly rocks: Rocks;

  /** `far`: the desert, with all of its shape there already: its heights are read here. */
  constructor(
    far = desert(),
    /** Ground that is not the open desert, from its floor up; null on plain sand. */
    private own: ((x: number, z: number) => number | null) | null = null,
  ) {
    this.rocks = readRocks(
      (f) => !!own || Math.hypot(f.x - DUNES.x, f.z - DUNES.z) < DUNES.r + reachOf(f),
    );
    this.read = readDesert(far);
    this.group.add(far);
    this.mat = nearSand(far.material as THREE.Material, this.you);
    const idx: number[] = [];
    const w = CELLS + 1;
    for (let j = 0; j < CELLS; j++)
      for (let i = 0; i < CELLS; i++) {
        const a = j * w + i;
        idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
      }
    this.index = new THREE.BufferAttribute(new Uint16Array(idx), 1);
  }

  /** The sand's height in the world. */
  floor = (x: number, z: number): number => {
    const { y, level } = this.read(x, z);
    const own = this.own?.(x, z) ?? null;
    const sand = this.rise(x, z, y, level);
    // The mine is a hole in the desert; everything else lies on it.
    if (own !== null && own < -1) return MARS_GROUND + own;
    return MARS_GROUND + Math.max(sand, this.rocks.height(x, z), own ?? sand);
  };

  /** Makes room for a round lake, before any sand is laid: the dunes lie down round it, and it has a
   * bed. Gives back how high its water stands in the world. */
  sink(x: number, z: number, r: number): number {
    this.pond = { x, z, r, y: this.read(x, z).y + 0.8 };
    return MARS_GROUND + this.pond.y;
  }
  /** The desert's own height there, without its dunes. */
  plain = (x: number, z: number): number => this.read(x, z).y;
  private rise(x: number, z: number, y: number, level: number): number {
    const sand = this.ponded(x, z, y + this.lift(x, z, level));
    return this.shape ? this.shape.high(x, z, sand) : sand;
  }
  private ponded(x: number, z: number, sand: number): number {
    if (!this.pond) return sand;
    const { r, y: water } = this.pond;
    const out = Math.hypot(x - this.pond.x, z - this.pond.z) - r;
    if (out > SHORE) return sand;
    const ease = (a: number, b: number) => THREE.MathUtils.smoothstep(out, a, b);
    const beach = water + 0.5 * ease(0, 12) - 2.6 * (1 - ease(-12, 1.5));
    return beach + (sand - beach) * ease(SHORE / 3, SHORE);
  }

  /** The dunes lie down where other ground takes over. */
  private lift(x: number, z: number, level: number): number {
    const own = this.own?.(x, z) ?? null;
    if (own === null) return duneLift(x, z, level);
    return duneLift(x, z, level) * Math.max(0, 1 - Math.abs(own) / 2) - 0.4;
  }

  /** How much lower the sand is drawn from far off, where the dunes lie down. */
  sinks = (x: number, z: number): number =>
    this.floor(x, z) - MARS_GROUND - this.read(x, z).y + 1.5;

  /** The height of the sand as it is drawn, on its own triangles; null where there is rock. */
  sand = (x: number, z: number): number | null => {
    const cell = TILE / CELLS;
    const [i, j] = [Math.floor(x / cell), Math.floor(z / cell)];
    const [u, v] = [x / cell - i, z / cell - j];
    const at = (a: number, b: number) => {
      const [px, pz] = [(i + a) * cell, (j + b) * cell];
      const { y, level } = this.read(px, pz);
      return this.rise(px, pz, y, level);
    };
    const y =
      u + v < 1
        ? at(0, 0) * (1 - u - v) + at(1, 0) * u + at(0, 1) * v
        : at(1, 1) * (u + v - 1) + at(0, 1) * (1 - u) + at(1, 0) * (1 - v);
    return this.rocks.height(x, z) > y + 0.1 ? null : MARS_GROUND + y;
  };

  get laid(): number {
    return this.tiles.size;
  }

  /** No moss grows `r` round this place, and little beside it. */
  tread(x: number, z: number, r: number) {
    this.trodden = [x, z, r];
    for (const mesh of this.tiles.values()) {
      mesh.visible = false;
      this.spare.push(mesh);
    }
    this.tiles.clear();
  }

  private wild(x: number, z: number): number {
    const { pond } = this;
    if (this.shape?.bare(x, z)) return 0;
    // Round a lake bikes and beasts have trodden it away too.
    if (pond && Math.hypot(x - pond.x, z - pond.z) < pond.r + SHORE * 1.6) return 0;
    if (!this.trodden) return 1;
    const [cx, cz, r] = this.trodden;
    // Its rim is ragged, as feet make it.
    const a = Math.atan2(x - cx, z - cz);
    const rim = r * (1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7));
    return Math.max(0, Math.min(1, (Math.hypot(x - cx, z - cz) - rim) / 5));
  }

  private lay(i: number, j: number): THREE.Mesh {
    const mesh = this.spare.pop() ?? this.blank();
    const { position, color, aLow } = mesh.geometry.attributes as Record<
      string,
      THREE.BufferAttribute
    >;
    let k = 0;
    for (let b = 0; b <= CELLS; b++)
      for (let a = 0; a <= CELLS; a++) {
        const x = (i + a / CELLS) * TILE;
        const z = (j + b / CELLS) * TILE;
        const { y, moss, level } = this.read(x, z);
        position.setXYZ(k, x, this.rise(x, z, y, level), z);
        color.setXYZ(k, moss * this.wild(x, z), level, 0);
        aLow.setX(k, y);
        k++;
      }
    for (const a of [position, color, aLow]) a.needsUpdate = true;
    mesh.geometry.computeBoundingSphere();
    mesh.visible = true;
    return mesh;
  }

  private blank(): THREE.Mesh {
    const n = (CELLS + 1) ** 2;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aLow', new THREE.BufferAttribute(new Float32Array(n), 1));
    // The sand's shader works out which way it faces by itself.
    const up = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) up[i * 3 + 1] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(up, 3));
    geo.setIndex(this.index);
    const mesh = new THREE.Mesh(geo, this.mat);
    mesh.position.y = MARS_GROUND;
    mesh.receiveShadow = true;
    mesh.renderOrder = 2;
    this.group.add(mesh);
    return mesh;
  }

  /** Lays the tiles round a place; `all` at once at the start, else a few a frame. */
  around(x: number, z: number, all = false) {
    this.you.value.set(x, z);
    const reach = (i: number, j: number) => {
      const dx = Math.max(i * TILE - x, 0, x - (i + 1) * TILE);
      const dz = Math.max(j * TILE - z, 0, z - (j + 1) * TILE);
      return Math.hypot(dx, dz);
    };
    for (const [key, mesh] of this.tiles) {
      const [i, j] = key.split(',').map(Number);
      if (reach(i, j) < FAR + TILE / 2) continue;
      mesh.visible = false;
      this.spare.push(mesh);
      this.tiles.delete(key);
    }
    const want: { key: string; i: number; j: number; d: number }[] = [];
    const [ci, cj] = [Math.floor(x / TILE), Math.floor(z / TILE)];
    const n = Math.ceil(FAR / TILE);
    for (let j = cj - n; j <= cj + n; j++)
      for (let i = ci - n; i <= ci + n; i++) {
        const d = reach(i, j);
        const key = `${i},${j}`;
        if (d < FAR && !this.tiles.has(key)) want.push({ key, i, j, d });
      }
    want.sort((a, b) => a.d - b.d);
    for (const t of all ? want : want.slice(0, A_FRAME)) this.tiles.set(t.key, this.lay(t.i, t.j));
  }

  dispose() {
    for (const m of [...this.tiles.values(), ...this.spare]) m.geometry.dispose();
    this.mat.dispose();
  }
}

/** Shallow sand is drawn up to this much lower than it is, so it dives under the rock in a clean
 * line; deep sand is drawn where it is (m). */
const DIVE = 1.8;
const under = (deep: number) => DIVE * Math.exp(-0.5 * (deep / DIVE) ** 2);

/** The sand that lies in the rocks' clefts, where the lizard walks over them. */
export function gullySand(gullies: Gully[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  for (const { x0, z0, n, h, deep } of gullies) {
    const seen = new Map<number, number>();
    const corner = (k: number) => {
      const had = seen.get(k);
      if (had !== undefined) return had;
      const id = pos.length / 3;
      pos.push(x0 + (k % n) * CELL, h[k] - under(deep[k]), z0 + Math.floor(k / n) * CELL);
      seen.set(k, id);
      return id;
    };
    for (let k = 0; k < n * (n - 1); k++) {
      if (k % n === n - 1) continue;
      const four = [k, k + 1, k + n, k + n + 1];
      if (four.some((q) => h[q] < 0) || !four.some((q) => deep[q] > under(deep[q]))) continue;
      const [a, b, c, d] = four.map(corner);
      index.push(a, c, b, b, c, d);
    }
  }
  const count = pos.length / 3;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Open to the sky, and a bank of sand all through (see marsRock).
  const [bake, uv] = [new Float32Array(count * 4), new Float32Array(count * 2)];
  for (let i = 0; i < count; i++) {
    bake.set([0.9, 1, 0, 0], i * 4);
    uv.set([2.5, 0], i * 2);
  }
  geo.setAttribute('aBake', new THREE.BufferAttribute(bake, 4));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
