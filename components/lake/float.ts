/**
 * The wooden platforms on Jack's lake (docs/specs/drive-jack-float.md): planks on posts in the water,
 * a jetty to the first of them, mats, a rope from post to post, his juice and his money.
 */

import * as THREE from 'three';
import {
  FLOAT_CASH,
  FLOATER,
  JUICE_CART,
  PIER,
  PLANKS,
  RAFTS,
  type Raft,
  WOMEN,
} from '@/lib/art/jack-float';
import { bend, Kit, place, STUFF, type Stuff, tube, V } from './kit';
import { cart, mat, money } from './yoga-roof';

const wood = (colour: string): Stuff => ({ colour, metal: 0, rough: 0.8, wood: 1 });
const SHADES = ['#7a5230', '#6b4526', '#83603c', '#5f3d22'].map(wood);
const BEAM = wood('#4a2f1a');
const ROPE: Stuff = { colour: '#a58a5c', metal: 0, rough: 0.95 };

/** The same numbers every time. */
const lots = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

/** Planks side by side along z, each a little its own, on two beams. */
function deck(k: Kit, home: THREE.Matrix4, wide: number, long: number, lot: () => number) {
  const n = Math.round(long / 0.46);
  const step = long / n;
  const at = (x: number, y: number, z: number, a = 0) => home.clone().multiply(place(x, y, z, a));
  for (let i = 0; i < n; i++) {
    const w = wide + (lot() - 0.5) * 0.16;
    k.add(
      new THREE.BoxGeometry(w, 0.13, step - 0.035),
      SHADES[Math.floor(lot() * SHADES.length)],
      at((lot() - 0.5) * 0.06, -0.065 - lot() * 0.012, (i + 0.5) * step - long / 2),
    );
  }
  for (const x of [-1, 1])
    k.add(new THREE.BoxGeometry(0.2, 0.26, long - 0.3), BEAM, at(x * wide * 0.36, -0.26, 0));
}

function raft(k: Kit, { x, z, yaw, wide, long }: Raft, lot: () => number) {
  const home = place(x, PLANKS, z, yaw);
  deck(k, home, wide, long, lot);
  const sides = k.fine ? 14 : 8;
  // A post at each corner, standing up over the planks, and rope along the two far sides.
  const corner = (a: number, b: number) =>
    V((a * wide) / 2 - a * 0.05, 0, (b * long) / 2 - b * 0.05).applyMatrix4(home);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const p = corner(a, b);
      const top = b < 0 ? 1.15 : 0.35;
      k.add(tube(0.13, 0.15, top + 3.4, sides), BEAM, place(p.x, PLANKS + (top - 3.4) / 2, p.z));
      k.add(tube(0.15, 0.15, 0.08, sides), STUFF.brass, place(p.x, PLANKS + top, p.z));
    }
  const [p, q] = [corner(-1, -1), corner(1, -1)];
  const line = Array.from({ length: 9 }, (_, i) => {
    const u = i / 8;
    const v = p.clone().lerp(q, u);
    return v.setY(PLANKS + 1 - 0.32 * 4 * u * (1 - u));
  });
  k.add(bend(line, 0.035, 0.4, 6), ROPE);
}

export function floats(skin: THREE.Material, fine: boolean): THREE.Mesh {
  const k = new Kit(fine);
  const lot = lots(37);
  for (const r of RAFTS) raft(k, r, lot);
  const long = PIER.to - PIER.from;
  deck(k, place(PIER.x, PLANKS - 0.02, PIER.from + long / 2), PIER.wide, long, lot);
  for (let z = PIER.from + 3; z < PIER.to; z += 6)
    for (const s of [-1, 1])
      k.add(
        tube(0.12, 0.14, 4, fine ? 12 : 7),
        BEAM,
        place(PIER.x + s * (PIER.wide / 2 + 0.08), PLANKS - 1.55, z),
      );
  const y = PLANKS + 0.012;
  mat(k, { ...FLOATER, x: FLOATER.x + 0.2, wide: 3.3, long: 6.6, colour: '#3b4a22' }, y, true);
  WOMEN.forEach((w, i) => {
    const colour = ['#46243a', '#22403f', '#5a3a1c'][i % 3];
    mat(k, { x: w.x, z: w.z, yaw: w.yaw + Math.PI / 2, wide: 1.7, long: 3.7, colour }, y);
  });
  cart(k, place(JUICE_CART.x, PLANKS, JUICE_CART.z, JUICE_CART.yaw));
  money(k, place(FLOAT_CASH.x, PLANKS, FLOAT_CASH.z, FLOAT_CASH.yaw, 0.8));
  const m = new THREE.Mesh(k.done(), skin);
  m.castShadow = m.receiveShadow = true;
  m.name = 'floats';
  return m;
}
