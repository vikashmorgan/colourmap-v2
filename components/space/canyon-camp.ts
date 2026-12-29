/**
 * The small things people put up in the canyon (docs/specs/drive-canyon-race.md, "Where people live"
 * and "The start"): tents, sheds of scrap, little shops with an orange light in them, and hover bikes
 * left standing outside. In the towns' own metres: people stand 3 m tall.
 */

import * as THREE from 'three';
import { settle, V, words } from './canyon-mine';
import type { Dye } from './cloth';
import { type Forge, GLOW, type Glow, type Tone } from './copper';
import { wordWide } from './cyrillic';
import { fires } from './mars-fire';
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
    coarse = false,
  ) {
    super(tones, own, coarse);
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
  if (f.burning.length) group.add(fires(f.burning));
  return settle(group, f, name);
}

/** What lies on a stall. */
export const GOODS = ['#7a4a2c', '#a8763c', '#5a5f58', '#8a3a24', '#c79a5a'];

/** What a tent of the canyon is like: a star of cloth round one mast, a long one over two masts, or
 * skins over a bundle of crossed poles. */
export const TENTS = ['star', 'twin', 'horns'] as const;
export type TentKind = (typeof TENTS)[number];

/** A skin of three corners, pulled tight: its peak, and the two places its hem is tied to. */
function skin(
  f: CampForge,
  peak: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  dye: Dye,
  { sag = 0.3, torn = 0, woven = false } = {},
) {
  const near = (q: THREE.Vector3) => peak.clone().lerp(q, 0.03);
  f.sail([near(a), near(b), b, a], sag, dye, { fine: 0.4, torn, woven });
}

/** A rope from a corner down to its peg, further out from the middle. */
function rope(f: CampForge, from: THREE.Vector3, middle: THREE.Vector3, long: number) {
  const out = from.clone().sub(middle).setY(0).normalize();
  const peg = from.clone().addScaledVector(out, long).setY(0);
  f.bar(from, peg, 0.055, 'sand', 3);
  f.bar(peg.clone().setY(-1.8), peg.clone().addScaledVector(out, 0.18).setY(0.45), 0.13, 'iron');
}

/** A thin three-cornered flag at the top of a pole. */
function pennant(f: CampForge, top: THREE.Vector3, long: number, turn: number, dye: Dye) {
  const tip = top.clone().add(V(Math.cos(turn) * long, -0.5, Math.sin(turn) * long));
  f.sail([top, top.clone().setY(top.y - 0.9), tip], 0.05, dye, { fine: 0.3, loose: 1.4 });
}

/** A tent of stretched three-cornered skins, about `r` wide each way and `h` high, its mouth toward
 * -x with a lamp in it. Its hem is tied by turns low and far out, high and close in, so its outline is
 * all points. Asked 2026-12-28: "the fabric can be a bit less square, more like triangular". */
export function tent(
  f: CampForge,
  r: number,
  h: number,
  seed: number,
  kind: TentKind = TENTS[seed % 3],
) {
  const c = chance(seed * 13 + 5);
  const [own, other] = (
    [
      ['beige', 'madder'],
      ['linen', 'umber'],
      ['faded', 'beige'],
      ['beige', 'faded'],
      ['umber', 'linen'],
    ] as [Dye, Dye][]
  )[seed % 5];
  const torn = seed % 4 === 1 ? 0.45 : 0.1;
  // Where the hem is tied, round from one side of the mouth to the other.
  const ties = (n: number, long: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = Math.PI + 0.42 + (i / (n - 1)) * (Math.PI * 2 - 0.84);
      const far = i % 2 === 0;
      const k = far ? 1.16 + 0.16 * c() : 0.8 + 0.1 * c();
      return V(Math.cos(a) * r * k, far ? 0.25 : 1 + 0.7 * c(), Math.sin(a) * r * k * long);
    });
  const middle = V(0, 0, 0);
  const around = (peakOf: (q: THREE.Vector3) => THREE.Vector3, tied: THREE.Vector3[]) => {
    tied.forEach((a, i) => {
      if (i % 2) f.bar(a.clone().setY(-0.4), a.clone().setY(a.y + 0.25), 0.1, 'iron');
      rope(f, a, middle, a.y < 0.5 ? 0.9 : 2);
      const b = tied[i + 1];
      if (!b) return;
      const [pa, pb] = [peakOf(a), peakOf(b)];
      const look = { sag: 0.25 + 0.2 * c(), torn, woven: i % 3 === 1 };
      skin(f, pa, a, b, i % 3 === 1 ? other : own, look);
      // Where the hem passes from one mast to the other, a skin hangs from the ridge between them.
      if (pa !== pb) skin(f, b, pa, pb, own, { sag: 0.2 });
    });
    // The mouth: its two flaps drawn aside onto slanted poles.
    for (const [q, side] of [
      [tied[0], -1],
      [tied[tied.length - 1], 1],
    ] as const) {
      const pole = V(-r * 1.45, h * 0.46, q.z * 1.25 - side * 0.2);
      f.bar(V(pole.x + 0.5, -0.5, pole.z), pole.clone().setY(pole.y + 0.4), 0.11, 'iron');
      skin(f, peakOf(q), q, pole, other, { sag: 0.35, torn });
      rope(f, pole, middle, 1.5);
    }
  };

  if (kind === 'twin') {
    const [one, two] = [V(0.2, h, -r * 0.62), V(-0.2, h * 0.84, r * 0.66)];
    for (const m of [one, two]) f.bar(V(m.x, -1, m.z), V(m.x, m.y + 0.9, m.z), 0.15, 'iron');
    around((q) => (q.z < 0 ? one : two), ties(11, 1.35));
    // A second, smaller roof thrown over the ridge, its points hanging past it on both sides.
    const over = V(0, h * 0.99, 0.1);
    skin(f, one.clone().setY(h + 0.3), V(-r * 0.86, h * 0.55, -r * 0.5), over, other, { sag: 0.3 });
    skin(f, two.clone().setY(h * 0.9), over, V(-r * 0.9, h * 0.5, r * 0.7), other, { sag: 0.3 });
    pennant(f, one.clone().setY(h + 0.9), 1.9, 0.4 + c(), other);
    pennant(f, two.clone().setY(h * 0.84 + 0.9), 1.5, 0.6 + c(), own);
  } else if (kind === 'horns') {
    // Poles crossed at the neck, their ends standing up past it like horns.
    const neck = V(0.15, h * 0.84, 0);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const foot = V(Math.cos(a) * r * 0.86, -0.4, Math.sin(a) * r * 0.86);
      const end = neck.clone().add(
        neck
          .clone()
          .sub(foot)
          .multiplyScalar(0.3 + 0.24 * c()),
      );
      f.bar(foot, end, 0.13, i % 2 ? 'sand' : 'iron');
      // Rags of skin between some of the horns.
      if (i % 3 === 0) pennant(f, end, 1.3, a + 2, other);
    }
    around(() => neck, ties(9, 1));
    // An outer skirt from half way up, shorter, in the other colour.
    for (let i = 0; i < 4; i++) {
      const a = Math.PI + 0.9 + (i / 3) * (Math.PI * 2 - 1.8);
      const at = (d: number, k: number, y: number) =>
        V(Math.cos(a + d) * r * k, y, Math.sin(a + d) * r * k);
      skin(
        f,
        neck.clone().setY(neck.y + 0.12),
        at(-0.4, 0.82, h * 0.3),
        at(0.4, 0.86, h * 0.26),
        other,
        {
          sag: 0.1,
          torn: 0.5,
        },
      );
    }
  } else {
    const top = V(0.1, h, 0);
    f.bar(V(0.1, -1, 0), V(0.1, h + 1.1, 0), 0.15, 'iron');
    around(() => top, ties(11, 1));
    // A cap of small points over its peak.
    for (let i = 0; i < 6; i++) {
      const at = (k: number) => {
        const a = ((i + k) / 6) * Math.PI * 2;
        return V(Math.cos(a) * r * 0.36 + 0.1, h * 0.68, Math.sin(a) * r * 0.36);
      };
      skin(f, top.clone().setY(h + 0.16), at(0.02), at(0.98), other, { sag: 0.08 });
    }
    pennant(f, V(0.1, h + 1.1, 0), 2, 0.5 + c(), other);
  }
  // Inside: a rug, a chest, and the lamp that makes the skins glow.
  f.dyed('#7d3426', () => f.box([r * 1.1, 1, r * 0.8], [-0.4, -0.9, 0], 'copper'));
  f.box([0.9, 0.8, 1.4], [r * 0.3, 0.1, r * 0.3], 'burnt', { plate: 1 });
  f.shaft([0.2, 0.28, 0.45], [-r * 0.3, h * 0.42, 0], 'neon', { seg: 7 });
  f.lamp(-r * 0.4, h * 0.38, 0, r * 3.4, 1.9, 2.8);
}

/** Shade between a wall and the open: three-cornered sails crossing at different heights from
 * places `high` up on a wall at x = 0 to poles `out` before it, from z0 to z1. */
export function shade(
  f: CampForge,
  [z0, z1]: readonly [number, number],
  high: number,
  out: number,
  seed: number,
) {
  const c = chance(seed * 7 + 3);
  const n = Math.max(2, Math.round((z1 - z0) / 11));
  const step = (z1 - z0) / n;
  const dyes: Dye[] = ['beige', 'linen', 'beige', 'faded', 'madder'];
  // Poles before each bay's middle and, further back and higher, between the bays.
  const pole = (x: number, y: number, z: number) => {
    const top = V(x - 0.5, y, z);
    f.bar(V(x, -3, z), top.clone().setY(y + 0.5), 0.22, 'iron');
    f.bar(top, V(x - 3, -0.4, z + (c() - 0.5) * 3), 0.06, 'sand', 3);
    return top;
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [z0 + i * step, z0 + (i + 1) * step];
    const m = (a + b) / 2 + (c() - 0.5) * step * 0.3;
    const low = pole(-out * (1 + 0.24 * c()), 3.4 + 0.9 * c(), m);
    const side = pole(-out * (0.66 + 0.1 * c()), high * (0.62 + 0.14 * c()), a + step * 0.06);
    // One wide sail from the wall to a point, and a narrower one crossing over it.
    f.sail([V(0, high, a), V(0, high - 0.7, b - step * 0.1), low], 1.3, dyes[(i + seed) % 5], {
      fine: 0.8,
      torn: i % 3 === 1 ? 0.3 : 0,
      woven: i % 2 === 1,
    });
    f.sail(
      [side, V(0, high + 0.5, m), V(-out * 0.52, 4.6 + 0.8 * c(), b + step * 0.2)],
      0.9,
      dyes[(i + seed + 2) % 5],
      { fine: 0.7 },
    );
    f.bar(V(-out * 0.52, -3, b + step * 0.2), V(-out * 0.52, 5.6, b + step * 0.2), 0.2, 'iron');
    // Some hang a pennant from the low point.
    if (i % 2) pennant(f, low.clone().setY(low.y + 0.5), 1.6, Math.PI + c(), 'madder');
  }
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
  const long = wordWide(sign) * 1.4;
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
