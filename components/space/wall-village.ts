/**
 * The wall village, drawn (docs/specs/drive-space.md, "Round 58: the wall village"): streets, homes,
 * stairs, the glass lift in the old ore hoist, bridges, cables, cloth, the square and its lanterns.
 * Plan: lib/art/wall-village.ts. Everything that stands still is a few meshes; the people are one
 * instanced drawing, the lanterns another.
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_LIGHT, MARS_WIND } from '@/lib/art/mars-light';
import { bowAt, CLIFF_GAP, MARS_CLIFF } from '@/lib/art/mars-towns';
import { townBeat } from '@/lib/art/town-beat';
import {
  EDGE,
  edgeAt,
  type Face,
  FLIGHT,
  HEARTH,
  HOME_UP,
  LIFT,
  LIFT_STOPS,
  LOOKOUT,
  liftAt,
  onFace,
  ROOTS,
  SQUARES,
  STREETS,
  type Stairs,
  type Street,
  stationWayAt,
  TOP,
  VILLAGE_BRIDGES,
  VILLAGE_HOMES,
  VILLAGE_STAIRS,
  VILLAGE_STREETS,
  type VillageHome,
  WALL_HALF,
} from '@/lib/art/wall-village';
import { bowed, bowLine } from './cliff-city';
import { ClothLot } from './cloth';
import { COPPER, copperSkin, Forge, halos, nearAndFar, type Tone } from './copper';
import { clearGlass } from './deep-mine-skin';
import { rockPod } from './flat-domes';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { fires } from './mars-fire';
import { chance } from './mars-land';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const X = MARS_CLIFF.x;
const MID = CLIFF_GAP.z;

/** Warm chrome: the same sand and copper, polished until the sky slides over it. */
const CHROME: Record<Tone, string> = {
  sand: '#ecbd86',
  copper: '#d99a66',
  burnt: '#a87452',
  iron: '#4a3426',
};

/** Builds with +x straight out of a face, z along it, y over the floor. */
type Place = { at(x: number, y: number, z: number, turn: number, build: () => void): void };
function facing(f: Place, face: Face, along: number, y: number, build: () => void) {
  const [x, , z] = onFace(face, 0, 0, along);
  f.at(x, y, z, { front: 0, south: HALF, north: -HALF }[face], build);
}
/** `along` grows the other way in the north face's own frame. */
const runs = (face: Face) => (face === 'north' ? -1 : 1);

/* ── Streets ────────────────────────────────────────────────── */

/** A flat deck between the rock and a curved edge, its corners given as [out, along]. */
function deck(f: Forge, edge: [number, number][], back: number, y: number, deep: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const quad = (p: V3[], u: [number, number][]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(...p[i]);
      uv.push(u[i][0] / 6, u[i][1] / 4.2);
    }
  };
  for (let i = 0; i + 1 < edge.length; i++) {
    const [[a, p], [b, q]] = [edge[i], edge[i + 1]];
    quad(
      [
        [back, y, p],
        [back, y, q],
        [b, y, q],
        [a, y, p],
      ],
      [
        [p, back],
        [q, back],
        [q, b],
        [p, a],
      ],
    );
    quad(
      [
        [a, y - deep, p],
        [b, y - deep, q],
        [back, y - deep, q],
        [back, y - deep, p],
      ],
      [
        [p, a],
        [q, b],
        [q, back],
        [p, back],
      ],
    );
    quad(
      [
        [a, y, p],
        [b, y, q],
        [b, y - deep, q],
        [a, y - deep, p],
      ],
      [
        [p, 0],
        [q, 0],
        [q, deep],
        [p, deep],
      ],
    );
  }
  for (const [k, turn] of [
    [0, 1],
    [edge.length - 1, -1],
  ]) {
    const [a, p] = edge[k];
    const c: V3[] = [
      [back, y, p],
      [a, y, p],
      [a, y - deep, p],
      [back, y - deep, p],
    ];
    quad(turn > 0 ? c : c.reverse(), [
      [back, 0],
      [a, 0],
      [a, deep],
      [back, deep],
    ]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // Walked dark, so what stands on it is lighter than it is.
  const c = new THREE.Color(COPPER.burnt).multiplyScalar(0.62);
  const one = mergeVertices(g);
  const own = new Float32Array(one.attributes.position.count * 3);
  for (let i = 0; i < own.length; i += 3) own.set([c.r, c.g, c.b], i);
  f.add(one, 'burnt', own);
}
type V3 = [number, number, number];

/** A handrail through some places on a deck: posts, a rail, and a line of light under the edge. */
function railing(f: Forge, pts: V3[], { lit = true, post = 9 } = {}) {
  let gone = 0;
  let next = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [V(...pts[i]), V(...pts[i + 1])];
    const l = a.distanceTo(b);
    f.bar(a.clone().setY(a.y + 2.6), b.clone().setY(b.y + 2.6), 0.42, 'sand', 5);
    f.bar(a.clone().setY(a.y + 1.4), b.clone().setY(b.y + 1.4), 0.2, 'copper', 4);
    if (lit) f.bar(a.clone().setY(a.y - 1.4), b.clone().setY(b.y - 1.4), 0.42, 'neon');
    while (next <= gone + l) {
      const p = a.clone().lerp(b, (next - gone) / l);
      f.bar(p, p.clone().setY(p.y + 2.7), 0.3, 'sand');
      next += post;
    }
    gone += l;
  }
}

/** The gaps in a street's railing: where stairs, bridges, the lift and the station's way join it. */
function gaps(s: Street): [number, number][] {
  const y = STREETS[s.level];
  if (s.face !== 'front')
    return VILLAGE_BRIDGES.filter((b) => b.y === y).map((b) => [X + b.out - 7, X + b.out + 7]);
  const out: [number, number][] = [];
  for (const q of VILLAGE_STAIRS)
    if (q.y0 === y || q.y1 === y) out.push(q.way > 0 ? [q.z - 8, q.z + 2] : [q.z - 2, q.z + 8]);
  for (const z of LIFT.z) out.push([z - 8, z + 8]);
  const way = stationWayAt(1);
  if (y === way[1]) out.push([way[2] - 6, way[2] + 6]);
  return out;
}

/** Whether there is rock straight behind a place on a face; past the canyon's corners there is none. */
const rockBehind = (face: Face, along: number) =>
  face === 'front' ? along > MID + 88 || along < MID - 88 : along < X - 34;

function street(f: Forge, s: Street) {
  const y = STREETS[s.level];
  const k = runs(s.face);
  facing(f, s.face, 0, 0, () => {
    // Close steps where the edge swells round a dome, long ones where it runs straight.
    const spots = [s.a];
    for (let z = s.a; z < s.b; ) {
      z = Math.min(
        s.b,
        z + (edgeAt(s, z + 5) > EDGE[s.face] || edgeAt(s, z) > EDGE[s.face] ? 5 : 11),
      );
      spots.push(z);
    }
    if (k < 0) spots.reverse();
    // In a face's own frame `along` starts from the face's origin.
    const here = (z: number) => z * k;
    const edge = spots.map((z): [number, number] => [edgeAt(s, z), here(z)]);
    deck(f, edge, -ROOTS, y, 2.2);
    const open = gaps(s);
    let run: V3[] = [];
    const flush = () => {
      if (run.length > 1) railing(f, run);
      run = [];
    };
    for (const z of spots) {
      if (open.some(([a, b]) => z > a && z < b)) flush();
      else run.push([edgeAt(s, z) - 0.6, y, here(z)]);
    }
    flush();
    // Brackets back into the rock, and a lamp on a post by each.
    const n = Math.max(1, Math.round((s.b - s.a) / 34));
    for (let i = 0; i < n; i++) {
      const z = s.a + ((i + 0.5) / n) * (s.b - s.a);
      const e = edgeAt(s, z);
      if (rockBehind(s.face, z))
        f.bar(V(e - 3, y - 2, here(z)), V(-72, y - 46, here(z)), 1.5, 'copper', 6);
      if (open.some(([a, b]) => z > a - 3 && z < b + 3)) continue;
      f.bar(V(e - 1, y, here(z)), V(e - 1, y + 7.4, here(z)), 0.4, 'iron');
      f.shaft([1.5, 0.3, 1], [e - 1, y + 8.4, here(z)], 'iron', { seg: 10 });
      if (!f.coarse)
        f.add(new THREE.SphereGeometry(0.75, 8, 6).translate(e - 1, y + 8.1, here(z)), 'neon');
      f.lamp(e - 3, y + 7, here(z), 34, 1.1, 11);
    }
    // The conduit the pulse runs through, under the deck, with drops up to the homes.
    const line = spots.filter((_, i) => i % 3 === 0 || i === spots.length - 1);
    if (line.length > 1)
      f.conduit(
        line.map((z): V3 => [EDGE[s.face] - 7, y - 4.4, here(z)]),
        0.9,
        { from: s.level * 40, every: 26 },
      );
  });
}

/* ── Homes ──────────────────────────────────────────────────── */

const placed = (g: THREE.BufferGeometry, x: number, y: number, z: number, turn = 0) =>
  g.rotateY(turn).translate(x, y, z);

const TURN: Record<Face, number> = { front: 0, south: HALF, north: -HALF };
/** Where a home's middle stands. In the canyon the face is the rock itself, so it sits further out. */
const homeAt = (h: VillageHome) =>
  onFace(h.face, h.face === 'front' ? -7 : 6, STREETS[h.level] + HOME_UP, h.along);

/** The lit room behind a glass front: a warm wall, a floor, a bed, a table, a round lamp. */
function room(f: Forge, w: number) {
  const r = 10;
  f.box([1, 12, w - 8], [-6.5, -5.5, 0], 'window');
  f.box([13, 0.8, w - 7], [0, -6.4, 0], 'burnt');
  f.box([13, 0.6, w - 7], [0, 6.4, 0], 'iron');
  // Two floors' worth of living, seen dark against the light.
  f.box([5, 1.6, 9], [0, -5.6, -w * 0.28], 'iron');
  f.box([3.4, 3, 3.4], [2, -5.6, w * 0.08], 'burnt');
  f.box([1.4, 9, 4.5], [-5.4, -5.6, w * 0.26], 'iron');
  for (const z of [-0.12, 0.2]) {
    f.bar(V(0, 6.4, z * w), V(0, 3.4, z * w), 0.2, 'iron');
    f.at(0, 2.2, z * w, 0, () => f.shaft([1.3, 0.5, 1.4], [0, 0, 0], 'neon', { seg: 10 }));
  }
  f.lamp(r + 8, 0, 0, 58, 2, 26);
}

/** Chrome caps and hoops for a glass home `w` long. */
function glassFrame(f: Forge, w: number) {
  const r = 12.4;
  const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
  f.at(0, 0, 0, q, () => {
    for (const s of [-1, 1]) {
      const cap = Forge.curve(r, 0.62, 0, HALF, 8).map(([x, y]): [number, number] => [x, y]);
      f.at(
        0,
        s * (w / 2 - 3),
        0,
        s > 0 ? 0 : new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI),
        () => f.turned(cap, [0, 0, 0], 'sand', { seg: 32, plate: 9 }),
      );
    }
    for (let i = 0; i <= 4; i++)
      f.hoop(r * 1.02, i % 4 ? 0.5 : 1.1, -w / 2 + 3 + (i / 4) * (w - 6), 'sand', 0, TAU, 32);
  });
}

function homes(f: Forge) {
  for (const h of VILLAGE_HOMES) {
    const p = homeAt(h);
    f.at(p[0], p[1], p[2], TURN[h.face], () =>
      h.kind === 'pod' ? rockPod(f, h.w, 20) : room(f, h.w),
    );
  }
}

/** What a Rebel mends a wall with: sheets off old ships, no two from the same one. */
const SHEETS = ['#7c2a1c', '#a98f74', '#5c3524', '#8f5c38', '#3f2a20', '#64141c'];

/** Sheets riveted over a wall `w` wide and `h` high that faces +x, standing on y = 0. */
function patched(f: Forge, w: number, h: number, seed: number, share = 0.7) {
  const r = chance(seed * 97 + 13);
  const [nw, nh] = [Math.max(2, Math.round(w / 4.6)), Math.max(2, Math.round(h / 4.4))];
  for (let i = 0; i < nw; i++)
    for (let j = 0; j < nh; j++) {
      const c = new THREE.Color(SHEETS[Math.floor(r() * SHEETS.length)]).multiplyScalar(
        0.8 + r() * 0.5,
      );
      const [a, b] = [(w / nw) * (0.9 + r() * 0.2), (h / nh) * (0.9 + r() * 0.2)];
      const thick = 0.25 + r() * 0.2;
      if (r() > share) continue;
      const g = new THREE.BoxGeometry(thick, b, a);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++)
        uv.setXY(k, uv.getX(k) * 1.6 + 0.2, uv.getY(k) * 2.2 + 0.4);
      g.translate(thick / 2, (j + 0.5) * (h / nh), (i + 0.5) * (w / nw) - w / 2);
      const own = new Float32Array(g.attributes.position.count * 3);
      for (let k = 0; k < own.length; k += 3) own.set([c.r, c.g, c.b], k);
      f.add(g, 'copper', own);
    }
}

/* ── Doors in the rock ──────────────────────────────────────── */

/** Arched doorways between the homes, each a way into the rock, with a curtain for a door. */
const DOORS: { face: Face; level: number; along: number }[] = [
  { face: 'front', level: 0, along: -664 },
  { face: 'front', level: 1, along: -696 },
  { face: 'front', level: 1, along: -598 },
  { face: 'front', level: 2, along: -682 },
  { face: 'front', level: 3, along: -690 },
  { face: 'front', level: 4, along: -700 },
  { face: 'front', level: 0, along: -968 },
  { face: 'front', level: 1, along: -972 },
  { face: 'front', level: 2, along: -978 },
  { face: 'front', level: 3, along: -978 },
  { face: 'front', level: 4, along: -990 },
  { face: 'front', level: 3, along: -1064 },
  { face: 'south', level: 0, along: -2478 },
  { face: 'south', level: 3, along: -2478 },
  { face: 'north', level: 1, along: -2484 },
  { face: 'north', level: 4, along: -2480 },
];
const DOOR = { w: 7, h: 11, out: 2 };

function door(f: Forge, seed: number) {
  const { w, h, out } = DOOR;
  // A square house of copper let into the rock; the way in is dark, with a light over it.
  f.box([50, h + 5, w + 7], [out - 25.4, 0, 0], 'burnt', { plate: 8 });
  for (const s of [-1, 1])
    f.at(out - 14, 0, s * (w / 2 + 3.5), s > 0 ? -HALF : HALF, () =>
      patched(f, 28, h + 5, seed + s),
    );
  // A round window up one side, and a tin roof with a slope on it.
  f.at(out, h + 1, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.1), () => {
    f.box([20, 0.5, w + 10], [-7, 4.4, 0], 'iron');
    for (let i = 0; i < 9; i++)
      f.box([20.2, 0.5, 0.7], [-7, 4.8, (i / 8 - 0.5) * (w + 9)], 'burnt');
  });
  f.box([0.4, h, w], [out - 0.1, 0, 0], 'iron');
  for (const s of [-1, 1]) f.box([1.8, h + 1, 1.6], [out, 0, s * (w / 2 + 0.8)], 'sand');
  f.box([2.4, 1.8, w + 5], [out, h, 0], 'sand');
  f.box([0.8, 0.7, w], [out + 1.2, h + 2, 0], 'neon');
  f.lamp(out + 4, h - 1, 0, 26, 1.2, 9);
}

/* ── Stairs ─────────────────────────────────────────────────── */

/** Two flights and a landing, out over the drop, hung from the street's edge. */
function stairs(f: Forge, s: Stairs) {
  const { run, out, wide } = FLIGHT;
  const half = (s.y1 - s.y0) / 2;
  const x = X + out + wide * 0.1;
  const end = s.z + s.way * run;
  const flight = (y0: number, z0: number, z1: number) => {
    const n = Math.round(half / 1.5);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      f.box(
        [wide, 0.5, (run / n) * 1.25],
        [x, y0 + ((i + 1) / n) * half - 0.5, z0 + (z1 - z0) * u],
        'sand',
        {
          plate: 9,
        },
      );
    }
    for (const k of [-1, 1]) {
      const [a, b] = [
        V(x + (k * wide) / 2, y0 - 0.8, z0),
        V(x + (k * wide) / 2, y0 + half - 0.8, z1),
      ];
      f.bar(a, b, 1.1, 'copper');
      if (k > 0)
        railing(
          f,
          [
            [a.x, a.y + 1, a.z],
            [b.x, b.y + 1, b.z],
          ],
          { post: 8 },
        );
    }
  };
  flight(s.y0, s.z, end);
  flight(s.y0 + half, end, s.z);
  // The landing, and the arm that holds it.
  const mid = end + s.way * 4;
  f.box([wide + 3, 1.2, 9], [x, s.y0 + half - 1.2, mid], 'burnt');
  railing(f, [
    [x + wide / 2 + 1, s.y0 + half, mid - s.way * 4],
    [x + wide / 2 + 1, s.y0 + half, mid + s.way * 4],
    [x - wide / 2, s.y0 + half, mid + s.way * 4],
  ]);
  f.bar(V(x, s.y0 + half - 1, mid), V(X - 74, s.y0 + half - 1, mid), 2, 'copper', 6);
  f.bar(V(x + 2, s.y0 + half - 1, mid), V(X - 74, s.y0 + half - 40, mid), 1.4, 'copper', 6);
  f.lamp(x, s.y0 + half + 5, mid, 30, 1, 10);
  // A step off at the top, onto the street.
  f.box([wide + 6, 1, 8], [x - 2, s.y1 - 1.1, s.z - s.way * 3.4], 'burnt');
}

/* ── The lift ───────────────────────────────────────────────── */

const LX = X + LIFT.out;
const LZ = (LIFT.z[0] + LIFT.z[1]) / 2;
/** The hoist's four legs, round both tubes. */
const LEGS = [-1, 1].flatMap((i) => [-1, 1].map((k) => [LX + i * 12, LZ + k * 24] as const));

function hoist(f: Forge) {
  const { foot, r, head } = LIFT;
  const top = TOP + head;
  // Its foot in the sand.
  f.box([44, foot + 14, 70], [LX - 2, -14, LZ], 'burnt', { taper: 0.92, plate: 8 });
  f.box([40, 1.4, 66], [LX - 2, foot, LZ], 'iron');
  // The old frame: four dark legs, crossed all the way up.
  for (const [x, z] of LEGS) f.box([3.6, top, 3.6], [x, 0, z], 'iron', { plate: 14 });
  const step = 36;
  for (let y = foot, i = 0; y < TOP - 4; y += step, i++)
    for (const k of [-1, 1]) {
      const z = LZ + k * 24;
      const up = Math.min(TOP, y + step);
      const [a, b] = i % 2 ? [-12, 12] : [12, -12];
      f.bar(V(LX + a, y, z), V(LX + b, up, z), 1, 'burnt');
      f.bar(V(LX - 12, up, z), V(LX + 12, up, z), 1.1, 'iron');
    }
  // Ties back to the rock, and a landing at every stop.
  for (const y of LIFT_STOPS.slice(1)) {
    f.bar(V(LX - 12, y - 14, LZ - 24), V(X - 64, y - 30, LZ + 42), 1.8, 'burnt', 6);
    f.bar(V(LX - 12, y - 14, LZ + 24), V(X - 64, y - 30, LZ + 50), 1.8, 'burnt', 6);
    for (const z of LIFT.z) {
      // From the street's edge to the tube's door.
      const from = X + (y === TOP ? SQUARES.south.edge : EDGE.front) - 4;
      const to = LX - r + 0.6;
      f.box([to - from, 1.6, 9], [(to + from) / 2, y - 1.7, z], 'burnt');
      for (const s of [-1, 1]) {
        f.box([to - from, 0.5, 0.5], [(to + from) / 2, y + 2.4, z + s * 4.4], 'sand');
        f.box([to - from, 0.5, 0.5], [(to + from) / 2, y - 1.6, z + s * 4.6], 'neon');
      }
    }
    f.lamp(LX - 14, y + 5, LZ, 40, 1.4, 16);
  }
  // The headframe over the square: a deck of beams that carries the wheels, and two raking legs.
  for (const s of [-1, 1]) {
    const z = LZ + s * 24;
    f.bar(V(LX - 12, top, z), V(LX + 12, top, z), 2.4, 'burnt');
    f.bar(V(LX - 12, top - 18, z), V(LX + 12, top - 18, z), 1.6, 'burnt');
    f.bar(V(LX - 12, top - 2, z), V(X - 34, TOP - 3, z), 2.4, 'burnt');
  }
  for (const x of [-12, 12]) {
    f.bar(V(LX + x, top, LZ - 24), V(LX + x, top, LZ + 24), 2.4, 'burnt');
    f.truss(V(LX + x, top - 9, LZ - 24), V(LX + x, top - 9, LZ + 24), 12, 1, 'copper');
  }
  // Its light, slow and warm, so the village can be found from the desert.
  f.shaft([1.4, 1, 12], [LX, top, LZ], 'iron');
  f.lamp(LX, top + 13, LZ, 20, 1, 34, 5);
}

/** The hoops and doors of the glass tubes. */
function tubeRings(f: Forge) {
  const { foot, r } = LIFT;
  for (const z of LIFT.z) {
    f.shaft([r + 1.6, r + 0.8, 5], [LX, foot, z], 'sand', { seg: 36 });
    f.at(LX, 0, z, 0, () => {
      for (let y = foot + 24; y < TOP + 16; y += 24) f.hoop(r + 0.35, 0.55, y, 'sand', 0, TAU, 32);
    });
    f.shaft([r + 1.2, r * 0.6, 5], [LX, TOP + 16, z], 'sand', { seg: 36 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + TAU / 8;
      const [dx, dz] = [Math.cos(a) * (r + 0.4), Math.sin(a) * (r + 0.4)];
      f.bar(V(LX + dx, foot, z + dz), V(LX + dx, TOP + 16, z + dz), 0.45, 'sand', 6);
    }
  }
}

/** One cabin, its floor at y = 0: chrome over and under, glass between, lit from inside. */
function cabin(f: Forge) {
  const r = LIFT.r - 1.1;
  const cap = Forge.curve(r, 0.6, 0, HALF, 9);
  f.turned(cap, [0, 9.4, 0], 'sand', { seg: 32, plate: 20 });
  f.at(0, -0.6, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI), () =>
    f.turned(cap, [0, 0, 0], 'sand', { seg: 32, plate: 20 }),
  );
  f.shaft([r, r, 0.8], [0, -0.7, 0], 'copper', { seg: 32 });
  f.hoop(r, 0.4, 0.4, 'neon', 0, TAU, 32);
  f.hoop(r, 0.4, 9.2, 'neon', 0, TAU, 32);
  f.shaft([r * 0.8, r * 0.8, 0.5], [0, 8.7, 0], 'neon', { seg: 24 });
  f.shaft([r * 0.62, r * 0.62, 0.3], [0, 0.1, 0], 'window', { seg: 24 });
  f.shaft([0.5, 0.5, 9], [0, 0, 0], 'neon', { seg: 8 });
  f.round(6, () => f.bar(V(r, 0, 0), V(r, 9.4, 0), 0.32, 'sand', 5));
}

/** A spoked wheel of the old hoist, turning in its own plane (about z). */
function sheave(f: Forge) {
  const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
  f.at(0, 0, 0, q, () => {
    f.hoop(11, 0.9, -0.9, 'copper', 0, TAU, 44);
    f.hoop(11, 0.9, 0.9, 'copper', 0, TAU, 44);
    f.shaft([1.9, 1.9, 4.4], [0, -2.2, 0], 'iron', { seg: 14 });
    f.round(8, () => f.bar(V(0, 0, 0), V(10.6, 0, 0), 0.7, 'burnt'));
  });
}

/* ── Bridges ────────────────────────────────────────────────── */

const SPAN = WALL_HALF - EDGE.south;

function bridges(f: Forge) {
  for (const b of VILLAGE_BRIDGES) {
    const x = X + b.out;
    const half = b.id === 'sky' ? b.span + 3 : SPAN + 6;
    const line = bowLine(b, half, 14);
    if (b.id === 'glass') {
      bowed(f, line, x, -1.4, [8, 1.2], 'burnt');
      for (const s of [-1, 1]) bowed(f, line, x + s * 4.2, 0, [0.5, 0.5], 'neon');
      for (let i = 0; i < 5; i++) {
        const z = MID + (i / 2 - 1) * half * 0.8;
        f.lamp(x, bowAt(b, z) + 5, z, 40, 1.3, 14);
      }
      continue;
    }
    bowed(f, line, x, -1.6, [10, 1.4], 'burnt');
    for (const s of [-1, 1])
      railing(
        f,
        line.map(([y, z]): V3 => [x + s * 4.7, y, z]),
      );
    // An arch under the deck, its feet well inside the rock.
    const rise = b.id === 'sky' ? 34 : 4;
    const reach = b.id === 'sky' ? WALL_HALF + 26 : half;
    const arch = (u: number) => bowAt(b, MID + u * reach) - 3 - rise * u * u;
    for (const s of [-1, 1]) {
      const pts = Array.from({ length: 9 }, (_, i): V3 => {
        const u = i / 4 - 1;
        return [x + s * 4, arch(u), MID + u * reach];
      });
      f.pipe(pts, 1.1, 'copper', 7);
      for (let i = -5; i <= 5; i++) {
        const u = (i / 6) * (half / reach);
        f.bar(
          V(x + s * 4, arch(u), MID + u * reach),
          V(x + s * 4, bowAt(b, MID + u * reach) - 1.4, MID + u * reach),
          0.6,
          'copper',
        );
      }
    }
  }
  // From the railway's hall to the third street.
  const way = Array.from({ length: 13 }, (_, i) => stationWayAt(i / 12));
  for (let i = 0; i < 12; i++) {
    const [a, b] = [V(...way[i]), V(...way[i + 1])];
    f.bar(a.clone().setY(a.y - 1.2), b.clone().setY(b.y - 1.2), 1.4, 'copper');
    const l = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), b.clone().sub(a).normalize());
    f.at(mid.x, mid.y - 0.9, mid.z, q, () => f.box([l + 0.5, 0.9, 8], [0, 0, 0], 'burnt'));
  }
  for (const s of [-1, 1])
    railing(
      f,
      way.map((p): V3 => [p[0], p[1], p[2] + s * 3.8]),
    );
  for (const i of [2, 5, 8, 11]) f.lamp(way[i][0], way[i][1] + 5, way[i][2], 30, 1, 12);
  // Two slim legs down to the sand.
  for (const u of [0.3, 0.72]) {
    const p = stationWayAt(u);
    for (const s of [-1, 1])
      f.bar(V(p[0], p[1] - 2, p[2] + s * 3), V(p[0], -6, p[2] + s * 13), 1.7, 'copper', 6);
  }
}

/** The glass one's hoops. */
function bridgeRings(f: Forge) {
  const b = VILLAGE_BRIDGES[1];
  for (let i = 0; i <= 8; i++) {
    const z = MID + (i / 4 - 1) * (SPAN + 4);
    // Each stands square to the way over.
    const lean = Math.atan2(bowAt(b, z + 1) - bowAt(b, z - 1), 2);
    const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF - lean);
    f.at(X + b.out, bowAt(b, z) + 3.4, z, q, () => f.hoop(6.3, 0.5, 0, 'sand', 0, TAU, 28));
  }
}

/* ── The squares on top ─────────────────────────────────────── */

/** Stalls with a cloth over them: where, on which square, and how wide. */
const STALLS = [
  [-44, -726, 15],
  [-46, -748, 13],
  [-46, -790, 14],
  [-40, -812, 13],
  [-22, -1046, 14],
  [-24, -1024, 12],
  [-24, -984, 15],
] as const;

/** Tubs of dry grass on the squares: where, and how wide. */
const TUBS = [
  [10, -790, 4],
  [10, -778, 3],
  [8, -724, 3.6],
  [-52, -770, 4],
  [12, -1000, 4],
  [12, -1012, 3],
  [10, -940, 3.4],
] as const;

function squares(f: Forge) {
  for (const q of Object.values(SQUARES)) {
    const edge: [number, number][] = [];
    const n = Math.round((q.b - q.a) / 11);
    // Corners cut round, so it reads as a balcony.
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const near = Math.min(u, 1 - u) * (q.b - q.a);
      edge.push([q.edge - 12 * Math.max(0, 1 - near / 14) ** 2, q.a + u * (q.b - q.a)]);
    }
    deck(
      f,
      edge.map(([o, z]): [number, number] => [X + o, z]),
      X + q.back,
      TOP,
      3.4,
    );
    // Ribs under it, down into the rock.
    for (let i = 0; i < 6; i++) {
      const z = q.a + ((i + 0.5) / 6) * (q.b - q.a);
      const rock = q === SQUARES.south ? Math.max(z, MID + 96) : Math.min(z, MID - 96);
      f.pipe(
        [
          [X + q.edge - 5, TOP - 3, z],
          [X + q.edge - 18, TOP - 12, z],
          [X - 40, TOP - 40, (z + rock) / 2],
          [X - 74, TOP - 72, rock],
        ],
        1.8,
        'copper',
        7,
      );
    }
    const open = (z: number) =>
      (q.a === SQUARES.south.a &&
        (Math.abs(z - LOOKOUT.z) < LOOKOUT.r * 0.5 || LIFT.z.some((l) => Math.abs(z - l) < 8))) ||
      VILLAGE_STAIRS.some((s) => s.y1 === TOP && Math.abs(z - s.z + s.way * 3) < 6);
    let run: V3[] = [];
    for (const [o, z] of edge) {
      if (open(z)) {
        if (run.length > 1) railing(f, run);
        run = [];
      } else run.push([X + o - 0.7, TOP, z]);
    }
    if (run.length > 1) railing(f, run);
  }
  // Stalls: a counter, goods, four poles.
  const r = chance(91);
  for (const [out, z, w] of STALLS)
    f.at(X + out, TOP, z, 0, () => {
      f.box([3, 3, w - 3], [5, 0, 0], 'burnt');
      f.at(6.5, 0, 0, 0, () => patched(f, w - 3, 3, Math.round(z), 1));
      f.box([3.6, 0.5, w - 2], [5, 3, 0], 'sand');
      for (let i = 0; i < 5; i++)
        f.box(
          [1.4, 0.8 + r() * 1.4, 1.4],
          [5, 3.5, (i - 2) * (w / 6)],
          (['copper', 'iron', 'sand'] as const)[i % 3],
        );
      for (const x of [-6, 7])
        for (const s of [-1, 1])
          f.bar(V(x, 0, (s * w) / 2), V(x, x > 0 ? 9 : 11.6, (s * w) / 2), 0.45, 'iron');
      f.lamp(3, 7.4, 0, 26, 1.8, 12);
      f.box([0.9, 1.2, 0.9], [3, 7, 0], 'neon');
    });
  // Poles the lamps are strung to.
  for (const [o, z, h] of [
    [-34, -726, 13.4],
    [16, -716, 12.4],
    [-40, -790, 13.4],
  ])
    f.bar(V(X + o, TOP, z), V(X + o, TOP + h, z), 0.6, 'iron', 6);
  // Lines of light let into the floor, and tubs of dry grass.
  f.at(HEARTH[0], TOP, HEARTH[2], 0, () => {
    for (const d of [21, 30]) f.hoop(d, 0.22, 0.05, 'neon', 0, TAU, 72);
  });
  const grass = new THREE.Color('#8a7a48');
  for (const [o, z, k] of TUBS)
    f.at(X + o, TOP, z, 0, () => {
      f.turned(
        [
          [k * 0.8, 0],
          [k, 2],
          [k, 2],
          [k * 0.84, 2],
          [k * 0.84, 2],
          [0.1, 1.7],
        ],
        [0, 0, 0],
        'copper',
        { seg: 20 },
      );
      for (let i = 0; i < 26; i++) {
        const a = r() * TAU;
        const d = Math.sqrt(r()) * k * 0.75;
        const g = new THREE.ConeGeometry(0.16, 2.4 + r() * 2.6, 3)
          .translate(0, 1.6, 0)
          .rotateZ((r() - 0.5) * 0.7)
          .rotateX((r() - 0.5) * 0.7)
          .translate(Math.cos(a) * d, 1.8, Math.sin(a) * d);
        const n = g.attributes.position.count;
        const c = grass.clone().multiplyScalar(0.6 + r() * 0.8);
        if (!f.coarse)
          f.add(
            g.index ? g : mergeVertices(g),
            'sand',
            new Float32Array(n * 3).map((_, j) => [c.r, c.g, c.b][j % 3]),
          );
      }
    });
  // The hearth: a wide bowl on a stepped ring people sit on.
  f.at(...HEARTH, 0, () => {
    f.turned(
      [
        [15, 0],
        [15, 1.4],
        [15, 1.4],
        [12.6, 1.4],
        [12.6, 1.4],
        [12.6, 0],
      ],
      [0, 0, 0],
      'sand',
      { seg: 40 },
    );
    f.turned(
      [
        [2, 0],
        [3, 1.4],
        [6.2, 4.4],
        [6.2, 4.4],
        [5.4, 4.4],
        [5.4, 4.4],
        [0.1, 3],
      ],
      [0, 0, 0],
      'copper',
      { seg: 32 },
    );
    f.lamp(0, 9, 0, 80, 3, 0);
  });
  // The lookout, out over the desert: a ring of deck round a glass floor, and a spyglass.
  const l = LOOKOUT;
  f.at(X + l.out, TOP, l.z, 0, () => {
    f.turned(
      [
        [l.r, -2],
        [l.r, 0],
        [l.r, 0],
        [l.r * 0.56, 0],
        [l.r * 0.56, 0],
        [l.r * 0.56, -2],
        [l.r * 0.56, -2],
        [l.r, -2],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 56 },
    );
    f.hoop(l.r + 0.2, 0.6, -1.2, 'neon', 0, TAU, 64);
    f.hoop(l.r * 0.57, 0.35, 0.1, 'neon', 0, TAU, 48);
    const back = 2.62;
    railing(
      f,
      Array.from({ length: 29 }, (_, i): V3 => {
        const a = -back + (i / 28) * back * 2;
        return [Math.cos(a) * (l.r - 0.8), 0, Math.sin(a) * (l.r - 0.8)];
      }),
      { lit: false },
    );
    // Arms from deep in the rock, meeting under the ring.
    for (const s of [-1, 1]) {
      f.pipe(
        [
          [l.r * 0.6, -2, s * l.r * 0.7],
          [-l.r * 0.4, -10, s * l.r * 0.74],
          [-l.out - 30, -50, s * 12],
        ],
        2,
        'copper',
        8,
      );
    }
    f.at(l.r - 6, 0, 0, 0, () => {
      f.bar(V(0, 0, 0), V(0, 3.4, 0), 0.5, 'iron');
      f.bar(V(-1.8, 3.4, 0), V(2.6, 4.6, 0), 0.8, 'sand', 10);
    });
    for (const a of [-1.2, 0, 1.2]) f.lamp(Math.cos(a) * l.r, 1.5, Math.sin(a) * l.r, 30, 0.8, 9);
  });
}

/* ── Cables and strings of light ────────────────────────────── */

function cables(f: Forge) {
  // The old smelter feeds the village: glass conduits from it to both walls and up them.
  const ball = CLIFF_GAP.ball;
  for (const s of [-1, 1] as const) {
    const z = MID + s * (WALL_HALF - 5);
    const x = X - 54;
    const go = f.conduit(
      [
        [X - ball.in + 6, ball.y, MID + s * (ball.r - 2)],
        [X - ball.in + 12, ball.y - 14, MID + s * (ball.r + 16)],
        [x, ball.y, z],
        [x, STREETS[3] - 6, z],
        [x, STREETS[4] - 3, z],
      ],
      1.3,
      { every: 24 },
    );
    f.conduit(
      [
        [x, ball.y, z],
        [x, STREETS[1] - 6, z],
        [x, STREETS[0] - 6, z],
        [x, 6, z],
      ],
      1.3,
      { from: go * 0.4, every: 24 },
    );
  }
  // Loose cables from home to home and down the hoist, a few, never a tangle.
  const loose: [V3, V3, number][] = [
    [[X + 18, STREETS[4] + 7, -700], [LX - 12, STREETS[3] + 20, LZ + 24], 14],
    [[X + 18, STREETS[2] + 7, -668], [LX - 12, STREETS[2] + 40, LZ + 24], 16],
    [[X + 18, STREETS[3] + 7, -960], [LX, STREETS[4] + 10, LZ - 24], 18],
    [[X + 18, STREETS[1] + 7, -960], [LX, STREETS[1] + 34, LZ - 24], 16],
    [[X - 90, TOP + 70, -735], [LX - 12, TOP + 50, LZ + 24], 8],
  ];
  for (const [a, b, sag] of loose) {
    f.cable(a, b, sag, 0.45);
    // The post on the street it comes from.
    if (a[1] < TOP) f.bar(V(a[0], a[1] - 7, a[2]), V(a[0], a[1] + 0.6, a[2]), 0.5, 'iron', 6);
  }
  // Lamps strung over the canyon and over the square.
  const strings: [V3, V3, number, number][] = [
    [[X + 16, STREETS[2] + 22, MID - SPAN - 4], [X + 16, STREETS[2] + 26, MID + SPAN + 4], 13, 13],
    [[X - 40, STREETS[4] + 30, MID - SPAN], [X + 10, STREETS[4] + 34, MID + SPAN], 14, 13],
    [[X - 60, STREETS[1] + 34, MID - SPAN], [X - 30, STREETS[1] + 32, MID + SPAN], 12, 12],
    [[LX - 12, TOP + 30, LZ + 24], [X - 34, TOP + 13, -726], 8, 11],
    [[LX - 12, TOP + 30, LZ + 24], [X + 16, TOP + 12, -716], 7, 9],
    [[LX - 12, TOP + 30, LZ + 24], [X - 40, TOP + 13, -790], 5, 7],
  ];
  for (const [a, b, sag, n] of strings) {
    f.cable(a, b, sag, 0.22);
    for (let i = 1; i < n; i++) {
      const u = i / n;
      const [x, y, z] = [0, 1, 2].map(
        (k) => a[k] + (b[k] - a[k]) * u - (k === 1 ? sag * 4 * u * (1 - u) : 0),
      );
      if (!f.coarse) f.add(new THREE.SphereGeometry(0.55, 8, 6).translate(x, y - 1.2, z), 'neon');
      f.lamp(x, y - 1.2, z, 18, 0.5, 7);
    }
  }
}

/* ── Cloth ──────────────────────────────────────────────────── */

/** Few and large: over some doors and streets, over the first bridge, two long ones in the canyon. */
function cloths(): THREE.Mesh {
  const lot = new ClothLot();
  // Awnings from over a home out to two poles at the street's edge.
  const shade = (
    face: Face,
    level: number,
    along: number,
    w: number,
    seed: number,
    dye: 'burgundy' | 'wine' | 'madder' | 'faded',
  ) =>
    facing(lot, face, along, STREETS[level], () => {
      const e = EDGE[face] - 1.4;
      lot.sail(
        [V(-6, 21, -w / 2), V(-6, 21.6, w / 2), V(e, 12.4, w * 0.47), V(e, 13.4, -w * 0.47)],
        { seed, dye, torn: 0.25, woven: seed % 2 === 1 },
      );
      lot.at(e, 0, 0, 0, () =>
        lot.hang(V(0, 13.4, -w * 0.45), V(0, 12.4, w * 0.45), 3.2, {
          seed: seed + 40,
          dye,
          torn: 0.8,
        }),
      );
    });
  AWNINGS.forEach(([face, level, along, w, dye], i) => {
    shade(face, level, along, w, i + 3, dye);
  });
  DOORS.forEach((d, i) => {
    facing(lot, d.face, d.along, STREETS[d.level], () =>
      lot.at(DOOR.out + 0.9, 0, 0, 0, () =>
        lot.curtain(DOOR.w, DOOR.h, {
          seed: i * 3 + 5,
          dye: i % 3 === 2 ? 'faded' : 'burgundy',
          torn: 0.3,
        }),
      ),
    );
  });
  // A roof of three sails over the first bridge.
  const b = VILLAGE_BRIDGES[0];
  const x = X + b.out;
  for (let i = 0; i < 3; i++) {
    const [a, c] = [MID - SPAN + (i * SPAN * 2) / 3 + 1, MID - SPAN + ((i + 1) * SPAN * 2) / 3 - 1];
    const [p, q] = i % 2 ? [9.6, 7.6] : [7.6, 9.6];
    lot.sail(
      [
        V(x - 5.6, bowAt(b, a) + p, a),
        V(x - 5.6, bowAt(b, c) + q, c),
        V(x + 5.6, bowAt(b, c) + p, c),
        V(x + 5.6, bowAt(b, a) + q, a),
      ],
      {
        seed: 60 + i,
        dye: i === 1 ? 'wine' : 'burgundy',
        torn: 0.35,
        sag: 1.4,
      },
    );
  }
  // Two long strips let down from the sky bridge, and one from each square.
  const sky = VILLAGE_BRIDGES[2];
  for (const [i, z, drop] of [
    [0, -26, 58],
    [1, 22, 44],
  ] as const)
    lot.hang(
      V(X + sky.out + 5.6, bowAt(sky, MID + z - 5) - 1, MID + z - 5),
      V(X + sky.out + 5.6, bowAt(sky, MID + z + 5) - 1, MID + z + 5),
      drop,
      {
        seed: 70 + i,
        dye: i ? 'madder' : 'burgundy',
        torn: 0.7,
        loose: 0.8,
        fine: 1.3,
      },
    );
  for (const [i, z, w, drop] of [
    [0, -1036, 13, 46],
    [1, -731, 11, 34],
  ] as const)
    lot.hang(V(X + 22.6, TOP - 2, z - w / 2), V(X + 22.6, TOP - 2, z + w / 2), drop, {
      seed: 80 + i,
      dye: 'wine',
      torn: 0.55,
      loose: 0.7,
      fine: 1.2,
      woven: true,
    });
  // Washing on a line, twice.
  for (const [level, z, seed] of [
    [1, -628, 90],
    [2, -1060, 95],
  ] as const)
    for (let i = 0; i < 4; i++)
      lot.hang(
        V(X + 12, STREETS[level] + 9 - 0.6 * Math.sin((i / 3) * Math.PI), z + i * 5),
        V(X + 12, STREETS[level] + 9 - 0.6 * Math.sin(((i + 0.8) / 3.4) * Math.PI), z + i * 5 + 4),
        4 + (i % 2) * 1.4,
        { seed: seed + i, dye: (['linen', 'faded', 'linen', 'madder'] as const)[i] },
      );
  // Over the stalls.
  STALLS.forEach(([out, z, w], i) => {
    lot.at(X + out, TOP, z, 0, () =>
      lot.sail(
        [
          V(-6.4, 11.8, -w / 2 - 0.6),
          V(-6.4, 11.8, w / 2 + 0.6),
          V(8.4, 9, w / 2 + 0.6),
          V(8.4, 9, -w / 2 - 0.6),
        ],
        {
          seed: 100 + i,
          dye: (['burgundy', 'faded', 'wine', 'madder'] as const)[i % 4],
          torn: 0.3,
          sag: 1.5,
        },
      ),
    );
  });
  return lot.finish();
}

const AWNINGS: [Face, number, number, number, 'burgundy' | 'wine' | 'madder' | 'faded'][] = [
  ['front', 0, -1010, 40, 'burgundy'],
  ['front', 1, -645, 34, 'madder'],
  ['front', 2, -1022, 36, 'wine'],
  ['front', 2, -718, 32, 'burgundy'],
  ['front', 4, -658, 40, 'faded'],
  ['front', 4, -1034, 40, 'burgundy'],
  ['south', 0, -2520, 36, 'wine'],
  ['north', 1, -2522, 40, 'burgundy'],
  ['south', 3, -2520, 36, 'madder'],
];

/** The poles the awnings are tied to, and the washing lines. */
function poles(f: Forge) {
  for (const [face, level, along, w] of AWNINGS)
    facing(f, face, along, STREETS[level], () => {
      const e = EDGE[face] - 1.4;
      for (const [s, h] of [
        [-1, 13.4],
        [1, 12.4],
      ])
        f.bar(V(e, 0, s * w * 0.47), V(e, h + 0.8, s * w * 0.47), 0.5, 'iron', 6);
      f.bar(V(-6, 21.4, -w / 2 - 1), V(-6, 21.4, w / 2 + 1), 0.5, 'iron', 6);
      for (const s of [-1, 1])
        f.bar(V(-6, 21.4, (s * w) / 2), V(-30, 21.4, (s * w) / 2), 0.6, 'iron', 6);
    });
  const b = VILLAGE_BRIDGES[0];
  for (let i = 0; i <= 3; i++)
    for (const s of [-1, 1]) {
      const z = MID - SPAN + (i * SPAN * 2) / 3;
      f.bar(
        V(X + b.out + s * 5.4, bowAt(b, z) - 1, z),
        V(X + b.out + s * 5.4, bowAt(b, z) + 10, z),
        0.45,
        'iron',
        6,
      );
    }
  for (const [level, z] of [
    [1, -628],
    [2, -1060],
  ] as const) {
    const y = STREETS[level];
    for (const k of [-1, 21]) f.bar(V(X + 12, y, z + k), V(X + 12, y + 9.6, z + k), 0.4, 'iron');
    f.cable([X + 12, y + 9.3, z - 1], [X + 12, y + 9.3, z + 21], 0.6, 0.15);
  }
}

/* ── People ─────────────────────────────────────────────────── */

/** How tall they stand (m). */
const TALL = 2.6;

/**
 * One of the Rebels, seen from across a canyon: boots, a square woven poncho with a band in it, a
 * scarf, amber goggles, and a flat wide hat on some. Desert people, but never a monk's hood or a
 * long robe (asked 2026-12-26: "differentiated from Dune"). Only the poncho takes the colour it is
 * given; the rest is dark leather, pale scarf and amber.
 */
function figure(hat: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, colour: string, own = 0) => {
    const one = g.toNonIndexed();
    one.deleteAttribute('uv');
    const c = new THREE.Color(colour);
    const n = one.attributes.position.count;
    one.setAttribute('aOwn', new THREE.BufferAttribute(new Float32Array(n).fill(own), 1));
    one.setAttribute(
      'aTone',
      new THREE.BufferAttribute(
        new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]),
        3,
      ),
    );
    parts.push(one);
  };
  for (const s of [-1, 1]) {
    put(new THREE.BoxGeometry(0.1, 0.44, 0.1).translate(0, 0.22, s * 0.075), '#2c1c14');
    put(new THREE.BoxGeometry(0.19, 0.07, 0.11).translate(0.04, 0.035, s * 0.075), '#1c120d');
    put(new THREE.BoxGeometry(0.08, 0.2, 0.08).translate(0.05, 0.42, s * 0.235), '#4a2c1c');
  }
  // The poncho: four-sided, wide at the hem, a corner to the front.
  const poncho = (r0: number, r1: number, y0: number, y1: number) =>
    new THREE.CylinderGeometry(r1, r0, y1 - y0, 4, 1, true)
      .scale(0.86, 1, 1.1)
      .translate(0, (y0 + y1) / 2, 0);
  put(poncho(0.31, 0.29, 0.4, 0.45), '#c9a878');
  put(poncho(0.29, 0.1, 0.45, 0.82), '#ffffff', 1);
  put(new THREE.CylinderGeometry(0.1, 0.13, 0.08, 7).translate(0, 0.83, 0), '#8a5a3c');
  put(new THREE.SphereGeometry(0.095, 8, 6).translate(0.01, 0.93, 0), '#5a3a28');
  put(new THREE.BoxGeometry(0.05, 0.05, 0.16).translate(0.085, 0.945, 0), '#f08a24');
  if (hat) {
    put(new THREE.CylinderGeometry(0.23, 0.24, 0.018, 12).translate(0, 0.985, 0), '#33211a');
    put(new THREE.CylinderGeometry(0.085, 0.105, 0.1, 9).translate(0, 1.035, 0), '#33211a');
  } else
    put(
      new THREE.SphereGeometry(0.108, 8, 5, 0, TAU, 0, HALF * 0.9).translate(-0.01, 0.945, 0),
      '#a4754c',
    );
  return mergeGeometries(parts) as THREE.BufferGeometry;
}

/** Cloth and leather in the Mars air; the poncho alone is dyed by each one's own colour. */
function folkSkin(): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aOwn; attribute vec3 aTone;',
      )
      .replace(
        '#include <color_vertex>',
        '#include <color_vertex>\nvColor.xyz = mix(aTone, vColor.xyz, aOwn);',
      );
  };
  mat.customProgramCacheKey = () => 'folk';
  return inAir(mat, { key: 'folk', ownSand: true });
}

interface Walk {
  a: V3;
  b: V3;
  /** Metres a second (0: standing), and where on the way they are to begin with. */
  pace: number;
  at: number;
  /** The bridge they are on, whose rise they follow. */
  over?: (typeof VILLAGE_BRIDGES)[number];
}

function walks(): Walk[] {
  const r = chance(37);
  const out: Walk[] = [];
  const pace = () => 1.6 + r() * 1.2;
  const go = (a: V3, b: V3, n: number, over?: Walk['over']) => {
    for (let i = 0; i < n; i++) {
      // Each keeps to a line of their own.
      const off = (r() - 0.5) * 4;
      const side = Math.abs(a[0] - b[0]) > Math.abs(a[2] - b[2]) ? 2 : 0;
      const [p, q] = [[...a] as V3, [...b] as V3];
      p[side] += off;
      q[side] += off;
      out.push({ a: p, b: q, pace: r() < 0.25 ? 0 : pace(), at: r(), over });
    }
  };
  for (const s of VILLAGE_STREETS) {
    if (s.b - s.a < 60) continue;
    const y = STREETS[s.level];
    go(
      onFace(s.face, EDGE[s.face] - 6.5, y, s.a + 6),
      onFace(s.face, EDGE[s.face] - 6.5, y, s.b - 6),
      s.face === 'front' ? 5 : 3,
    );
  }
  for (const b of VILLAGE_BRIDGES)
    go([X + b.out, b.y, MID - SPAN - 4], [X + b.out, b.y, MID + SPAN + 4], 4, b);
  // The square: a ring round the hearth, people at the stalls, some at the lookout's rail.
  const still = (x: number, y: number, z: number, look: number) =>
    out.push({ a: [x, y, z], b: [x + Math.cos(look), y, z + Math.sin(look)], pace: 0, at: 0 });
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + r() * 0.25;
    still(HEARTH[0] + Math.cos(a) * 17.5, TOP, HEARTH[2] + Math.sin(a) * 17.5, a + Math.PI);
  }
  for (const [o, z, w] of STALLS)
    for (let i = 0; i < 3; i++)
      still(X + o + (i ? 9.5 : 1.5), TOP, z + (r() - 0.5) * w * 0.7, i ? Math.PI : 0);
  for (let i = 0; i < 7; i++) {
    const a = -1.5 + (i / 6) * 3 + r() * 0.2;
    const d = LOOKOUT.r - 2.4;
    still(X + LOOKOUT.out + Math.cos(a) * d, TOP, LOOKOUT.z + Math.sin(a) * d, a);
  }
  go([X + 10, TOP, -826], [X + 10, TOP, -712], 6);
  go([X + 8, TOP, -1050], [X + 8, TOP, -920], 5);
  return out;
}

/** Ponchos: burgundy, rust, ochre, sand and indigo gone brown. */
const PONCHOS = ['#64141c', '#7c2a1c', '#a8622a', '#b08a5c', '#4a2a22', '#8f4a2c', '#5a4636'];

function people(): { group: THREE.Group; tick(t: number): void } {
  const list = walks();
  const group = new THREE.Group();
  const skin = folkSkin();
  // Every other one wears a hat.
  const half = [Math.ceil(list.length / 2), Math.floor(list.length / 2)];
  const kinds = half.map((n, i) => {
    const m = new THREE.InstancedMesh(figure(i === 0), skin, n);
    m.userData.people = n;
    group.add(m);
    return m;
  });
  const r = chance(5);
  const c = new THREE.Color();
  list.forEach((_, i) => {
    kinds[i % 2].setColorAt(i >> 1, c.set(PONCHOS[Math.floor(r() * PONCHOS.length)]));
  });
  const o = new THREE.Object3D();
  const sizes = list.map(() => TALL * (0.86 + r() * 0.24));
  const place = (i: number, t: number) => {
    const w = list[i];
    const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1], w.b[2] - w.a[2]);
    // There and back again.
    const u = (w.at * 2 + (t * w.pace) / l) % 2;
    const k = w.pace ? 1 - Math.abs(1 - u) : w.at;
    const way = w.pace && u > 1 ? -1 : 1;
    const z = w.a[2] + (w.b[2] - w.a[2]) * k;
    o.position.set(
      w.a[0] + (w.b[0] - w.a[0]) * k,
      (w.over ? bowAt(w.over, z) : w.a[1] + (w.b[1] - w.a[1]) * k) +
        (w.pace ? Math.abs(Math.sin(t * w.pace * 2.2 + i)) * 0.12 : 0),
      z,
    );
    // Those who stand still along a street look out over the desert.
    const look =
      l > 2 && !w.pace ? 0 : Math.atan2(-(w.b[2] - w.a[2]) * way, (w.b[0] - w.a[0]) * way);
    o.rotation.set(0, look, 0);
    o.scale.setScalar(sizes[i]);
    o.updateMatrix();
    kinds[i % 2].setMatrixAt(i >> 1, o.matrix);
  };
  list.forEach((_, i) => {
    place(i, 0);
  });
  for (const m of kinds) m.computeBoundingSphere();
  return {
    group,
    tick(t) {
      list.forEach((w, i) => {
        if (w.pace) place(i, t);
      });
      for (const m of kinds) m.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ── Lanterns ───────────────────────────────────────────────── */

const LANTERNS = 64;
/** How long one is in the air (s). */
const FLOAT = 95;

/**
 * What happens on top: the village lets paper lanterns go from round the hearth, one after another.
 * They climb together, lean on the shared wind and go out over the rock, all day long.
 */
function lanterns(): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  const r = chance(17);
  const at: number[] = [];
  for (let i = 0; i < LANTERNS; i++) {
    const a = r() * TAU;
    const d = 7 + r() * 16;
    at.push(
      HEARTH[0] + Math.cos(a) * d,
      HEARTH[1] + 5,
      HEARTH[2] + Math.sin(a) * d,
      i / LANTERNS + r() * 0.01,
    );
  }
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  g.instanceCount = LANTERNS;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec4 aAt; uniform float uAirT; varying vec2 vU; varying float vOn; varying float vS; varying vec3 vW;
        void main(){
          float s = aAt.w * 97.0; vS = fract(s);
          float u = fract(uAirT / ${FLOAT.toFixed(1)} + aAt.w);
          float up = 250.0 * (0.35 * u + 0.65 * u * u) * (0.75 + 0.5 * vS);
          vec3 p = aAt.xyz + vec3(0.0, up, 0.0);
          p.xz += vec2(${MARS_WIND[0].toFixed(3)}, ${MARS_WIND[1].toFixed(3)}) * 210.0 * u * u;
          p.xz += sin(vec2(1.0, 1.3) * s + uAirT * 0.21 + u * 7.0) * 26.0 * u;
          vOn = smoothstep(0.0, 0.03, u) * smoothstep(1.0, 0.8, u) * (0.85 + 0.15 * sin(uAirT * 2.3 + s));
          vU = (uv - 0.5) * 2.0;
          vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
          vec4 v = viewMatrix * w;
          v.xy += position.xy * max(15.0, -v.z * 0.012);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `varying vec2 vU; varying float vOn; varying float vS; varying vec3 vW; ${AIR_GLSL}
        void main(){
          // A paper lantern, wide over narrow, brightest low down where its flame is.
          vec2 q = vU * vec2(5.2, 3.7);
          float half1 = 0.62 + 0.26 * smoothstep(-0.9, 0.7, q.y);
          float body = smoothstep(half1 + 0.08, half1 - 0.08, abs(q.x)) * smoothstep(1.0, 0.88, abs(q.y));
          float lit = 0.6 + 0.8 * exp(-3.0 * dot(q - vec2(0.0, -0.5), q - vec2(0.0, -0.5)));
          vec3 paper = mix(vec3(1.0, 0.47, 0.13), vec3(1.0, 0.30, 0.12), step(0.7, vS));
          float halo = pow(max(1.0 - length(vU), 0.0), 3.0) * 0.5;
          float k = vOn * (1.0 - 0.8 * marsHaze(vW));
          // The paper hides what is behind it; the glow round it only adds.
          gl_FragColor = vec4((paper * body * lit * vec3(1.35, 1.2, 0.95) + paper * halo * (1.0 - body)) * k, body * k * 0.92);
        }`,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.userData.lanterns = LANTERNS;
  return m;
}

/* ── All of it ──────────────────────────────────────────────── */

/** A straight tube laid along a bridge's bow. */
function bent(g: THREE.BufferGeometry, b: (typeof VILLAGE_BRIDGES)[number]) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + bowAt(b, p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

/** All the still glass: the lift's tubes, the bridge's, the lookout's floor, the homes' fronts. */
function glassWorks(): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  const tall = TOP + 18 - LIFT.foot;
  for (const z of LIFT.z)
    parts.push(
      placed(
        new THREE.CylinderGeometry(LIFT.r, LIFT.r, tall, 32, 1, true),
        LX,
        LIFT.foot + tall / 2,
        z,
      ),
    );
  const b = VILLAGE_BRIDGES[1];
  parts.push(
    bent(
      new THREE.CylinderGeometry(6, 6, (SPAN + 4) * 2, 28, 16, true)
        .rotateX(HALF)
        .translate(X + b.out, 3.4, MID),
      b,
    ),
    new THREE.CircleGeometry(LOOKOUT.r * 0.56, 40)
      .rotateX(-HALF)
      .translate(X + LOOKOUT.out, TOP - 0.4, LOOKOUT.z),
  );
  for (const h of VILLAGE_HOMES)
    if (h.kind === 'glass') {
      const p = homeAt(h);
      parts.push(
        placed(
          new THREE.CylinderGeometry(12, 12, h.w - 5, 28, 1, true).rotateX(HALF),
          p[0],
          p[1],
          p[2],
          TURN[h.face],
        ),
      );
    }
  const mat = clearGlass();
  mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(mergeGeometries(parts) as THREE.BufferGeometry, mat);
  m.renderOrder = 5;
  m.userData.glass = true;
  return m;
}

/** Chrome that mirrors the sky over Mars itself, so it is always gold, ember and umber, never grey. */
function chromeSkin(): THREE.MeshStandardMaterial {
  return inAir(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 1,
      roughness: 0.3,
      envMapIntensity: 0.12,
    }),
    {
      key: 'chrome',
      ownSand: true,
      emissive: `{
        vec3 n = inverseTransformDirection(normalize(normal), viewMatrix);
        vec3 r = reflect(normalize(vAirP - cameraPosition), n);
        // Under the horizon it mirrors the desert.
        vec3 sky = marsSky(normalize(vec3(r.x, abs(r.y) + 0.02, r.z)));
        vec3 seen = mix(sky, vec3(0.52, 0.25, 0.12) * (0.55 + 0.9 * airNoise(r.xz * 5.0)), smoothstep(0.02, -0.1, r.y));
        float rim = pow(1.0 - abs(dot(n, normalize(cameraPosition - vAirP))), 3.0);
        totalEmissiveRadiance += seen * seen * diffuseColor.rgb * (1.05 + 0.6 * rim);
      }`,
    },
  );
}

/** How far off its people, cloth and moving parts are still drawn (m). */
const SEEN = 2600;

export interface WallVillageView {
  group: THREE.Group;
  update(t: number, camera?: THREE.Camera): void;
}

/** Whatever is walked on is trodden matt and dark. Bare metal seen flat toward the low sun would burn
 * white, and the people on it, not the floor, should be what the light finds. */
const TRODDEN = {
  key: 'wall-village',
  colour: `float trod = smoothstep(0.96, 0.995, normalize(cross(dFdx(vAirP), dFdy(vAirP))).y);
    diffuseColor.rgb *= 1.0 - 0.45 * trod;`,
  emissive: 'settled = max(settled, 0.88 * trod);',
};

/** The whole village, standing on y = 0 as the cliff city does. */
export function wallVillage(): WallVillageView {
  const group = new THREE.Group();
  group.userData.wallVillage = true;
  const sun = V(...MARS_LIGHT);
  const dress = (m: THREE.Material) => {
    if (!m.userData.air) inAir(m, { key: `cliff-${m.type}` });
  };
  const middle = V(X, 260, MID);
  const metal = inAir(copperSkin(), TRODDEN);
  const { works, spills } = nearAndFar(
    (f) => {
      for (const s of VILLAGE_STREETS) street(f, s);
      homes(f);
      DOORS.forEach((d, i) => {
        facing(f, d.face, d.along, STREETS[d.level], () => door(f, i + 1));
      });
      for (const s of VILLAGE_STAIRS) stairs(f, s);
      hoist(f);
      bridges(f);
      squares(f);
      cables(f);
      poles(f);
    },
    sun,
    [],
    metal,
    middle,
    420,
    dress,
  );
  group.add(works);
  group.add(halos(spills, AIR.uAirT));
  const chrome = chromeSkin();
  const shine = nearAndFar(
    (f) => {
      tubeRings(f);
      bridgeRings(f);
      for (const h of VILLAGE_HOMES)
        if (h.kind === 'glass') {
          const p = homeAt(h);
          f.at(p[0], p[1], p[2], TURN[h.face], () => glassFrame(f, h.w));
        }
    },
    sun,
    [],
    chrome,
    middle,
    420,
    dress,
    CHROME,
  );
  group.add(shine.works, glassWorks());
  // What moves: two cabins, the hoist's two wheels, the people, the cloth, the fire, the lanterns.
  const near = new THREE.Group();
  const made = (build: (f: Forge) => void, skin: THREE.Material, tones?: Record<Tone, string>) => {
    const f = new Forge(false, tones);
    build(f);
    const g = f.finish(sun, [], [], skin);
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) dress(o.material as THREE.Material);
    });
    return g;
  };
  const car = made(cabin, chrome, CHROME);
  const cars = LIFT.z.map((z, i) => {
    const c = i ? car.clone() : car;
    c.position.set(LX, 0, z);
    c.add(halos([{ at: V(0, 5, 0), reach: 0, power: 0, halo: 60, blink: 0 }], AIR.uAirT));
    near.add(c);
    return c;
  });
  const wheel = made(sheave, metal);
  const wheels = LIFT.z.map((z, i) => {
    const w = i ? wheel.clone() : wheel;
    w.position.set(LX, TOP + LIFT.head + 3, z);
    near.add(w);
    return w;
  });
  const folk = people();
  near.add(
    folk.group,
    cloths(),
    fires([{ at: [HEARTH[0], HEARTH[1] + 3.6, HEARTH[2]], r: 3.6, high: 11 }]),
  );
  group.add(near, lanterns());
  // The Rebels' own beat, on every lamp of theirs.
  const lit: THREE.Color[] = [];
  group.traverse((o) => {
    if (o instanceof THREE.Mesh && o.userData.light)
      lit.push((o.material as THREE.MeshBasicMaterial).color);
  });
  const eye = new THREE.Vector3();
  const update = (t: number, camera?: THREE.Camera) => {
    if (camera) {
      near.visible = group.worldToLocal(camera.getWorldPosition(eye)).distanceTo(middle) < SEEN;
      if (!near.visible) return;
    }
    cars.forEach((c, i) => {
      c.position.y = liftAt(t, i as 0 | 1);
      wheels[i].rotation.z = -c.position.y / 11;
    });
    folk.tick(t);
    for (const c of lit) c.setScalar(townBeat('rebel', t));
  };
  update(0);
  return { group, update };
}
