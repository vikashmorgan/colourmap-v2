/**
 * His ray gun (docs/specs/drive-mothership.md, "His ray gun"): the old space gun, for one hand. A drop
 * of painted metal, three rings on a glass tube of light, a brass ball. Asked 2026-12-27: "make it just
 * a pistol. The space gun that he carries is too big", "more like ray guns and laser guns", and of the
 * four he was shown: "This one a little bit bigger". It points along +z, the grip runs down through the
 * origin, where the hand is.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { glowSprite } from '@/components/drive/vehicles';
import type { GunView } from '@/components/mothership/ray-guns';
import { join } from '@/components/pirates/paint';
import { bar, bead, hang, pipe, ring, shop, slab, turned } from '@/components/robots/kit';
import { AMBER } from '@/components/space/amber';

/** The middle of the barrel over the hand (m). */
const BORE = 0.104;
/** Where its rings stand on the tube and how wide they are (m); the quick one has two more. */
const RINGS = [
  [0.077, 0.052],
  [0.116, 0.042],
  [0.152, 0.032],
];
const QUICK_RINGS = [
  [0.077, 0.052],
  [0.11, 0.046],
  [0.143, 0.04],
  [0.176, 0.034],
  [0.209, 0.028],
];

type Side = [number, number][];

/** `quick`: the longer one that shoots fast. */
export function pocketRay(env: THREE.Texture | null = null, fine = true, quick = false): GunView {
  const p = shop(env, fine);
  const s = { p };
  const steel = p.worn('#4a423b', false, 0.38);
  const paint = p.worn('#a5772c', true);
  const brass = p.worn('#a8683a');
  const leather = p.pad('#5c3018');
  const cell = new THREE.MeshBasicMaterial({ toneMapped: false });
  const group = new THREE.Group();
  group.name = quick ? 'pocket-ray-quick' : 'pocket-ray';
  const g = new THREE.Group();
  const lit = new THREE.Group();
  const glass = new THREE.Group();

  /** A plate seen from the side ([ahead, up] corners), `w` thick. */
  const plate = (points: Side, w: number, m: THREE.Material, x = 0, bevel = 0.0025) => {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    const o = slab(s, g, shape, w - bevel * 2, m, bevel);
    o.rotation.y = -Math.PI / 2;
    o.position.x = x + w / 2 - bevel;
  };
  const line = (points: Side, r: number, m: THREE.Material) =>
    pipe(
      s,
      g,
      points.map(([z, y]) => V(0, y, z)),
      r,
      m,
    );
  const axis = (on: THREE.Object3D) => hang(on, V(0, BORE, 0));

  // The grip: his fingers are made for it.
  plate(
    [
      [-0.066, 0.056],
      [-0.008, 0.056],
      [-0.012, 0],
      [-0.024, -0.054],
      [-0.078, -0.05],
      [-0.068, 0],
    ],
    0.027,
    steel,
  );
  for (const x of [-1, 1])
    plate(
      [
        [-0.058, 0.044],
        [-0.016, 0.044],
        [-0.019, 0],
        [-0.029, -0.044],
        [-0.07, -0.04],
        [-0.062, 0],
      ],
      0.008,
      leather,
      x * 0.0145,
      0.003,
    );
  plate(
    [
      [-0.022, -0.05],
      [-0.025, -0.061],
      [-0.082, -0.057],
      [-0.079, -0.046],
    ],
    0.032,
    brass,
  );
  plate(
    [
      [-0.066, 0.05],
      [0.056, 0.05],
      [0.056, 0.058],
      [-0.066, 0.062],
    ],
    0.022,
    steel,
  );
  line(
    [
      [0.05, 0.056],
      [0.05, 0.024],
      [0.043, 0.014],
      [0.008, 0.014],
      [-0.01, 0.02],
    ],
    0.0036,
    brass,
  );
  line(
    [
      [0.018, 0.054],
      [0.024, 0.038],
      [0.018, 0.025],
    ],
    0.0032,
    steel,
  );

  const b = axis(g);
  const drop = Array.from({ length: 25 }, (_, i): [number, number] => {
    const u = i / 24;
    return [0.053 * Math.sin(Math.PI * (0.03 + 0.83 * u)) ** 0.75, -0.123 + 0.163 * u];
  });
  turned(s, b, [[0, -0.123], ...drop, [0, 0.04]], paint, 48);
  ring(s, b, 0.0532, 0.004, -0.033, brass);
  bar(s, b, 0.027, 0.035, 0.05, brass, 28);
  const rings = quick ? QUICK_RINGS : RINGS;
  for (const [z, r] of rings) {
    turned(
      s,
      b,
      [
        [0.016, z - 0.0036],
        [r - 0.005, z - 0.0028],
        [r, z],
        [r - 0.005, z + 0.0028],
        [0.016, z + 0.0036],
      ],
      steel,
      40,
    );
    ring(s, b, r, 0.0033, z, brass);
  }
  const end = rings[rings.length - 1][0] + 0.024;
  bar(s, b, 0.021, end, end + 0.015, brass, 28);
  bar(s, b, 0.0075, end + 0.012, end + 0.04, steel, 14);
  bead(s, b, 0.0157, V(0, 0, end + 0.046), brass);
  plate(
    [
      [-0.103, BORE + 0.04],
      [-0.025, BORE + 0.046],
      [-0.088, BORE + 0.084],
      [-0.118, BORE + 0.079],
    ],
    0.008,
    brass,
    0,
    0.0015,
  );
  bar(s, axis(lit), 0.0107, 0.045, end + 0.004, cell, 18);
  bar(s, axis(glass), 0.017, 0.045, end + 0.004, p.clear(), 24);
  for (const part of [g, lit, glass]) group.add(join(part));

  const tip = new THREE.Object3D();
  tip.position.set(0, BORE, end + 0.062);
  const glow = glowSprite('#ffb454', 0.16, 0.1);
  glow.position.set(0, BORE, (0.045 + end) / 2);
  group.add(tip, glow);
  const cold = new THREE.Color(AMBER.body).multiplyScalar(1.4);
  const hot = new THREE.Color('#fff0d0').multiplyScalar(2);
  cell.color.copy(cold);
  return {
    group,
    tip,
    mouth: 0.45,
    update(heat) {
      cell.color.copy(cold).lerp(hot, heat);
      glow.material.opacity = 0.1 + heat * 0.6;
    },
  };
}
