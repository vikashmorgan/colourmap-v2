/**
 * The small things people put up in the canyon (docs/specs/drive-canyon-race.md, "Where people live"
 * and "The start"): tents, sheds of scrap, little shops with an orange light in them, and hover bikes
 * left standing outside. In the towns' own metres: people stand 3 m tall.
 */

import * as THREE from 'three';
import { settle, V, words } from './canyon-mine';
import type { Dye } from './cloth';
import { type Forge, GLOW, type Glow, type Tone } from './copper';
import { chance } from './mars-land';
import { clothOf, TownForge } from './town-kit';

const LIGHTS = Object.fromEntries(Object.entries(GLOW).map(([k, [c, n]]) => [k, [c, n]])) as Record<
  Glow,
  [string, number]
>;

/** The towns' forge in the canyon's lights, able to light a piece in a colour of its own. */
export class CampForge extends TownForge {
  constructor(
    tones: Record<Tone, string>,
    private own = { ...LIGHTS },
  ) {
    super(tones, own);
  }

  glowing(colour: string, build: () => void) {
    const was = this.own.neon;
    this.own.neon = [colour, 1.15];
    build();
    this.own.neon = was;
  }
}

/** Finishes what a camp's forge holds, its cloth too. Its lamps come back. */
export function settleCamp(group: THREE.Group, f: CampForge, name: string): Forge['spills'] {
  if (f.lot.count) {
    const cloth = clothOf(f);
    cloth.userData.canyon = name;
    group.add(cloth);
  }
  return settle(group, f, name);
}

/** What lies on a stall. */
export const GOODS = ['#7a4a2c', '#a8763c', '#5a5f58', '#8a3a24', '#c79a5a'];

/** A pointed tent, `r` wide and `h` high, its mouth toward -x with a lamp in it. */
export function tent(f: CampForge, r: number, h: number, seed: number) {
  const n = 7;
  const c = chance(seed);
  const dye: Dye = (['beige', 'linen', 'faded', 'umber'] as const)[seed % 4];
  const foot = (i: number) => {
    const a = Math.PI + ((i - 0.5) / n) * Math.PI * 2;
    return V(Math.cos(a) * r, 0.1, Math.sin(a) * r);
  };
  const top = V(0, h, 0);
  for (let i = 1; i < n; i++) {
    const [a, b] = [foot(i), foot(i + 1)];
    const near = (p: THREE.Vector3) => top.clone().lerp(p, 0.05);
    f.sail([near(a), near(b), b, a], 0.25 + 0.2 * c(), dye, { fine: 0.35 });
  }
  f.bar(V(0, -1, 0), V(0, h + 1, 0), 0.14, 'iron');
  f.shaft([0.2, 0.28, 0.45], [-r * 0.3, h * 0.45, 0], 'neon', { seg: 7 });
  f.lamp(-r * 0.4, h * 0.4, 0, r * 3.2, 1.6, 2.6);
}

/** A shed of scrap `w` wide, leaning, with a lit doorway toward -x. */
export function shed(f: CampForge, w: number, seed: number) {
  const c = chance(seed);
  const h = 4.6 + 1.4 * c();
  f.at(
    0,
    0,
    0,
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05 * (c() - 0.5), 0, 0.03)),
    () => {
      f.box([4.4, h + 3, w], [0.4, -3, 0], 'burnt', { plate: 2 });
      f.sheet(w * 1.04, h * 0.98, [-1.9, 0, 0], 'copper', 0.9);
      f.box([6, 0.25, w + 1.6], [-0.2, h, 0], 'copper', { plate: 2, taper: 0.97 });
      f.box([0.3, 3.4, 1.9], [-2.05, 0, -w * 0.2], 'window');
      f.box([0.35, 1.3, 1.5], [-2.05, 1.8, w * 0.24], 'window');
      f.shaft([0.35, 0.3, 2.6], [1, h, w * 0.3], 'iron', { seg: 9 });
    },
  );
  f.lamp(-3, 3.4, -w * 0.2, 15, 1.7, 3.2);
}

/** A little shop facing -x: open in front, orange light on its shelves, an awning, its name over it. */
export function shop(f: CampForge, w: number, sign: string, dye: Dye, seed: number) {
  const c = chance(seed);
  const [deep, h] = [6.4, 5.4 + c()];
  const back = deep / 2;
  // Its floor on short legs, three walls and a roof with things on it.
  f.box([deep + 3, 0.6, w + 1], [-1, 0, 0], 'burnt', { plate: 2 });
  for (const x of [-back - 1, back - 0.6])
    for (const z of [-w * 0.45, w * 0.45]) f.box([0.7, 9, 0.7], [x, -9, z], 'iron');
  f.box([0.5, h, w], [back, 0.6, 0], 'burnt', { plate: 2 });
  for (const k of [-1, 1]) f.box([deep, h, 0.5], [0, 0.6, (k * w) / 2], 'copper', { plate: 2 });
  f.box([deep + 1.2, 0.5, w + 1.4], [-0.3, h + 0.6, 0], 'iron', { plate: 3 });
  // The lit back wall, and shelves of dark things against it.
  f.box([0.2, h * 0.8, w * 0.94], [back - 0.4, 1, 0], 'window');
  for (let j = 0; j < 3; j++) {
    const y = 1.5 + j * h * 0.26;
    f.box([1, 0.16, w * 0.94], [back - 1.1, y, 0], 'iron');
    for (let i = 0; i < Math.round(w * 0.9); i++) {
      if (c() < 0.25) continue;
      const s = 0.3 + 0.5 * c();
      const at: [number, number, number] = [back - 1.2, y + 0.16, (i / (w * 0.9) - 0.47) * w];
      f.dyed(GOODS[(i + j + seed) % GOODS.length], () =>
        c() < 0.5
          ? f.shaft([s * 0.6, s * 0.45, s * 1.6], at, 'copper', { seg: 8 })
          : f.box([s, s * 1.2, s], at, 'copper'),
      );
    }
  }
  f.box([1.2, 1.7, w * 0.8], [-back + 0.4, 0.6, w * 0.06], 'copper', { plate: 1.6 });
  f.box([1.8, 0.2, w * 0.86], [-back + 0.4, 2.3, w * 0.06], 'sand');
  // The awning, the sign, and lamps under both.
  const [y, out] = [h + 0.4, -back - 3.4];
  f.sail(
    [
      V(-back - 0.2, y, -w / 2),
      V(-back - 0.2, y, w / 2),
      V(out, y - 1.7, w / 2 + 0.3),
      V(out, y - 1.5, -w / 2 - 0.3),
    ],
    0.5,
    dye,
    { fine: 0.5 },
  );
  for (const k of [-1, 1])
    f.bar(V(out, -2, k * (w / 2 + 0.2)), V(out, y - 1.4, k * (w / 2 + 0.2)), 0.16, 'iron');
  const long = sign.length * 1.42 * 1.4;
  f.box([0.4, 3, Math.max(w * 0.8, long + 1.6)], [-back - 0.3, h + 1.3, 0], 'iron', { plate: 3 });
  words(f, sign, 2.1, -back - 0.6, h + 1.75, 'neon');
  for (let i = 0; i < 4; i++) {
    const z = (i / 3 - 0.5) * w * 0.9;
    f.shaft([0.2, 0.3, 0.45], [-back - 1.6, y - 1.3, z], 'neon', { seg: 7 });
  }
  f.lamp(-back + 0.6, h * 0.6, 0, 24, 2.2, 5);
  f.lamp(-back - 3, 2.6, 0, 17, 1.4, 0);
  f.shaft([1.1, 1.1, 2.4], [1.6, h + 1, -w * 0.28], 'copper', { seg: 12, plate: 1.6 });
  f.bar(V(1.8, h + 1, w * 0.3), V(1.8, h + 5 + 2 * c(), w * 0.34), 0.13, 'iron');
}

/** An old hover bike left standing on its skids, its nose toward +z. */
export function parked(f: CampForge, colour: string, seed: number) {
  const c = chance(seed);
  f.at(
    0,
    0.5,
    0,
    new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.13 * (c() < 0.5 ? 1 : -1)),
    () => {
      const lie = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
      f.dyed(colour, () => {
        f.box([0.8, 0.8, 1.7], [0, 1.5, 0.5], 'copper', { taper: 0.8 });
        f.box([0.55, 0.5, 1.3], [0, 1.7, -1.9], 'copper', { taper: 0.6 });
      });
      f.box([0.62, 0.3, 1.5], [0, 1.5, -0.9], 'iron');
      f.box([0.6, 0.9, 1.9], [0, 0.5, -0.1], 'iron');
      for (const k of [-1, 1]) {
        f.at(k * 0.55, 0.75, -1.9, lie, () =>
          f.shaft([0.3, 0.36, 2.2], [0, 0, 0], 'sand', { seg: 10 }),
        );
        f.bar(V(k * 0.25, 1.9, 1.3), V(k * 0.25, 0.4, 2.8), 0.13, 'sand');
        f.bar(V(k * 0.2, 2, 1.3), V(k * 0.75, 2.4, 0.9), 0.1, 'iron');
        f.bar(V(k * 0.6, -0.3, -1.4), V(k * 0.6, -0.3, 1.4), 0.12, 'iron');
        f.bar(V(k * 0.6, -0.3, 0.6), V(k * 0.2, 0.7, 0.5), 0.1, 'iron');
      }
      f.at(0, 0.45, 2.4, lie, () => f.shaft([0.34, 0.24, 1.1], [0, 0, 0], 'sand', { seg: 10 }));
      f.shaft([0.22, 0.22, 0.2], [0, 1.7, 1.6], c() < 0.5 ? 'neon' : 'iron', { seg: 8 });
    },
  );
}
