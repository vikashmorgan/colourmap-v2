/**
 * The pulse factory on Mars, drawn from lib/art/pulse-works.ts (docs/specs/drive-space.md, "Round
 * 26: the pulse factory"). Asked 2026-12-24: factories harnessing the pulse "through webs of tubes,
 * tunnels, cables", that "pump stuff", with pipelines, tubes and cables as a graphic element of
 * their own. Everything is the copper of the domes: ribbed vaults with light between their ribs,
 * tanks, cooling towers wound in glass, and a reactor ball on the gate you fly under.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  MARS_ARCH,
  MARS_COOLERS,
  MARS_HALLS,
  MARS_PIPES,
  type MarsHall,
  pipeLegs,
} from '@/lib/art/mars-city';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  CHIMNEYS,
  FLARE,
  INTAKE_DECK,
  INTAKES,
  type Intake,
  MESA_MOUTHS,
  PIER,
  PIPELINES,
  type Pipeline,
  PUMPS,
  REACTOR,
  RIFTS,
  type Rift,
  ROOF_PIPES,
  STACK_ROWS,
  TANKS,
  type Tank,
  trestles,
  type Vent,
  VIADUCT_HEAD,
} from '@/lib/art/pulse-works';
import type { Vec3 } from '@/lib/art/space';
import {
  bakeLight,
  copperSkin,
  Forge,
  halos,
  nearAndFar,
  rockSkin,
  type Shade,
  type Spill,
} from './copper';
import { antennaMast, bandDome, porthole, portholeDome, whips } from './flat-domes';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';
import type { Stack } from './smoke';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ── Pipes ─────────────────────────────────────────────────── */

type Lay = (a: THREE.Vector3, b: THREE.Vector3, bend: THREE.Vector3[] | null) => void;

/** Walks a run of corners as straights and round bends, `turn` metres to each side of a corner. */
function walk(pts: THREE.Vector3[], turn: number, lay: Lay) {
  let from = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const at = pts[i];
    const to = pts[i + 1];
    if (!to) {
      lay(from, at, null);
      break;
    }
    const near = Math.min(turn, at.distanceTo(from) * 0.48, at.distanceTo(to) * 0.48);
    const a = at.clone().add(pts[i - 1].clone().sub(at).setLength(near));
    const b = at.clone().add(to.clone().sub(at).setLength(near));
    lay(from, a, null);
    const curve = new THREE.QuadraticBezierCurve3(a, at, b);
    lay(
      a,
      b,
      [0, 0.25, 0.5, 0.75, 1].map((u) => curve.getPoint(u)),
    );
    from = b;
  }
}

/** One copper pipe through corners, a flange every `every` metres. */
function tube(f: Forge, pts: THREE.Vector3[], r: number, paint: 'copper' | 'sand', every: number) {
  walk(pts, r * 2.6, (a, b, bend) => {
    if (bend) {
      f.pipe(
        bend.map((p) => p.toArray()),
        r,
        paint,
        12,
      );
      return;
    }
    const l = a.distanceTo(b);
    if (l < 0.5) return;
    f.bar(a, b, r / 0.7, paint, 12);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    const n = Math.max(1, Math.round(l / every));
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n);
      f.at(p.x, p.y, p.z, q, () =>
        f.shaft([r * 1.24, r * 1.24, r * 0.36], [0, -r * 0.18, 0], i % 2 ? 'burnt' : 'iron', {
          seg: 12,
        }),
      );
    }
  });
}

/** The glass conduit through corners, its beat carrying on round every bend. */
function glass(f: Forge, pts: THREE.Vector3[], r: number, every: number) {
  let from = 0;
  walk(pts, r * 5, (a, b, bend) => {
    if (!bend && a.distanceTo(b) < 0.5) return;
    from = f.conduit(
      (bend ?? [a, b]).map((p) => p.toArray()),
      r,
      { from, every: bend ? 1e4 : every },
    );
  });
}

/** The same corners moved `off` metres sideways across the floor, square to the run. */
function beside(pts: Vec3[], off: number): THREE.Vector3[] {
  return pts.map((p, i) => {
    // The way in and the way on, skipping straight climbs, which have no sideways of their own.
    const way = (step: number) => {
      for (let j = i + step; j >= 0 && j < pts.length; j += step) {
        const d = new THREE.Vector2(pts[j][0] - p[0], pts[j][2] - p[2]);
        if (d.length() > 1) return d.normalize().multiplyScalar(step);
      }
      return null;
    };
    const [a, b] = [way(-1), way(1)];
    const [u, v] = [a ?? b ?? new THREE.Vector2(1, 0), b ?? a ?? new THREE.Vector2(1, 0)];
    const n = new THREE.Vector2(-u.y - v.y, u.x + v.x).normalize();
    const k = off / Math.max(0.5, n.x * -v.y + n.y * v.x);
    return V(p[0] + n.x * k, p[1], p[2] + n.y * k);
  });
}

/** A pipeline: one fat pipe, a slim one, the pulse in glass beside them, on copper trestles. */
function pipeline(f: Forge, p: Pipeline) {
  const { r } = p;
  tube(f, beside(p.pts, 0), r, 'copper', r * 5);
  tube(f, beside(p.pts, r * 1.95), r * 0.52, 'sand', r * 7);
  glass(f, beside(p.pts, -r * 1.75), r * 0.42, r * 5);
  trestles(p).forEach(({ at: [x, y, z], along: [ax, az] }, i) => {
    f.at(x, 0, z, Math.atan2(-az, ax), () => {
      const top = y - r * 1.05;
      f.box([r * 0.8, r * 0.5, r * 5.6], [0, top - r * 0.5, 0], 'sand');
      for (const s of [-1, 1]) {
        for (const t of [-1, 1])
          f.bar(V(t * r * 1.1, -2, s * r * 3), V(0, top, s * r * 2), r * 0.24, 'burnt');
        f.box([r * 2.8, r * 0.5, r * 0.9], [0, 0, s * r * 3], 'iron');
      }
      if (i % 3 === 1) {
        // A valve: a bonnet on the pipe and its wheel.
        f.shaft([r * 0.62, r * 0.44, r * 1.1], [0, y + r * 0.7, 0], 'burnt', { seg: 12 });
        f.shaft([r * 0.12, r * 0.12, r * 0.8], [0, y + r * 1.8, 0], 'iron', { seg: 6 });
        f.hoop(r * 0.62, r * 0.09, y + r * 2.4, 'sand', 0, TAU, 16);
      }
      f.lamp(0, y + r * 1.4, -r * 1.75, r * 9, 0.9, i % 2 ? 0 : 12);
    });
  });
}

/* ── The works ─────────────────────────────────────────────── */

/** Half a drum along x from x0 to x1, `r` wide and `k` times as high, its foot at y. */
function half(f: Forge, x0: number, x1: number, r: number, k: number, y: number, deep = false) {
  const l = x1 - x0;
  const g = new THREE.CylinderGeometry(r, r, l, f.coarse ? 10 : 26, 1, true, 0, Math.PI);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12, uv.getY(i) * (l / 9));
  g.rotateZ(HALF);
  g.scale(1, k, 1);
  g.translate((x0 + x1) / 2, y, 0);
  g.computeVertexNormals();
  f.add(g, deep ? 'deep' : 'copper');
}

/** A rib over that drum at x. */
function hoopOver(
  f: Forge,
  x: number,
  r: number,
  k: number,
  y: number,
  t: number,
  paint: 'sand' | 'neon',
) {
  const g = new THREE.TorusGeometry(r, t, f.coarse ? 3 : 6, f.coarse ? 10 : 26, Math.PI);
  g.rotateY(HALF);
  g.scale(1, k, 1);
  g.translate(x, y, 0);
  g.computeVertexNormals();
  f.add(g, paint);
}

/** How many bays of plate a vault `l` metres long has. */
const vaultBays = (l: number) => Math.max(4, Math.round(l / 34));

/**
 * A copper vault along x: bays of plate with deep light glowing in the gaps between them, a great
 * round window in each end, small ones down its sides, and the pulse running along its ridge.
 */
function vault(f: Forge, l: number, d: number, h: number) {
  const r = d / 2;
  const base = h * 0.3;
  const k = (h - base) / r;
  f.box([l + 4, base * 0.2, d + 4], [0, 0, 0], 'iron');
  f.box([l, base, d], [0, 0, 0], 'burnt', { plate: 9 });
  half(f, -l / 2 + 1, l / 2 - 1, r * 0.95, k, base, true);
  const bays = vaultBays(l);
  const gap = Math.min(4, l / bays / 8);
  for (let i = 0; i < bays; i++) {
    const [a, b] = [-l / 2 + (i * l) / bays + gap / 2, -l / 2 + ((i + 1) * l) / bays - gap / 2];
    half(f, a, b, r, k, base);
    for (const x of [a, b]) hoopOver(f, x, r * 1.012, k, base, r * 0.026, 'sand');
    for (const s of [-1, 1]) {
      f.at((a + b) / 2, base * 0.56, (s * d) / 2, -s * HALF, () => porthole(f, base * 0.24));
      f.at((a + b) / 2, base * 0.56, s * (r + 20), 0, () => f.lamp(0, 0, 0, 60, 0.8, 0));
    }
    if (i % 2 === 0)
      f.at((a + b) / 2, h - 1, 0, 0, () => {
        // A vent on its back.
        f.shaft([r * 0.1, r * 0.08, h * 0.06], [0, 0, r * 0.2], 'iron', { seg: 14 });
        f.shaft([r * 0.13, r * 0.05, h * 0.03], [0, h * 0.065, r * 0.2], 'sand', { seg: 14 });
      });
  }
  for (const s of [-1, 1])
    f.at((s * l) / 2, 0, 0, s < 0 ? Math.PI : 0, () => {
      const wall = new THREE.CircleGeometry(r * 0.985, 26, 0, Math.PI);
      wall.rotateY(HALF);
      wall.scale(1, k, 1);
      wall.translate(-1, base, 0);
      f.add(wall, 'burnt');
      const eye = Math.min(r * 0.36, h * 0.27);
      f.at(0, base + eye * 1.12, 0, 0, () => porthole(f, eye, true));
      f.lamp(eye, base + eye, 0, eye * 5, 2, eye * 2.6);
      hoopOver(f, 0.6, r * 0.93, k, base, 0.7, 'neon');
    });
  glass(
    f,
    [
      V(-l / 2 - 5, h - 15, 0),
      V(-l / 2 - 5, h + 3, 0),
      V(l / 2 + 5, h + 3, 0),
      V(l / 2 + 5, h - 15, 0),
    ],
    2.4,
    22,
  );
}

/** The vents on a vault's back let off steam. */
function vaultBreath({ min, max }: MarsHall): Stack[] {
  const [l, r, h] = [max[0] - min[0], (max[2] - min[2]) / 2, max[1]];
  const bays = vaultBays(l);
  return Array.from({ length: Math.ceil(bays / 2) }, (_, i) => ({
    at: V(min[0] + ((i * 2 + 0.5) * l) / bays, h * 1.095, min[2] + r * 1.2),
    r: r * 0.05,
    breath: 'puff',
  }));
}

/** The pump house: a plinth, three fat cylinders with windows, pipes in at the foot. The pistons
 * are drawn apart, since they move. */
function pumpHouse(f: Forge, h: MarsHall) {
  const [w, d] = [h.max[0] - h.min[0], h.max[2] - h.min[2]];
  const mid = (h.min[2] + h.max[2]) / 2;
  f.box([w, 16, d], [0, 0, 0], 'burnt', { plate: 9 });
  f.box([w * 1.02, 2, d * 1.02], [0, 16, 0], 'sand');
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++)
      f.at((s * w) / 2, 8, (i - 3) * (d / 7.4), s < 0 ? Math.PI : 0, () => porthole(f, 4));
  for (const pz of PUMPS.z)
    f.at(PUMPS.x - (h.min[0] + h.max[0]) / 2, 18, pz - mid, 0, () => {
      const r = PUMPS.r;
      f.shaft([r * 1.25, r * 1.16, 4], [0, 0, 0], 'iron');
      f.shaft([r, r, PUMPS.y - 18], [0, 0, 0], 'copper', { plate: 6 });
      for (const y of [8, 20]) f.hoop(r * 1.02, 1, y, 'sand', 0, TAU, 28);
      f.round(6, () => f.at(r, 14, 0, 0, () => porthole(f, 2.8)), 0.3);
      f.hoop(r * 0.9, 0.7, PUMPS.y - 17.6, 'neon', 0, TAU, 28);
      // Guide posts for the piston's head.
      f.round(4, () => f.bar(V(r * 1.12, 4, 0), V(r * 1.12, 50, 0), 1.6, 'iron'), 0.4);
      f.lamp(0, 32, 0, 50, 1.4, 34);
      for (const s of [-1, 1])
        tube(
          f,
          [V(s * r, 6, 0), V(s * (w / 2 - 8), 6, 0), V(s * (w / 2 - 8), -16, 0)],
          4,
          'sand',
          12,
        );
    });
}

/** One storage tank with a glass that shows the pulse standing in it. */
function tank(f: Forge, t: Tank) {
  const wall = t.h - t.r * 0.42;
  f.shaft([t.r * 1.1, t.r * 1.08, 5], [0, 0, 0], 'iron');
  f.shaft([t.r, t.r, wall], [0, 0, 0], 'copper', { seg: 36, plate: 9 });
  f.turned(Forge.curve(t.r, 0.42, 0, HALF, 9), [0, wall, 0], 'burnt', { seg: 36, plate: 7 });
  for (let y = 18; y < wall - 6; y += 22) f.hoop(t.r * 1.01, 1.1, y, 'sand', 0, TAU, 36);
  f.hoop(t.r * 1.015, 0.7, wall - 1, 'neon', 0, TAU, 40);
  f.round(10, () => f.rib(t.r * 1.003, 0.7, 0.42, wall, 0, 'sand', HALF * 0.85));
  // The level glass up its west face.
  f.conduit(
    [
      [-t.r - 2.6, 8, 0],
      [-t.r - 2.6, wall * 0.5, 0],
      [-t.r - 2.6, wall - 8, 0],
    ],
    1.8,
    {
      every: 16,
    },
  );
  f.shaft([5, 4, 5], [0, t.h - 1, 0], 'iron', { seg: 12 });
  f.lamp(-t.r - 12, 20, 0, 70, 1, 0);
}

/** Where the viaduct starts: a tall drum with windows round it, the deck's mouth, a dome on top. */
function viaductHead(f: Forge, { r, h }: Tank) {
  f.shaft([r * 1.25, r * 1.1, 12], [0, 0, 0], 'iron');
  f.shaft([r * 1.02, r * 0.92, h], [0, 0, 0], 'copper', { seg: 36, plate: 9 });
  for (let y = 26; y < h - 30; y += 26)
    f.hoop(r * (1.03 - (0.1 * y) / h), 1.1, y, 'sand', 0, TAU, 36);
  for (const y of [52, 104])
    f.round(8, () => f.at(r * (1.02 - (0.1 * y) / h), y, 0, 0, () => porthole(f, 3.4)), 0.5);
  f.box([14, 20, 40], [r, 142, 0], 'burnt', { taper: 0.94 });
  f.box([0.9, 0.9, 36], [r + 7, 163, 0], 'neon');
  f.at(0, h, 0, 0, () => portholeDome(f, r * 1.12, 12));
  f.lamp(r + 18, 168, 0, 90, 1.2, 0);
}

function chimney(f: Forge, t: Tank) {
  f.shaft([t.r * 1.5, t.r * 1.2, 16], [0, 0, 0], 'iron');
  f.shaft([t.r, t.r * 0.62, t.h - 6], [0, 0, 0], 'burnt', { seg: 18, plate: 8 });
  for (let y = 40; y < t.h - 20; y += 38)
    f.hoop(t.r * (1.02 - (0.38 * y) / t.h), 1, y, 'sand', 0, TAU, 18);
  f.shaft([t.r * 0.8, t.r * 0.86, 6], [0, t.h - 6, 0], 'sand', { seg: 18 });
  f.shaft([t.r * 0.66, t.r * 0.66, 0.6], [0, t.h, 0], 'deep', { seg: 18 });
  f.lamp(0, t.h - 14, 0, 14, 0.5, 14, 2.4);
}

/** A small stack on the sand: some plain, some with a slim twin strapped to them, some banded all the
 * way up like a cooled barrel. */
function smallStack(f: Forge, { r, h }: Vent, i: number) {
  f.shaft([r * 1.9, r * 1.6, 7], [0, 0, 0], 'iron', { seg: 12 });
  f.shaft([r * 1.15, r * 0.8, h - 3], [0, 0, 0], i % 3 === 1 ? 'sand' : 'copper', {
    seg: 14,
    plate: 7,
  });
  f.shaft([r * 0.95, r * 1.15, 4], [0, h - 4, 0], 'burnt', { seg: 14 });
  f.shaft([r * 0.86, r * 0.86, 0.5], [0, h, 0], 'deep', { seg: 14 });
  const every = i % 3 === 2 ? 9 : 34;
  for (let y = 22; y < h - 12; y += every) f.hoop(r * 1.12, r * 0.13, y, 'burnt', 0, TAU, 14);
  if (i % 3 === 0) {
    const [x, top] = [r * 1.9, h * 0.72];
    f.pipe(
      [
        [x, 4, 0],
        [x, top * 0.5, 0],
        [x, top, 0],
        [r * 0.8, top + r * 2.4, 0],
      ],
      r * 0.38,
      'sand',
      8,
    );
    for (const k of [0.3, 0.6, 0.9]) f.bar(V(0, top * k, 0), V(x, top * k, 0), r * 0.3, 'iron');
  }
  f.hoop(r * 1.18, 0.3, h - 1, 'neon', 0, TAU, 16);
}

/** A row of them: a main along its foot, and stays from each to the next, so none stands alone. */
function stackRow(f: Forge, row: Vent[], turn: number) {
  for (const [i, v] of row.entries()) {
    f.at(v.x, v.y, v.z, turn, () => smallStack(f, v, i));
    const to = row[i + 1];
    if (!to || Math.hypot(to.x - v.x, to.z - v.z) > 40) continue;
    const low = Math.min(v.h, to.h);
    for (const k of [0.45, 0.85]) f.bar(V(v.x, low * k, v.z), V(to.x, low * k, to.z), 1.1, 'iron');
    tube(f, [V(v.x, 11, v.z), V(to.x, 11, to.z)], 2.4, 'copper', 9);
  }
}

/** How far a roof pipe's neck bends over, in its own widths. */
const NECK = 5;

/** A thin pipe off a roof, its neck bent over downwind. */
function roofPipe(f: Forge, v: Vent) {
  const top = v.y + v.h;
  tube(f, [V(v.x, v.y, v.z), V(v.x, top, v.z), V(v.x - v.r * NECK, top, v.z)], v.r, 'copper', 11);
}

/** How wide a cooling tower stands at `u` of its height (0 foot, 1 lip). */
const waist = (r: number, u: number) => r * Math.min(1, 0.62 + 0.38 * ((u - 0.68) / 0.68) ** 2);

/** A cooling tower in copper plate, ribbed, the pulse wound round it in glass to its lip. */
function coolTower(f: Forge, r: number, h: number) {
  const foot = 15;
  const at = (u: number): [number, number] => [waist(r, u), foot + u * (h - foot)];
  f.shaft([r * 1.06, r * 1.04, 3], [0, 0, 0], 'iron', { seg: 44 });
  f.round(22, (i) =>
    f.bar(V(r * 1.02, 0, 0), V(r * 0.985, foot + 2, i % 2 ? 8 : -8), 2.4, 'burnt'),
  );
  f.shaft([r * 0.86, r * 0.86, foot], [0, 0, 0], 'deep', { seg: 28 });
  const side = Array.from({ length: 15 }, (_, i) => at(i / 14));
  f.turned(side, [0, 0, 0], 'copper', { seg: 48, plate: 13 });
  // The inside of the lip, warm from below.
  const [lip] = at(1);
  f.turned([at(1), [lip - 3, h], [lip - 5, h - 26]], [0, 0, 0], 'burnt', { seg: 40, plate: 13 });
  f.shaft([lip - 5, lip - 5, 0.5], [0, h - 26, 0], 'deep', { seg: 28 });
  for (const u of [0, 0.33, 0.68]) f.hoop(at(u)[0] * 1.012, 1.6, at(u)[1], 'sand', 0, TAU, 48);
  f.hoop(lip * 1.01, 2.2, h, 'sand', 0, TAU, 48);
  f.hoop(lip * 1.02, 0.8, h - 5, 'neon', 0, TAU, 48);
  if (!f.coarse)
    f.round(20, () => {
      const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => at(u));
      f.pipe(
        pts.map(([x, y]) => [x + 0.4, y, 0]),
        1,
        'burnt',
        4,
      );
    });
  const wind: Vec3[] = Array.from({ length: 34 }, (_, i) => {
    const u = i / 33;
    const a = u * TAU * 2.4;
    const [x, y] = at(u * 0.95);
    return [Math.cos(a) * (x + 4), i ? y : 0, Math.sin(a) * (x + 4)];
  });
  f.conduit(wind, 2.8, { every: 40 });
  f.round(6, () => f.lamp(r * 1.15, 12, 0, 80, 1, 0));
  f.lamp(0, h - 8, 0, 60, 1.6, lip * 1.7);
}

/** The gate: two copper legs, a deck between them, and the reactor clasped on top. */
function reactorGate(f: Forge) {
  const a = MARS_ARCH;
  const top = a.high + a.deck;
  for (const s of [-1, 1])
    f.at(0, 0, s * (a.half + PIER.deep / 2), 0, () => {
      f.box([PIER.long + 10, 9, PIER.deep + 6], [0, 0, s * 2], 'iron');
      f.box([PIER.long, top, PIER.deep], [0, 0, 0], 'burnt', { taper: 0.86, plate: 11 });
      // Ribs up both ways, round windows in the ends, the pulse climbing the corners.
      for (const t of [-1, 1]) {
        for (const k of [-0.5, 0, 0.5])
          f.bar(
            V(k * PIER.long * 0.8, 4, (t * PIER.deep) / 2),
            V(k * PIER.long * 0.68, top, t * PIER.deep * 0.44),
            4,
            'copper',
          );
        for (let i = 0; i < 5; i++) {
          const y = 22 + i * 24;
          const x = (PIER.long / 2) * (1 - (0.14 * y) / top);
          f.at(t * (x + 0.4), y, 0, t < 0 ? Math.PI : 0, () => porthole(f, 6.4));
        }
        f.lamp(t * (PIER.long / 2 + 20), 50, 0, 90, 1.3, 0);
        glass(
          f,
          [
            V((t * PIER.long) / 2 + t * 5, 2, s * 9),
            V((t * PIER.long) / 2 - t * 3, top * 0.86, s * 9),
            V(t * 34, top + 8, s * 2),
            V(t * 20, top + 14, -s * 26),
          ],
          2.6,
          18,
        );
      }
    });
  // The deck: a beam with a lit round eye in its belly, and lines of light down the way through.
  f.box([PIER.long * 0.86, a.deck - 8, a.half * 2 + 8], [0, a.high + 4, 0], 'burnt', { plate: 11 });
  f.box([PIER.long * 0.92, 4, a.half * 2 + 12], [0, a.high, 0], 'sand');
  f.box([PIER.long * 0.92, 4, a.half * 2 + PIER.deep * 2], [0, top - 4, 0], 'sand');
  f.at(0, a.high - 0.4, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI), () => {
    f.hoop(27, 3.4, 0, 'copper', 0, TAU, 44);
    f.pane(25, 0.6, 40);
    f.lamp(0, 14, 0, 130, 2.4, 80);
  });
  for (const s of [-1, 1]) {
    f.box([PIER.long * 0.9, 0.9, 0.9], [0, a.high - 1.4, s * (a.half - 3)], 'neon');
    f.box([0.9, 0.9, a.half * 2], [s * PIER.long * 0.462, a.high + 1, 0], 'neon');
    for (const x of [-40, 0, 40]) f.lamp(x, a.high - 8, s * a.half * 0.8, 70, 0.9, 13);
  }
  reactor(f, REACTOR.r, REACTOR.y);
}

/** The reactor: the pulse itself, sweeping up a ball held in copper bands and claws. */
function reactor(f: Forge, r: number, y: number) {
  const core = new THREE.SphereGeometry(r * 0.93, f.coarse ? 18 : 40, f.coarse ? 10 : 24);
  const p = core.attributes.position;
  const uv = core.attributes.uv;
  // The beat runs along uv.x in metres: here, up the ball.
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) * 0.9, 50 + uv.getX(i) * 12);
  core.translate(0, y, 0);
  f.add(core, 'pulse');
  const lat = (a0: number, a1: number, k = 1): [number, number][] =>
    Array.from({ length: 7 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / 6;
      return [Math.cos(a) * r * k, Math.sin(a) * r * k];
    });
  for (const [a0, a1, paint] of [
    [-1.35, -0.72, 'burnt'],
    [-0.13, 0.13, 'copper'],
    [0.74, 1.0, 'copper'],
  ] as const) {
    f.turned([...lat(a0, a1), ...lat(a1, a0, 0.95).slice(0, 1)], [0, y, 0], paint, {
      seg: 48,
      plate: 9,
    });
    for (const a of [a0, a1])
      f.hoop(Math.cos(a) * r * 1.01, r * 0.024, y + Math.sin(a) * r, 'sand', 0, TAU, 48);
  }
  // Twelve ribs over the glass from belt to crown, and a cap with a lit gap.
  f.round(12, () => f.rib(r * 1.012, r * 0.018, 1, y, 0, 'sand', 1.3));
  f.shaft([r * 0.3, r * 0.24, r * 0.12], [0, y + r * 0.95, 0], 'iron');
  f.shaft([r * 0.18, r * 0.18, r * 0.08], [0, y + r * 1.07, 0], 'window');
  f.shaft([r * 0.26, r * 0.12, r * 0.08], [0, y + r * 1.15, 0], 'sand');
  f.at(0, y + r * 1.2, 0, 0.4, () => antennaMast(f, r * 0.8, r * 0.2));
  // The cradle and its claws.
  f.turned(
    [
      [r * 1.02, y - r * 0.92],
      [r * 0.92, y - r * 0.72],
      [r * 0.74, y - r * 0.7],
    ],
    [0, 0, 0],
    'copper',
    { seg: 44, plate: 8 },
  );
  f.round(8, () => {
    f.pipe(
      [
        [r * 1.12, y - r * 0.95, 0],
        [r * 1.24, y - r * 0.5, 0],
        [r * 1.16, y - r * 0.08, 0],
        [r * 1.0, y + r * 0.16, 0],
      ],
      r * 0.07,
      'burnt',
      6,
    );
    f.lamp(r * 1.3, y + r * 0.35, 0, r * 2.4, 1.1, 0);
  });
  f.lamp(0, y, 0, r * 5, 2, r * 4.4);
}

/** A pump station: a flat dome on legs in the water, its pipe going down into the lake. */
function intake(f: Forge, i: Intake) {
  const y = INTAKE_DECK;
  f.round(6, () => {
    f.bar(V(i.r * 1.12, -4, 0), V(i.r * 0.82, y - 3, 0), 3, 'burnt', 6);
    f.lamp(i.r * 0.9, 9, 0, 52, 1, 0);
  });
  f.hoop(i.r * 0.98, 1.1, 14, 'iron', 0, TAU, 30);
  f.shaft([i.r * 1.02, i.r * 1.16, 5], [0, y - 5, 0], 'iron');
  f.at(0, y, 0, 0, () => portholeDome(f, i.r * 0.92, 12));
  // The draw pipe down its middle, with the pulse coming up round it.
  tube(f, [V(0, y - 4, 0), V(0, -4, 0)], 5.5, 'copper', 9);
  f.round(3, () =>
    f.conduit(
      [
        [9, -3, 0],
        [8, 12, 0],
        [9, y - 5, 0],
      ],
      1.3,
      { every: 12 },
    ),
  );
  f.at(-i.r * 0.4, y, i.r * 1.02, 0, () => whips(f, 26));
}

/** A copper collar where a pipe goes into the rock, facing +x. */
function collar(f: Forge, r: number) {
  f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF), () => {
    f.turned(
      [
        [r * 2.3, -r * 5],
        [r * 2.3, r * 0.4],
        [r * 2.3, r * 0.4],
        [r * 1.9, r * 0.8],
        [r * 1.9, r * 0.8],
        [r * 1.3, r * 0.3],
      ],
      [0, 0, 0],
      'copper',
      { seg: 28, plate: 5 },
    );
    f.shaft([r * 1.5, r * 1.5, 0.5], [0, r * 0.3, 0], 'deep', { seg: 24 });
    f.hoop(r * 2.05, r * 0.08, r * 0.8, 'neon', 0, TAU, 32);
  });
  f.lamp(r * 2.4, 0, 0, r * 14, 1.6, r * 6);
}

/** The straight pipes high over the works to the cooling towers and on to the city's towers. */
function overhead(f: Forge) {
  for (const p of MARS_PIPES) {
    tube(f, [V(...p.from), V(...p.to)], p.r, 'copper', 34);
    glass(
      f,
      [V(...p.from), V(...p.to)].map((q) => q.add(V(0, p.r + 3.4, 0))),
      2.2,
      34,
    );
    const l = Math.hypot(p.to[0] - p.from[0], p.to[2] - p.from[2]);
    for (const [x, z] of pipeLegs(p)) {
      const y = p.from[1] - p.r;
      f.at(x, 0, z, Math.atan2(-(p.to[2] - p.from[2]) / l, (p.to[0] - p.from[0]) / l), () => {
        f.box([5, 3, p.r * 3], [0, y - 3, 0], 'sand');
        for (const s of [-1, 1]) f.bar(V(0, 0, s * p.r * 2.2), V(0, y, s * p.r), 3, 'burnt');
      });
    }
  }
}

/** Everything of the factory proper, round the gate. */
function works(f: Forge) {
  const a = MARS_ARCH;
  f.at(a.x, 0, a.z, 0, () => reactorGate(f));
  for (const h of MARS_HALLS) {
    const [w, d] = [h.max[0] - h.min[0], h.max[2] - h.min[2]];
    f.at((h.min[0] + h.max[0]) / 2, 0, (h.min[2] + h.max[2]) / 2, 0, () =>
      h.kind === 'pumps' ? pumpHouse(f, h) : vault(f, w, d, h.max[1]),
    );
  }
  for (const c of MARS_COOLERS) f.at(c.x, 0, c.z, 0, () => coolTower(f, c.r, c.h));
  for (const t of TANKS) f.at(t.x, 0, t.z, 0, () => tank(f, t));
  f.at(VIADUCT_HEAD.x, 0, VIADUCT_HEAD.z, 0, () => viaductHead(f, VIADUCT_HEAD));
  for (const t of CHIMNEYS) f.at(t.x, 0, t.z, 0, () => chimney(f, t));
  STACK_ROWS.forEach((row, i) => {
    stackRow(f, row, i ? HALF : 0);
  });
  for (const v of ROOF_PIPES) roofPipe(f, v);
  overhead(f);
  // Tubes from tank to tank and up to the gate; the pumps' own main to the vault and the gate.
  const [t0, t1, t2, t3] = TANKS;
  const crown = (t: Tank) => V(t.x, t.h + 8, t.z);
  const over = (p: Tank, q: Tank) => {
    const y = Math.max(p.h, q.h) + 16;
    tube(f, [crown(p), crown(p).setY(y), crown(q).setY(y), crown(q)], 3, 'sand', 16);
  };
  over(t0, t1);
  over(t1, t3);
  over(t2, t0);
  tube(f, [V(t0.x, 40, t0.z), V(t0.x, 40, 60)], 6, 'copper', 14);
  tube(f, [V(t3.x + 20, 30, t3.z), V(1050, 30, t3.z)], 5, 'copper', 12);
  for (const k of [0, 1])
    glass(
      f,
      [
        V(820, 8 + k * 7, -386 - k * 9),
        V(904 + k * 26, 8 + k * 7, -386 - k * 9),
        V(904 + k * 26, 8 + k * 7, -236),
      ],
      2.6,
      20,
    );
  tube(f, [V(820, 12, -420), V(1080, 12, -452)], 6, 'copper', 26);
  // The vault's pulse to the gate, and the gate's out along the ground to the cooling towers.
  for (const c of MARS_COOLERS)
    glass(
      f,
      [
        V(1012, 7, c.z > 0 ? 26 : -26),
        V(1100, 7, c.z > 0 ? 30 : -30),
        V(c.x - c.r * 1.1, 7, c.z * 0.92),
      ],
      3.2,
      28,
    );
  // The web: cables from the reactor's crown to everything round it.
  const hub: Vec3 = [REACTOR.x, REACTOR.y + REACTOR.r * 1.12, REACTOR.z];
  const [great, long] = MARS_HALLS;
  const ends: Vec3[] = [
    ...MARS_COOLERS.map((c): Vec3 => [c.x - waist(c.r, 1), c.h, c.z]),
    ...TANKS.map((t): Vec3 => [t.x, t.h + 4, t.z]),
    [great.min[0] + 8, great.max[1], -159],
    [great.max[0] - 8, great.max[1], -159],
    [long.min[0] + 10, long.max[1], -470],
    [PUMPS.x, 74, -400],
  ];
  for (const e of ends) f.cable(hub, e, Math.hypot(e[0] - hub[0], e[2] - hub[2]) * 0.07, 0.62);
  // The flare that burns off what is left, on a braced mast.
  f.truss(V(FLARE.x, 0, FLARE.z), V(FLARE.x, FLARE.h - 10, FLARE.z), 7, 1.2, 'burnt');
  f.at(FLARE.x, FLARE.h - 12, FLARE.z, 0, () => {
    f.shaft([2, 4.5, 12], [0, 0, 0], 'copper', { seg: 14 });
    f.lamp(0, 12, 0, 120, 1.6, 0);
  });
  // Small lives between the big ones.
  f.at(846, 0, 236, 0.5, () => bandDome(f, 17));
  f.at(850, 0, -268, 2.6, () => portholeDome(f, 20, 12));
  f.at(1052, 0, -262, 0, () => bandDome(f, 15));
  f.at(846, 0, -250, 0, () => f.at(-40, 0, 32, 0, () => antennaMast(f, 74, 15)));
  f.at(1090, 0, -180, 0, () => antennaMast(f, 96, 17));
}

/* ── The cracks in the land ────────────────────────────────── */

/**
 * The cracks: broken lips of rock along a jagged line, and the pulse running in the split. Their
 * glow joins `spills`, so one draw lights them and the factory together.
 */
export function rifts(all: Rift[], spills: Spill[]): THREE.Group {
  const lips: THREE.BufferGeometry[] = [];
  const f = new Forge();
  const crack = (pts: [number, number][], w: number, seed: number, from: number) => {
    const r = chance(seed);
    const line = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)));
    const l = line.getLength();
    const n = Math.max(4, Math.round(l / 5));
    const spine: { p: THREE.Vector3; side: THREE.Vector3; w: number }[] = [];
    for (let i = 0; i <= n; i++) {
      const p = line.getPointAt(i / n);
      const t = line.getTangentAt(i / n);
      const side = V(-t.z, 0, t.x);
      const ends = Math.min(1, (i / n) * 9 + 0.05, (1 - i / n) * 9 + 0.05);
      // It wanders widely and breaks sharply now and then, as dry ground does.
      const kink = r() < 0.3 ? (r() - 0.5) * 1.4 : (r() - 0.5) * 0.4;
      p.addScaledVector(side, w * (kink + 1.3 * Math.sin(i * 0.31 + seed) * Math.sin(i * 0.083)));
      spine.push({ p, side, w: w * ends * (0.4 + 0.75 * r()) });
    }
    /** A strip along the spine from points across it: [sideways, height]. */
    const strip = (across: (s: (typeof spine)[number]) => [number, number][]) => {
      const pos: number[] = [];
      const uv: number[] = [];
      const index: number[] = [];
      let m = 0;
      spine.forEach((s, i) => {
        const row = across(s);
        m = row.length;
        row.forEach(([d, y], j) => {
          pos.push(s.p.x + s.side.x * d, y, s.p.z + s.side.z * d);
          uv.push(from + (i / n) * l, 50 + (0.999 * j) / (m - 1));
        });
        if (i)
          for (let j = 0; j < m - 1; j++) {
            const [a, b] = [(i - 1) * m + j, i * m + j];
            index.push(a, a + 1, b, a + 1, b + 1, b);
          }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(index);
      g.computeVertexNormals();
      return g;
    };
    f.add(
      strip((s) => [
        [-s.w, 0.7],
        [s.w, 0.7],
      ]),
      'pulse',
    );
    for (const k of [-1, 1]) {
      const out = strip((s) => {
        const high = s.w * (0.18 + 0.5 * r());
        const row: [number, number][] = [
          [k * s.w * 0.86, 0.3],
          [k * s.w * (1.02 + 0.25 * r()), high],
          [k * s.w * (1.5 + 0.5 * r()), high * (0.4 + 0.5 * r())],
          [k * s.w * (2.2 + 1.0 * r()), -0.6],
        ];
        return k < 0 ? row.reverse() : row;
      });
      lips.push(out);
    }
    for (let d = 20, i = 0; d < l; d += 40, i++) {
      const p = line.getPointAt(d / l);
      f.lamp(p.x, 5, p.z, w * 9, 1.6, i % 2 ? 0 : w * 11);
    }
    return { line, l };
  };
  all.forEach(({ pts, w }, i) => {
    const { line, l } = crack(pts, w, 41 + i * 7, 0);
    const r = chance(90 + i);
    // Side cracks run into it, each thinning away from it.
    for (let d = 60; d < l - 60; d += 62 + 50 * r()) {
      const p = line.getPointAt(d / l);
      const t = line.getTangentAt(d / l);
      const a = Math.atan2(t.z, t.x) + (r() < 0.5 ? -1 : 1) * (2.1 + 0.5 * r());
      const long = 26 + 44 * r();
      const to = (k: number, bend: number): [number, number] => [
        p.x + Math.cos(a + bend) * long * k,
        p.z + Math.sin(a + bend) * long * k,
      ];
      // Laid from its tip in, so its beat arrives where the main one passes.
      crack([to(1, 0.3), to(0.5, 0.05), [p.x, p.z]], w * 0.42, 300 + i * 40 + d, d - long);
    }
  });
  const sun = V(...MARS_LIGHT);
  const g = f.finish(sun, [], [], copperSkin());
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) inAir(o.material as THREE.Material, { key: 'rift' });
  });
  const stone = mergeGeometries(lips) as THREE.BufferGeometry;
  for (const x of lips) x.dispose();
  bakeLight(stone, sun, [], f.spills);
  const rock = inAir(rockSkin(0x8f5636), { key: 'cliff' });
  rock.flatShading = true;
  rock.side = THREE.DoubleSide;
  g.add(new THREE.Mesh(stone, rock));
  spills.push(...f.spills);
  g.userData.rifts = all.length;
  return g;
}

/* ── All of it ─────────────────────────────────────────────── */

export interface PulseWorksView {
  group: THREE.Group;
  /** Where the works smoke and steam. */
  stacks: Stack[];
  update(t: number): void;
}

const dusty = (m: THREE.Material) => {
  if (!m.userData.air) inAir(m, { key: `cliff-${m.type}` });
};

/** The three pistons, riding up and down one after another. */
function pistons(metal: THREE.Material): THREE.InstancedMesh {
  const f = new Forge();
  const r = PUMPS.r;
  f.shaft([r * 0.42, r * 0.42, PUMPS.stroke + 14], [0, -PUMPS.stroke - 10, 0], 'sand', { seg: 18 });
  f.shaft([r * 1.2, r * 1.2, 4], [0, 0, 0], 'iron', { seg: 24 });
  f.turned(Forge.curve(r, 0.36, 0, HALF, 5), [0, 4, 0], 'copper', { seg: 24, plate: 6 });
  const g = f.finish(V(...MARS_LIGHT), [], [], metal);
  const one = g.children[0] as THREE.Mesh;
  const m = new THREE.InstancedMesh(one.geometry, metal, PUMPS.z.length);
  m.userData.pistons = PUMPS.z.length;
  m.frustumCulled = false;
  return m;
}

export function pulseWorks(): PulseWorksView {
  const group = new THREE.Group();
  const sun = V(...MARS_LIGHT);
  const metal = inAir(copperSkin(), { key: 'cliff' });
  const shades: Shade[] = [
    [REACTOR.x, REACTOR.y, REACTOR.z, REACTOR.r],
    ...MARS_COOLERS.flatMap((c): Shade[] => [
      [c.x, c.h * 0.3, c.z, c.r * 0.8],
      [c.x, c.h * 0.75, c.z, c.r * 0.6],
    ]),
    ...[...TANKS, VIADUCT_HEAD].map((t): Shade => [t.x, t.h * 0.6, t.z, t.r]),
    [950, 50, -159, 70],
  ];
  const spills: Spill[] = [];
  const site = (build: (f: Forge) => void, dark: Shade[], x: number, z: number, reach: number) =>
    later(() => {
      const made = nearAndFar(build, sun, dark, metal, V(x, 40, z), reach, dusty);
      group.add(made.works);
      spills.push(...made.spills);
    });
  site(works, shades, 1060, -120, 460);
  // The race ground's pipe comes out by the mesas' own pump station, so the two are one drawing.
  const runs = PIPELINES.filter((p) => p.id !== 'race').map((p) =>
    p.id === 'mesas' ? [p, ...PIPELINES.filter((q) => q.id === 'race')] : [p],
  );
  for (const run of runs) {
    const xs = run.flatMap((p) => p.pts.map((q) => q[0]));
    const zs = run.flatMap((p) => p.pts.map((q) => q[2]));
    const [x, z] = [
      (Math.min(...xs) + Math.max(...xs)) / 2,
      (Math.min(...zs) + Math.max(...zs)) / 2,
    ];
    site(
      (f) => {
        for (const p of run) {
          pipeline(f, p);
          const lake = INTAKES.find((i) => i.id === p.id);
          if (lake) f.at(lake.x, 0, lake.z, 0, () => intake(f, lake));
          if (p.id === 'race')
            MESA_MOUTHS.forEach(([mx, my, mz], i) => {
              f.at(mx, my, mz, i ? 0 : Math.PI, () => collar(f, p.r));
            });
        }
      },
      [],
      x,
      z,
      Math.hypot(Math.max(...xs) - x, Math.max(...zs) - z),
    );
  }
  const heads = pistons(metal);
  const m = new THREE.Matrix4();
  const update = (t: number) => {
    PUMPS.z.forEach((z, i) => {
      // Up slowly, down with the beat.
      const u = (((t * 0.32 + i / PUMPS.z.length) % 1) + 1) % 1;
      const k = u < 0.7 ? u / 0.7 : 1 - (u - 0.7) / 0.3;
      m.setPosition(PUMPS.x, PUMPS.y + 2 + PUMPS.stroke * k * k * (3 - 2 * k), z);
      heads.setMatrixAt(i, m);
    });
    heads.instanceMatrix.needsUpdate = true;
  };
  update(0);
  later(() => group.add(heads, rifts(RIFTS, spills)));
  later(() => group.add(halos(spills, AIR.uAirT)));
  group.userData.pulseWorks = true;
  const stacks: Stack[] = [
    ...MARS_COOLERS.map(
      (c): Stack => ({ at: V(c.x, c.h, c.z), r: waist(c.r, 1), breath: 'steam' }),
    ),
    ...CHIMNEYS.map((c): Stack => ({ at: V(c.x, c.h, c.z), r: c.r * 0.66, breath: 'smoke' })),
    ...STACK_ROWS.flat().map(
      (v): Stack => ({ at: V(v.x, v.y + v.h, v.z), r: v.r * 0.86, breath: v.breath }),
    ),
    ...ROOF_PIPES.map(
      (v): Stack => ({
        at: V(v.x - v.r * NECK, v.y + v.h, v.z),
        r: v.r,
        breath: v.breath,
      }),
    ),
    ...MARS_HALLS.filter((h) => h.kind === 'vault').flatMap(vaultBreath),
  ];
  return { group, stacks, update };
}
