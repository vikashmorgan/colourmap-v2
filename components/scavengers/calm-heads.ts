/**
 * Plain iron faces for the Scavengers who fight (docs/specs/drive-scavengers.md, "Plain faces"). Asked
 * 2026-12-29 by Vikash: the skulls are "too aggressive still … too overloaded with information. I was
 * looking for something more simple"; no head floats; "all like rusty metal or dusty chrome". So: one
 * smooth shell, two hollow eyes with a little light far back, a mouth that is only a line, and one thing
 * each that tells them apart from far off.
 */

import * as THREE from 'three';
import { body, type Solid, smooth, V } from '@/components/dali/solids';
import { box, C, mesh } from '@/components/pirates/paint';
import { finish, type RobotHead } from '@/components/robots/head';
import {
  ahead,
  bar,
  bead,
  cog,
  hang,
  ring,
  type Site,
  shop,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import { hole, inside, skin } from './skulls';

const tone = (plate: string, second: string, painted: boolean): Tone => ({
  plate,
  second,
  dark: '#29201a',
  trim: '#7d6248',
  pad: '#3a281c',
  light: null,
  painted,
});
/** The only two metals they are made of. */
export const RUST = tone('#7c5a3e', '#4a2a1a', true);
export const CHROME = tone('#a1968a', '#6f655b', false);
const EMBER = '#ff6a24';

const egg =
  (at: [number, number, number], r: [number, number, number]): Solid =>
  (x, y, z) =>
    (Math.hypot((x - at[0]) / r[0], (y - at[1]) / r[1], (z - at[2]) / r[2]) - 1) * Math.min(...r);

/** A long smooth shell: a high crown, flat cheeks, a narrow chin. */
const shell: Solid = body([
  [egg([0, 0.052, -0.014], [0.074, 0.084, 0.092]), 0],
  [
    (x, y, z) => {
      // Narrower and further back toward the chin.
      const down = Math.max(0, 0.03 - y);
      const k = 1 + 3.2 * down;
      return box([0, -0.03, 0.026], [0.054, 0.066, 0.044], 0.024)(x * k, y, z + 0.16 * down) / k;
    },
    0.028,
  ],
]);
/** Two hollows, their outer corners a little down: tired, not angry. */
const looks: Solid = (x, y, z) => {
  const a = Math.abs(x);
  return egg([0.03, 0.012, 0.086], [0.0185, 0.0125, 0.05])(a, y + 0.22 * (a - 0.03), z);
};
const mouth: Solid = box([0, -0.062, 0.08], [0.023, 0.0016, 0.04], 0.001);

type Build = (s: Site) => void;

function face(s: Site, cut: (d: number, x: number, y: number, z: number) => number) {
  const f: Solid = (x, y, z) => cut(shell(x, y, z), x, y, z);
  const dark = C('#120b08');
  mesh(
    skin(s, f, (x, y, z) =>
      C(s.t.plate)
        .clone()
        .lerp(dark, smooth(0.002, 0.012, inside(shell)(x, y, z))),
    ),
    s.p.skin(s.t.painted),
    s.g,
  );
  return f;
}
/** A small coal far back in each eye. */
function coals(s: Site) {
  for (const q of [-1, 1]) {
    const o = hang(s.g, V(q * 0.03, 0.011, 0.046));
    bead(s, o, 0.0046, V(0, 0, 0), s.p.glow(EMBER, 1.3));
    bead(s, o, 0.013, V(0, 0, 0), s.p.aura(EMBER, 0.32)).castShadow = false;
  }
}
const two: Parameters<typeof face>[1] = (d, x, y, z) =>
  hole(hole(d, looks(x, y, z), 0.005), mouth(x, y, z), 0.0008);
/** A plain round boss where an ear would be. */
const bosses = (s: Site) => {
  for (const q of [-1, 1]) {
    const o = hang(s.g, V(q * 0.066, 0.022, -0.016), V(q, 0, 0));
    turned(
      s,
      o,
      [
        [0, 0.014],
        [0.014, 0.014],
        [0.017, 0.011],
        [0.026, 0.008],
        [0.026, -0.01],
      ],
      s.p.worn(s.t.second, s.t.painted),
      40,
    );
  }
};

const BUILD = {
  /** Nothing but the face. */
  still(s) {
    face(s, two);
    coals(s);
    bosses(s);
  },
  /** One straight slit from side to side. */
  slit(s) {
    face(s, (d, x, y, z) =>
      hole(
        hole(d, box([0, 0.012, 0.08], [0.05, 0.0058, 0.05], 0.004)(x, y, z), 0.003),
        mouth(x, y, z),
        0.0008,
      ),
    );
    bar(s, hang(s.g, V(-0.04, 0.012, 0.05), V(1, 0, 0)), 0.0022, 0, 0.08, s.p.glow(EMBER, 0.9), 8);
    bosses(s);
  },
  /** A low ridge over the crown, from the brow to the nape. */
  ridge(s) {
    face(s, (d, x, y, z) => {
      const over = box([0, 0.06, -0.02], [0.0075, 0.086, 0.104], 0.004)(x, y, z);
      return two(Math.min(d, Math.max(over, d - 0.009, 0.05 - y)), x, y, z);
    });
    coals(s);
    bosses(s);
  },
  /** One round eye in the middle, a gunner's. */
  one(s) {
    face(s, (d, x, y, z) =>
      hole(
        hole(d, Math.max(Math.hypot(x, y - 0.012) - 0.026, 0.03 - z), 0.004),
        mouth(x, y, z),
        0.0008,
      ),
    );
    const eye = hang(s.g, V(0, 0.012, 0.048));
    ring(s, eye, 0.0262, 0.0036, ahead(shell, 0.026, 0.012) - 0.048, s.p.worn(s.t.second));
    const glass = mesh(new THREE.SphereGeometry(0.026, s.p.n(32), s.p.n(18)), s.p.black(), eye);
    glass.scale.z = 0.5;
    glass.position.z = 0.012;
    bead(s, eye, 0.005, V(0, 0, 0.0235), s.p.glow(EMBER, 1.3));
    bosses(s);
  },
  /** The two halves of him do not quite meet. */
  seam(s) {
    face(s, (d, x, y, z) =>
      hole(two(d, x, y, z), Math.max(Math.abs(x) - 0.0013, 0.02 - z), 0.0008),
    );
    coals(s);
    bosses(s);
  },
  /** Their chief: the same calm face, and the rim of a great cog standing behind it. */
  cog(s) {
    face(s, two);
    coals(s);
    bosses(s);
    const o = hang(s.g, V(0, 0.05, -0.062));
    o.rotation.x = -0.1;
    cog(s, o, 0.136, 18, 0.013, s.p.worn('#5a4636', false, 0.45), 3);
  },
} satisfies Record<string, Build>;

export type CalmHead = keyof typeof BUILD;
export const CALM_HEADS = Object.keys(BUILD) as CalmHead[];

export function calmHead(
  name: CalmHead,
  t: Tone,
  env: THREE.Texture | null,
  fine = true,
): RobotHead {
  const g = new THREE.Group();
  // A little big for him, and low on the neck: the face is what one sees of him.
  const skull = hang(g, V(0, -0.012, 0));
  skull.scale.setScalar(1.2);
  const s: Site = { p: shop(env, fine), g: skull as THREE.Group, t };
  BUILD[name](s);
  NECKS.bellows({ ...s, g }, g);
  return finish(g);
}
