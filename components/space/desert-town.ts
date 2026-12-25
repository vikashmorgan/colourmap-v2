/**
 * The desert town by the oasis, drawn from the plan in lib/art/desert-town.ts
 * (docs/specs/drive-space.md, "Mars: the desert town"): clay houses with flat roofs, small deep
 * windows and beam ends, domes, wind towers, granaries, an old wall with a gate, and a citadel
 * with the one golden dome. Built with the stations' own Forge, in clay instead of copper.
 *
 * The far town on the horizon (`farTown`) is the same kind of place, too far to reach.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  CITADEL,
  CLAY_HOUSES,
  type ClayHouse,
  DESERT_TOWN,
  TOWN_PALMS,
  TOWN_STREET,
  TOWN_TOWER,
  TOWN_WALL,
  TOWN_WAY,
  WALL_POSTS,
} from '@/lib/art/desert-town';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { CLAY, claySkin, Forge, halos, nearAndFar, type Shade, type Tone } from './copper';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { skin } from './mars-skin';
import { palmGrove } from './oasis';
import { later } from './slices';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A window in a wall that looks along +x: a deep dark arch, some of them lit by a lamp inside. */
function arch(f: Forge, w: number, h: number, lit: boolean) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w * 0.6);
  // A soft pointed arch.
  s.quadraticCurveTo(w / 2, h - w * 0.1, 0, h);
  s.quadraticCurveTo(-w / 2, h - w * 0.1, -w / 2, h - w * 0.6);
  const g = new THREE.ShapeGeometry(s, 4);
  g.rotateY(HALF);
  f.add(g, lit ? 'window' : 'iron');
}

/** A low wall round a flat roof, a little worn at the corners. */
function parapet(f: Forge, hx: number, hz: number, y: number) {
  const [t, h] = [1.5, 3.2];
  for (const s of [-1, 1]) {
    f.box([t, h, hz * 2], [s * (hx - t / 2), y - 0.2, 0], 'sand', { plate: 9 });
    f.box([hx * 2, h, t], [0, y - 0.2, s * (hz - t / 2)], 'sand', { plate: 9 });
    for (const k of [-1, 1])
      f.box([3.4, h + 2.6, 3.4], [s * (hx - 1.5), y - 0.2, k * (hz - 1.5)], 'sand', { taper: 0.6 });
  }
}

/** One thick clay block, leaning in as it climbs, with beam ends in rows and windows in its sides. */
function block(f: Forge, hx: number, hz: number, h: number, y: number, r: () => number) {
  const lean = 0.9;
  f.box([hx * 2, h, hz * 2], [0, y, 0], r() < 0.5 ? 'sand' : 'copper', { taper: lean, plate: 9 });
  const [tx, tz] = [hx * lean, hz * lean];
  parapet(f, tx, tz, y + h);
  if (f.coarse) return;
  for (let side = 0; side < 4; side++) {
    const [out, half] = side % 2 ? [hz, hx] : [hx, hz];
    // Where the leaning wall stands at a height.
    const face = (v: number) => out * (1 - (1 - lean) * (v / h)) + 0.12;
    f.at(0, y, 0, side * HALF, () => {
      const n = Math.max(2, Math.round(half / 5));
      if (h > 13)
        for (let i = 0; i <= n; i++)
          f.bar(
            V(face(h - 3) - 1, h - 3.2, -half * 0.72 + (i * half * 1.44) / n),
            V(face(h - 3) + 2.1, h - 3.2, -half * 0.72 + (i * half * 1.44) / n),
            0.5,
            'iron',
          );
      for (let v = 4.5; v < h - 9; v += 10.5)
        for (const k of [-0.5, 0, 0.5]) {
          if (r() < 0.36) continue;
          const lit = r() < 0.42;
          f.at(face(v + 2), v, k * half * 1.15, 0, () => arch(f, 2.2, 4.4, lit));
          if (lit && r() < 0.5) f.lamp(face(v) + 2.4, v + 2.4, k * half * 1.15, 13, 0.7, 5);
        }
    });
  }
}

/** A smooth clay dome on a low drum. */
function clayDome(f: Forge, r: number, y: number, squash = 0.92) {
  f.shaft([r * 1.05, r * 1.02, r * 0.24], [0, y, 0], 'copper', { seg: 28, plate: 9 });
  f.turned(Forge.curve(r, squash, 0, HALF, 12), [0, y + r * 0.22, 0], 'sand', {
    seg: 32,
    plate: 12,
  });
  f.shaft([0.5, 0.2, r * 0.42], [0, y + r * (0.2 + squash), 0], 'iron', { seg: 5 });
}

/** A wind tower: a slim shaft with tall open slots at its head, to catch the breeze. */
function windTower(f: Forge, half: number, h: number) {
  f.box([half * 2.1, h * 0.72, half * 2.1], [0, 0, 0], 'copper', { taper: 0.84, plate: 9 });
  const w = half * 0.9;
  f.box([w * 2.16, 1.8, w * 2.16], [0, h * 0.72, 0], 'sand');
  f.box([w * 1.5, h * 0.23, w * 1.5], [0, h * 0.73, 0], 'iron');
  for (let side = 0; side < 4; side++)
    f.at(0, 0, 0, side * HALF, () => {
      for (const k of [-1, -0.34, 0.34, 1])
        f.box([1.5, h * 0.23, 1.5], [w * 0.93, h * 0.73, k * w * 0.9], 'sand');
    });
  f.box([w * 2.2, 2.6, w * 2.2], [0, h * 0.955, 0], 'sand', { taper: 0.9 });
  f.lamp(0, h * 0.83, 0, half * 2.6, 0.8, half);
}

/** A round granary: fat at the foot, drawn in to a blunt top, a spiral of beam ends up it. */
function granary(f: Forge, r: number, h: number) {
  const at = (u: number) => r * (1.06 - 0.5 * u ** 1.7);
  const pts = Array.from({ length: 11 }, (_, i): [number, number] => [at(i / 10), (h * i) / 10]);
  f.turned([...pts, [r * 0.3, h * 1.035], [0.01, h * 1.05]], [0, 0, 0], 'copper', {
    seg: 24,
    plate: 9,
  });
  for (let i = 0; i < 26; i++) {
    const u = 0.14 + (0.78 * i) / 26;
    f.at(0, h * u, 0, i * 0.62, () =>
      f.bar(V(at(u) - 1, 0, 0), V(at(u) + 1.9, 0, 0), 0.45, 'iron'),
    );
  }
  f.at(at(0) - 0.7, 0.5, 0, 0, () => arch(f, 3.4, 6.4, true));
}

function house(f: Forge, b: ClayHouse) {
  const r = chance(b.seed * 7919 + 13);
  f.at(b.x, 0, b.z, b.turn, () => {
    if (b.kind === 'wind') return windTower(f, b.hx, b.h);
    if (b.kind === 'granary') return granary(f, b.hx, b.h);
    if (b.kind === 'dome') {
      const low = b.h - b.hx * 0.95;
      const foot = Math.max(b.h * 0.42, low);
      block(f, b.hx, b.hz, foot, 0, r);
      clayDome(f, Math.min(b.hx * 0.78, b.h - foot), foot);
    } else if (b.kind === 'steps') {
      block(f, b.hx, b.hz, b.h * 0.52, 0, r);
      f.at(-b.hx * 0.24, 0, (r() - 0.5) * b.hz * 0.5, 0, () =>
        block(f, b.hx * 0.62, b.hz * 0.58, b.h * 0.46, b.h * 0.52, r),
      );
    } else block(f, b.hx, b.hz, b.h - 3, 0, r);
    // The door, and a cloth held out over it on some.
    f.at(b.hx + 0.2, 0, b.hz * 0.3, 0, () => {
      arch(f, 4.4, 7.6, r() < 0.6);
      if (r() < 0.45) awning(f, 8, 7, 9);
    });
  });
}

/** A cloth on two poles, sloping out along +x. */
function awning(f: Forge, w: number, out: number, y: number, cloth: Tone = 'burnt') {
  const slope = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.24);
  f.at(0, y, 0, slope, () => f.box([out, 0.3, w], [out / 2, 0, 0], cloth));
  for (const s of [-1, 1])
    f.bar(V(out * 0.94, 0, s * w * 0.45), V(out * 0.94, y - out * 0.2, s * w * 0.45), 0.35, 'iron');
}

/** The citadel: three thick steps, corner towers, a tall door on the street, and the golden dome. */
function citadel(f: Forge) {
  const { r: R, h, tower, dome } = CITADEL;
  const r = chance(88);
  f.at(0, 0, 0, -TOWN_WAY, () => {
    const w = R * 0.86;
    block(f, w, w, h * 0.5, 0, r);
    block(f, w * 0.8, w * 0.8, h * 0.32, h * 0.5, r);
    f.shaft([dome * 1.08, dome * 1.04, h * 0.2], [0, h * 0.82, 0], 'sand', { seg: 40, plate: 9 });
    f.round(14, () => f.at(dome * 1.07, h * 0.87, 0, 0, () => arch(f, 4.4, 8, true)));
    f.gilded(() => {
      f.hoop(dome * 1.03, 1.3, h + 1, 'sand');
      f.turned(Forge.curve(dome, 0.98, 0, HALF * 0.97, 18), [0, h + 1, 0], 'copper', {
        seg: 48,
        plate: dome * 0.24,
      });
      f.round(16, () => f.rib(dome * 1.003, 0.55, 0.98, h + 1, 0, 'sand', HALF * 0.9));
      f.shaft([1, 0.3, 17], [0, h + dome * 0.97, 0], 'sand', { seg: 6 });
    });
    for (let i = 0; i < 4; i++)
      f.at(0, 0, 0, Math.PI / 4 + i * HALF, () =>
        f.at(R * 1.2, 0, 0, 0, () => windTower(f, 11.5, tower)),
      );
    // The great door, set in a tall frame of its own.
    f.box([9, h * 0.46, 34], [w + 1, 0, 0], 'sand', { taper: 0.94, plate: 9 });
    f.at(w + 5.8, 0, 0, 0, () => arch(f, 15, 29, false));
    for (const s of [-1, 1]) f.lamp(w + 9, 15, s * 11, 34, 1.3, 14);
    f.round(8, () => f.lamp(R * 1.05, h * 0.62, 0, 46, 0.7, 0), TAU / 16);
  });
}

/** The slim tower by the gate: tapering, banded, with a gallery and a small clay dome. */
function slimTower(f: Forge) {
  const { x, z, r, h } = TOWN_TOWER;
  f.at(x, 0, z, 0, () => {
    f.box([r * 2.1, 26, r * 2.1], [0, 0, 0], 'copper', { taper: 0.92, plate: 9 });
    f.shaft([r * 0.82, r * 0.56, h * 0.78 - 24], [0, 24, 0], 'sand', { seg: 24, plate: 9 });
    for (const u of [0.32, 0.48, 0.64])
      f.hoop(r * (0.86 - 0.3 * u), 0.8, h * u, 'burnt', 0, TAU, 24);
    f.shaft([r * 0.6, r * 0.96, 5], [0, h * 0.75, 0], 'copper', { seg: 24 });
    f.shaft([r * 0.98, r * 0.98, 2.6], [0, h * 0.78, 0], 'sand', { seg: 24 });
    f.shaft([r * 0.42, r * 0.42, h * 0.1], [0, h * 0.79, 0], 'window', { seg: 14 });
    f.round(8, () => f.box([1.3, h * 0.11, 1.5], [r * 0.52, h * 0.785, 0], 'sand'));
    clayDome(f, r * 0.62, h * 0.885, 1.1);
    f.lamp(0, h * 0.84, 0, 44, 1.2, 30);
  });
}

/** The old wall, its round towers, and the arch of the gate over the street. */
function wall(f: Forge) {
  const { high, thick } = TOWN_WALL;
  for (const [i, p] of WALL_POSTS.entries())
    f.at(p.x, 0, p.z, -p.a, () => {
      if (p.tower) {
        f.shaft([12, 9.4, high * 1.6], [0, 0, 0], 'copper', { seg: 18, plate: 9 });
        f.shaft([10.4, 10.4, 3], [0, high * 1.6, 0], 'sand', { seg: 18 });
        return;
      }
      // Worn: no two lengths stand quite as high.
      const h = high * (0.86 + 0.14 * Math.sin(i * 0.9) * Math.sin(i * 0.37));
      f.box([thick, h, TOWN_WALL.step + 2.6], [0, 0, 0], 'copper', { plate: 9 });
      f.box([thick * 0.5, 2.6, 5], [thick * 0.2, h - 0.2, 0], 'sand', { taper: 0.7 });
    });
  f.at(0, 0, 0, -TOWN_WAY, () => {
    const d = DESERT_TOWN.r;
    for (const s of [-1, 1])
      f.box([14, 46, 13], [d, 0, s * (TOWN_STREET + 5)], 'sand', { taper: 0.92, plate: 9 });
    // The head of the gate, with a soft pointed arch cut through it.
    const w = TOWN_STREET + 1;
    const head = new THREE.Shape();
    head.moveTo(-w, 47);
    head.lineTo(w, 47);
    head.lineTo(w, 17);
    head.quadraticCurveTo(w - 1, 33, 0, 41);
    head.quadraticCurveTo(-w + 1, 33, -w, 17);
    const cut = new THREE.ExtrudeGeometry(head, {
      depth: 11,
      bevelEnabled: false,
      curveSegments: 10,
    });
    f.add(cut.rotateY(HALF).translate(d - 5.5, 0, 0), 'sand');
    for (const k of [-2, -1, 0, 1, 2])
      f.box([12, 4, 4.4], [d, 46.5, k * 8], 'sand', { taper: 0.7 });
    f.lamp(d + 9, 30, 0, 44, 1.1, 14);
    // The market: cloths down both sides of the street, lanterns between them.
    for (let x = 118; x < d - 26; x += 23)
      for (const s of [-1, 1]) {
        f.at(x + s * 5, 0, s * (TOWN_STREET + 4), s * HALF, () => {
          awning(f, 15, 9, 8.8, (['burnt', 'sand', 'copper'] as const)[Math.floor(x / 23) % 3]);
          for (const k of [-1, 1]) f.bar(V(0, 0, k * 6.8), V(0, 9, k * 6.8), 0.4, 'iron');
          f.box([3.4, 2.6, 11], [3, 0, 0], 'burnt', { taper: 0.92 });
        });
        f.lamp(x + 12, 7, s * (TOWN_STREET - 5), 24, 0.9, 6);
      }
  });
}

function clayTown(f: Forge) {
  for (const b of CLAY_HOUSES) house(f, b);
  citadel(f);
  slimTower(f);
  wall(f);
}

function townPalms(fine: boolean): THREE.Group {
  const spots = TOWN_PALMS.map((p) => ({ ...p, y: -0.4 }));
  return palmGrove(spots, fine);
}

/** The whole town, in its place on Mars, on a floor at `floor`. */
export function desertTown(floor: number): THREE.Group {
  const shades: Shade[] = [
    [0, CITADEL.h * 0.5, 0, CITADEL.r * 0.8],
    ...CLAY_HOUSES.filter((b) => b.h > 30).map((b): Shade => [b.x, b.h * 0.4, b.z, b.hx * 0.9]),
  ];
  const { works, spills } = nearAndFar(
    clayTown,
    V(...MARS_LIGHT),
    shades,
    inAir(claySkin(), { key: 'town' }),
    V(0, 40, 0),
    DESERT_TOWN.r,
    (m) => {
      if (!m.userData.air) inAir(m, { key: `town-${m.type}` });
    },
    CLAY,
  );
  const g = new THREE.Group();
  const growth = new THREE.LOD();
  later(() => growth.addLevel(townPalms(true), 0));
  later(() => growth.addLevel(townPalms(false), DESERT_TOWN.r + 500));
  g.add(works, growth, halos(spills, AIR.uAirT));
  g.position.set(DESERT_TOWN.x, floor, DESERT_TOWN.z);
  g.userData.desertTown = CLAY_HOUSES.length;
  return g;
}

/* ── The far town ─────────────────────────────────────────── */

/** The outlines a far town is made of, one unit wide and one high, standing on y 0. */
function outlines(): THREE.BufferGeometry[] {
  const box = (w: number, h: number, y: number, taper = 0.9) =>
    new THREE.CylinderGeometry((w * taper) / Math.SQRT2, w / Math.SQRT2, h, 4, 1)
      .rotateY(Math.PI / 4)
      .translate(0, y + h / 2, 0);
  const round = (pts: [number, number][], n = 14) =>
    new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      n,
    );
  const dome = (r: number, y: number, tall: number) =>
    round(
      Array.from({ length: 7 }, (_, i): [number, number] => {
        const a = (i / 6) * HALF;
        return [Math.max(0.001, Math.cos(a) * r), y + Math.sin(a) * tall];
      }),
    );
  const one = (parts: THREE.BufferGeometry[]) =>
    mergeGeometries(parts.map((g) => g.toNonIndexed())) as THREE.BufferGeometry;
  return [
    // Two flat-roofed steps; a block with a dome; a wind tower; a slim tower with a gallery.
    one([box(1, 0.6, 0), box(0.62, 0.42, 0.58)]),
    one([box(1, 0.55, 0), dome(0.42, 0.55, 0.45)]),
    one([
      box(0.8, 0.78, 0, 0.8),
      box(0.76, 0.05, 0.77, 1),
      box(0.5, 0.18, 0.8, 1),
      box(0.78, 0.05, 0.95),
    ]),
    one([
      round([
        [0.5, 0],
        [0.3, 0.76],
        [0.56, 0.8],
        [0.56, 0.82],
        [0.24, 0.82],
        [0.24, 0.9],
      ]),
      dome(0.3, 0.9, 0.1),
    ]),
  ];
}

/** An old clay town on the horizon, in the sun's glow, climbing a hill of its own terraces: hundreds
 * of roofs, too far to reach. */
export function farTown(): THREE.Group {
  const r = chance(67);
  const spots: {
    shape: number;
    at: [number, number, number];
    size: [number, number];
    turn: number;
  }[] = [];
  // How high the hill stands along the horizon: one long rise with a crown.
  const hill = (a: number) => 60 * Math.exp(-(a ** 2) / 0.16) + 190 * Math.exp(-(a ** 2) / 0.018);
  const middle = 0.02;
  const place = (a: number, d: number): [number, number] => [Math.cos(a) * d, Math.sin(a) * d];
  // The terraces the town is built on: broad low blocks, stepping up to the crown.
  for (let i = 0; i < 46; i++) {
    const a = (r() + r() - 1) * 0.42;
    const d = 5000 + r() * 700;
    const [x, z] = place(middle + a, d);
    const w = 260 + 220 * r();
    spots.push({
      shape: 0,
      at: [x, -20, z],
      size: [w, 26 + hill(a) * (0.75 + 0.3 * r())],
      turn: -a,
    });
  }
  for (let i = 0; i < 330; i++) {
    const a = (r() + r() + r() - 1.5) * 0.52;
    const front = r();
    const [x, z] = place(middle + a, 4720 + front * 900);
    const k = r();
    const shape = k < 0.6 ? 0 : k < 0.82 ? 1 : k < 0.95 ? 2 : 3;
    const w = shape === 3 ? 30 : shape === 2 ? 40 + 16 * r() : 62 + 60 * r();
    const h = shape === 3 ? 210 + 90 * r() : shape === 2 ? 120 + 50 * r() : 44 + 48 * r();
    // Each stands on the hill, and goes down into it.
    const foot = hill(a) * (0.25 + 0.75 * front) * 0.92;
    spots.push({ shape, at: [x, foot - 16, z], size: [w, h], turn: r() * 0.7 - 0.35 - a });
  }
  const g = new THREE.Group();
  const mat = skin(0x9a6a44, { key: 'far-town', windows: 0.1, size: 3 });
  const o = new THREE.Object3D();
  for (const [shape, geo] of outlines().entries()) {
    const mine = spots.filter((s) => s.shape === shape);
    const m = new THREE.InstancedMesh(geo, mat, mine.length);
    for (const [i, s] of mine.entries()) {
      o.position.set(...s.at);
      o.rotation.set(0, s.turn, 0);
      o.scale.set(s.size[0], s.size[1], s.size[0]);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.frustumCulled = false;
    g.add(m);
  }
  g.position.y = MARS_GROUND;
  g.userData.farTown = spots.length;
  return g;
}
