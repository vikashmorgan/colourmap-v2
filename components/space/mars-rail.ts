/**
 * The high railway round Mars, drawn from lib/art/mars-rail.ts (docs/specs/drive-space.md, "Round
 * 36: the high railway"). Asked 2026-12-24: a train "that goes on rails that are high up …
 * connecting things", with the light above all: "they create the atmosphere the best". The worn
 * copper of the domes for the deck, the piers, the halls and the cars; the light that runs with
 * the trains is in rail-light.ts.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  besideRail,
  CAR,
  carAhead,
  DECK,
  HALL,
  RAIL_LONG,
  RAIL_PIERS,
  RAIL_STOPS,
  RAIL_TRAINS,
  type RailPier,
  type RailStop,
  railAt,
  railWay,
  trainAt,
} from '@/lib/art/mars-rail';
import { copperSkin, Forge, halos, nearAndFar, type Paint, type Spill } from './copper';
import { antennaMast, bandDome, porthole, portholeDome } from './flat-domes';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { NEAR_TRAINS, railLight } from './rail-light';
import { later } from './slices';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A place by the line: metres round it, metres to its right, metres over the rails. */
const by = (s: number, out: number, up: number) => V(...besideRail(s, out, up));

/** How deep the legs go, so they stand in the lowest hollow between the dunes. */
const SUNK = -60;

/* ── The deck and its piers ────────────────────────────────── */

/** A beam that follows the line from s0 to s1; `shape` is its cut, [out, up], clockwise as you
 * look along the line. */
function sweep(
  f: Forge,
  shape: [number, number][],
  s0: number,
  s1: number,
  paint: Paint,
  step = 33,
) {
  const n = Math.max(1, Math.ceil((s1 - s0) / (f.coarse ? 70 : step)));
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const s = s0 + ((s1 - s0) * i) / n;
    return { s, at: shape.map(([out, up]) => besideRail(s, out, up)) };
  });
  let run = 0;
  shape.forEach((a, k) => {
    const b = shape[(k + 1) % shape.length];
    const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const from = pos.length / 3;
    rows.forEach(({ s, at }, i) => {
      pos.push(...at[k], ...at[(k + 1) % shape.length]);
      uv.push(s / 6, run / 4, s / 6, (run + wide) / 4);
      const j = from + i * 2;
      if (i) index.push(j - 2, j - 1, j, j - 1, j + 1, j);
    });
    run += wide;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  f.add(g, paint);
}

/** A square cut, from its middle, half its width and half its height. */
const square = (out: number, up: number, w: number, h: number): [number, number][] => [
  [out - w, up - h],
  [out - w, up + h],
  [out + w, up + h],
  [out + w, up - h],
];

/** How far under the rails the arches spring from the piers. */
const SPRING = 58;

/** One span: two girders, four rails, sleepers between, and a pair of arches holding it up. */
function span(f: Forge, a: RailPier, b: RailPier) {
  const s0 = a.s;
  const s1 = b.s > a.s ? b.s : b.s + RAIL_LONG;
  for (const k of [-1, 1]) {
    sweep(f, square(k * DECK.track, -3.4, 3.6, 2.4), s0, s1, 'burnt');
    sweep(f, square(k * (DECK.half - 0.8), -1.4, 0.8, 1.6), s0, s1, 'sand');
    if (!f.coarse)
      for (const r of [-2.3, 2.3])
        sweep(f, square(k * DECK.track + r, -0.35, 0.3, 0.35), s0, s1, 'sand');
  }
  if (!f.coarse) {
    const n = Math.round((s1 - s0) / 11);
    for (let i = 0; i < n; i++) {
      const s = s0 + ((i + 0.5) * (s1 - s0)) / n;
      f.bar(by(s, -DECK.half + 1, -1.2), by(s, DECK.half - 1, -1.2), 1, 'iron');
    }
  }
  // The arches spring a little way out from the piers, clear of a stop's hall.
  const [from, to] = [s0 + (a.stop ? 16 : 5), s1 - (b.stop ? 16 : 5)];
  const n = f.coarse ? 6 : 10;
  const low = (u: number) => -8 - (SPRING - 8) * (2 * u - 1) ** 2;
  for (const k of [-1, 1]) {
    const at = (i: number) => by(from + ((to - from) * i) / n, k * 9, low(i / n));
    for (let i = 0; i < n; i++) {
      f.bar(at(i), at(i + 1), 2.5, 'copper');
      if (i && !f.coarse && low(i / n) < -11)
        f.bar(at(i), by(from + ((to - from) * i) / n, k * 9, -5), 0.9, 'burnt');
    }
  }
  if (!f.coarse)
    for (const u of [0.12, 0.3, 0.5, 0.7, 0.88])
      f.bar(
        by(from + (to - from) * u, -9, low(u)),
        by(from + (to - from) * u, 9, low(u)),
        1.1,
        'iron',
      );
  // The pulse of the ore runs under the deck the whole way round.
  const c = f.coarse ? 2 : 4;
  f.conduit(
    Array.from({ length: c + 1 }, (_, i) => by(s0 + ((s1 - s0) * i) / c, 0, -5).toArray()),
    1.5,
    { from: s0, every: 44 },
  );
}

/** A pier: two legs leaning in to the deck, braced, with a round eye where the arches spring. */
function pier(f: Forge, p: RailPier) {
  const foot = SUNK - p.high;
  const wide = (up: number) => 9 + (up / foot) * 13;
  const leg = (k: number, up: number) => by(p.s, k * wide(up), up);
  for (const k of [-1, 1]) {
    f.bar(leg(k, -SPRING), leg(k, foot), 6.4, 'burnt', 6);
    f.bar(leg(k, -4), leg(k, -SPRING), 5, 'copper', 6);
    f.lamp(...leg(k, 34 - p.high).toArray(), 46, 1.4, 0);
  }
  if (f.coarse) return;
  for (let up = -SPRING - 46; up > 14 - p.high; up -= 46) {
    f.bar(leg(-1, up), leg(1, up), 2.6, 'copper');
    f.bar(leg(-1, up), leg(1, up + 46), 1.3, 'iron');
    f.bar(leg(1, up), leg(-1, up + 46), 1.3, 'iron');
  }
  // The eye: a drum across the pier with a warm round window each way along the line.
  const at = by(p.s, 0, -SPRING);
  const w = railWay(p.s);
  f.at(at.x, at.y, at.z, Math.atan2(-w[2], w[0]), () => {
    f.box([9, 9, 34], [0, -4.5, 0], 'copper');
    for (const k of [-1, 1]) f.at(k * 4.6, 0, 0, k < 0 ? Math.PI : 0, () => porthole(f, 5.6));
    f.lamp(0, 0, 0, 40, 1.6, 0);
  });
}

/* ── The stops ─────────────────────────────────────────────── */

/** Part of the hall's shell, from one angle over the line to another, as one long plate. */
function plate(f: Forge, stop: RailStop, a0: number, a1: number, paint: Paint, r = HALL.r) {
  const n = f.coarse ? 2 : 5;
  const arc = (rad: number) =>
    Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [-Math.cos(a) * rad, Math.sin(a) * rad + 2];
    });
  const shape = [...arc(r), ...arc(r - 1.8).reverse()];
  sweep(f, shape, stop.s - HALL.half, stop.s + HALL.half, paint, 26);
}

/** A stop: a ribbed copper hall the trains run through, on a tower with windows and lifts. */
function stopHall(f: Forge, stop: RailStop) {
  const [mx, high, mz] = railAt(stop.s);
  // The shell: copper below, a band of deep light, copper again, and an open slot along the top.
  for (const side of [0, 1]) {
    const a = (v: number) => (side ? Math.PI - v : v);
    const pair = (x: number, y: number): [number, number] => (side ? [a(y), a(x)] : [x, y]);
    plate(f, stop, ...pair(-0.42, 0.14), 'copper');
    plate(f, stop, ...pair(0.15, 0.6), 'window', HALL.r - 1.4);
    plate(f, stop, ...pair(0.61, 1.2), 'burnt');
    // Bars across the glass, a sill under it and a lit line over it.
    const edge = (v: number): [number, number] => [
      -Math.cos(a(v)) * HALL.r,
      Math.sin(a(v)) * HALL.r + 2,
    ];
    if (!f.coarse) {
      for (let i = 0; i < 40; i++) {
        const s = stop.s - HALL.half + ((i + 0.5) * HALL.half) / 20;
        f.bar(by(s, ...edge(0.13)), by(s, ...edge(0.62)), i % 5 ? 0.6 : 1.1, 'burnt');
      }
      for (const v of [0.14, 0.38, 0.61])
        sweep(f, square(...edge(v), 0.6, 0.6), stop.s - HALL.half, stop.s + HALL.half, 'sand');
    }
    // The platforms, and a lit line along each edge.
    const k = side ? 1 : -1;
    const [s0, s1] = [stop.s - HALL.half, stop.s + HALL.half];
    sweep(f, square(k * 24, -0.4, 9.6, 1.8), s0, s1, 'burnt');
    sweep(f, square(k * 14.7, 1.7, 0.35, 0.35), s0, s1, 'neon');
  }
  const ribs = f.coarse ? 4 : 8;
  for (let i = 0; i <= ribs; i++) {
    const s = stop.s - HALL.half + (2 * HALL.half * i) / ribs;
    const end = i === 0 || i === ribs;
    const r = HALL.r + (end ? 2 : 0.4);
    const arc = (rad: number, a0: number, a1: number, n: number) =>
      Array.from({ length: n + 1 }, (_, j) => {
        const a = a0 + ((a1 - a0) * j) / n;
        return by(s, -Math.cos(a) * rad, Math.sin(a) * rad + 2).toArray();
      });
    f.pipe(
      arc(r, end ? -HALF : -0.42, end ? TAU * 0.75 : Math.PI + 0.42, end ? 24 : 14),
      end ? 2.8 : 1.5,
      end ? 'sand' : 'copper',
      7,
    );
    if (end) {
      f.pipe(arc(r - 3.4, -0.3, Math.PI + 0.3, 14), 0.5, 'neon', 5);
      const w = railWay(s);
      const out = i ? 1 : -1;
      // Round windows about the mouth of the hall.
      if (!f.coarse)
        for (const u of [0.42, 0.8, 1.18, Math.PI - 1.18, Math.PI - 0.8, Math.PI - 0.42]) {
          const p = by(s + out * 2.4, -Math.cos(u) * r, Math.sin(u) * r + 2);
          f.at(p.x, p.y, p.z, Math.atan2(-w[2] * out, w[0] * out), () => porthole(f, 2.3));
        }
    }
    if (!end) {
      const p = by(s, 0, 22);
      f.lamp(p.x, p.y, p.z, 58, 1.5, 30);
    }
  }
  // The tower: a waist of copper, collars of light, round windows, and a flared head.
  f.at(mx, 0, mz, 0, () => {
    const top = high - 9;
    const t = HALL.tower;
    f.shaft([t * 1.05, t * 0.74, top * 0.8 - SUNK], [0, SUNK, 0], 'copper', { seg: 30, plate: 8 });
    f.turned(
      [
        [t * 0.74, top * 0.8],
        [t * 0.86, top * 0.88],
        [t * 1.15, top * 0.95],
        [t * 1.62, top],
        [t * 1.62, top],
        [t * 1.62, top + 3],
        [t * 1.62, top + 3],
        [0.01, top + 3],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 34, plate: 8 },
    );
    f.hoop(t * 1.63, 0.8, top + 1, 'neon', 0, TAU, 40);
    for (const u of [0.22, 0.42, 0.62, 0.8]) {
      const r = t * (1.05 - 0.31 * ((u * top - SUNK) / (top * 0.8 - SUNK))) + 0.8;
      f.hoop(r, 1.5, u * top, 'sand', 0, TAU, 32);
      f.hoop(r + 0.6, 0.45, u * top + 3, 'neon', 0, TAU, 32);
      if (u < 0.8)
        f.round(8, () => f.at(r - 0.5, u * top + 15, 0, 0, () => porthole(f, 3.6)), 0.39);
      f.round(4, () => f.lamp(r + 10, u * top + 12, 0, 46, 0.8, 0), 0.3);
    }
  });
  // Small domes at its foot, one of them gold at the lone stop beside the towers.
  const foot = by(stop.s, 46, 0);
  f.at(foot.x, 0, foot.z, 0.4, () => {
    if (stop.id === 'towers') f.gilded(() => portholeDome(f, 20, 12));
    else portholeDome(f, 20, 12);
  });
  const near = by(stop.s + 26, -42, 0);
  f.at(near.x, 0, near.z, 0, () => bandDome(f, 14));
  for (const k of [-1, 1]) {
    const p = by(stop.s + k * (HALL.half - 14), k * 31, 1);
    f.at(p.x, p.y, p.z, 0, () => antennaMast(f, 58, 9));
  }
}

/* ── The cars ──────────────────────────────────────────────── */

export type CarKind = 'loco' | 'coach' | 'hopper' | 'tank';

/** Which car a train of a kind has in each place, from the front. */
export function carOf(kind: 'people' | 'ore', i: number): CarKind {
  if (i === 0 || i === CAR.count - 1) return 'loco';
  if (kind === 'people') return 'coach';
  return i % 2 ? 'hopper' : 'tank';
}

/** Turns what is built standing up so it lies along the car, its top to the front. */
const LYING = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF);

/** A car on its rails (y 0), its front along +x. */
function car(f: Forge, kind: CarKind) {
  const [l, r] = [CAR.long / 2, CAR.wide / 2];
  for (const x of [-l + 8, l - 8]) {
    f.box([9.5, 2.4, CAR.wide * 0.8], [x, 0.2, 0], 'iron');
    for (const k of [-1, 1]) f.box([9.6, 0.7, 0.5], [x, 1.2, k * r * 0.82], 'neon');
  }
  f.box([l * 2 - 2, 1.4, CAR.wide * 0.86], [0, 2.5, 0], 'burnt');
  f.box([CAR.gap + 4, 3.4, 4], [-l, 4.6, 0], 'iron');
  const drum = (x: number, long: number, rad: number, paint: Paint, seg = 20) =>
    f.at(x, 7.6, 0, LYING, () =>
      f.shaft([rad, rad, long], [0, -long / 2, 0], paint, { seg, plate: 5 }),
    );
  const ring = (x: number, rad: number, t: number, paint: Paint) =>
    f.at(x, 7.6, 0, LYING, () => f.hoop(rad, t, 0, paint, 0, TAU, 24));
  if (kind === 'coach' || kind === 'loco') {
    // A round copper body, ribbed, with round windows down both sides and a line of light under.
    drum(kind === 'loco' ? -4 : 0, l * 2 - (kind === 'loco' ? 9 : 1.5), r, 'copper');
    for (const k of [-1, 1]) {
      if (f.coarse) f.box([l * 1.7, 2.6, 0.5], [0, 7, k * (r + 0.1)], 'window');
      for (let i = 0; i < 6; i++)
        f.at(-l + 5.4 + i * 5.2, 8.2, k * (r + 0.16), k * -HALF, () => porthole(f, 1.75));
      f.box([l * 2 - 5, 0.42, 0.42], [-1.5, 5.1, k * (r - 0.5)], 'neon');
    }
    for (let i = 0; i < 6; i++) ring(-l + 2.8 + i * 5.2, r + 0.08, 0.3, 'sand');
    f.box([l * 1.5, 1.1, 3.4], [-2, 12.6, 0], 'burnt');
  }
  if (kind === 'loco') {
    // The nose: a blunt cone in steps, a gold collar, and one great lamp.
    f.at(l - 8.6, 7.6, 0, LYING, () => {
      f.turned(
        [
          [r, 0],
          [r * 0.97, 3],
          [r * 0.8, 6.4],
          [r * 0.8, 6.4],
          [r * 0.66, 7.4],
          [r * 0.66, 7.4],
          [r * 0.6, 7.2],
        ],
        [0, 0, 0],
        'burnt',
        { seg: 24, plate: 4 },
      );
      f.gilded(() => f.hoop(r * 0.72, 0.55, 7.2, 'copper', 0, TAU, 28));
      f.pane(r * 0.62, 7.3, 26);
      f.hoop(r * 1.02, 0.35, 3, 'neon', 0, TAU, 28);
    });
    f.box([4, 3.2, CAR.wide * 0.96], [l - 3.4, 1.1, 0], 'iron', { taper: 0.72 });
    // Its breath comes out of three short stacks behind the nose.
    for (const x of [2, 6, 10]) f.shaft([1.3, 1.6, 2.4], [x, 12.6, 0], 'sand', { seg: 12 });
    f.lamp(l + 2, 7.6, 0, 22, 1.6, 0);
  }
  if (kind === 'hopper') {
    // Sloped sides and a heap of ore still glowing from the mine.
    f.box([l * 2 - 4, 7.4, CAR.wide * 0.74], [0, 3.9, 0], 'copper', { taper: 1.22, plate: 5 });
    for (let i = 0; i < 7; i++)
      for (const k of [-1, 1])
        f.bar(
          V(-l + 4 + i * 5, 3.9, k * r * 0.76),
          V((-l + 4 + i * 5) * 1.12, 11.4, k * r * 0.94),
          0.6,
          'sand',
        );
    const heap = new THREE.PlaneGeometry(
      l * 2 - 5,
      CAR.wide * 0.8,
      f.coarse ? 6 : 18,
      f.coarse ? 2 : 6,
    );
    heap.rotateX(-HALF);
    const [p, uv] = [heap.attributes.position, heap.attributes.uv];
    const c = chance(77);
    for (let i = 0; i < p.count; i++) {
      const v = p.getZ(i) / (CAR.wide * 0.4);
      const u = p.getX(i) / l;
      const edge = Math.max(0, 1 - Math.abs(v) ** 2.4) * Math.max(0, 1 - Math.abs(u) ** 8);
      p.setY(i, 11 + edge * (1.4 + 1.1 * Math.sin(p.getX(i) * 0.55) + 1.3 * c()));
      uv.setXY(i, p.getX(i) * 2, 50.12 + 0.76 * (v * 0.5 + 0.5));
    }
    heap.computeVertexNormals();
    f.add(heap, 'pulse');
    // Dark lumps riding on it, with the glow between them.
    if (!f.coarse)
      for (let i = 0; i < 34; i++) {
        const [u, v] = [c() * 2 - 1, c() * 2 - 1];
        const lump = new THREE.IcosahedronGeometry(1 + 1.3 * c(), 0);
        lump.scale(1.2, 0.8, 1);
        lump.rotateY(c() * 6);
        lump.translate(u * (l - 4), 11.4 + 1.7 * (1 - v * v), v * CAR.wide * 0.34);
        f.add(lump, c() < 0.6 ? 'iron' : 'burnt');
      }
    f.lamp(0, 14, 0, 16, 1.2, 0);
  }
  if (kind === 'tank') {
    // A long glass of the red liquid, held in copper.
    const glass = new THREE.CylinderGeometry(
      r * 0.82,
      r * 0.82,
      l * 2 - 8,
      f.coarse ? 8 : 20,
      1,
      true,
    );
    const uv = glass.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * l * 2, 50.1 + 0.8 * uv.getX(i));
    glass.rotateZ(HALF);
    glass.translate(0, 7.6, 0);
    f.add(glass, 'pulse');
    for (const x of [-l + 3, l - 3]) drum(x, 3.4, r * 0.98, 'copper');
    for (let i = 0; i < 5; i++) ring(-l + 7.4 + i * 5.8, r * 0.86, 0.5, 'sand');
    for (const k of [-1, 1])
      f.bar(
        V(-l + 3, 7.6 + k * 0.1, k * r * 0.92),
        V(l - 3, 7.6 + k * 0.1, k * r * 0.92),
        0.6,
        'burnt',
      );
    f.box([l * 1.7, 0.8, 1.6], [0, 12.2, 0], 'burnt');
    f.lamp(0, 7.6, 0, 14, 0.9, 0);
  }
}

/** Past this far from you a car is drawn simply (m). */
const CLOSE = 1100;

interface Cars {
  group: THREE.Group;
  place(t: number, eye?: THREE.Vector3): void;
}

/** Every car of every train, each kind one drawing near and one far. */
function cars(metal: THREE.Material, dress: (m: THREE.Material) => void): Cars {
  const group = new THREE.Group();
  const all = RAIL_TRAINS.flatMap((train) =>
    Array.from({ length: CAR.count }, (_, i) => ({ train, i, kind: carOf(train.kind, i) })),
  );
  const lots = (['loco', 'coach', 'hopper', 'tank'] as const).map((kind) => {
    const mine = all.filter((c) => c.kind === kind);
    const looks = [false, true].map((coarse) => {
      const f = new Forge(coarse);
      car(f, kind);
      const made = f.finish(V(...MARS_LIGHT), [], f.spills, metal);
      return made.children.map((o) => {
        const { geometry, material } = o as THREE.Mesh;
        dress(material as THREE.Material);
        const m = new THREE.InstancedMesh(geometry, material, mine.length);
        m.frustumCulled = false;
        m.userData.cars = kind;
        m.userData.coarse = coarse;
        group.add(m);
        return m;
      });
    });
    return { mine, looks };
  });
  const [m, q, one] = [new THREE.Matrix4(), new THREE.Quaternion(), V(1, 1, 1)];
  const [x, y, z] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  return {
    group,
    place(t, eye) {
      const mids = new Map(RAIL_TRAINS.map((r) => [r, trainAt(r, t)]));
      for (const { mine, looks } of lots) {
        const n = [0, 0];
        for (const { train, i } of mine) {
          const s = (mids.get(train) as number) + train.way * carAhead(i);
          const side = train.way * DECK.track;
          // It rests on its two bogies, so it leans and turns with the line under it.
          const half = CAR.long / 2 - 8;
          const front = by(s + train.way * half, side, 0);
          const back = by(s - train.way * half, side, 0);
          x.copy(front).sub(back).normalize();
          // The last car is a locomotive too, looking back.
          if (i === CAR.count - 1) x.negate();
          z.crossVectors(x, V(0, 1, 0)).normalize();
          y.crossVectors(z, x);
          q.setFromRotationMatrix(m.makeBasis(x, y, z));
          const mid = front.add(back).multiplyScalar(0.5);
          const far = eye && mid.distanceTo(eye) > CLOSE ? 1 : 0;
          m.compose(mid, q, one);
          for (const mesh of looks[far]) mesh.setMatrixAt(n[far], m);
          n[far]++;
        }
        looks.forEach((set, far) => {
          for (const mesh of set) {
            mesh.count = n[far];
            mesh.instanceMatrix.needsUpdate = true;
          }
        });
      }
    },
  };
}

/* ── The lifts ─────────────────────────────────────────────── */

/** Two lit cabins at each stop, one riding up its tower while the other comes down. */
function lifts(metal: THREE.Material, dress: (m: THREE.Material) => void) {
  const f = new Forge();
  f.shaft([3.6, 3.6, 7], [0, 0, 0], 'window', { seg: 14 });
  f.shaft([4.2, 4.2, 1.2], [0, -1.2, 0], 'sand', { seg: 14 });
  f.shaft([4.2, 2.4, 2.4], [0, 7, 0], 'copper', { seg: 14 });
  for (const a of [0, 1, 2, 3])
    f.at(0, 0, 0, a * HALF, () => f.box([0.7, 7, 0.7], [3.7, 0, 0], 'burnt'));
  const made = f.finish(V(...MARS_LIGHT), [], [], metal);
  const meshes = made.children.map((o) => {
    const { geometry, material } = o as THREE.Mesh;
    dress(material as THREE.Material);
    const m = new THREE.InstancedMesh(geometry, material, RAIL_STOPS.length * 2);
    m.frustumCulled = false;
    m.userData.lifts = RAIL_STOPS.length * 2;
    return m;
  });
  const m = new THREE.Matrix4();
  return {
    meshes,
    place(t: number) {
      RAIL_STOPS.forEach((stop, i) => {
        const high = railAt(stop.s)[1] - 26;
        for (const k of [0, 1]) {
          // It waits a moment at each end.
          const u = 0.5 - 0.5 * Math.cos((t / 26 + i * 0.37 + k * 0.5) * TAU);
          const e = Math.min(1, Math.max(0, u * 1.16 - 0.08));
          const p = by(stop.s, (k ? 1 : -1) * HALL.lift, 0);
          m.setPosition(p.x, 4 + (high - 4) * e, p.z);
          for (const mesh of meshes) mesh.setMatrixAt(i * 2 + k, m);
        }
      });
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ── All of it ─────────────────────────────────────────────── */

/** Piers to one piece of the line: near ones are drawn whole, far ones simply. */
const PIECE = 6;

export interface MarsRailView {
  group: THREE.Group;
  update(t: number, camera?: THREE.Camera): void;
}

export function marsRail(): MarsRailView {
  const group = new THREE.Group();
  const sun = V(...MARS_LIGHT);
  // The copper of the line takes the trains' own light as they pass.
  const metal = inAir(copperSkin(), { key: 'rail', ...NEAR_TRAINS });
  const plain = inAir(copperSkin(), { key: 'cliff' });
  const dress = (m: THREE.Material) => {
    if (!m.userData.air) inAir(m, { key: `cliff-${m.type}` });
  };
  const spills: Spill[] = [];
  const line = (i: number) => {
    const some = RAIL_PIERS.slice(i, i + PIECE);
    const [first, last] = [some[0], some[some.length - 1]];
    const mid = V((first.x + last.x) / 2, 120, (first.z + last.z) / 2);
    const made = nearAndFar(
      (f) => {
        some.forEach((p, j) => {
          if (!p.stop) pier(f, p);
          span(f, p, RAIL_PIERS[(i + j + 1) % RAIL_PIERS.length]);
        });
      },
      sun,
      [],
      metal,
      mid,
      Math.hypot(first.x - last.x, first.z - last.z) / 2,
      dress,
    );
    group.add(made.works);
  };
  for (let i = 0; i < RAIL_PIERS.length; i += PIECE) later(() => line(i));
  const station = (stop: (typeof RAIL_STOPS)[number]) => {
    const made = nearAndFar(
      (f) => stopHall(f, stop),
      sun,
      [],
      metal,
      V(...railAt(stop.s)),
      HALL.half,
      dress,
    );
    made.works.userData.stop = stop.id;
    group.add(made.works);
    spills.push(...made.spills);
  };
  for (const stop of RAIL_STOPS) later(() => station(stop));
  const trains = cars(plain, dress);
  const rides = lifts(plain, dress);
  const light = railLight();
  later(() => group.add(trains.group, ...rides.meshes, halos(spills, AIR.uAirT), light.group));
  group.userData.rail = RAIL_PIERS.length;
  const eye = V(0, 0, 0);
  const update = (t: number, camera?: THREE.Camera) => {
    if (camera) group.worldToLocal(eye.copy(camera.position));
    trains.place(t, camera && eye);
    rides.place(t);
    light.update(t, camera && eye);
  };
  update(0);
  return { group, update };
}
