/**
 * The emperor's throne (docs/specs/drive-dali.md): a round golden sun for a back, its middle
 * behind his head, arms that end in the curl of his moustache, and a tapering root under it that
 * touches nothing. Its seat is at y 0 and it faces +z.
 */

import * as THREE from 'three';
import { bakeStill } from '@/components/space/bake';
import { neon } from './neon';
import { Hose, letGo, sheet, smooth, V } from './solids';

const TURN = Math.PI * 2;
/** The sun: how high its middle is over the seat, how wide its disc, and its rays: every other one a
 * flame that sways once, the ones between short and straight (m). */
const SUN = { up: 1.62, r: 1.42, rays: 32, long: 0.74, short: 0.4 };

/** The rim of the sun at angle a, `k` of full size. */
const edge = (a: number, k = 1): [number, number] => [
  Math.sin(a) * SUN.r * k,
  SUN.up + Math.cos(a) * SUN.r * k,
];
const loop = (k: number, z: number, n = 120) =>
  Array.from({ length: n }, (_, i) => V(...edge((i / n) * TURN, k), z));

/** Whether a place on the back is inside its outline at size k. */
export function onBack(x: number, y: number, k: number): boolean {
  const ring = loop(k, 0, 60);
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const [p, q] = [ring[a], ring[b]];
    if (p.y > y !== q.y > y && x < ((q.x - p.x) * (y - p.y)) / (q.y - p.y) + p.x) inside = !inside;
  }
  return inside;
}

export interface ThroneView {
  group: THREE.Group;
  dispose(): void;
}

export function buildThrone(env: THREE.Texture | null, fine = true): ThroneView {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: '#e0a03a',
    metalness: 1,
    roughness: 0.2,
    envMap: env,
    envMapIntensity: 1.5,
  });
  const worn = new THREE.MeshStandardMaterial({
    color: '#a86a24',
    metalness: 1,
    roughness: 0.36,
    envMap: env,
    envMapIntensity: 1.2,
  });
  const plum = new THREE.MeshPhysicalMaterial({
    color: '#5c0d30',
    roughness: 0.55,
    sheen: 1,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color('#ff6f9f'),
    envMap: env,
    side: THREE.DoubleSide,
  });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    group.add(o);
  };
  const some = (n: number) => (fine ? n : Math.ceil(n / 2));
  const tube = (n: number, m: number, r: (u: number) => number, line: THREE.Vector3[]) =>
    new Hose(some(n), some(m), r).lay(line, V(0, 0.3, 1)).geo;

  const back = new THREE.Shape(loop(1, 0, some(120)).map((p) => new THREE.Vector2(p.x, p.y)));
  const slab = { bevelEnabled: true, bevelSegments: some(6) };
  add(
    new THREE.ExtrudeGeometry(back, {
      ...slab,
      depth: 0.12,
      bevelSize: 0.06,
      bevelThickness: 0.06,
    }),
    worn,
    0,
    0,
    -0.62,
  );

  // The cushion on it, pulled in by gold buttons.
  const [rows, round] = [70, 100];
  const cushion = Array.from({ length: rows + 1 }, (_, i) =>
    Array.from({ length: round + 1 }, (_, j) => {
      const u = i / rows;
      const [x, y] = edge((j / round + 0.5) * TURN, 0.82 * u);
      const cell = Math.cos(((x + y) / 0.27) * Math.PI) * Math.cos(((x - y) / 0.27) * Math.PI);
      const pull = 0.05 * (1 - Math.abs(cell)) ** 2 * (1 - u ** 8);
      return V(x, y, -0.47 + 0.13 * Math.sqrt(Math.max(0, 1 - u ** 6)) - pull);
    }),
  );
  add(sheet(cushion), plum);
  for (let i = -10; i <= 10; i++)
    for (let j = 0; j <= 24; j++) {
      if ((i + j) % 2 !== 0 || !onBack(i * 0.135, j * 0.135, 0.74)) continue;
      add(new THREE.SphereGeometry(0.017, 10, 8), gold, i * 0.135, j * 0.135, -0.375);
    }

  // Its rays, broad at the foot and all alike, as on an old engraved sun.
  const ray = (long: number, wide: number, sway: number) => {
    const n = some(24);
    const side = (s: number) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n;
        const w = wide * (1 - u) ** 0.85 + 0.004;
        return new THREE.Vector2(s * w + sway * u * Math.sin(u * TURN), u * long);
      });
    const shape = new THREE.Shape([...side(1), ...side(-1).reverse()]);
    return new THREE.ExtrudeGeometry(shape, {
      ...slab,
      bevelSegments: some(4),
      depth: 0.03,
      bevelSize: 0.016,
      bevelThickness: 0.03,
    });
  };
  const foot = (Math.PI * SUN.r) / SUN.rays;
  const kinds = [ray(SUN.long, foot * 0.95, 0.07), ray(SUN.short, foot * 0.7, 0)];
  for (let i = 0; i < SUN.rays; i++) {
    const a = (i / SUN.rays) * TURN;
    const [x, y] = edge(a, 1.02);
    add(kinds[i % 2].clone().rotateZ(-a), gold, x, y, -0.6);
  }
  for (const k of kinds) k.dispose();
  // A round gold frame holds the cushion.
  const rim = new THREE.TorusGeometry(SUN.r * 0.97, 0.075, some(20), some(140));
  add(rim, gold, 0, SUN.up, -0.47);
  add(new THREE.TorusGeometry(SUN.r * 0.83, 0.035, some(14), some(140)), gold, 0, SUN.up, -0.43);

  // The seat, and arms that end in the same curl.
  const seat = new THREE.Shape();
  seat.moveTo(-0.72, -0.55);
  seat.quadraticCurveTo(-0.86, 0.4, -0.62, 0.52);
  seat.lineTo(0.62, 0.52);
  seat.quadraticCurveTo(0.86, 0.4, 0.72, -0.55);
  seat.closePath();
  const plate = { ...slab, depth: 0.2, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 24 };
  add(new THREE.ExtrudeGeometry(seat, plate).rotateX(Math.PI / 2), worn, 0, -0.16, 0);
  const pad = (x: number, y: number, z: number) =>
    new THREE.SphereGeometry(1, some(48), some(24)).scale(x, y, z);
  add(pad(0.7, 0.15, 0.56), plum, 0, -0.12, 0.02);
  for (const s of [-1, 1]) {
    const arm = [
      V(s * 0.8, 0.62, -0.5),
      V(s * 0.84, 0.4, -0.2),
      V(s * 0.84, 0.36, 0.2),
      V(s * 0.84, 0.38, 0.56),
      V(s * 0.9, 0.3, 0.76),
      V(s * 0.98, 0.14, 0.72),
      V(s * 0.97, 0.1, 0.58),
      V(s * 0.92, 0.18, 0.54),
    ];
    const post = [
      V(s * 0.84, 0.34, 0.42),
      V(s * 0.78, 0.1, 0.46),
      V(s * 0.84, -0.1, 0.42),
      V(s * 0.7, -0.32, 0.36),
    ];
    add(
      tube(70, 16, (u) => 0.062 + 0.02 * Math.sin(u * 9) - 0.035 * smooth(0.7, 1, u), arm),
      gold,
    );
    add(
      tube(40, 14, (u) => 0.05 + 0.022 * Math.sin(u * 12.6), post),
      gold,
    );
    add(pad(0.075, 0.05, 0.26), plum, s * 0.84, 0.425, 0.1);
    const stay = [V(s * 0.45, -0.62, 0.66), V(s * 0.55, -0.55, 0.5), V(s * 0.52, -0.35, 0.4)];
    add(
      tube(20, 8, () => 0.022, stay),
      gold,
    );
  }

  // Under it a long root, a step for his feet, and the rings it floats on.
  const root = [
    [0.001, -1.75],
    [0.02, -1.6],
    [0.05, -1.3],
    [0.14, -1.0],
    [0.26, -0.8],
    [0.32, -0.68],
    [0.5, -0.56],
    [0.72, -0.46],
    [0.7, -0.38],
    [0.6, -0.34],
    [0.001, -0.34],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(root, some(64)), gold);
  add(new THREE.SphereGeometry(0.05, 18, 12), gold, 0, -1.78, 0);
  add(pad(0.62, 0.06, 0.3), gold, 0, -0.62, 0.78);
  add(pad(0.56, 0.05, 0.25), plum, 0, -0.585, 0.78);
  bakeStill(group);
  const ring = (r: number, y: number) =>
    Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * TURN;
      return V(Math.cos(a) * r, y, Math.sin(a) * r);
    });
  group.add(
    neon(loop(0.9, -0.42, 60), { r: 0.02, closed: true }, fine),
    neon(ring(0.6, -0.8), { r: 0.02, closed: true }, fine),
    neon(ring(0.36, -1.06), { r: 0.016, closed: true }, fine),
  );
  return { group, dispose: () => letGo(group) };
}
