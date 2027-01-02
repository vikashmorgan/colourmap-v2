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
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { closeSand } from './sand-close';

export const TILE = 120;
const CELLS = 30;
/** The dunes stand full height this near, and are gone this far off. */
const NEAR = 250;
export const FAR = 420;
/** This far round a lake the dunes lie down (m). */
const SHORE = 90;
/** Tiles made in one frame at most, so running never stutters. */
const A_FRAME = 2;
/** On a land of its own the sand throws shades: so far toward the sun it is looked at (cells), and so
 * many heights are worked out in a frame. */
const SHADE = 9;
const HEIGHTS = 420;

/** The desert's own sand, on tiles that sink away from the rider, and taking shadows. */
function nearSand(far: THREE.Material, you: { value: THREE.Vector2 }): THREE.Material {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s, r) => {
    far.onBeforeCompile(s, r);
    s.uniforms.uYou = you;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aLow; attribute vec2 aTilt; uniform vec2 uYou; varying vec2 vTilt;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float gone = smoothstep(${NEAR.toFixed(1)}, ${(FAR - 30).toFixed(1)}, distance((modelMatrix * vec4(position, 1.0)).xz, uYou));
        vTilt = aTilt;
        transformed.y = mix(transformed.y, aLow - 1.5, gone);`,
      );
    s.fragmentShader = closeSand(s.fragmentShader);
  };
  mat.customProgramCacheKey = () => `${far.customProgramCacheKey()}-near`;
  return mat;
}

/** A tile of a land of its own, while its heights are worked out. */
interface Making {
  key: string;
  i: number;
  j: number;
  /** Heights over the desert's floor: the tile's own, and a margin toward the sun and round it. */
  high: Float32Array;
  done: number;
}

export class Ground {
  readonly group = new THREE.Group();
  private read: ReturnType<typeof readDesert>;
  /** Where people live, and the moss is trodden away: x, z and how wide. */
  private trodden: [number, number, number] | null = null;
  /** A round lake's bed: its middle, how wide its water is, and how high that lies. */
  private pond: { x: number; z: number; r: number; y: number } | null = null;
  /** A land of its own, laid over the dunes before any sand is: heights are over the desert's floor.
   * No moss grows where it is `bare`. */
  shape: {
    high(x: number, z: number, sand: number): number;
    bare(x: number, z: number): boolean;
  } | null = null;
  private tiles = new Map<string, THREE.Mesh>();
  private spare: THREE.Mesh[] = [];
  private you = { value: new THREE.Vector2() };
  private mat: THREE.Material;
  private index: THREE.BufferAttribute;
  private cells = CELLS;
  private making: Making | null = null;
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
    this.index = this.grid();
  }

  private grid(): THREE.BufferAttribute {
    const idx: number[] = [];
    const w = this.cells + 1;
    for (let j = 0; j < this.cells; j++)
      for (let i = 0; i < this.cells; i++) {
        const a = j * w + i;
        idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
      }
    return new THREE.BufferAttribute(new Uint16Array(idx), 1);
  }

  /** Lays the sand in smaller pieces (`cells` along a tile's side), for a land with narrow shapes. */
  finer(cells: number) {
    for (const m of [...this.tiles.values(), ...this.spare]) {
      this.group.remove(m);
      m.geometry.dispose();
    }
    this.tiles.clear();
    this.spare = [];
    this.making = null;
    this.cells = cells;
    this.index = this.grid();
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
  /** The desert's own floor at a place, without its dunes. */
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
    const cell = TILE / this.cells;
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
    if (this.shape?.bare(x, z)) return 0;
    const { pond } = this;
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
    const n = this.cells;
    for (let b = 0; b <= n; b++)
      for (let a = 0; a <= n; a++) {
        const x = (i + a / n) * TILE;
        const z = (j + b / n) * TILE;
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

  /** The margin round a tile of its own land: a cell on every side, and more toward the sun. */
  private margin() {
    const [x, , z] = MARS_LIGHT;
    const far = (v: number) => Math.ceil(Math.abs(v) * SHADE) + 1;
    return {
      x0: x < 0 ? far(x) : 1,
      z0: z < 0 ? far(z) : 1,
      wide: this.cells + 2 + far(x),
      deep: this.cells + 2 + far(z),
    };
  }

  /** Works on a tile of its own land, `n` heights of it; gives it back once it lies there. */
  private make(m: Making, n: number): THREE.Mesh | null {
    const { x0, z0, wide, deep } = this.margin();
    const cell = TILE / this.cells;
    const all = wide * deep;
    for (const to = Math.min(all, m.done + n); m.done < to; m.done++) {
      const x = m.i * TILE + ((m.done % wide) - x0) * cell;
      const z = m.j * TILE + (Math.floor(m.done / wide) - z0) * cell;
      const { y, level } = this.read(x, z);
      m.high[m.done] = this.rise(x, z, y, level);
    }
    if (m.done < all) return null;
    const mesh = this.spare.pop() ?? this.blank();
    const { position, color, aLow, aTilt } = mesh.geometry.attributes as Record<
      string,
      THREE.BufferAttribute
    >;
    const [sx, sy, sz] = MARS_LIGHT;
    const flat = Math.hypot(sx, sz);
    const climb = (sy / flat) * cell;
    const at = (a: number, b: number) => m.high[(b + z0) * wide + a + x0];
    /** The same between the corners. */
    const over = (a: number, b: number) => {
      const [i, j] = [Math.floor(a), Math.floor(b)];
      const [u, v] = [a - i, b - j];
      return (
        (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
        (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
      );
    };
    let k = 0;
    for (let b = 0; b <= this.cells; b++)
      for (let a = 0; a <= this.cells; a++) {
        const x = m.i * TILE + a * cell;
        const z = m.j * TILE + b * cell;
        const { y, moss, level } = this.read(x, z);
        const h = at(a, b);
        const own = this.shape?.bare(x, z) ?? false;
        let shade = 0;
        // What stands toward the sun and higher than its ray keeps the light away.
        for (let d = 1; own && d < SHADE; d++) {
          const up = over(a + (sx / flat) * d, b + (sz / flat) * d) - h - climb * d;
          shade = Math.max(shade, Math.min(1, up / (0.25 + 0.12 * d)));
        }
        position.setXYZ(k, x, h, z);
        // Its own slopes stand in the light, and not the ones painted for the open desert.
        color.setXYZ(k, moss * this.wild(x, z), own ? Math.max(level, 0.9) : level, shade);
        aTilt.setXY(
          k,
          own ? (at(a + 1, b) - at(a - 1, b)) / (2 * cell) : 0,
          own ? (at(a, b + 1) - at(a, b - 1)) / (2 * cell) : 0,
        );
        aLow.setX(k, y);
        k++;
      }
    for (const a of [position, color, aLow, aTilt]) a.needsUpdate = true;
    mesh.geometry.computeBoundingSphere();
    mesh.visible = true;
    return mesh;
  }

  private blank(): THREE.Mesh {
    const n = (this.cells + 1) ** 2;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aLow', new THREE.BufferAttribute(new Float32Array(n), 1));
    geo.setAttribute('aTilt', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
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
    if (this.shape) {
      this.shaped(want, all);
      return;
    }
    for (const t of all ? want : want.slice(0, A_FRAME)) this.tiles.set(t.key, this.lay(t.i, t.j));
  }

  /** The same for a land of its own: a tile takes a few frames, so nothing stutters. */
  private shaped(want: { key: string; i: number; j: number }[], all: boolean) {
    const { wide, deep } = this.margin();
    const begin = ({ key, i, j }: { key: string; i: number; j: number }): Making => ({
      key,
      i,
      j,
      high: new Float32Array(wide * deep),
      done: 0,
    });
    if (all) {
      for (const t of want) this.tiles.set(t.key, this.make(begin(t), wide * deep) as THREE.Mesh);
      return;
    }
    if (!this.making || !want.some((t) => t.key === this.making?.key))
      this.making = want[0] ? begin(want[0]) : null;
    if (!this.making) return;
    const mesh = this.make(this.making, HEIGHTS);
    if (!mesh) return;
    this.tiles.set(this.making.key, mesh);
    this.making = null;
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
