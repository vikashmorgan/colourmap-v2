/**
 * The canyon's pipelines and its fire, drawn (docs/specs/drive-canyon-race.md, "Fire and pipelines"):
 * thick rusty pipes over the way in collars and bolts, bent and climbing, two of them broken off and
 * burning; peeling pipelines along the foot of the walls; and copper mouths that blast as you pass.
 * Where they run: lib/art/space-canyon-pipes.ts. The furnaces they feed: canyon-furnaces.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import type { Spot3 } from '@/lib/art/space-canyon-land';
import {
  CANYON_FIRES,
  CANYON_MOUTHS,
  CROSSINGS,
  type Crossing,
  crossingLines,
  LINES,
  type Line,
  linePoints,
} from '@/lib/art/space-canyon-pipes';
import type { Rally } from '@/lib/art/space-rally';
import { type FireSound, lightFires, newFires } from '@/lib/art/space-rally-fire';
import { CampForge, settleCamp } from './canyon-camp';
import { RUST, V } from './canyon-mine';
import { type Forge, halos } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { blasts, fireMouth } from './rally-fire';
import { later } from './slices';

const TAU = Math.PI * 2;
const UP = V(0, 1, 0);

/** The line a pipe takes through its corners, the same as the forge draws it. */
export const pipeCurve = (pts: Spot3[]) =>
  new THREE.CatmullRomCurve3(
    pts.map((p) => V(...p)),
    false,
    'centripetal',
  );

/** A collar round a pipe: two flanges and a ring of bolts. */
function collar(f: Forge, at: THREE.Vector3, way: THREE.Vector3, r: number) {
  f.at(at.x, at.y, at.z, new THREE.Quaternion().setFromUnitVectors(UP, way), () => {
    f.turned(
      [
        [r, -0.16 * r],
        [r * 1.22, -0.16 * r],
        [r * 1.22, -0.16 * r],
        [r * 1.22, 0.16 * r],
        [r * 1.22, 0.16 * r],
        [r, 0.16 * r],
      ],
      [0, 0, 0],
      'iron',
      { seg: 20, plate: 2 },
    );
    f.round(12, () => f.box([0.14 * r, 0.44 * r, 0.14 * r], [r * 1.11, -0.22 * r, 0], 'burnt'));
  });
}

/** A pipe with its collars, patches of old paint, straps, and rust under the joints. */
function pipeline(
  f: CampForge,
  pts: Spot3[],
  r: number,
  paint: string,
  every: number,
  seed: number,
) {
  const curve = pipeCurve(pts);
  const long = curve.getLength();
  const c = chance(seed);
  f.dyed(paint, () => f.pipe(pts, r, 'copper', 18));
  const n = Math.max(1, Math.round(long / every));
  for (let i = 1; i < n; i++) {
    const u = i / n;
    collar(f, curve.getPointAt(u), curve.getTangentAt(u), r);
  }
  // Plates riveted over old leaks, and pieces painted again in another colour.
  for (let i = 0; i < n * 1.4; i++) {
    const u = 0.04 + 0.92 * c();
    const [p, t] = [curve.getPointAt(u), curve.getTangentAt(u)];
    f.at(p.x, p.y, p.z, new THREE.Quaternion().setFromUnitVectors(UP, t), () =>
      f.dyed(['#b08a44', '#4e2c20', '#8c7a5c', '#5a3524'][Math.floor(c() * 4)], () =>
        f.turned(
          [
            [r * 1.02, 0],
            [r * 1.02, r * (0.5 + 1.2 * c())],
          ],
          [0, 0, 0],
          'copper',
          { seg: 16, plate: 1.6, from: c() * TAU, arc: 1 + 2.4 * c() },
        ),
      ),
    );
  }
  return curve;
}

/** The torn end of a broken pipe, gas burning out of it. */
function torn(f: CampForge, at: THREE.Vector3, out: THREE.Vector3, r: number, seed: number) {
  const c = chance(seed);
  f.at(at.x, at.y, at.z, new THREE.Quaternion().setFromUnitVectors(UP, out), () => {
    f.round(11, () => {
      const l = r * (0.5 + 1.1 * c());
      f.box([0.12 * r, l, 0.5 * r], [r * 0.97, -0.2, 0], 'burnt', { taper: 0.5 });
    });
    f.turned(
      [
        [r * 0.9, -r * 2],
        [r * 0.9, 0.1],
      ],
      [0, 0, 0],
      'iron',
      { seg: 18 },
    );
  });
  const p = at.clone().addScaledVector(out, r * 0.7);
  f.burn(p.x, p.y - r * 0.5, p.z, r * 1.15, r * 5.2, seed);
}

/** Where a crossing goes into the rock: a square plate and struts down to the cliff. */
function anchor(f: Forge, at: THREE.Vector3, way: THREE.Vector3, r: number) {
  const flat = way.clone().setY(0).normalize();
  const side = V(flat.z, 0, -flat.x);
  f.at(at.x, at.y, at.z, Math.atan2(flat.x, flat.z), () => {
    f.box([r * 4, r * 4, 1.6], [0, -r * 2, 0], 'iron', { plate: 3 });
    for (const x of [-1, 1])
      for (const y of [-1, 1]) f.box([1, 1, 2.6], [x * r * 1.7, y * r * 1.7 - 0.5, 0], 'burnt');
  });
  // `way` goes out of the rock.
  for (const k of [-1, 1]) {
    const from = at
      .clone()
      .addScaledVector(flat, r * 3.4)
      .addScaledVector(side, k * r * 0.9);
    const to = at
      .clone()
      .addScaledVector(flat, -2)
      .addScaledVector(side, k * r * 1.5);
    from.y -= r;
    to.y -= r * 5;
    f.bar(from, to, r * 0.32, 'burnt');
  }
}

/** Four crossed legs under a pipe that comes up out of the sand. */
function tower(f: Forge, foot: THREE.Vector3, high: number, r: number) {
  f.at(foot.x, foot.y, foot.z, 0, () => {
    const w = r * 1.9;
    const at = (i: number, y: number) => {
      const a = (i / 4) * TAU + Math.PI / 4;
      const k = w * (1.35 - (0.35 * y) / high);
      return V(Math.cos(a) * k, y, Math.sin(a) * k);
    };
    const floors = Math.max(2, Math.round(high / 9));
    for (let i = 0; i < 4; i++) {
      f.bar(at(i, -5), at(i, high), 0.5, 'iron');
      for (let j = 0; j < floors; j++) {
        const [y0, y1] = [(j * high) / floors, ((j + 1) * high) / floors];
        f.bar(at(i, y0), at(i + 1, y1), 0.26, 'burnt');
        f.bar(at(i + 1, y0), at(i, y1), 0.26, 'burnt');
        f.bar(at(i, y1), at(i + 1, y1), 0.3, 'iron');
      }
    }
  });
}

function crossing(f: CampForge, c: Crossing, k: number) {
  const lines = crossingLines(c);
  lines.forEach((pts, i) => {
    const curve = pipeline(f, pts, c.r, c.paint, 13, k * 9 + i);
    // A thin one keeps it company, tied on top, and a cable sags under it.
    const n = 14;
    const over = Array.from({ length: n + 1 }, (_, j) =>
      curve.getPointAt(0.04 + (0.92 * j) / n).add(V(0, c.r * 1.32, 0)),
    );
    f.pipe(
      over.map((p) => p.toArray()),
      c.r * 0.22,
      k % 2 ? 'sand' : 'burnt',
      7,
    );
    const [a, b] = [curve.getPointAt(0.3), curve.getPointAt(0.8)];
    f.cable([a.x, a.y - c.r, a.z], [b.x, b.y - c.r, b.z], 4, 0.16);
    // Both ends of the way over: in the rock, or up on legs.
    const ends: [0 | 1, boolean][] = c.broken
      ? [[i as 0 | 1, i === 0]]
      : [
          [0, true],
          [1, false],
        ];
    for (const [side, first] of ends) {
      const p = first ? pts : [...pts].reverse();
      if (c.ends[side] === 'rock') {
        const [q, r] = [V(...p[0]), V(...p[1])];
        anchor(f, q.clone().lerp(r, 0.55), r.clone().sub(q).normalize(), c.r);
      } else tower(f, V(...p[0]).add(V(0, 6, 0)), p[1][1] - p[0][1] - 6, c.r);
    }
    if (c.broken) {
      const u = i === 0 ? 1 : 0;
      torn(
        f,
        curve.getPointAt(u),
        curve.getTangentAt(u).multiplyScalar(i ? -1 : 1),
        c.r,
        k * 3 + i,
      );
    }
  });
  if (c.broken) return;
  // A lamp and a valve wheel at the knee, where somebody has to climb to.
  const curve = pipeCurve(lines[0]);
  const p = curve.getPointAt(c.knee);
  f.at(p.x, p.y, p.z, 0, () => {
    f.bar(V(0, c.r, 0), V(0, c.r + 3, 0), 0.4, 'iron');
    f.hoop(1.8, 0.2, c.r + 3, 'copper', 0, TAU, 20);
    f.round(4, () => f.bar(V(0, c.r + 3, 0), V(1.8, c.r + 3, 0), 0.16, 'copper'));
    f.shaft([0.6, 0.45, 1], [0, -c.r - 2, 0], 'neon', { seg: 9 });
    f.lamp(0, -c.r - 2, 0, 24, 1.4, 9, 1.7);
  });
}

const PAINTS = ['#a5823f', '#7a4029', '#8c7a5c', '#6a3a28', '#b08a44'];

function groundLine(f: CampForge, l: Line, k: number) {
  const pts = linePoints(l);
  pipeline(f, pts, l.r, PAINTS[k % PAINTS.length], 9, 40 + k);
  // Its stands, and a thinner pipe beside it, off toward the wall.
  pts.forEach(([x, y, z], i) => {
    const next = pts[Math.min(pts.length - 1, i + 1)];
    if (i % 2 || i < 2 || i > pts.length - 3) return;
    f.at(x, y, z, Math.atan2(next[0] - x, next[2] - z), () => {
      f.box([l.r * 2.9, 0.6, 1.2], [0, -l.r - 0.5, 0], 'iron');
      for (const s of [-1, 1])
        f.bar(V(s * l.r * 1.1, -l.r, 0), V(s * l.r * 1.5, -l.r - 7, 0), 0.5, 'iron');
      f.bar(V(-l.r * 1.4, -l.r - 4, 0), V(l.r * 1.3, -l.r - 0.6, 0), 0.24, 'burnt');
    });
  });
  // One leaking joint, burning low.
  const p = pts[Math.floor(pts.length * 0.45)];
  f.burn(p[0], p[1] + l.r * 0.8, p[2], 1.1, 5.4, k);
}

/** The mouths, and the thin pipe that feeds each run. */
function mouths(f: CampForge) {
  for (const m of CANYON_MOUTHS) f.at(m.x, m.y, m.z, m.yaw, () => fireMouth(f));
  CANYON_MOUTHS.forEach((m, i) => {
    const next = CANYON_MOUTHS[i + 2];
    if (!next || next.s - m.s > 60 || next.s < m.s) return;
    f.pipe(
      [
        [m.x, m.y + 0.9, m.z],
        [(m.x + next.x) / 2, (m.y + next.y) / 2 + 0.5, (m.z + next.z) / 2],
        [next.x, next.y + 0.9, next.z],
      ],
      0.55,
      'burnt',
      7,
    );
  });
}

export interface PipesView {
  group: THREE.Group;
  /** Moves the fire on; answers with what you hear of it. */
  update(rally: Rally | null, t: number): FireSound | null;
}

export function pipesView(phone = false): PipesView {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const lot = (name: string, build: (f: CampForge) => void) =>
    later(() => {
      const f = new CampForge(RUST);
      build(f);
      spills.push(...settleCamp(group, f, name));
    });
  CROSSINGS.forEach((c, k) => {
    lot('crossing', (f) => crossing(f, c, k));
  });
  LINES.forEach((l, k) => {
    lot('pipeline', (f) => groundLine(f, l, k));
  });
  lot('mouths', mouths);
  later(() => group.add(halos(spills, AIR.uAirT)));
  const time = { value: 0 };
  const jets = blasts(time, phone, CANYON_MOUTHS);
  group.add(jets.mesh);
  let fires = newFires(CANYON_FIRES);
  let racing = false;
  return {
    group,
    update(rally, t) {
      time.value = t;
      const on = !!rally && rally.phase !== 'grid';
      if (on !== racing) {
        racing = on;
        fires = newFires(CANYON_FIRES);
      }
      const heard = rally && on ? lightFires(fires, rally.racers, t, CANYON_FIRES) : [];
      fires.mouths.forEach((b, i) => {
        jets.set(i, b.at, b.strong);
      });
      return heard[0] ?? null;
    },
  };
}
