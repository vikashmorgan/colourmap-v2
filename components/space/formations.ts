/**
 * The rock formations of Mars as drawn (docs/specs/drive-space.md, "Round 29"): hoodoos, natural
 * arches, yardangs, cross-bedded sandstone, honeycomb rock, basalt columns and desert roses. The
 * plan and the shapes are lib/art/mars-formations.ts. Each is one skin that runs down into the sand,
 * and wears the same stone, sand and moss as every other rock there (mars-rock.ts).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  COLUMN,
  FORMATIONS,
  type Formation,
  type FormationKind,
  PILLARS,
  reachOf,
  STYLES,
} from '@/lib/art/mars-formations';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { type Net, surfaceNet } from '@/lib/art/surface-net';
import { marsRock } from './mars-rock';
import { later } from './slices';

/** How wide a cell of the skin is up close (m, before the formation's scale); far off, twice that. */
const CELL: Record<FormationKind, number> = {
  hoodoos: 3.2,
  arch: 3.6,
  yardangs: 3.8,
  wave: 4,
  honeycomb: 2.5,
  columns: 9,
  rose: 1.9,
};
/** How far past its own edge a formation changes to its coarse skin (m). */
const FINE = 700;

/** What stone each style is, for marsRock: how finely bedded, and basalt (above 0) or rose (below). */
const STONE: Record<FormationKind, [number, number]> = {
  hoodoos: [0.9, 0],
  arch: [0.6, 0],
  yardangs: [0.75, 0],
  wave: [1, 0],
  honeycomb: [0.25, 0],
  columns: [0, 1],
  rose: [0, -1],
};

/** Six-sided pillars, jointed across, their tops tipped a little. */
export function pillars(): THREE.BufferGeometry {
  const pos: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) =>
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const corner = (k: number) => {
    const a = (k / 6 + 1 / 12) * Math.PI * 2;
    return [Math.cos(a) * COLUMN * 0.965, Math.sin(a) * COLUMN * 0.965];
  };
  for (const p of PILLARS) {
    const at = (k: number, y: number, grow: number, top: boolean) => {
      const [cx, cz] = corner(k);
      return [p.x + cx * grow, y + (top ? cx * p.tip[0] + cz * p.tip[1] : 0), p.z + cz * grow];
    };
    // Joints: each drum of the pillar is a little fatter at its middle than at its ends.
    const drums = Math.max(1, Math.round(p.h / 26));
    for (let k = 0; k < 6; k++) {
      for (let j = 0; j < drums; j++) {
        const [y0, y1] = [(j / drums) * p.h - (j ? 0 : 6), ((j + 1) / drums) * p.h];
        const ym = y0 + (y1 - y0) * 0.12;
        const last = j === drums - 1;
        quad(
          at(k, y0, 0.95, false),
          at(k, ym, 1, false),
          at(k + 1, ym, 1, false),
          at(k + 1, y0, 0.95, false),
        );
        quad(
          at(k, ym, 1, false),
          at(k, y1, 0.96, last),
          at(k + 1, y1, 0.96, last),
          at(k + 1, ym, 1, false),
        );
      }
      pos.push(...at(k, p.h, 0.96, true), p.x, p.h + 0.4, p.z, ...at(k + 1, p.h, 0.96, true));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // Darker toward the foot, where they crowd each other.
  const n = pos.length / 3;
  const bake = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    let deep = 0;
    for (const p of PILLARS)
      if (Math.hypot(p.x - x, p.z - z) < COLUMN * 1.9) deep = Math.max(deep, p.h - y);
    bake.set([1 - 0.75 * Math.min(1, deep / 40), 1 - 0.55 * Math.min(1, deep / 50), 0, 0], i * 4);
  }
  g.setAttribute('aBake', new THREE.BufferAttribute(bake, 4));
  return g;
}

/** A style's skin. The coarse one is read off the fine one's grid, which costs far less. */
function skinOf(
  kind: FormationKind,
  cell: number,
  field = STYLES[kind].field,
): { geo: THREE.BufferGeometry; net: Net } {
  const { half, high } = STYLES[kind];
  const net = surfaceNet(field, [-half[0], -4, -half[1]], [half[0], high, half[1]], cell);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(net.position, 3));
  geo.setIndex(new THREE.BufferAttribute(net.index, 1));
  geo.computeVertexNormals();
  return { geo, net };
}

/** The light at every corner: how open it is to the sky, and whether the rock shades itself. */
function lightOf(geo: THREE.BufferGeometry, look: Net['look'], yaw: number): THREE.BufferAttribute {
  const [p, n] = [geo.attributes.position, geo.attributes.normal];
  const sun = new THREE.Vector3(...MARS_LIGHT).applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);
  const out = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [a, b, c] = [n.getX(i), n.getY(i), n.getZ(i)];
    let shut = 0;
    for (const s of [4, 10, 22])
      shut += Math.max(0, 1 - Math.max(0, look(x + a * s, y + b * s, z + c * s)) / (s * 0.7)) / 3;
    let lit = 1;
    for (let s = 6; s < 170; s *= 1.45) {
      const gap = look(x + a * 3 + sun.x * s, y + b * 3 + sun.y * s, z + c * 3 + sun.z * s);
      lit = Math.min(lit, Math.max(0, 0.5 + (gap * 7) / s));
    }
    out.set([1 - 0.85 * shut, Math.min(1, lit), 0, 0], i * 4);
  }
  return new THREE.BufferAttribute(out, 4);
}

/** One formation's skin, lit for the way it is turned. */
function shaped(
  kind: FormationKind,
  yaw: number,
  base: ReturnType<typeof skinOf>,
  posts: () => THREE.BufferGeometry,
) {
  // The points are shared by every one of its kind; only the light is its own.
  const geo = base.geo.clone();
  geo.setAttribute('aBake', lightOf(base.geo, base.net.look, yaw));
  const parts = [geo];
  if (kind === 'columns') parts.push(posts());
  const all =
    parts.length > 1
      ? (mergeGeometries(
          parts.map((g) => (g.index ? g.toNonIndexed() : g)),
        ) as THREE.BufferGeometry)
      : geo;
  const count = all.attributes.position.count;
  const [bedded, tone] = STONE[kind];
  const uv = new Float32Array(count * 2);
  // Where the skin is the sand bank's own, marsRock is told so (see its uv).
  const at = base.geo.attributes.position;
  for (let i = 0; i < count; i++) uv.set([bedded, tone], i * 2);
  const heap = all.index || kind !== 'columns' ? at.count : (base.geo.index?.count ?? 0);
  for (let i = 0; i < heap; i++) {
    const k = all.index ? i : (base.geo.index?.getX(i) ?? i);
    const off = Math.abs(STYLES[kind].sand(at.getX(k), at.getY(k), at.getZ(k)));
    uv[i * 2] += 2 * Math.max(0, 1 - off / 3);
  }
  all.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return all;
}

/** Every formation on the plain. */
export function formations(ground: number, plan: Formation[] = FORMATIONS): THREE.Group {
  const group = new THREE.Group();
  const mat = marsRock();
  const skins = new Map<FormationKind, ReturnType<typeof skinOf>[]>();
  // One set of pillars does for every columns formation and both its skins.
  let posts: THREE.BufferGeometry | undefined;
  const pillarsOnce = () => {
    posts ??= pillars();
    return posts;
  };
  const skin = (kind: FormationKind) => {
    let made = skins.get(kind);
    if (!made) {
      const both: ReturnType<typeof skinOf>[] = [];
      later(() => both.push(skinOf(kind, CELL[kind])));
      later(() => both.push(skinOf(kind, CELL[kind] * 2.1, both[0].net.look)));
      skins.set(kind, both);
      made = both;
    }
    return made;
  };
  for (const f of plan) {
    const lod = new THREE.LOD();
    const reach = reachOf(f);
    const base = skin(f.kind);
    for (const k of [0, 1])
      later(() => {
        const mesh = new THREE.Mesh(shaped(f.kind, f.yaw, base[k], pillarsOnce), mat);
        lod.addLevel(mesh, k ? reach + FINE : 0, 0.05);
      });
    lod.position.set(f.x, ground, f.z);
    lod.rotation.y = f.yaw;
    lod.scale.setScalar(f.scale);
    lod.userData.formation = f.kind;
    group.add(lod);
  }
  return group;
}
