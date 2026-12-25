/**
 * The city of hanging rocks, drawn (plan: lib/art/jungle-city.ts; docs/specs/drive-space.md, "The
 * jungle side"): the rocks with their beds and hanging teeth, houses heaped on them and down them,
 * gardens on the roofs, vines off the edges, pyrite grown out of the straight ones, long arched
 * bridges from each to the next, and the red spilling from all of it into the pool.
 */

import * as THREE from 'three';
import type { Tree, TreeKind } from '@/lib/art/jungle';
import {
  BRIDGES,
  HOUSES,
  onBridge,
  ROCKS,
  type Rock,
  rockSide,
  rockY,
  SPILLS,
  square,
} from '@/lib/art/jungle-city';
import { CITY, dice, PUMPS } from '@/lib/art/jungle-land';
import { Forge, type Spill } from './copper';
import { inMist, SHADE_LAYER } from './jungle-air';
import { houses, lampOf } from './jungle-houses';
import { grove, rockSkin, type Vine, vines } from './jungle-plants';
import { cascade, fallSkin, redGlass, tubeGeometry, type Vent } from './jungle-red';
import { carved, hangingCrystal, STAND, stoneRing, Yard } from './jungle-stone';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** The rocks themselves, all one mesh: sides from the lowest tooth up, and a gently worn top. */
function rockMesh(): THREE.Mesh {
  const [pos, index]: number[][] = [[], []];
  for (const p of ROCKS) {
    const base = pos.length / 3;
    const [rows, round] = p.ring === 2 ? [26, 34] : [40, 56];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < round; i++) {
        const u = j / rows;
        const a = (i / round) * TAU;
        const d = rockSide(p, u, a);
        // Teeth hang from the underside, longest in the middle.
        const tooth = Math.max(0, 0.72 - u) * p.deep * 0.34 * Math.sin(a * 5 + p.seed) ** 2;
        pos.push(p.x + Math.cos(a) * d, rockY(p, u) - tooth, p.z + Math.sin(a) * d);
        if (j < rows) {
          const [k, n] = [base + j * round, (i + 1) % round];
          index.push(k + i, k + i + round, k + n, k + n, k + i + round, k + n + round);
        }
      }
    const mid = pos.length / 3;
    pos.push(p.x, p.top + 1.5, p.z);
    for (let i = 0; i < round; i++)
      index.push(base + rows * round + i, mid, base + rows * round + ((i + 1) % round));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    // Threads of ore glow in it, and the planet's breath goes up through them.
    rockSkin(
      'hanging',
      `{ float v = abs(cFbm(vAirP * 0.021 + 11.0) - 0.5); float vein = smoothstep(0.010, 0.0, v) * smoothstep(0.45, 0.6, cFbm(vAirP * 0.008)) * (1.0 - green);
         float b = marsBreath(uAirT, length(vAirP - vec3(${CITY.x.toFixed(1)}, -320.0, 0.0)) / 36.0);
         totalEmissiveRadiance += vec3(1.0, 0.26, 0.05) * vein * (0.18 + 1.5 * b);
         vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 0.42, 0.24) * (0.35 + 0.65 * max(-wn.y, 0.0)) * (0.55 + 0.6 * b) * 0.55; }`,
    ),
  );
  m.layers.enable(SHADE_LAYER);
  m.userData.rocks = ROCKS.length;
  return m;
}

/** Cubes of old gold grown out of the straight rocks: at their shoulders, and hanging under them. */
function pyrite(): THREE.InstancedMesh {
  const r = dice(515);
  const spots: THREE.Matrix4[] = [];
  const o = new THREE.Object3D();
  for (const p of ROCKS.filter((q) => q.straight))
    for (let c = 0; c < (p.ring ? 7 : 16); c++) {
      const a = r() * TAU;
      const u = c % 3 ? 0.3 + 0.35 * r() : 0.75 + 0.2 * r();
      const d = rockSide(p, u, a);
      // One lattice for a whole cluster, as it grows.
      const turn = new THREE.Euler(0, Math.round(r() * 3) * 0.2, u < 0.7 ? 0.35 * (r() - 0.5) : 0);
      const lattice = new THREE.Matrix4()
        .makeRotationFromEuler(turn)
        .setPosition(p.x + Math.cos(a) * d * 0.95, rockY(p, u), p.z + Math.sin(a) * d * 0.95);
      const big = (p.ring === 2 ? 9 : 16) * (0.7 + 0.6 * r());
      for (let k = 0; k < 9; k++) {
        const s = big * (k ? 0.25 + 0.5 * r() : 1);
        const step = big * 0.55;
        o.position.set(
          Math.round((r() - 0.5) * 3) * step,
          Math.round((r() - 0.6) * 3) * step,
          Math.round((r() - 0.5) * 3) * step,
        );
        o.scale.setScalar(s);
        o.updateMatrix();
        spots.push(lattice.clone().multiply(o.matrix));
      }
    }
  const mat = inMist(
    new THREE.MeshStandardMaterial({ color: '#a8854c', metalness: 0.55, roughness: 0.4 }),
    {
      key: 'pyrite',
      attributes: 'varying vec3 vCube; varying vec3 vFace;',
      vertex: 'vCube = position; vFace = normal;',
      pars: 'varying vec3 vCube; varying vec3 vFace;',
      // Fine lines on each face, turned a quarter from the next, as real pyrite has.
      colour: `vec3 fa = abs(vFace); float way = fa.x > 0.5 ? vCube.y : fa.y > 0.5 ? vCube.z : vCube.x;
        float w = fwidth(way) * 40.0; float line = 0.5 + 0.5 * sin(way * 240.0); diffuseColor.rgb *= mix(1.0, 0.66 + 0.5 * line, 1.0 - smoothstep(0.4, 1.6, w));
        diffuseColor.rgb *= 0.72 + 0.5 * airNoise(vAirP.xz * 0.21 + vAirP.y * 0.17);`,
      emissive: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.30, 0.20, 0.13);',
      rim: 0.7,
      metal: true,
    },
  );
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, spots.length);
  spots.forEach((s, i) => {
    m.setMatrixAt(i, s);
  });
  m.computeBoundingSphere();
  m.layers.enable(SHADE_LAYER);
  m.userData.pyrite = spots.length;
  return m;
}

/** A long stone arch, its deck held off a copper bow by posts, with the red running under it. */
function bridges(y: Yard, glass: THREE.BufferGeometry[]) {
  const [s, c] = [y.stone, y.copper];
  BRIDGES.forEach((b, k) => {
    const [from, to] = [V(...b.from), V(...b.to)];
    const flat = Math.hypot(to.x - from.x, to.z - from.z);
    const turn = Math.atan2(-(to.z - from.z), to.x - from.x);
    const n = Math.max(6, Math.round(flat / 9));
    // How far the bow hangs under the deck: deep at its feet, close at the crown.
    const under = (t: number) => 2.2 + flat * 0.13 * (2 * t - 1) ** 2;
    const at = (t: number) => V(...onBridge(b, t));
    for (let i = 0; i < n; i++) {
      const [p, q] = [at(i / n), at((i + 1) / n)];
      const mid = p.clone().add(q).multiplyScalar(0.5);
      const l = p.distanceTo(q);
      const tilt = Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z));
      const way = new THREE.Quaternion()
        .setFromAxisAngle(V(0, 1, 0), turn)
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), tilt));
      y.at(mid.x, mid.y, mid.z, way, () => {
        s.box([l * 1.04, 1.7, b.w * 2], [0, -1.7, 0], i % 2 ? 'sand' : 'copper', { plate: 4 });
        for (const e of [-1, 1]) {
          s.box([l * 1.03, 1.5, 0.9], [0, 0, e * (b.w - 0.4)], 'burnt', { plate: 4 });
          if (i % 2) s.box([1.3, 2.7, 1.3], [0, 0, e * (b.w - 0.4)], 'sand');
        }
      });
      const t = (i + 0.5) / n;
      for (const e of [-1, 1]) {
        const side = V(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(e * b.w * 0.62);
        const [u, v] = [i / n, (i + 1) / n].map((q2) =>
          at(q2)
            .add(side)
            .add(V(0, -under(q2), 0)),
        );
        c.bar(u, v, b.w * 0.2, 'copper');
        c.bar(
          at(t)
            .add(side)
            .add(V(0, -1, 0)),
          at(t)
            .add(side)
            .add(V(0, -under(t), 0)),
          0.6,
          'burnt',
        );
      }
      if (i % 4 === 2) {
        const p2 = at(t);
        const e = V(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(
          (i % 8 === 2 ? 1 : -1) * (b.w - 0.4),
        );
        c.bar(
          p2.clone().add(e),
          p2
            .clone()
            .add(e)
            .add(V(0, 5.5, 0)),
          0.35,
          'burnt',
        );
        y.at(p2.x + e.x, p2.y + 6, p2.z + e.z, 0, () => {
          c.turned(Forge.curve(0.9, 1, -1.5, 1.5, 5), [0, 0, 0], 'window', { seg: 8 });
          c.lamp(0, 0, 0, 24, 1, 7);
        });
      }
    }
    if (b.w > 3.5) {
      const line = Array.from({ length: 9 }, (_, i) => at(i / 8).add(V(0, -3.4, 0)));
      glass.push(tubeGeometry(line, 1.3, k * 53).g);
    }
  });
}

/** What stands in the middle: on the great rock a small stepped temple under a ring; on the six a
 * gold dome on columns. */
function squares(y: Yard) {
  const [s, c] = [y.stone, y.copper];
  for (const p of ROCKS.filter((q) => q.ring < 2)) {
    y.at(p.x, p.top, p.z, Math.atan2(CITY.x + 300 - p.x, -p.z), () => {
      if (p.ring === 0) {
        for (let k = 0; k < 4; k++) {
          const w = 74 - k * 15;
          s.box([w, 10, w], [0, k * 11 - 2, 0], k % 2 ? 'copper' : 'sand', {
            taper: 0.95,
            plate: 5,
          });
          carved(s, [w * 0.97, 2.4, w * 0.97], [0, k * 11 + 7.4, 0], 'burnt');
        }
        for (let i = 0; i < 12; i++) s.box([12, 40 - i * 3.3, 2.6], [0, 0, 15 + i * 2.4], 'burnt');
        y.at(0, 72, 0, STAND, () => {
          stoneRing(s, 27, 7, 8, 28);
          c.gilded(() => c.hoop(22.5, 0.9, 0, 'copper'));
          c.hoop(21.4, 0.3, 0, 'neon');
        });
        c.lamp(0, 72, 6, 90, 1.8, 50);
      } else {
        s.shaft([p.r * 0.24, p.r * 0.23, 3], [0, 0, 0], 'burnt');
        s.round(9, () => s.shaft([1.3, 1, 12], [p.r * 0.19, 3, 0], 'sand', { seg: 8 }));
        c.shaft([p.r * 0.13, p.r * 0.13, 12], [0, 3, 0], 'window', { seg: 16 });
        c.gilded(() =>
          c.turned(Forge.curve(p.r * 0.225, 0.85, 0, Math.PI / 2), [0, 15, 0], 'copper', {
            seg: 28,
          }),
        );
        c.lamp(0, 9, p.r * 0.2, 60, 1.4, 30);
      }
    });
  }
}

/** The jungle that has taken the city back: gardens in the squares, crowns between the roofs, trees
 * holding to the sides. */
function gardens(): { trees: Tree[]; hung: Vine[] } {
  const r = dice(88);
  const trees: Tree[] = [];
  const hung: Vine[] = [];
  const kinds: TreeKind[] = ['crown', 'crown', 'halo', 'parasol', 'crown', 'curl', 'spire'];
  const tree = (p: Rock, x: number, y: number, z: number, h: number) =>
    trees.push({
      kind: kinds[Math.floor(r() * kinds.length)],
      x,
      y,
      z,
      h,
      turn: r() * TAU,
      tint: r() * 0.7,
    });
  for (const p of ROCKS) {
    const n = Math.round(p.r * (p.ring ? 0.42 : 0.62));
    for (let i = 0; i < n; i++) {
      const a = r() * TAU;
      const edge = rockSide(p, 1, a);
      const d = i % 3 ? edge * (0.4 + 0.55 * r()) : square(p) * (0.62 + 0.35 * r());
      tree(p, p.x + Math.cos(a) * d, p.top - 1, p.z + Math.sin(a) * d, 17 + 15 * r());
    }
    for (let i = 0; i < p.r * 0.7; i++) {
      const a = r() * TAU;
      const u = 0.6 + 0.36 * r();
      const d = rockSide(p, u, a) * 0.97;
      tree(p, p.x + Math.cos(a) * d, rockY(p, u) - 5, p.z + Math.sin(a) * d, 10 + 11 * r());
    }
    for (let i = 0; i < p.r * 0.75; i++) {
      const a = r() * TAU;
      const u = i % 3 ? 0.97 : 0.4 + 0.45 * r();
      const d = rockSide(p, u, a) * 1.01;
      hung.push({
        at: [p.x + Math.cos(a) * d, rockY(p, u), p.z + Math.sin(a) * d],
        long: (24 + 60 * r()) * (p.ring ? 0.8 : 1.3),
      });
    }
  }
  return { trees, hung };
}

export interface City {
  group: THREE.Group;
  spills: Spill[];
  vents: Vent[];
  update(t: number): void;
}

/** The whole hanging city. */
export function jungleCity(light = false): City {
  const group = new THREE.Group();
  const y = new Yard(light);
  const glass: THREE.BufferGeometry[] = [];
  bridges(y, glass);
  squares(y);
  const { trees, hung } = gardens();
  // Up from the pumps, and out to the lake again: the red's way in.
  const low = ROCKS[2];
  glass.push(
    tubeGeometry(
      [
        V(PUMPS.x - 46, PUMPS.y + 62, PUMPS.z - 8),
        V(PUMPS.x - 90, 110, PUMPS.z - 20),
        V((PUMPS.x + low.x) / 2 - 20, 150, (PUMPS.z + low.z) / 2),
        V(low.x + low.r * 0.9, low.top - 26, low.z),
        V(low.x + low.r * 0.3, low.top + 2, low.z),
      ],
      4.4,
    ).g,
  );
  HOUSES.forEach((h, i) => {
    if (i % 9 === 0)
      y.copper.spills.push({ at: lampOf(h), reach: 0.1, power: 0, halo: 9 + 8 * h.tint, blink: 0 });
  });
  const { group: built, spills } = y.finish();
  group.add(
    rockMesh(),
    pyrite(),
    built,
    houses(HOUSES, V(CITY.x, 280, CITY.z), 900, light),
    grove(trees, light, 330),
    vines(hung),
  );
  const red = redGlass();
  for (const g of glass) group.add(new THREE.Mesh(g, red));
  const falling = fallSkin();
  SPILLS.forEach(({ at, way, w }, i) => {
    group.add(new THREE.Mesh(cascade(at, way, w, 0, i * 71), falling));
  });
  const crystal = hangingCrystal(24, 6);
  crystal.group.position.set(CITY.x, ROCKS[0].top + 150, CITY.z);
  group.add(crystal.group);
  return {
    group,
    spills,
    vents: SPILLS.map(({ at, way, w }) => {
      const out = 4 + 1.1 * Math.sqrt(at[1]);
      return {
        at: V(at[0] + Math.cos(way) * out, 2, at[2] + Math.sin(way) * out),
        r: w * 1.6,
        up: 70,
        n: 8,
        rose: 0.8,
      };
    }),
    update: crystal.update,
  };
}
