/**
 * The Golden Track in space (docs/specs/drive-tracks.md, "The golden track in space"): copper
 * stations adrift round the road, over it and under it, and the copper keel the road itself rides
 * on. Asked 2026-12-24: "bubbles, domes around the golden track in architectures … towers …
 * factories … in space so we can see the space below and above".
 *
 * Everything is made with the space game's own forge (components/space/copper.ts), each kind once;
 * the stations are copies of it. Where they float is lib/art/gold-space.ts.
 */

import * as THREE from 'three';
import {
  bakeLight,
  copperSkin,
  Forge,
  halos,
  type RockLook,
  rockBody,
  rockShape,
  rockSkin,
  type Shade,
} from '@/components/space/copper';
import {
  antennaMast,
  bandDome,
  cup,
  domeCluster,
  domeTower,
  eyeDome,
  pipeRun,
  porthole,
  portholeDome,
  stackDome,
  walkway,
  whips,
} from '@/components/space/flat-domes';
import { finTower, landingPad, shellDome, silos, vaultHall } from '@/components/space/outposts';
import { floorReach, KEEL, type SpaceKind, type Station, stationsNear } from '@/lib/art/gold-space';
import { frameAt, heightAt, pointAt, type Track } from '@/lib/art/track';
import { CHUNK } from './track-view';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const X = V(1, 0, 0);
const Z = V(0, 0, 1);
const turnAbout = (axis: THREE.Vector3, a: number) =>
  new THREE.Quaternion().setFromAxisAngle(axis, a);
/** Upside down, for what hangs under a station. */
const DOWN = turnAbout(X, Math.PI);

/**
 * The same shapes for far away: fewer sides, and nothing too small to see from there. A phone draws
 * a dozen stations at once, most of them far off.
 */
export class FarForge extends Forge {
  /** The smallest thing worth drawing from FAR metres (its radius, m). */
  static readonly LEAST = 1.7;

  add(...[geo, paint]: Parameters<Forge['add']>) {
    geo.computeBoundingSphere();
    if ((geo.boundingSphere?.radius ?? 0) < FarForge.LEAST) {
      geo.dispose();
      return;
    }
    super.add(geo, paint);
  }

  turned(...[pts, at, paint, look = {}]: Parameters<Forge['turned']>) {
    const seg = Math.max(8, Math.round((look.seg ?? 36) * 0.4));
    // Every other point up a long curve is enough.
    const few = pts.length > 7 ? pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1) : pts;
    super.turned(few, at, paint, { ...look, seg });
  }

  hoop(...[r, t, y, paint, from, arc, seg = 56]: Parameters<Forge['hoop']>) {
    if (r < 6) return;
    super.hoop(r, t, y, paint, from, arc, Math.max(10, Math.round(seg * 0.4)));
  }

  rib(...[r, t, squash, y, angle, paint, top = HALF]: Parameters<Forge['rib']>) {
    // Only the great ribs read from afar.
    if (r < 40) return;
    const g = new THREE.TorusGeometry(r, t, 3, 8, top);
    g.scale(1, squash, 1);
    g.rotateY(-angle);
    g.translate(0, y, 0);
    this.add(g, paint);
  }

  cable() {}
}

type Make = () => Forge;

/** What one kind is made of: what stands still, a rock, and what turns about its own axis. */
interface Build {
  still: Forge;
  shades: Shade[];
  rock?: { look: RockLook; at: THREE.Vector3 };
  /** Turns about `axis` (its y laid along it) at `speed` rad/s. */
  turning?: { forge: Forge; axis: THREE.Quaternion; speed: number };
}

/* ── The pieces ────────────────────────────────────────────── */

/** A whole ball: a copper bowl below, a belt of round windows, and glass in copper ribs above. */
export function bubble(f: Forge, r: number, glass = true) {
  f.turned(Forge.curve(r, 1, -HALF, -0.16, 12), [0, 0, 0], 'burnt', { seg: 40, plate: r * 0.22 });
  f.round(10, () => f.rib(r * 1.004, r * 0.016, -1, 0, 0, 'copper', HALF * 0.96));
  // The belt.
  f.shaft([r * 1.02, r * 1.02, r * 0.3], [0, -r * 0.16, 0], 'copper', { seg: 40, plate: r * 0.2 });
  for (const y of [-0.17, 0.15]) f.hoop(r * 1.03, r * 0.03, r * y, 'sand', 0, TAU, 44);
  f.hoop(r * 1.035, r * 0.01, r * 0.1, 'neon', 0, TAU, 44);
  f.round(12, () => f.at(r * 1.02, -r * 0.03, 0, 0, () => porthole(f, r * 0.066)));
  // The upper half: amber glass held in ribs, or plates.
  f.turned(Forge.curve(r * 0.97, 1, 0.14, HALF, 12), [0, 0, 0], glass ? 'amber' : 'copper', {
    seg: 40,
    plate: r * 0.22,
  });
  const n = glass ? 12 : 14;
  f.round(n, () => f.rib(r, r * (glass ? 0.018 : 0.012), 1, 0, 0, 'sand', HALF * 0.95));
  for (const a of glass ? [0.5, 0.86, 1.2] : [0.7])
    f.hoop(Math.cos(a) * r, r * 0.013, Math.sin(a) * r, 'copper', 0, TAU, 40);
  f.shaft([r * 0.2, r * 0.13, r * 0.09], [0, r * 0.96, 0], 'iron', { seg: 18 });
  // The keel's tip.
  f.shaft([r * 0.1, r * 0.24, r * 0.16], [0, -r * 1.08, 0], 'iron', { seg: 18 });
  f.lamp(0, -r * 1.1, 0, r * 0.7, 0.7, r * 0.3, 3.1);
  f.round(6, () => f.lamp(r * 1.2, 0, 0, r * 0.8, 0.7, 0));
}

/** A ribbed tube between two places in the air. */
function tube(f: Forge, a: THREE.Vector3, b: THREE.Vector3, r: number) {
  f.bar(a, b, r * 1.43, 'burnt', 12);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  const n = Math.max(2, Math.round(a.distanceTo(b) / (r * 2.6)));
  for (let i = 0; i <= n; i++) {
    const c = a.clone().lerp(b, i / n);
    f.at(c.x, c.y, c.z, q, () => f.hoop(r * 1.06, r * 0.14, 0, 'sand', 0, TAU, 14));
  }
}

/** A cooling tower with a warm mouth. */
function chimney(f: Forge, r: number, h: number) {
  f.turned(
    [
      [r, 0],
      [r * 0.72, h * 0.45],
      [r * 0.64, h * 0.72],
      [r * 0.74, h],
      [r * 0.74, h],
      [r * 0.66, h],
      [r * 0.58, h * 0.8],
    ],
    [0, 0, 0],
    'copper',
    { seg: 32, plate: r * 0.3 },
  );
  f.shaft([r * 0.6, r * 0.6, 0.6], [0, h * 0.86, 0], 'deep', { seg: 24 });
  f.hoop(r * 0.75, r * 0.045, h, 'sand', 0, TAU, 32);
  f.hoop(r * 0.665, r * 0.02, h * 0.62, 'neon', 0, TAU, 32);
  f.hoop(r * 0.98, r * 0.06, h * 0.05, 'iron', 0, TAU, 32);
  f.lamp(0, h * 1.02, 0, r * 1.6, 1.2, r * 2.2);
}

/* ── The seven kinds ───────────────────────────────────────── */

/** A rock cut flat on top and split open below on its ore, a town of domes standing on it. */
function isle(make: Make): Build {
  const f = make();
  domeCluster(f, 24);
  f.at(52, 0, 24, -0.4, () => f.gilded(() => shellDome(f, 13)));
  f.at(-50, 0, 26, 0.8, () => finTower(f, 5.5, 46));
  f.at(-58, 0, 6, 0.2, () => finTower(f, 4, 32));
  f.at(48, 0, -30, 0.5, () => silos(f, 5, 3));
  f.at(-34, 0, -40, 2, () => eyeDome(f, 12));
  walkway(
    f,
    [
      [22, 10],
      [34, 20],
      [42, 22],
    ],
    2,
  );
  // A pad out over the edge, held by a truss.
  f.truss(V(56, -6, 0), V(84, -2, 0), 5, 0.7, 'burnt');
  f.at(86, -5, 0, 0, () => landingPad(f, 11, 4));
  // What hangs from the rock: masts, a lamp, pipes going in.
  f.at(8, -40, 6, DOWN, () => antennaMast(f, 18, 6));
  for (const s of [-1, 1])
    f.pipe(
      [
        [s * 66, 1, 14],
        [s * 78, -8, 12],
        [s * 72, -26, 8],
        [s * 46, -38, 4],
      ],
      1.6,
      'sand',
    );
  const look: RockLook = {
    r: 72,
    seed: 23,
    shape: [1.22, 0.76, 1.06],
    cuts: [
      { n: V(0, 1, 0), h: 22 },
      { n: V(0.62, -0.62, 0.48).normalize(), h: 44, ore: true },
      { n: V(-0.7, -0.5, -0.5).normalize(), h: 50, ore: true },
    ],
  };
  f.lamp(44, -52, 34, 40, 1, 60);
  return {
    still: f,
    rock: { look, at: V(0, -21.4, 0) },
    shades: [
      [0, 6, 0, 24],
      [52, 4, 24, 13],
    ],
  };
}

/** Glass and copper balls of all sizes, joined by tubes. */
function bubbles(make: Make): Build {
  const f = make();
  const balls: [number, number, number, number, 'glass' | 'copper' | 'gold'][] = [
    [0, 0, 0, 34, 'glass'],
    [54, 12, 14, 18, 'copper'],
    [-46, -16, 24, 21, 'glass'],
    [-28, 32, -36, 13, 'gold'],
    [30, -34, -36, 15, 'glass'],
    [62, 38, -8, 9, 'copper'],
    [-68, 10, -4, 9, 'glass'],
  ];
  const at = (i: number) => V(balls[i][0], balls[i][1], balls[i][2]);
  for (const [a, b, r] of [
    [0, 1, 3.4],
    [0, 2, 3.8],
    [0, 3, 2.6],
    [0, 4, 3],
    [1, 5, 1.8],
    [2, 6, 1.8],
  ] as const)
    tube(f, at(a), at(b), r);
  balls.forEach(([x, y, z, r, look], i) => {
    f.at(x, y, z, i * 0.9, () => {
      if (look === 'gold') f.gilded(() => bubble(f, r, false));
      else bubble(f, r, look === 'glass');
    });
  });
  f.at(0, 34, 0, 0.6, () => antennaMast(f, 30, 9));
  f.at(54, 30, 14, 0, () => whips(f, 15));
  f.at(-46, -38, 24, DOWN, () => antennaMast(f, 24, 7));
  f.at(0, -36, 0, DOWN, () => whips(f, 26));
  return { still: f, shades: balls.map(([x, y, z, r]): Shade => [x, y, z, r]) };
}

/** A tower that points down as well as up, a wide lit disc where the two meet. */
function spire(make: Make): Build {
  const f = make();
  domeTower(f, 32, 158);
  f.shaft([30, 43, 9], [0, -9, 0], 'burnt', { seg: 44, plate: 6 });
  f.shaft([43.4, 43.4, 3], [0, -5, 0], 'iron', { seg: 44 });
  f.hoop(43.8, 0.4, -3.4, 'neon', 0, TAU, 60);
  f.hoop(43.6, 1, 0, 'sand', 0, TAU, 60);
  f.round(14, () => f.at(41, -6.4, 0, 0, () => porthole(f, 1.7)), 0.1);
  f.at(0, -9, 0, DOWN, () => {
    f.turned(Forge.curve(28, 0.5, 0, HALF, 9), [0, 0, 0], 'copper', { seg: 40, plate: 6 });
    f.round(10, () => f.rib(28.1, 0.5, 0.5, 0, 0, 'sand', HALF * 0.8));
    f.at(0, 10, 0, 0, () => finTower(f, 9, 92));
  });
  f.round(3, () => {
    f.at(34, 0, 0, 0, () => bandDome(f, 7));
    f.cable([36, 6, 0], [9, 88, 0], 5, 0.3);
  });
  f.at(0, -62, 0, 0, () => {
    f.hoop(24, 1.7, 0, 'copper', 0, TAU, 48);
    f.hoop(24.2, 0.35, 1.8, 'neon', 0, TAU, 48);
    f.round(4, () => f.bar(V(7, 0, 0), V(24, 0, 0), 1.2, 'burnt'));
    f.round(4, () => f.at(24, -1, 0, 0, () => bubble(f, 4.4)), HALF / 2);
  });
  f.round(8, () => f.lamp(48, -3, 0, 22, 0.6, 0));
  return { still: f, shades: [[0, 6, 0, 30]] };
}

/** A factory on a raft: towers, tanks and stacks above, great tanks slung below. */
function works(make: Make): Build {
  const f = make();
  f.box([150, 7, 84], [0, -7, 0], 'burnt', { plate: 7 });
  f.box([153, 1.6, 87], [0, -1.6, 0], 'copper', { plate: 12 });
  f.box([153.4, 0.35, 87.4], [0, -3.6, 0], 'neon');
  // Its feet in the air: trusses, and tanks slung between them.
  for (const s of [-1, 1]) f.truss(V(-70, -15, s * 26), V(70, -15, s * 26), 14, 1.2, 'burnt');
  for (const x of [-44, 0, 44])
    f.at(x, -30, 0, turnAbout(X, HALF), () => {
      f.shaft([12, 12, 56], [0, -28, 0], 'copper', { seg: 30, plate: 6 });
      for (const [y, q] of [
        [28, 0],
        [-28, Math.PI],
      ])
        f.at(0, y, 0, turnAbout(X, q), () =>
          f.turned(Forge.curve(12, 0.5, 0, HALF, 6), [0, 0, 0], 'sand', { seg: 30, plate: 5 }),
        );
      for (const y of [-20, 0, 20]) f.hoop(12.3, 0.8, y, y ? 'iron' : 'neon', 0, TAU, 32);
    });
  f.at(0, -42, 0, DOWN, () => whips(f, 14));
  // Above.
  f.at(-48, 0, -14, 0, () => chimney(f, 17, 50));
  f.at(-56, 0, 24, 0, () => chimney(f, 11, 34));
  f.at(4, 0, 22, 0, () => vaultHall(f, 58, 14));
  f.at(56, 0, 22, 0.2, () => silos(f, 7, 3));
  f.at(50, 0, -20, 0, () => {
    // The great ball tank in its cradle.
    f.round(8, () => f.bar(V(15, 0, 0), V(12, 13, 0), 1.1, 'iron'));
    f.at(0, 20, 0, 0, () => bubble(f, 16, false));
  });
  f.at(-10, 0, -20, 0, () => f.gilded(() => portholeDome(f, 15, 12)));
  for (const [x, h] of [
    [14, 70],
    [21, 58],
    [28, 64],
  ]) {
    f.shaft([2.6, 1.9, h], [x, 0, -32], 'burnt', { seg: 14, plate: 4 });
    f.hoop(2.1, 0.5, h, 'sand', 0, TAU, 14);
    f.lamp(x, h + 1.5, -32, 10, 0.7, 9);
  }
  f.at(0, 0, 0, 0, () =>
    pipeRun(
      f,
      [
        [-34, 12, -6],
        [-18, 17, -2],
        [10, 17, -4],
        [30, 13, -8],
        [38, 14, -14],
      ],
      1.2,
      2.8,
    ),
  );
  for (const s of [-1, 1])
    f.pipe(
      [
        [s * 70, 6, 0],
        [s * 80, 2, 0],
        [s * 81, -14, 0],
        [s * 70, -28, 0],
        [s * 54, -30, 0],
      ],
      2.2,
      'copper',
    );
  f.cable([14, 66, -32], [-48, 50, -14], 6, 0.3);
  f.cable([28, 60, -32], [50, 38, -20], 4, 0.3);
  for (const x of [-60, -20, 20, 60]) for (const s of [-1, 1]) f.lamp(x, -3, s * 48, 24, 0.7, 0);
  return {
    still: f,
    shades: [
      [-48, 16, -14, 15],
      [50, 20, -20, 16],
      [-10, 4, -20, 14],
    ],
  };
}

/** A turning ring of domes round a still ball. */
function wheel(make: Make): Build {
  const still = make();
  bubble(still, 24);
  still.at(0, 24, 0, 0.4, () => antennaMast(still, 34, 11));
  still.at(0, -26, 0, DOWN, () => finTower(still, 5, 44));
  const f = make();
  const R = 92;
  const t = 8;
  // The ring's hull: a round tube in plates, a lit groove inside, collars at every spoke.
  const hull = new THREE.TorusGeometry(R, t, 14, 72);
  const uv = hull.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 100, uv.getY(i) * 9);
  hull.rotateX(HALF);
  f.add(hull, 'copper');
  f.hoop(R - t * 1.01, 0.7, 0, 'neon', 0, TAU, 72);
  for (const y of [-1, 1]) f.hoop(R, 0.9, y * t, 'sand', 0, TAU, 72);
  f.round(24, () => {
    f.at(R + t * 1.0, 0, 0, 0, () => porthole(f, 1.7));
  });
  f.round(6, (i) => {
    f.at(R, 0, 0, turnAbout(X, HALF), () => f.hoop(t * 1.12, 1.4, 0, 'burnt', 0, TAU, 20));
    f.truss(V(26, 0, 0), V(R - t, 0, 0), 6, 0.8, 'burnt');
    f.bar(V(24, 0, 0), V(R - t, 0, 0), 2, 'sand', 10);
    // A dome on the ring's back between every two spokes, standing outward.
    f.at(0, 0, 0, TAU / 12, () =>
      f.at(R + t * 0.8, 0, 0, turnAbout(Z, -HALF), () => {
        if (i === 0) f.gilded(() => shellDome(f, 12));
        else if (i % 3 === 1) stackDome(f, 13);
        else if (i % 3 === 2) bandDome(f, 12);
        else portholeDome(f, 12, 12);
      }),
    );
  });
  return {
    still,
    shades: [[0, 0, 0, 24]],
    turning: { forge: f, axis: turnAbout(Z, 0.95), speed: 0.045 },
  };
}

/** A great copper ring the road runs through, its axis along x. */
function hoop(make: Make): Build {
  const f = make();
  const R = 52;
  f.at(0, 0, 0, turnAbout(Z, HALF), () => {
    // Twelve hulls end to end, a dark lit gap between them.
    f.round(12, (i) => {
      const arc = (TAU / 12) * 0.84;
      const g = new THREE.TorusGeometry(R, 6.4, 10, 8, arc);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 6, uv.getY(k) * 8);
      g.rotateX(HALF);
      f.add(g, i % 3 === 0 ? 'burnt' : 'copper');
      for (const a of [0, arc])
        f.at(0, 0, 0, -a, () =>
          f.at(R, 0, 0, turnAbout(X, HALF), () => f.hoop(6.6, 1, 0, 'sand', 0, TAU, 20)),
        );
      f.at(0, 0, 0, -arc / 2, () => {
        for (const s of [-1, 1])
          f.at(R, s * 6.2, 0, turnAbout(Z, s * HALF), () => porthole(f, 1.6));
      });
    });
    f.hoop(R, 4.6, 0, 'iron', 0, TAU, 60);
    f.hoop(R - 6.6, 0.5, 0, 'neon', 0, TAU, 90);
    for (const s of [-1, 1]) f.hoop(R + 6, 1.1, s * 5, 'burnt', 0, TAU, 60);
    // Domes standing out all round it.
    f.round(8, (i) => {
      f.at(R + 5.4, 0, 0, turnAbout(Z, -HALF), () => {
        if (i === 0) f.gilded(() => shellDome(f, 8.5));
        else if (i % 2) bandDome(f, 7);
        else f.at(0, 0, 0, 0, () => cup(f, 6));
      });
    });
    f.round(12, () => f.lamp(R - 8, 0, 0, 20, 0.9, 0));
  });
  return { still: f, shades: [] };
}

/** An open dome of ribs, whole above and below, the road running in one side and out the other. */
function dome(make: Make): Build {
  const f = make();
  const R = 130;
  const n = 12;
  const gate = TAU / n;
  // The ribs, set so that none stands in the road's way.
  f.round(
    n,
    () => {
      f.rib(R, 2.2, 1, 0, 0, 'copper', HALF * 0.93);
      f.rib(R * 0.985, 0.45, 1, 0, 0, 'neon', HALF * 0.9);
      f.rib(R, 2.2, -1, 0, 0, 'burnt', HALF * 0.86);
    },
    gate / 2,
  );
  for (const a of [0.42, 0.8, 1.14])
    f.hoop(Math.cos(a) * R, 1.3, Math.sin(a) * R, 'sand', 0, TAU, 72);
  for (const a of [0.55, 1.0]) f.hoop(Math.cos(a) * R, 1.3, -Math.sin(a) * R, 'burnt', 0, TAU, 72);
  // The crown: a gold dome on a lit drum. The keel: a copper bowl and a mast.
  f.at(0, Math.sin(HALF * 0.88) * R, 0, 0, () => {
    f.shaft([30, 28, 5], [0, -4, 0], 'iron', { seg: 44 });
    f.hoop(29.5, 0.5, -1, 'neon', 0, TAU, 60);
    f.gilded(() => shellDome(f, 24));
    f.at(0, 24, 0, 0, () => whips(f, 14));
  });
  f.at(0, -Math.sin(HALF * 0.84) * R, 0, DOWN, () => {
    f.shaft([38, 34, 5], [0, -4, 0], 'burnt', { seg: 44 });
    stackDome(f, 32);
  });
  // The belt either side of the road: a hull with round windows, domes standing on it.
  const from = gate * 0.62;
  const arc = Math.PI - from * 2;
  for (const side of [0, Math.PI]) {
    f.at(0, 0, 0, side, () => {
      const g = new THREE.TorusGeometry(R, 7, 10, 40, arc);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 44, uv.getY(k) * 8);
      g.rotateX(HALF);
      g.rotateY(-from);
      f.add(g, 'copper');
      for (const y of [-7, 7]) f.hoop(R, 1, y, 'sand', from, arc, 48);
      f.hoop(R - 7.1, 0.5, 0, 'neon', from, arc, 48);
      for (let i = 0; i < 14; i++) {
        const a = -from - (arc * (i + 0.5)) / 14;
        f.at(0, 0, 0, a, () => {
          f.at(R + 7, 0, 0, 0, () => porthole(f, 1.7));
          f.at(R - 7, 0, 0, Math.PI, () => porthole(f, 1.7));
        });
      }
      for (const [i, k] of [0.12, 0.32, 0.5, 0.68, 0.88].entries())
        f.at(0, 0, 0, -from - arc * k, () =>
          f.at(R, 6, 0, Math.PI, () => {
            if (i === 2) domeTower(f, 13, 58);
            else if (i % 2) portholeDome(f, 13, 12);
            else bandDome(f, 11);
          }),
        );
      for (const a of [from, from + arc])
        f.at(0, 0, 0, -a, () => {
          f.at(R, 0, 0, turnAbout(X, HALF), () => f.shaft([8.4, 8.4, 5], [0, -2.5, 0], 'burnt'));
          f.lamp(R - 6, 9, 0, 30, 1, 22);
        });
    });
  }
  return { still: f, shades: [] };
}

const BUILD: Record<SpaceKind, (make: Make) => Build> = {
  isle,
  bubbles,
  spire,
  works,
  wheel,
  hoop,
  dome,
};

/* ── In space ──────────────────────────────────────────────── */

/** How far off a station is still drawn (m). */
export const SEEN = 2600;
/** Past this a station is drawn in its simpler shape (m), changing back a little nearer. */
export const FAR = 560;
const FAR_BACK = 500;
/** The stations' own light, seen from above: warm, from high on one side. */
const LIGHT = V(0.45, 0.8, 0.4).normalize();

interface Pattern {
  group: THREE.Group;
  /** The part that turns, by name, and how fast. */
  speed: number;
}

/**
 * What the copper mirrors: a dark sky with one broad warm light high up, and gold from the road
 * low down, so a hull is lit on one side and dark on the other whichever way it is turned.
 */
export function copperSky(renderer: THREE.WebGLRenderer): THREE.Texture {
  const W = 64;
  const H = 32;
  const data = new Float32Array(W * H * 4);
  const d = V(0, 0, 0);
  const key = V(0.72, 0.5, -0.48).normalize();
  const back = V(-0.8, 0.1, 0.6).normalize();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const el = ((y + 0.5) / H - 0.5) * Math.PI;
      const az = ((x + 0.5) / W - 0.5) * TAU;
      d.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
      const a = Math.max(0, d.dot(key)) ** 3;
      const b = Math.max(0, d.dot(back)) ** 4;
      const low = Math.exp(-Math.abs(el) * 5);
      const c = [0.05, 0.035, 0.028].map(
        (v, i) =>
          v + a * [2.0, 1.4, 0.88][i] + b * [0.75, 0.42, 0.22][i] + low * [0.42, 0.25, 0.1][i],
      );
      data.set([...c, 1], (y * W + x) * 4);
    }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromEquirectangular(tex).texture;
  pm.dispose();
  tex.dispose();
  return env;
}

/** One kind, built once, to be copied wherever it stands. */
export function spacePattern(
  kind: SpaceKind,
  metal: THREE.Material,
  stone: THREE.Material,
  time: { value: number },
  far = false,
): Pattern {
  const { still, shades, rock, turning } = BUILD[kind](() => (far ? new FarForge() : new Forge()));
  const group = new THREE.Group();
  group.add(still.finish(LIGHT, shades, still.spills, metal));
  if (rock && !far) group.add(rockBody(rock.look, rock.at, LIGHT, shades, still.spills, stone));
  if (rock && far) {
    const { geo, ore } = rockShape(rock.look, 11, rock.at);
    bakeLight(geo, LIGHT, shades, [], (i) => ore[i]);
    group.add(new THREE.Mesh(geo, stone));
  }
  group.add(halos(still.spills, time));
  if (turning) {
    const spin = turning.forge.finish(LIGHT, [], turning.forge.spills, metal);
    spin.add(halos(turning.forge.spills, time));
    spin.name = 'spin';
    const axle = new THREE.Group();
    axle.quaternion.copy(turning.axis);
    axle.add(spin);
    group.add(axle);
  }
  return { group, speed: turning?.speed ?? 0 };
}

/**
 * The keel under a stretch of road, so it reads as something built and afloat: copper sides under
 * the floor's edges, drawing in to a spine, a sand rail along each edge. Null where there is no
 * floor. Placed round the road's own point at s0, as the road's chunks are.
 */
export function roadKeel(track: Track, s0: number, s1: number): THREE.BufferGeometry | null {
  // As the road's own rows are, so the two never part.
  const STEP = 2;
  const a = frameAt(track, s0);
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const paint = (hex: string) => new THREE.Color(hex).toArray();
  const tones = {
    rail: paint('#d3b084'),
    side: paint('#bd8559'),
    under: paint('#85543a'),
  };
  /** The keel's own outline at s: from the left rail down round the spine to the right one. */
  const outline = (s: number) => {
    const l = floorReach(track, s, 1);
    const r = floorReach(track, s, -1);
    if (!l || !r) return null;
    const deep = track.def.bridge?.(s) ? KEEL.BRIDGE : KEEL.DEPTH;
    const zl = heightAt(track, s, l - 0.2, true);
    const zr = heightAt(track, s, 0.2 - r, true);
    const mid = frameAt(track, s).e;
    // Each point lies under the floor there, or lower.
    const under = (u: number, d: number) => heightAt(track, s, u, true) - d;
    return [
      [l, zl + 0.25],
      [l + 0.5, zl - 0.2],
      [l + 0.3, zl - deep * 0.35],
      [l * 0.55, Math.min(under(l * 0.55, deep * 0.8), mid - deep * 0.5)],
      [0, mid - deep],
      [-r * 0.55, Math.min(under(-r * 0.55, deep * 0.8), mid - deep * 0.5)],
      [-r - 0.3, zr - deep * 0.35],
      [-r - 0.5, zr - 0.2],
      [-r, zr + 0.25],
    ];
  };
  let prev = -1;
  for (let s = s0; s <= s1 + 0.01; s += STEP) {
    const o = outline(s);
    if (!o) {
      prev = -1;
      continue;
    }
    const base = pos.length / 3;
    // Every facet has its own two edges, so the keel keeps hard corners.
    for (let k = 0; k < o.length - 1; k++) {
      const rail = k === 0 || k === o.length - 2;
      const side = k === 1 || k === o.length - 3;
      const tone = rail ? tones.rail : side ? tones.side : tones.under;
      for (const [j, v] of [
        [k, 0],
        [k + 1, 1],
      ]) {
        const [u, z] = o[j];
        const p = pointAt(track, s, u);
        pos.push(p.x - a.x, z, -(p.y - a.y));
        uv.push(s / 9, rail ? 0.5 : (k + v) * 1.5);
        col.push(...tone);
      }
    }
    const n = (o.length - 1) * 2;
    if (prev >= 0)
      for (let k = 0; k < n; k += 2)
        idx.push(prev + k, base + k, prev + k + 1, base + k, base + k + 1, prev + k + 1);
    prev = base;
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // Open light all over, and no lamps.
  const open = new Float32Array((pos.length / 3) * 4);
  for (let i = 0; i < open.length; i += 4) open.set([1, 1, 0, 0], i);
  g.setAttribute('aBake', new THREE.BufferAttribute(open, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The amber glass was mixed for a screen without this game's glow and film curve, which would wash
 * it out to cream: the same amber, in the light this game works in. */
function deepenGlass(m: THREE.ShaderMaterial) {
  for (const k of ['uDeep', 'uBody', 'uEdge']) {
    const v = m.uniforms[k].value as THREE.Vector3;
    const c = new THREE.Color(v.x, v.y, v.z).convertSRGBToLinear();
    v.set(c.r, c.g, c.b);
  }
}

export interface GoldSpaceView {
  group: THREE.Group;
  update(ox: number, oy: number, s: number, t: number): void;
  dispose(): void;
}

const KEEL_AHEAD = 1500;
const KEEL_BEHIND = 160;

export function buildGoldSpaceView(track: Track, env: THREE.Texture | null): GoldSpaceView {
  const group = new THREE.Group();
  const time = { value: 0 };
  const metal = copperSkin();
  const stone = rockSkin(0x7a5f4a);
  const keelMat = copperSkin();
  const dress = (o: THREE.Object3D) => {
    const m = (o as THREE.Mesh).material;
    if (m instanceof THREE.ShaderMaterial && m.uniforms.uDeep) deepenGlass(m);
    if (!(m instanceof THREE.MeshStandardMaterial)) return;
    // No air out here: far stations stay as clear as near ones.
    m.fog = false;
    if (env) m.envMap = env;
  };
  const patterns = new Map<SpaceKind, { near: Pattern; far: Pattern }>();
  for (const kind of Object.keys(BUILD) as SpaceKind[]) {
    const near = spacePattern(kind, metal, stone, time);
    const far = spacePattern(kind, metal, stone, time, true);
    near.group.traverse(dress);
    far.group.traverse(dress);
    patterns.set(kind, { near, far });
  }
  if (env) keelMat.envMap = env;

  interface Up {
    group: THREE.Group;
    near: THREE.Object3D;
    far: THREE.Object3D;
    spins: THREE.Object3D[];
    at: Station;
  }
  const up = new Map<string, Up>();
  const keels = new Map<number, { mesh: THREE.Mesh | null; x: number; y: number }>();

  const raise = (o: Station) => {
    const p = patterns.get(o.kind) as { near: Pattern; far: Pattern };
    // Copies: their own place, the same shapes and metals.
    const near = p.near.group.clone();
    const far = p.far.group.clone();
    const g = new THREE.Group();
    g.add(near, far);
    near.visible = false;
    g.scale.setScalar(o.scale);
    g.rotation.y = o.turn;
    g.name = o.kind;
    group.add(g);
    const spins = [near, far].flatMap((c) => c.getObjectByName('spin') ?? []);
    up.set(o.id, { group: g, near, far, spins, at: o });
  };

  return {
    group,
    update(ox, oy, s, t) {
      time.value = t;
      const want = stationsNear(track, s, { x: ox, y: oy }, SEEN);
      const ids = new Set(want.map((o) => o.id));
      for (const [id, l] of up) {
        if (ids.has(id)) continue;
        group.remove(l.group);
        up.delete(id);
      }
      for (const o of want) if (!up.has(o.id)) raise(o);
      for (const { group: g, near, far, spins, at } of up.values()) {
        g.position.set(at.x - ox, at.z, -(at.y - oy));
        const d = Math.hypot(at.x - ox, at.y - oy);
        near.visible = d < (near.visible ? FAR : FAR_BACK);
        far.visible = !near.visible;
        const { speed } = (patterns.get(at.kind) as { near: Pattern }).near;
        for (const spin of spins) spin.rotation.y = t * speed;
      }

      const first = Math.max(0, Math.floor((s - KEEL_BEHIND) / CHUNK));
      const last = Math.floor((s + KEEL_AHEAD) / CHUNK);
      for (const [i, k] of keels) {
        if (i >= first && i <= last) continue;
        if (k.mesh) {
          group.remove(k.mesh);
          k.mesh.geometry.dispose();
        }
        keels.delete(i);
      }
      // Nearest first, two a frame (all of them the first time).
      let left = keels.size === 0 ? 99 : 2;
      for (let i = first; i <= last && left > 0; i++) {
        if (keels.has(i)) continue;
        const f = frameAt(track, i * CHUNK);
        const geo = roadKeel(track, i * CHUNK, (i + 1) * CHUNK);
        const mesh = geo ? new THREE.Mesh(geo, keelMat) : null;
        if (mesh) group.add(mesh);
        keels.set(i, { mesh, x: f.x, y: f.y });
        left--;
      }
      for (const k of keels.values()) k.mesh?.position.set(k.x - ox, 0, -(k.y - oy));
    },
    dispose() {
      for (const p of [...patterns.values()].flatMap((q) => [q.near, q.far]))
        p.group.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
          if (m.material) for (const x of [m.material].flat()) x.dispose();
        });
      for (const k of keels.values()) k.mesh?.geometry.dispose();
      keelMat.dispose();
      metal.dispose();
      stone.dispose();
      env?.dispose();
    },
  };
}
