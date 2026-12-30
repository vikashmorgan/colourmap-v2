/**
 * The bikers' bar from outside, in the Rebel town (docs/specs/drive-biker-bar.md): a piece of the ship's
 * engine room, half sunk between the arena and the wall. Its side is torn open and light falls out; an
 * arrow of neon points at the hole, and the bikes stand before it. You go in at the hole: the bar itself
 * is a place of its own.
 *
 *   f.at(x, 0, z, inward(deg), () => bikerDoor(f));   // the hole toward +x
 */

import * as THREE from 'three';
import { PARKED } from '@/components/ride/bike-kit';
import { buildHoverBike } from '@/components/ride/hover-bike';
import type { BikeId } from '@/lib/art/bikes';
import { inFewPieces } from './lounge-robots';
import { inAir } from './mars-air';
import { body, engine, PAINTED, STEEL, steel } from './plane-parts';
import { later } from './slices';
import { TAU, type TownForge, V } from './town-kit';

/** The hull: how round, where its middle lies behind the front of the hole and under the sand, half as
 * long. The bar inside is 6 m round, shown 1.62 times as big. */
const HULL = { r: 9.7, x: -8.6, y: -1.8, half: 13 } as const;
/** From farther than this nobody sees the bikes (m). */
const FAR = 80;
/** The bikes: which, where, how they are turned. */
const ROW: readonly [BikeId, number, number, number][] = [
  ['bagger', 6.6, -6.2, 1.1],
  ['bobber', 7.2, -9.4, 1.25],
  ['nomad', 6.9, 7.4, 2.1],
];

/** Whether a place on its front is where the hull is gone. */
const torn = (p: THREE.Vector3) => {
  const [u, v] = [p.z / 3.7, (p.y - 1.2) / 3.7];
  return Math.hypot(u, v) < 1 + 0.12 * Math.sin(Math.atan2(v, u) * 5);
};

export function bikerDoor(f: TownForge) {
  const { r, x, y, half } = HULL;
  const [NU, NV] = [26, 72];
  // Its axis lies along z; `j` counts round it from the top, first over the back.
  const at = (i: number, j: number) => {
    const a = (j / NV) * TAU;
    return V(x - Math.sin(a) * r, y + Math.cos(a) * r, -half + (i / NU) * half * 2);
  };
  const hull = body(f, V(x, y, -half), V(x, y, half), () => r, [NU, NV], {
    dye: (i, j) => {
      const p = at(i + 0.5, j + 0.5);
      if (p.x > x && torn(p)) return null;
      // One band of red paint is left on it, as inside.
      return Math.abs(p.y - 4.9) < 0.75 && p.x > x ? PAINTED : steel(i, j);
    },
    lining: '#7a4a30',
  });
  // Ribs, and both ends closed.
  for (let i = 1; i < 6; i++) {
    const z = -half + (i / 6) * half * 2;
    if (Math.abs(z) < 3.6) continue;
    f.at(x, y, z, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, 0, 1)), () =>
      f.hoop(r + 0.05, 0.2, 0, 'burnt', 0, TAU, 44),
    );
  }
  for (const s of [-1, 1])
    f.at(x, y, s * half, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, 0, s)), () =>
      f.dyed(STEEL[1], () => f.shaft([r, r * 0.94, 0.5], [0, 0, 0], 'sand', { seg: 44, plate: 3 })),
    );
  // Two of its windows, nearly dark: what light there is comes out of the hole.
  for (const z of [-8, 8]) {
    const [p, mid] = [hull.at((z + half) / (half * 2), 0.87), V(x, y, z)];
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), p.clone().sub(mid).normalize());
    f.at(p.x, p.y, p.z, q, () => {
      f.shaft([0.84, 0.78, 0.2], [0, 0, 0], 'burnt', { seg: 22 });
      f.shaft([0.58, 0.58, 0.23], [0, 0, 0], 'iron', { seg: 20 });
    });
  }
  leaves(f);
  inside(f);
  engine(f, V(x - 1, 4.2, -half - 1.2), V(0.12, 0.05, -1), 4.3, 9);
  sign(f);
  f.lamp(1.6, 3.4, 0, 15, 2.4, 0);
  f.lamp(x + 1, 3, 0, 12, 1.6, 0);
  const row = new THREE.Group();
  const near = new THREE.LOD();
  near.name = 'bikes';
  near.applyMatrix4(f.place);
  near.addLevel(row, 0).addLevel(new THREE.Object3D(), FAR);
  f.alive.push(near);
  for (const [id, bx, bz, turn] of ROW) later(() => row.add(parked(id, bx, bz, turn)));
}

/** The torn edge: leaves of the hull bent out all round the hole. */
function leaves(f: TownForge) {
  const { r, x, y } = HULL;
  const on = (z: number, h: number, out: number) => {
    const a = Math.asin(Math.min(1, (h - y) / r));
    return V(x + Math.cos(a) * (r + out), y + Math.sin(a) * (r + out), z);
  };
  const p: number[] = [];
  const n = 19;
  for (let i = 0; i < n; i++) {
    const a = -0.3 + (i / (n - 1)) * (Math.PI + 0.6);
    const wide = 0.13 + 0.05 * Math.sin(i * 5.3);
    const edge = (t: number, d: number, out: number) =>
      on(Math.cos(t) * 3.7 * d, 1.2 + Math.sin(t) * 3.7 * d, out);
    const long = 0.24 + 0.16 * Math.sin(i * 3.7 + 1);
    const [l, m, t] = [
      edge(a - wide, 1.2, 0.04),
      edge(a + wide, 1.2, 0.04),
      edge(a + 0.05 * Math.sin(i * 9), 1 - long, 0.5 + long * 2.4),
    ];
    // Seen from both sides.
    for (const q of [l, m, t, l, t, m]) p.push(q.x, q.y, q.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0.3), 2),
  );
  g.setIndex(Array.from({ length: p.length / 3 }, (_, i) => i));
  g.computeVertexNormals();
  f.add(g, 'burnt');
}

/** As much of the bar as you see from the sand: its floor, the lit wall behind it, and their planet. */
function inside(f: TownForge) {
  const back = HULL.x - 3.2;
  f.box([9, 0.16, 15], [HULL.x + 2.5, -0.04, 0], 'burnt', { plate: 1.6 });
  f.dyed('#7a4a30', () => f.box([0.4, 7.4, 17], [back - 0.4, 0, 0], 'sand', { plate: 2 }));
  // The mouth of the dead engine, and what still glows in it.
  f.at(back, 3.7, 0, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(1, 0, 0)), () => {
    f.shaft([2.5, 2.5, 0.12], [0, 0, 0], 'burnt', { seg: 36 });
    f.shaft([2.1, 2.1, 0.16], [0, 0, 0], 'deep', { seg: 36 });
  });
  f.dyed(PAINTED, () => f.box([1.2, 1.7, 7], [back + 1.4, 0, 0], 'sand'));
  f.dyed(STEEL[0], () => f.box([1.7, 0.14, 7.6], [back + 1.4, 1.7, 0], 'sand'));
  f.at(back + 0.3, 3.7, 0, 0, () => saturn(f, 1.05, 0.06));
}

/** Their planet and its ring, drawn in light, facing +x. */
function saturn(f: TownForge, r: number, thick: number) {
  const lean = 0.3;
  const oval = (rad: number, flat: number, from: number, to: number) =>
    Array.from({ length: 13 }, (_, i): [number, number, number] => {
      const a = from + ((to - from) * i) / 12;
      const [u, v] = [Math.cos(a) * rad, Math.sin(a) * rad * flat];
      return [
        0,
        u * Math.sin(lean) + v * Math.cos(lean),
        -(u * Math.cos(lean) - v * Math.sin(lean)),
      ];
    });
  f.pipe(oval(r, 1, 0.3, Math.PI - 0.3), thick, 'neon', 6);
  f.pipe(oval(r, 1, Math.PI + 0.45, TAU - 0.45), thick, 'neon', 6);
  // The ring passes behind the planet.
  f.pipe(oval(r * 2.05, 0.27, Math.PI - 1.04, TAU + 1.04), thick * 1.15, 'neon', 6);
}

/** The sign on its mast: a bent board, the planet, and an arrow over it that comes down to the hole. */
function sign(f: TownForge) {
  f.at(3.4, 0, 6.6, 0.35, () => {
    f.bar(V(-0.3, -0.5, 0.9), V(-0.3, 9.6, 0.9), 0.17, 'iron');
    f.bar(V(-0.3, -0.5, -0.9), V(-0.3, 8.2, -0.9), 0.13, 'iron');
    const board: [number, number][] = [
      [2.5, 9.6],
      [0.2, 10],
      [-2.2, 9.4],
      [-2.7, 8.6],
      [-1.5, 6.9],
      [0.2, 6.3],
      [2.1, 6.6],
      [2.9, 8],
    ];
    f.dyed(STEEL[0], () =>
      f.cut(
        board.map(([z, h]) => [z * 1.07, 8.1 + (h - 8.1) * 1.09]),
        0.3,
        -0.16,
        'sand',
      ),
    );
    f.dyed('#4a120a', () => f.cut(board, 0.1, 0.16, 'sand'));
    f.at(0.36, 8.2, 0.1, 0, () => saturn(f, 0.78, 0.055));
    const way: [number, number, number][] = [
      [0.1, 6.1, 1.6],
      [0.12, 5.3, 0.4],
      [0.12, 5.2, -1.2],
      [0.1, 4.4, -2.8],
      [0.05, 3.3, -3.6],
    ];
    f.pipe(way, 0.07, 'neon', 6);
    for (const p of [V(0.05, 4.2, -3.9), V(0.05, 3.6, -2.6)])
      f.bar(p, V(0.05, 3.2, -3.68), 0.1, 'neon');
    f.lamp(1, 7.6, 0, 13, 1.7, 0);
  });
}

/** One of theirs, its engine off, in few pieces. The Red Lamp Station has a row of them too. */
export function parked(
  id: BikeId,
  x: number,
  z: number,
  turn: number,
  /** As big as the people there. */
  scale = 1.6 / 1.2,
): THREE.Group {
  const v = buildHoverBike(null, false, id);
  v.update({ ...PARKED, t: 0 });
  const g = v.group;
  // Fire and glare of an engine that is off.
  const off: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (!o.visible || (o instanceof THREE.Mesh && (o.material as THREE.Material).transparent))
      off.push(o);
  });
  for (const o of off) o.removeFromParent();
  inFewPieces(g, []);
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = true;
    const m = o.material as THREE.MeshStandardMaterial;
    if (m.isMeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
  });
  // The town's people are 1.6 times as big as they were drawn, and a bike 1.2 times already.
  g.scale.setScalar(scale);
  g.position.set(x, 0.3, z);
  g.rotation.y = turn;
  return g;
}
