/**
 * The emperor's throne (docs/specs/drive-dali.md): a tall golden flame of a back with rays all round
 * it, Dalí's own moustache for a crest and for its arms, and a tapering root under it that touches
 * nothing. Its seat is at y 0 and it faces +z.
 */

import * as THREE from 'three';
import { bakeStill } from '@/components/space/bake';
import { neon } from './neon';
import { Hose, letGo, sheet, smooth, uneven, V } from './solids';

const TURN = Math.PI * 2;
const PINK = '#ff2f8e';
const AMBER = '#ff8a2a';
const CYAN = '#25e0ff';

/** The outline of its back at angle a, `k` of full size: a drop that leans off true at the top. */
function edge(a: number, k = 1): [number, number] {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const top = smooth(0.4, 1, c);
  const wide = 1.02 * (1 - 0.28 * smooth(-0.2, 1, c)) * (1 + 0.06 * Math.cos(3 * a));
  return [(s * wide + 0.16 * top) * k, 1.55 + 1.75 * c * k * (1 + 0.12 * smooth(0.6, 1, c))];
}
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
      const [x, y] = edge((j / round) * TURN, 0.8 * u);
      const cell = Math.cos(((x + y) / 0.27) * Math.PI) * Math.cos(((x - y) / 0.27) * Math.PI);
      const pull = 0.05 * (1 - Math.abs(cell)) ** 2 * (1 - u ** 8);
      return V(x, y, -0.47 + 0.13 * Math.sqrt(Math.max(0, 1 - u ** 6)) - pull);
    }),
  );
  add(sheet(cushion), plum);
  for (let i = -8; i <= 8; i++)
    for (let j = -2; j <= 26; j++) {
      if ((i + j) % 2 !== 0 || !onBack(i * 0.135, j * 0.135, 0.76)) continue;
      add(new THREE.SphereGeometry(0.017, 10, 8), gold, i * 0.135, j * 0.135, -0.375);
    }

  // Long wavy golden flames all round, no two alike.
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TURN;
    if (Math.cos(a) < -0.72) continue;
    const from = V(...edge(a, 1.02), -0.56);
    const way = V(...edge(a, 1.1), -0.56)
      .sub(from)
      .normalize();
    const aside = V(-way.y, way.x, 0);
    const long = i % 2 === 0;
    const tall = 1 + 0.5 * smooth(0.2, 1, Math.cos(a));
    const l = (long ? 0.8 : 0.42) * (0.85 + 0.4 * uneven(i, 4)) * tall;
    const line = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) =>
      from
        .clone()
        .addScaledVector(way, l * u - 0.05)
        .addScaledVector(aside, (long ? 0.05 : 0.02) * Math.sin(u * 7.5)),
    );
    add(
      tube(24, 10, (u) => 0.034 * (1 - u) ** 0.7 + 0.003, line),
      gold,
    );
    if (long) {
      const tip = from.clone().addScaledVector(way, l - 0.03);
      add(new THREE.SphereGeometry(0.022, 12, 8), gold, tip.x, tip.y, tip.z);
    }
  }

  // The crest: his own moustache.
  const [cx, cy] = edge(0);
  for (const s of [-1, 1])
    for (let k = -2; k <= 2; k++) {
      const o = k * 0.028;
      const thick = (u: number) =>
        0.06 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * u)) ** 0.8 * (1 - 0.4 * u) + 0.006;
      const line = [
        V(cx + s * 0.02, cy - 0.14 + o, -0.42),
        V(cx + s * 0.25, cy - 0.24 + o * 1.3, -0.42),
        V(cx + s * 0.6, cy - 0.16 + o, -0.44),
        V(cx + s * 0.86, cy + 0.16 + o * 0.6, -0.46),
        V(cx + s * 0.92, cy + 0.58 - Math.abs(o) * 2, -0.48),
      ];
      add(tube(50, 10, thick, line), gold);
    }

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
    neon(loop(0.9, -0.44, 60), { colour: PINK, r: 0.02, closed: true }, fine),
    neon(loop(1.045, -0.52, 60), { colour: AMBER, r: 0.015, closed: true }, fine),
    neon(ring(0.6, -0.8), { colour: CYAN, r: 0.02, closed: true }, fine),
    neon(ring(0.36, -1.06), { colour: PINK, r: 0.016, closed: true }, fine),
  );
  return { group, dispose: () => letGo(group) };
}
