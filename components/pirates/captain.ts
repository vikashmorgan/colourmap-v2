/**
 * Captain Hask as he is after "this one can be improved" (docs/specs/drive-pirates.md, 2026-12-26):
 * the chest of a machine, the Rebels' trousers with knee patches and boots, a looser fur, and a slow
 * walk. On the Rebels' bones, feet at y 0, facing +z.
 */

import * as THREE from 'three';
import { buildHilt } from '@/components/blade/hands';
import { letGo } from '@/components/dali/solids';
import { BELT, bones, type Dressed, gloves } from '@/components/mothership/cowboy';
import { pirateLeg } from '@/components/mothership/rebel-robot';
import { type BrushDye, romanBrush } from '@/components/mothership/roman-brush';
import { cord, mix, Piece, sheet, strap, stuffs } from '@/components/mothership/tailor';
import { type ChestKind, captainChest, GOLD_CHEST, IRON_CHEST } from './captain-chest';
import { captainFur } from './captain-coat';
import { gait, PACE, STRIDE } from './gait';
import { BRASS, buildHead, type HeadKind, IRON } from './heads';
import { C, join, mesh, paints } from './paint';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** How much bigger than the bones he is. */
const SIZE = 1.16;
/** The heads that stay copper on his iron. */
const ONE_EYED = new Set<HeadKind>(['cyclops', 'marshal', 'regent']);

/** The line over the middle of those heads, 0 at the brow and 1 at the nape, where a brush stands. */
const crown = (t: number) =>
  V(0, 0.03 + 0.099 * Math.sin(t * Math.PI), -0.012 + 0.101 * Math.cos(t * Math.PI));

/** How fast he goes when he walks (m/s). */
export const SPEED = STRIDE * PACE * SIZE;

export interface CaptainView {
  group: THREE.Group;
  /** `walk` 0 stands, 1 walks; `look` how far round he turns his head. */
  update(t: number, walk?: number, look?: number): void;
  /** How far he has walked (m): move him by it and his feet do not slide. */
  gone(): number;
  /** Draws only this share of his fur, 0 to 1. */
  thin(share: number): void;
  dispose(): void;
}

export function buildCaptain(
  env: THREE.Texture | null,
  fine = true,
  wears: { head?: HeadKind; chest?: ChestKind; brush?: BrushDye | null } = {},
): CaptainView {
  const mats = stuffs(env);
  const p = paints(env, fine);
  const b = bones();
  const kind = wears.head ?? 'marshal';
  const copper = ONE_EYED.has(kind);
  // "A golden chrome breastplate … because that's the color of his head" (2026-12-27).
  const tone = copper ? GOLD_CHEST : IRON_CHEST;
  b.chest.add(captainChest(wears.chest ?? 'shell', tone, mats, fine));
  // The hips: a dark bowl in the seat of his trousers, and a plain belt.
  const seat = new Piece();
  const round = (a: number, y: number, off: number) => {
    const r = mix(0.105, 0.174, Math.min(1, (y + 0.13) / 0.12)) + off;
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.8);
  };
  seat.add(
    'weave',
    sheet(
      (u, v) => round(u * Math.PI * 2, mix(-0.13, 0.035, v), 0),
      [40, 10],
      { base: '#4a3a30', worn: '#8d7152', deep: '#1f1712' },
      true,
    ),
  );
  seat.add(
    'soft',
    strap(
      (t) => round(t * Math.PI * 2, 0.022, 0.006),
      (t) => V(Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2) / 0.8),
      0.05,
      0.011,
      48,
      BELT,
    ),
  );
  seat.into(b.hips, mats, 'pelvis');
  // A flap of worn leather from the belt; a knee lifts it.
  const flap = new THREE.Group();
  const hung = new Piece();
  const leaf = (u: number, v: number) => {
    const a = mix(-0.5, 0.5, u) * mix(1, 0.8, v);
    const q = round(a, 0, 0.018 + 0.012 * v + 0.006 * Math.sin(u * 9) * v);
    return q.setY(-0.235 * v - 0.03 * v * Math.sin(u * Math.PI));
  };
  hung.add(
    'soft',
    sheet(leaf, [22, 18], {
      base: '#3b2416',
      worn: '#93643c',
      deep: '#170d07',
      edges: [0.06, 0, 0.06],
    }),
  );
  const hem = [
    ...Array.from({ length: 10 }, (_, i) => leaf(0, i / 10)),
    ...Array.from({ length: 12 }, (_, i) => leaf(i / 12, 1)),
    ...Array.from({ length: 11 }, (_, i) => leaf(1, 1 - i / 10)),
  ];
  hung.add('soft', cord(hem, 0.0045, false, 6, 1), '#a87746');
  hung.into(flap, mats, 'flap');
  b.hips.add(flap);
  let fist: THREE.Object3D = b.root;
  ([1, -1] as const).forEach((side, i) => {
    pirateLeg(b.legs[i], side, mats);
    fist = gloves(b.arms[i], side, mats, '#1d1612', '#7d746c');
  });
  const { skirts, hair } = captainFur(b.chest, b.arms, env, fine);
  b.head.position.set(0, 0.812, 0.02);
  const { brush = 'fur' } = wears;
  const head = buildHead(kind, p, copper ? BRASS : IRON, !brush);
  if (brush && copper) head.add(romanBrush(mats, crown, fine, brush));
  head.scale.setScalar(1.08);
  b.head.add(join(head));

  // The red light blade, let down beside him.
  const sword = new THREE.Group();
  const m = { plate: p.metal('#7d746c', 0.95, 0.34), dark: p.metal('#1c1816', 0.6, 0.5) };
  sword.add(buildHilt({ ...m, glow: p.glow('#ff3a14', 2.2) }, false));
  join(sword);
  const long = 0.92;
  for (const [r, c, k, o] of [
    [0.012, '#ffe2cf', 1.6, 1],
    [0.021, '#ff3a14', 1.4, 0.5],
    [0.04, '#ff2a08', 1, 0.16],
  ] as const) {
    const light = new THREE.MeshBasicMaterial({
      color: C(c).multiplyScalar(k),
      toneMapped: false,
      transparent: o < 1,
      opacity: o,
      blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: o === 1,
    });
    mesh(new THREE.CapsuleGeometry(r, long, 6, 16), light, sword).position.y = 0.14 + long / 2;
  }
  const lamp = new THREE.PointLight('#ff4a20', 1.2, 1.5);
  lamp.position.y = 0.6;
  sword.add(lamp);
  sword.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.2, -0.9, 0.62).normalize());
  fist.add(sword);

  const group = new THREE.Group();
  group.userData.pirate = 'hask';
  b.root.scale.setScalar(SIZE);
  group.add(b.root);
  const move = gait({ ...b, fist } as Dressed, skirts, flap);
  const all = hair.map((h) => (h.geometry.index?.count ?? 0) / 3);
  let [was, rounds, w, faced, gone] = [0, 0, 0, 0, 0];
  return {
    group,
    gone: () => gone,
    update(t, walk = 0, look = 0) {
      const dt = Math.min(0.1, Math.max(0, t - was));
      was = t;
      w += (walk - w) * (1 - Math.exp(-4 * dt));
      gone += dt * w * SPEED;
      rounds += dt * PACE * (w > 0.02 ? 1 : 0);
      faced += (THREE.MathUtils.clamp(look, -0.6, 0.6) - faced) * (1 - Math.exp(-3 * dt));
      move(t, rounds, w, dt, faced);
    },
    thin(share) {
      hair.forEach((h, i) => {
        h.geometry.setDrawRange(0, 3 * Math.round(share * all[i]));
      });
    },
    dispose: () => letGo(group),
  };
}
