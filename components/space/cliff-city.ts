/**
 * The cliff city, rebuilt in the copper stations' own metal, rock and ore (docs/specs/
 * drive-space.md, "Round 23: the copper cliff city"). Two walls of layered rock with a canyon
 * between them that glows with ore, a smelter hung across it, flat domes out on brackets, homes
 * with round windows cut into the face, domes and a tower on top. Plan: lib/art/mars-towns.ts.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  CLIFF_BRIDGES,
  CLIFF_GAP,
  CLIFF_HOMES,
  CLIFF_SAUCERS,
  CLIFF_TOPS,
  CLIFF_WALLS,
  type CliffHome,
  MARS_CLIFF,
  saucerOut,
} from '@/lib/art/mars-towns';
import { cliffSlab } from './cliff';
import { copperSkin, Forge, halos, rockSkin, type Shade } from './copper';
import {
  antennaMast,
  bandDome,
  domeCluster,
  domeTower,
  eyeDome,
  porthole,
  portholeDome,
  stackDome,
  whips,
} from './flat-domes';
import { AIR, inAir } from './mars-air';
import { finTower, silos, splitDome, tierDome } from './outposts';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ALONG = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
const FLIP = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI);

/** A home in the rock: a long round copper pod half sunk in it, with a row of warm windows. */
function home(f: Forge, h: CliffHome) {
  const r = h.h * 0.62;
  const half = h.w / 2;
  f.at(MARS_CLIFF.x - 7, h.y, h.z, 0, () => {
    // Turned on a lathe lying along the face, its ends rounded off.
    f.at(0, 0, 0, ALONG, () => {
      const cap = Forge.curve(r, 0.7, 0, HALF, 5);
      f.turned(
        [
          ...cap.map(([x, y]): [number, number] => [x, -half - y]).reverse(),
          ...cap.map(([x, y]): [number, number] => [x, half + y]),
        ],
        [0, 0, 0],
        'copper',
        { seg: 20, plate: 7 },
      );
      for (const y of [-half, half]) f.hoop(r * 1.03, 1.1, y, 'sand', 0, TAU, 20);
    });
    // A visor over the windows, and a thin line of light under them.
    f.box([7, 1.6, h.w * 0.96], [r * 0.82, r * 0.6, 0], 'sand', { plate: 7 });
    f.box([0.9, 0.9, h.w * 0.9], [r * 0.9, -r * 0.52, 0], 'neon');
    const n = Math.max(2, Math.round(h.w / 15));
    for (let i = 0; i < n; i++)
      f.at(r * 0.97, 0.6, (i - (n - 1) / 2) * (h.w / n), 0, () => porthole(f, 4));
    f.lamp(r + 14, -4, 0, 62, 1.5, 0);
  });
}

/** Every third home: a small flat dome on a round shelf out of the face. */
function ledgeDome(f: Forge, h: CliffHome) {
  const r = 14 + h.w * 0.12;
  f.at(MARS_CLIFF.x + r * 0.35, h.y - 6, h.z, 0, () => {
    f.turned(
      [
        [0.4, -r * 0.8],
        [r * 0.7, -r * 0.34],
        [r * 1.16, -2],
        [r * 1.16, -2],
        [r * 1.16, 0],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 28, plate: 6 },
    );
    portholeDome(f, r, 10);
    f.lamp(r * 1.3, 2, 0, 58, 1.3, 0);
  });
}

/** One of the four domes out of the face, on a bowl held by braced arms. */
function outDome(f: Forge, i: number) {
  const s = CLIFF_SAUCERS[i];
  const out = saucerOut(s);
  const { r } = s;
  f.at(MARS_CLIFF.x + out, s.y - r * 0.2, s.z, 0, () => {
    [eyeDome, stackDome, portholeDome, bandDome][i](f, r * 0.88);
    // The deck it stands on, and the bowl under it.
    f.shaft([r, r, r * 0.05], [0, -r * 0.05, 0], 'sand', { seg: 48 });
    f.hoop(r * 1.005, r * 0.012, -r * 0.075, 'neon', 0, TAU, 64);
    f.at(0, -r * 0.1, 0, FLIP, () => {
      f.turned(Forge.curve(r * 0.97, 0.4, 0, HALF, 9), [0, 0, 0], 'burnt', {
        seg: 48,
        plate: r * 0.2,
      });
      f.round(12, () => f.rib(r * 0.975, r * 0.012, 0.4, 0, 0, 'copper'));
      f.at(0, r * 0.37, 0, 0, () => antennaMast(f, r * 0.5, r * 0.12));
    });
    f.round(8, () => f.lamp(r * 1.12, -r * 0.08, 0, r * 0.7, 0.7, 0));
    // Arms back into the rock: two trusses level, two bars from below.
    for (const z of [-0.45, 0.45]) {
      f.truss(V(-r * 0.7, -r * 0.16, r * z), V(-out - 30, -r * 0.16, r * z), r * 0.17, 1.5, 'sand');
      f.bar(V(-r * 0.5, -r * 0.34, r * z * 0.6), V(-out - 20, -r * 1.25, r * z), 5, 'copper', 8);
    }
    f.at(r * 0.5, 0, r * 0.72, 0, () => whips(f, r * 0.5));
  });
}

/** The canyon: the smelter ball hung between the walls, bridges over and under it, hoppers. */
function canyon(f: Forge) {
  const g = CLIFF_GAP;
  const { r, y, in: deep } = g.ball;
  f.at(MARS_CLIFF.x - deep, y, g.z, 0, () => {
    for (const q of [new THREE.Quaternion(), FLIP])
      f.at(0, 0, 0, q, () => {
        f.turned(Forge.curve(r, 1, 0.08, HALF, 12), [0, 0, 0], 'copper', { seg: 44, plate: 8 });
        f.round(10, () => f.rib(r * 1.01, 0.8, 1, 0, 0, 'sand'));
        f.shaft([r * 0.3, r * 0.22, r * 0.2], [0, r * 0.96, 0], 'iron');
      });
    f.shaft([r * 0.97, r * 0.97, r * 0.16], [0, -r * 0.08, 0], 'window', { seg: 44 });
    f.hoop(r * 1.05, 1.6, r * 0.11, 'sand', 0, TAU, 44);
    f.hoop(r * 1.05, 1.6, -r * 0.11, 'sand', 0, TAU, 44);
    for (const s of [-1, 1]) {
      f.truss(V(0, 0, s * r), V(0, 0, s * (g.half + 24)), 15, 1.6, 'sand');
      f.lamp(0, 0, s * r * 1.5, 120, 3, 0);
      f.lamp(r * 1.5, 0, s * r * 0.4, 90, 1.6, r * 1.6);
    }
  });
  for (const b of CLIFF_BRIDGES) {
    const x = MARS_CLIFF.x - b.in;
    f.truss(V(x, b.y, g.z - g.half - 26), V(x, b.y, g.z + g.half + 26), 17, 1.6, 'sand');
    f.box([13, 1.6, g.half * 2 + 40], [x, b.y + 8, g.z], 'burnt');
    for (const s of [-1, 1]) {
      f.box([0.9, 0.9, g.half * 2 + 30], [x + s * 6.6, b.y + 12, g.z], 'neon');
      f.box([30, 26, 20], [x, b.y - 16, g.z + s * (g.half + 6)], 'copper', { taper: 0.86 });
      f.lamp(x, b.y + 6, g.z + s * g.half * 0.5, 80, 1.4, 0);
    }
  }
}

/** What stands on top, seen against the sky. */
function tops(f: Forge) {
  const y = MARS_CLIFF.high * 0.93 - 4;
  for (const t of CLIFF_TOPS)
    f.at(MARS_CLIFF.x - t.in, y, t.z, 0, () => {
      if (t.kind === 'split') {
        f.gilded(() => splitDome(f, t.r));
        f.at(-10, 0, -t.r * 1.5, 0, () => silos(f, 11));
      } else if (t.kind === 'tower') {
        finTower(f, t.r, t.r * 5);
        f.at(30, 0, 62, 0, () => bandDome(f, 27));
      } else if (t.kind === 'cluster') domeCluster(f, t.r);
      else if (t.kind === 'tier') tierDome(f, t.r);
      else antennaMast(f, t.r * 4, t.r);
    });
  // A tower among the flat domes, with cables down to the nearest of them.
  f.at(MARS_CLIFF.x - 120, y, -1590, 0, () => domeTower(f, 40, 132));
  f.cable([MARS_CLIFF.x - 120, y + 120, -1590], [MARS_CLIFF.x - 135, y + 34, -1420], 12, 0.6);
}

/** The whole cliff city, standing on y = 0. */
export function cliffCity(): THREE.Group {
  const f = new Forge();
  CLIFF_HOMES.forEach((h, i) => {
    if (i % 3 === 1) ledgeDome(f, h);
    else home(f, h);
  });
  for (let i = 0; i < CLIFF_SAUCERS.length; i++) outDome(f, i);
  canyon(f);
  tops(f);
  const sun = V(...MARS_LIGHT);
  const c = MARS_CLIFF;
  const shades: Shade[] = CLIFF_SAUCERS.map((s) => [c.x + saucerOut(s), s.y, s.z, s.r * 0.9]);
  const group = new THREE.Group();
  group.userData.cliffCity = true;
  const works = f.finish(sun, shades, f.spills, inAir(copperSkin(), { key: 'cliff' }));
  // The lights and the glass fade into the dust as the metal does.
  works.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: `cliff-${m.type}` });
  });
  group.add(works);
  const rock = inAir(rockSkin(0x8f5636), { key: 'cliff' });
  // Every face is flat, as split stone is.
  rock.flatShading = true;
  CLIFF_WALLS.forEach(([z0, z1], i) => {
    const slab = { x0: c.x - c.deep, x1: c.x, z0, z1, high: c.high, seed: 311 + i * 40 };
    const ore = i === 0 ? ('z1' as const) : ('z0' as const);
    const m = new THREE.Mesh(
      cliffSlab({ ...slab, ore }, sun, shades, f.spills, i === 0 ? 70 : 26),
      rock,
    );
    m.userData.rock = true;
    group.add(m);
  });
  group.add(halos(f.spills, AIR.uAirT));
  return group;
}
