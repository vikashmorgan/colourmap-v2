/**
 * The crater city and the mesa towns, rebuilt in the copper domes' own metal and rock (docs/specs/
 * drive-space.md, "Round 24"). Asked 2026-12-24: "develop that now with those kinds of
 * architectures and textures", with a better mix of rock and building. The crater's wall is one
 * ring of layered rock, cut open on ore at its tunnel; the pulse runs from there through glass
 * tubes to the domes round the lake and out to the tower in it. The mesas are drums of the same
 * rock, and their bridges carry the pulse from town to town. Plan: lib/art/mars-towns.ts.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  bridgeAt,
  bridgeEnds,
  bridgeStrut,
  CRATER_OPEN,
  CRATER_SPIRE,
  CRATER_TOPS,
  CRATER_WORKS,
  MARS_CRATER,
  MARS_MESAS,
  MESA_BRIDGES,
  MESA_WORKS,
  type Mesa,
  mesaFace,
  mesaRock,
  mesaTop,
  type Works,
} from '@/lib/art/mars-towns';
import { cliffSlab, type Slab } from './cliff';
import { copperSkin, type Forge, halos, nearAndFar, type Shade } from './copper';
import {
  antennaMast,
  bandDome,
  domeCluster,
  domeTower,
  eyeDome,
  porthole,
  portholeDome,
  rockPod,
  stackDome,
  whips,
} from './flat-domes';
import { AIR, inAir } from './mars-air';
import { copperRing } from './mars-gates';
import { marsRock } from './mars-rock';
import { splitDome, tierDome } from './outposts';
import { later } from './slices';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type P = [number, number, number];

/** One building of the plan, standing where the plan says. */
function stand(f: Forge, w: Works) {
  f.at(w.x, w.y, w.z, w.turn, () => {
    if (w.kind === 'tower') {
      domeTower(f, w.r, w.h);
      f.at(w.r * 1.35, 0, w.r * 0.7, 0, () => whips(f, w.r * 0.7));
    } else if (w.kind === 'mast') antennaMast(f, w.h, w.r);
    else if (w.kind === 'cluster') domeCluster(f, w.r);
    else if (w.kind === 'tier') tierDome(f, w.r);
    else if (w.kind === 'split') splitDome(f, w.r);
    else if (w.kind === 'eye') eyeDome(f, w.r);
    else if (w.kind === 'stack') stackDome(f, w.r);
    else if (w.kind === 'port') portholeDome(f, w.r, 14);
    else bandDome(f, w.r);
  });
}

/** The metal, the lights and the glass all fade into the dust. */
const dusty = (m: THREE.Material) => {
  if (!m.userData.air) inAir(m, { key: `cliff-${m.type}` });
};

interface Ground {
  slab: Slab;
  at: P;
  boulders: number;
}

/** Everything of one town: its copper, then its rock in the copper's light. */
function town(
  works: (f: Forge) => void,
  slabs: Ground[],
  shades: Shade[],
  middle: P,
  reach: number,
) {
  const sun = V(...MARS_LIGHT);
  const group = new THREE.Group();
  const metal = inAir(copperSkin(), { key: 'cliff' });
  const f = nearAndFar(works, sun, shades, metal, V(...middle), reach, dusty);
  group.add(f.works);
  const rock = marsRock();
  rock.flatShading = true;
  const parts: THREE.BufferGeometry[] = [];
  const cut = ({ slab, at, boulders }: Ground) => {
    // A slab is made round its own middle, so the light is moved to it and not the slab to the light.
    const near = f.spills
      .map((s) => ({ ...s, at: s.at.clone().sub(V(...at)) }))
      .filter((s) => s.at.length() < s.reach + 1400);
    const own = shades.map(([x, y, z, r]): Shade => [x - at[0], y - at[1], z - at[2], r]);
    parts.push(cliffSlab(slab, sun, own, near, boulders).translate(...at));
  };
  for (const s of slabs) later(() => cut(s));
  later(() => {
    const stone = new THREE.Mesh(mergeGeometries(parts) as THREE.BufferGeometry, rock);
    for (const g of parts) g.dispose();
    stone.userData.rock = true;
    group.add(stone, halos(f.spills, AIR.uAirT));
  });
  return group;
}

const shadeOf = (w: Works): Shade => [w.x, w.y + w.r * 0.3, w.z, w.r * 0.85];

/* ── The crater city ────────────────────────────────────────── */

/** How far the wall's inner face stands from the middle at a height: wide at the foot. */
const WALL_FLARE = 34;
const wallAt = (y: number) =>
  MARS_CRATER.rim + 8 - WALL_FLARE * Math.max(0, 1 - y / MARS_CRATER.high) ** 1.7;

function craterWorks(f: Forge) {
  const c = MARS_CRATER;
  /** A place in the crater, by its angle from the tunnel, how far out, and how high. */
  const spot = (a: number, d: number, y: number): P => [
    c.x + Math.cos(c.gate + a) * d,
    y,
    c.z + Math.sin(c.gate + a) * d,
  ];
  for (const w of [...CRATER_WORKS, ...CRATER_TOPS]) stand(f, w);
  // Homes let into the inside of the wall, in loose rows behind the domes.
  for (let i = 0; i < 34; i++) {
    const a = 0.42 + (i / 34) * (TAU - 0.84);
    const y = [52, 88, 122][(i * 2) % 3] + 6 * Math.sin(i * 7);
    const [x, , z] = spot(a, wallAt(y), 0);
    f.at(x, y, z, -(c.gate + a) + Math.PI, () => rockPod(f, 26 + 9 * Math.sin(i * 5), 13));
  }
  // The tunnel: a copper ring each end of the cut, slimmer ones between, the pulse along them.
  const across = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2 - c.gate);
  for (let j = 0; j < 5; j++) {
    const end = j === 0 || j === 4;
    const [x, y, z] = spot(0, c.rim + c.thick * (j / 4), 62);
    f.at(x, y, z, across, () => {
      copperRing(f, end ? 62 : 58, end ? 9 : 2.6, end ? 'copper' : 'sand', undefined, 1.4);
      if (end) copperRing(f, 52, 0.9, 'sand', undefined, 1);
      for (const s of [-1, 1]) f.lamp(s * 40, 10, 0, 90, end ? 2 : 1.2, 0);
    });
  }
  for (const s of [-1, 1])
    for (const y of [40, 92]) {
      const w = Math.sqrt(Math.max(0, 66 ** 2 - (y - 62) ** 2)) * s;
      const side = (d: number, h: number): P => {
        const [x, , z] = spot(0, d, 0);
        return [x - Math.sin(c.gate) * w, h, z + Math.cos(c.gate) * w];
      };
      f.conduit([side(c.rim + c.thick + 14, y), side(c.rim + 60, y), side(c.rim - 14, y)], 2.4, {
        every: 26,
      });
    }
  // From the ore either side of it, round the foot of the wall behind the domes.
  for (const s of [-1, 1]) {
    const pts: P[] = [spot(s * 0.13, c.rim - 6, 44)];
    for (let i = 0; i <= 9; i++)
      pts.push(spot(s * (0.24 + i * 0.29), 478 + 5 * Math.sin(i * 2.3), i % 3 ? 9 : 14));
    f.conduit(pts, 3, { every: 34 });
  }
  // The bridge: from the far wall out to the tower in the lake, the pulse running under it.
  const s = CRATER_SPIRE;
  const [far, near] = [
    spot(Math.PI, c.rim + 10, s.bridge),
    spot(Math.PI, s.rock.r * 0.5, s.bridge),
  ];
  f.truss(V(...far), V(...near), 17, 1.6, 'sand');
  const deck = -(c.gate + Math.PI);
  f.at((far[0] + near[0]) / 2, s.bridge + 8, (far[2] + near[2]) / 2, deck, () => {
    const long = c.rim - s.rock.r * 0.5;
    f.box([long, 1.6, 15], [0, 0, 0], 'burnt');
    for (const q of [-1, 1]) f.box([long, 0.9, 0.9], [0, 4, q * 7.2], 'neon');
  });
  for (const d of [190, 300, 410]) {
    const [x, , z] = spot(Math.PI, d, 0);
    f.shaft([11, 6, s.bridge - 8], [x, 0, z], 'copper', { seg: 18, plate: 7 });
    f.shaft([9, 11, 6], [x, s.bridge - 14, z], 'sand', { seg: 18 });
    f.lamp(x, s.bridge - 18, z, 70, 1.2, 0);
  }
  f.conduit(
    [470, 380, 290, 200, 110, 70].map((d) => spot(Math.PI, d, s.bridge - 14)),
    2.8,
    { every: 40 },
  );
  // The tower in the water, on a rock of its own.
  f.at(c.x, s.rock.h - 2, c.z, deck, () => domeTower(f, s.r, s.high - s.rock.h));
}

export function craterCity(): THREE.Group {
  const c = MARS_CRATER;
  const s = CRATER_SPIRE;
  const slabs = [
    {
      slab: {
        x0: -c.thick / 2,
        x1: c.thick / 2,
        z0: (c.gate + CRATER_OPEN) * (c.rim + c.thick),
        z1: (c.gate + TAU - CRATER_OPEN) * (c.rim + c.thick),
        high: c.high,
        seed: 611,
        ore: 'both' as const,
        flare: WALL_FLARE,
        bend: c.rim + c.thick,
        back: 15,
      },
      at: [c.x, 0, c.z] as P,
      boulders: 60,
    },
    {
      slab: {
        x0: -s.rock.r,
        x1: s.rock.r,
        z0: -s.rock.r,
        z1: s.rock.r,
        high: s.rock.h,
        seed: 640,
        round: s.rock.r - 1,
        flare: 14,
        back: 12,
        seam: [0.3, 0.12] as [number, number],
      },
      at: [c.x, 0, c.z] as P,
      boulders: 0,
    },
  ];
  const shades = [...CRATER_WORKS, ...CRATER_TOPS].map(shadeOf);
  const group = town(craterWorks, slabs, shades, [c.x, 80, c.z], c.rim + c.thick);
  group.userData.crater = true;
  return group;
}

/* ── The mesa towns ─────────────────────────────────────────── */

function mesaWorks(f: Forge) {
  for (const w of MESA_WORKS) stand(f, w);
  MARS_MESAS.forEach((m, i) => {
    const face = (y: number) => mesaFace(m, y);
    // Homes round the upper half, a balcony dome among them.
    for (let j = 0; j < 15; j++) {
      const a = (j / 15) * TAU + i;
      const y = m.h * (0.5 + 0.14 * (j % 3));
      f.at(m.x + Math.cos(a) * face(y), y, m.z + Math.sin(a) * face(y), -a, () =>
        rockPod(f, 24 + 8 * Math.sin(j * 5 + i), 13),
      );
    }
    // The pulse comes up out of the sand, up the open seam and over the edge into the town.
    const a = 0.25 * TAU;
    for (const k of [-0.05, 0.05]) {
      const up = (y: number, d = 5): P => [
        m.x + Math.cos(a + k) * (face(y) + d),
        y,
        m.z + Math.sin(a + k) * (face(y) + d),
      ];
      f.conduit(
        [up(-4, 50), up(20, 26), up(m.h * 0.35), up(m.h * 0.7), up(m.h * 0.94), up(m.h, -22)],
        2.6,
        { every: 34 },
      );
    }
  });
  for (const pair of MESA_BRIDGES) mesaBridge(f, ...pair);
}

/**
 * A long arch of truss from the top of one mesa to the top of another, a lit deck on it and the pulse
 * under it. Each end lies on a copper block let into the rock, runs down a ramp into the town, and is
 * held up by a strut from the cliff below.
 */
function mesaBridge(f: Forge, i: number, j: number) {
  const [a, b] = bridgeEnds(i, j).map((p) => V(...p));
  const along = V(b.x - a.x, 0, b.z - a.z);
  along.normalize();
  const side = V(-along.z, 0, along.x);
  const at = (u: number, up = 0) => V(...bridgeAt(i, j, u)).add(V(0, up, 0));
  /** The deck between two points of the arch: two boards and a line of light at each edge. */
  const deck = (p: THREE.Vector3, q: THREE.Vector3) => {
    for (const k of [-1, 1]) {
      const off = (d: number, up: number) =>
        side
          .clone()
          .multiplyScalar(k * d)
          .setY(up);
      f.bar(p.clone().add(off(8, 11)), q.clone().add(off(8, 11)), 1, 'neon');
      f.bar(p.clone().add(off(4, 9)), q.clone().add(off(4, 9)), 6, 'burnt');
    }
  };
  const n = 12;
  for (let s = 0; s < n; s++) {
    const [p, q] = [at(s / n), at((s + 1) / n)];
    f.truss(p, q, 18, 1.6, 'sand');
    deck(p, q);
    if (s) f.lamp(p.x, p.y + 14, p.z, 90, 1.3, 0);
  }
  f.conduit(
    Array.from({ length: n + 1 }, (_, s) => at(s / n, -14).toArray() as P),
    2.8,
    { every: 48 },
  );
  for (const [end, m, k] of [
    [a, MARS_MESAS[i], 1],
    [b, MARS_MESAS[j], -1],
  ] as const) {
    const out = along.clone().multiplyScalar(k);
    const top = mesaTop(m);
    f.at(end.x, top - 22, end.z, Math.atan2(-out.z, out.x), () => {
      f.box([34, 44, 34], [0, 0, 0], 'copper', { taper: 0.86 });
      f.box([32, 3, 32], [0, 43, 0], 'sand');
      for (const s of [-1, 1]) {
        f.box([8, 36, 7], [0, 44, s * 14], 'copper', { taper: 0.8 });
        f.at(4, 62, s * 14, 0, () => porthole(f, 2));
      }
      f.box([7, 5, 36], [0, 78, 0], 'burnt');
      f.box([0.9, 0.9, 30], [3.9, 77, 0], 'neon');
    });
    f.lamp(end.x, end.y + 30, end.z, 80, 1.4, 0);
    deck(
      end,
      end
        .clone()
        .addScaledVector(out, -m.r * 0.2)
        .setY(top - 14),
    );
    // The strut: from deep in the cliff up to the arch.
    const [root, head] = k > 0 ? bridgeStrut(i, j) : bridgeStrut(j, i);
    f.truss(V(...root), V(...head), 12, 1.5, 'sand');
  }
}

export function mesaTowns(): THREE.Group {
  const slabs = MARS_MESAS.map((m, i): Ground => {
    const { R, flare } = mesaRock(m);
    const slab: Slab = {
      x0: -R,
      x1: R,
      z0: -R,
      z1: R,
      high: m.h,
      seed: 700 + i * 31,
      round: R - 1,
      flare,
      back: 13,
      seam: [0.31, 0.05],
    };
    return { slab, at: [m.x, 0, m.z] as P, boulders: 22 };
  });
  const group = town(mesaWorks, slabs, MESA_WORKS.map(shadeOf), [1900, 200, -2100], 850);
  group.userData.mesas = true;
  return group;
}
