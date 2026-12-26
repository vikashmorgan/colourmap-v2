/**
 * Dead trees in Dalí's land with watches run soft over their branches (docs/specs/drive-dali.md,
 * "His land, where time melts"). Each watch has stopped at an hour of its own.
 */

import * as THREE from 'three';
import { Hose, V } from '@/components/dali/solids';
import { inAir } from '@/components/space/mars-air';
import { eggGold } from '@/components/space/mars-eggs';
import { type DeadTree, TREES } from '@/lib/art/dali-land';
import { clockFace } from './lagoon';

const TAU = Math.PI * 2;
/** How round the branch is that a watch hangs over, for a watch of 1. */
const BEND = 0.26;

/** A point of a flat round watch once it hangs: past `x` 0 it bends down like honey. */
export function soft(x: number, y: number, up = 0): THREE.Vector3 {
  const s = x + 0.12;
  const a = Math.min(Math.PI / 2, Math.max(0, s / BEND));
  const down = Math.max(0, s - (BEND * Math.PI) / 2);
  return V(
    Math.min(0, s) + (BEND + up) * Math.sin(a),
    (BEND + up) * Math.cos(a) - down * (1 + 0.5 * down) + (s < 0 ? 0.05 * Math.sin(y * 5) * -s : 0),
    y * (1 - 0.2 * down),
  );
}

/** A watch, one in half width, over a branch that runs along its z. */
function softWatch(
  face: THREE.Material,
  gold: THREE.Material,
  dark: THREE.Material,
  hour: number,
): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const plate = new THREE.RingGeometry(0, 0.8, 60, 22);
  const at = plate.attributes.position as THREE.BufferAttribute;
  const uv = plate.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < at.count; i++) {
    const [x, y] = [at.getX(i), at.getY(i)];
    uv.setXY(i, 0.5 - y / 1.62, 0.5 - x / 1.62);
    at.setXYZ(i, ...soft(x, y).toArray());
  }
  plate.computeVertexNormals();
  add(plate, face);
  const line = (pts: THREE.Vector3[], r: (u: number) => number, m: THREE.Material) =>
    add(new Hose(pts.length * 2, 8, r).lay(pts, V(0, 0, 1)).geo, m);
  line(
    Array.from({ length: 49 }, (_, i) =>
      soft(Math.cos((i / 48) * TAU) * 0.8, Math.sin((i / 48) * TAU) * 0.8),
    ),
    () => 0.055,
    gold,
  );
  // Its hands, bent over the edge with it.
  for (const [turn, long, r] of [
    [hour, 0.42, 0.028],
    [hour * 12, 0.62, 0.019],
  ])
    line(
      Array.from({ length: 9 }, (_, i) => {
        const d = -0.08 + ((long + 0.08) * i) / 8;
        return soft(-Math.cos(turn * TAU) * d, -Math.sin(turn * TAU) * d, 0.02);
      }),
      (u) => r * (1.1 - 0.8 * u),
      dark,
    );
  add(new THREE.SphereGeometry(0.085, 16, 12), gold).position.set(-0.98, 0.27, 0);
  return g;
}

/** A tree about nine metres high, with one long level branch. */
const BRANCHES: { r: number; line: [number, number, number][] }[] = [
  {
    r: 0.62,
    line: [
      [0, -1.2, 0],
      [0.25, 2.2, 0.1],
      [-0.2, 4.6, 0],
      [0.3, 7.2, 0.2],
      [0.1, 9.4, 0],
    ],
  },
  {
    r: 0.36,
    line: [
      [-0.1, 4.4, 0],
      [1.6, 5.6, 0],
      [3.8, 5.75, 0.1],
      [6.4, 5.6, 0],
      [7.8, 6.4, 0],
    ],
  },
  {
    r: 0.22,
    line: [
      [0.2, 6.8, 0],
      [-1.4, 7.9, 0.2],
      [-2.8, 8, 0],
      [-3.6, 9, 0.2],
    ],
  },
  {
    r: 0.12,
    line: [
      [-1.6, 7.9, 0.2],
      [-2.2, 9, 0.7],
      [-2, 10, 0.9],
    ],
  },
  {
    r: 0.13,
    line: [
      [5.2, 5.7, 0],
      [5.8, 6.7, -0.5],
      [5.6, 7.6, -0.7],
    ],
  },
];

export function deadTrees(floor: (x: number, z: number) => number): THREE.Group {
  const group = new THREE.Group();
  const bark = inAir(new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: 0.92 }), {
    ownSand: true,
    key: 'dead-tree',
  });
  const map = clockFace(512, '#2a1410', '#f0dfba');
  map.colorSpace = THREE.SRGBColorSpace;
  const face = inAir(
    new THREE.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: '#fff0d0',
      emissiveIntensity: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.4,
    }),
    { ownSand: true, key: 'soft-watch' },
  );
  const dark = inAir(new THREE.MeshStandardMaterial({ color: '#2a1410', roughness: 0.6 }), {
    ownSand: true,
    key: 'soft-watch-hand',
  });
  const gold = eggGold(false, false);
  const wood = BRANCHES.map(
    ({ r, line }) =>
      new Hose(
        30,
        9,
        (u, a) => r * (1 - 0.8 * u) * (1 + 0.14 * Math.sin(a * 3 + u * 9) + 0.9 * Math.exp(-u * 9)),
      ).lay(
        line.map((p) => V(...p)),
        V(0.3, 0.2, 1),
      ).geo,
  );
  TREES.forEach((t: DeadTree, i) => {
    const tree = new THREE.Group();
    for (const geo of wood) {
      const m = new THREE.Mesh(geo, bark);
      m.castShadow = true;
      tree.add(m);
    }
    const watch = softWatch(face, gold, dark, (0.17 + i * 0.29) % 1);
    const size = t.watch / t.size;
    // Over the level branch, across it.
    watch.position.set(3.9, 5.75 + 0.1 - BEND * size * 0.72, 0.1);
    watch.rotation.y = -Math.PI / 2;
    watch.scale.setScalar(size);
    tree.add(watch);
    tree.position.set(t.x, floor(t.x, t.z), t.z);
    tree.rotation.y = t.turn;
    tree.scale.setScalar(t.size);
    tree.userData.tree = true;
    group.add(tree);
  });
  return group;
}
