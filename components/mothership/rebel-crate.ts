/**
 * A square painted chest, for the robots with painted heads (docs/specs/drive-mothership.md, "The
 * bare robots"). Asked 2026-12-27: "Maybe the rebel robots can be the ones with the paint heads, a bit
 * more angular shapes with paint on them, like the hammerhead". A box with soft corners in two paints,
 * a hatch with one round glass in it, slots to breathe, and a small pack behind.
 *
 * On Lantern's bones: the waist is at 0, the shoulders at 0.5, the neck hole at 0.6.
 */

import * as THREE from 'three';
import { DARK, type Mats, STEEL } from '@/components/mothership/metals';
import type { Tones } from '@/components/mothership/rebel-body';
import { clamp, cord, mix, Piece, put, sheet } from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;

/** Round a box with soft corners: 1 on its sides. */
const square = (a: number, k = 7) => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const r = 1 / (Math.abs(s) ** k + Math.abs(c) ** k) ** (1 / k);
  return [s * r, c * r] as const;
};

/** A box standing round x and z 0 from y0 to y1, [width, depth] at its foot and its top, halved. */
function box(
  y0: number,
  y1: number,
  foot: [number, number],
  top: [number, number],
  round: number,
  colour: (v: number) => string,
) {
  const high = y1 - y0;
  return sheet(
    (u, v) => {
      const [s, c] = square(u * TURN + 0.0001);
      const y = v * high;
      const e = clamp(1 - Math.min(y, high - y) / round);
      const inward = round * (1 - Math.sqrt(1 - e * e));
      return V(
        s * (mix(foot[0], top[0], v) - inward),
        y0 + y,
        c * (mix(foot[1], top[1], v) - inward),
      );
    },
    [72, 30],
    { base: '#ffffff', dye: (_, v) => colour(v), worn: '#d8c4a0', folds: 0.25 },
    true,
  );
}

const rounded = (w: number, h: number, r: number) => {
  const pts: [number, number][] = [];
  for (let q = 0; q < 4; q++)
    for (let i = 0; i <= 5; i++) {
      const a = (q + i / 5) * (Math.PI / 2);
      const [sx, sy] = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ][q];
      pts.push([sx * (w - r) + Math.cos(a) * r, sy * (h - r) + Math.sin(a) * r]);
    }
  return pts;
};

export function crateChest(
  mats: Mats,
  paint: THREE.Material,
  { metal, second }: Tones,
  /** The flat pack behind, with its two pipes. */
  pack = true,
): THREE.Group {
  const g = new THREE.Group();
  // The paint: its metal shows where it is chipped.
  const skin = new Piece();
  skin.add(
    'metal',
    box(0.2, 0.565, [0.158, 0.118], [0.212, 0.135], 0.03, (v) => (v > 0.62 ? second : metal)),
  );
  // The front leans back a little; what lies on it follows.
  const on = (x: number, y: number, off: number) =>
    V(x, y, mix(0.118, 0.135, (y - 0.2) / 0.365) + off);
  const p = new Piece();
  const seam = (w: number, h: number, x: number, y: number, r: number, colour: string) =>
    p.add(
      'metal',
      cord(
        rounded(w, h, 0.02).map(([a, b]) => on(x + a, y + b, 0.001)),
        r,
        true,
        6,
        1,
      ),
      colour,
    );
  seam(0.082, 0.07, 0.045, 0.31, 0.0035, DARK);
  // The round glass, set in a ring.
  const [gx, gy] = [0.045, 0.318];
  const face = on(gx, gy, 0);
  p.add(
    'metal',
    put(new THREE.TorusGeometry(0.04, 0.008, 10, 34), [gx, gy, face.z + 0.004]),
    '#a9743f',
  );
  p.add(
    'glass',
    put(new THREE.SphereGeometry(0.038, 24, 12), [gx, gy, face.z], [0, 0, 0], [1, 1, 0.42]),
    '#0d0a09',
  );
  for (let i = 0; i < 4; i++) {
    const at = on(-0.092, 0.345 - i * 0.024, 0.0015);
    p.add('metal', put(new THREE.BoxGeometry(0.062, 0.009, 0.004), [at.x, at.y, at.z]), '#0f0b08');
  }
  for (const [x, y] of [
    [-0.175, 0.525],
    [0.175, 0.525],
    [-0.13, 0.235],
    [0.13, 0.235],
  ]) {
    const at = on(x, y, 0.001);
    p.add(
      'metal',
      put(new THREE.SphereGeometry(0.0085, 12, 8), [at.x, at.y, at.z], [0, 0, 0], [1, 1, 0.6]),
      STEEL,
    );
  }
  // Behind: a flat pack with two pipes up out of it.
  if (pack)
    skin.add(
      'metal',
      put(
        box(0.25, 0.48, [0.11, 0.035], [0.12, 0.035], 0.02, () => second),
        [0, 0, -0.148],
      ),
    );
  for (const s of pack ? [1, -1] : [])
    p.add(
      'metal',
      cord(
        [V(s * 0.07, 0.47, -0.15), V(s * 0.072, 0.54, -0.155), V(s * 0.1, 0.59, -0.13)],
        0.012,
        false,
        10,
        8,
      ),
      STEEL,
    );
  // A narrow waist of rings, and the ring its neck stands in.
  for (let i = 0; i < 6; i++)
    p.add(
      'metal',
      put(
        new THREE.TorusGeometry(0.088 + 0.006 * Math.abs(i - 2.5), 0.017, 10, 34),
        [0, 0.03 + i * 0.03, 0],
        [Math.PI / 2, 0, 0],
        [1, 0.82, 1],
      ),
      i % 2 ? '#5d4636' : DARK,
    );
  p.add(
    'metal',
    put(new THREE.TorusGeometry(0.072, 0.014, 10, 34), [0, 0.57, 0.004], [Math.PI / 2, 0, 0]),
    DARK,
  );
  skin.into(g, { ...mats, metal: paint }, 'chest paint');
  p.into(g, mats, 'chest');
  return g;
}
