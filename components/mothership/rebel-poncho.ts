/**
 * The Rebels' poncho (docs/specs/drive-mothership.md, "The Rebels"), asked 2026-12-27: "maybe the
 * ponchos have too much information on them. Sometimes more simple, just beige. Maybe with a bit more
 * dirty below or a few holes." One piece of plain cloth over the shoulders, longest in front and
 * behind; the arms carry it when they lift. Its frayed hem and its holes are cut by the shader.
 *
 * In the chest's own space: the waist is at 0, the shoulders at 0.5, the neck hole at 0.6.
 */

import * as THREE from 'three';
import { bent } from '@/components/mothership/bend';
import type { HungLimb } from '@/components/mothership/lantern-suit';
import type { Mats } from '@/components/mothership/metals';
import {
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  sheet,
  sleeve,
  through,
  type Wear,
} from '@/components/mothership/tailor';

export interface PonchoCloth {
  base: string;
  worn: string;
  deep: string;
  /** Two woven bands near the hem, for the few who dress up. */
  band?: string;
  /** Where it has worn through: [round it 0..1 from the front, down it 0..1, how wide (m)]. */
  holes: [number, number, number][];
  /** Without slits: shorter over the arms, which come out under it. */
  whole?: boolean;
}

export const PONCHOS = {
  beige: {
    base: '#a98d68',
    worn: '#cdb48c',
    deep: '#5f482f',
    holes: [
      [0.06, 0.8, 0.02],
      [0.4, 0.72, 0.026],
      [0.93, 0.9, 0.03],
    ],
  },
  sand: {
    base: '#bba27c',
    worn: '#dbc7a2',
    deep: '#6f573a',
    holes: [
      [0.1, 0.9, 0.034],
      [0.58, 0.84, 0.028],
    ],
  },
  dust: {
    base: '#8f7558',
    worn: '#b79c76',
    deep: '#4a3726',
    holes: [[0.9, 0.78, 0.024]],
  },
  /** Beige too, with burgundy bands. */
  banded: {
    base: '#a98d68',
    worn: '#cdb48c',
    deep: '#5f482f',
    band: '#6b2f28',
    holes: [[0.45, 0.86, 0.022]],
  },
} satisfies Record<string, PonchoCloth>;
export type PonchoKind = keyof typeof PONCHOS;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;
/** From the neck to the hem: how far out to the side, how far to the front, and how high (m). */
const SIDE: Point[] = [
  [0.098, 0.625],
  [0.2, 0.61],
  [0.3, 0.578],
  [0.352, 0.46],
  [0.368, 0.3],
  [0.385, 0.1],
];
const FRONT: Point[] = [
  [0.09, 0.6],
  [0.15, 0.56],
  [0.2, 0.46],
  [0.232, 0.3],
  [0.258, 0.08],
  [0.27, -0.2],
];
/** The neck is cut to a V in front (asked 2026-12-27: "a bit of a v-neck, like ponchos usually have"):
 * how far down it goes (of the cloth's length), and how far round it is open. */
const VEE = { deep: 0.36, wide: 0.17 };
/** How wide the band round it is (m). */
const BAND = 0.026;
/** Where the cloth begins, `u` round it from the front. */
export const neck = (u: number) => {
  const off = Math.abs(u - Math.round(u)) / VEE.wide;
  return off < 1 ? VEE.deep * (1 - off) ** 1.3 : 0;
};
/** How long the threads at the hem hang (of its length). */
const FRAY = 0.05;

/** A point on the cloth, `u` round it from the front and `v` down it. */
function drape(seed: number, whole = false) {
  const [side, front] = [through(SIDE), through(FRONT)];
  return (u: number, v: number) => {
    const a = u * TURN;
    // Fuller at its corners than round: there is room for elbows.
    const full = 1 / (Math.abs(Math.sin(a)) ** 2.6 + Math.abs(Math.cos(a)) ** 2.6) ** (1 / 2.6);
    const k = mix(1, full, ease(v, 0.25, 0.7));
    const [s, c] = [Math.sin(a) * k, Math.cos(a) * k];
    const [p, q] = [side(v), front(v)];
    // Folds fall from the shoulders and grow to the hem.
    const low = ease(v, 0.3, 1);
    const fold =
      low * (0.02 * Math.sin(a * 8 + seed) + 0.012 * Math.sin(a * 13 + seed * 2.3)) +
      0.012 * ease(v, 0.1, 0.3) * crease(s * 2 + seed, v * 3, c * 2) +
      0.008 * noise(s * 3 + seed, v * 5, c * 3);
    // A whole one keeps its length to the middle of the front and back.
    const long = whole ? ease(Math.abs(Math.cos(a)), 0.45, 1) : Math.cos(a) ** 2;
    return V(
      s * (p.x + fold),
      mix(p.y, q.y, long) + 0.014 * low * Math.sin(a * 5 + seed),
      c * (q.x + fold),
    );
  };
}

/** The slits the arms come out by: how far round from the front, how wide, and where they begin. */
const SLIT = { at: 0.1, wide: 0.03, from: 0.46 };
/** Whether a place on the cloth lies in one of them. */
export const open = (u: number, v: number) =>
  Math.abs(0.5 - Math.abs(u - 0.5) - SLIT.at) / SLIT.wide < ease(v, SLIT.from, SLIT.from + 0.25);

/** Cuts the holes, the slits and the hem out of the cloth, in its own u and v, so they stay sharp. */
function torn(m: THREE.Material, { holes, whole }: PonchoCloth) {
  const all = holes.map(
    ([u, v, r]) => `gap = min(gap, hole(vec2(${u.toFixed(3)}, ${v.toFixed(3)}), ${r.toFixed(3)}));`,
  );
  m.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec2 aOn;\nvarying vec2 vOn;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvOn = aOn;',
    );
    s.fragmentShader = `varying vec2 vOn;
      float torn(float x){ return fract(sin(x * 91.7) * 4375.5); }
      float hole(vec2 at, float r){
        vec2 d = (vOn - at) * vec2(2.2, 0.8);
        float a = atan(d.y, d.x);
        return length(d) / (r * (1. + .28 * sin(a * 3. + at.x * 40.) + .16 * sin(a * 7.)));
      }
      ${s.fragmentShader}`.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
        float thread = vOn.x * 420.;
        float jag = mix(torn(floor(thread)), torn(floor(vOn.x * 46.) + 7.), .55);
        if (vOn.y > 1. - ${FRAY} * jag) discard;
        float slit = abs(.5 - abs(vOn.x - .5) - ${SLIT.at}) / ${SLIT.wide};
        float ajar = smoothstep(${SLIT.from}, ${SLIT.from + 0.25}, vOn.y);
        if (${whole ? 'false && ' : ''}slit < ajar * (1. + .12 * torn(floor(vOn.y * 90.)))) discard;
        float gap = 9.;
        ${all.join('\n')}
        if (gap < 1.) discard;
        diffuseColor.rgb *= mix(.5, 1., smoothstep(1., 1.35, gap));`,
    );
  };
  m.customProgramCacheKey = () => `poncho-${whole}-${all.join()}`;
}

/** How much of a point goes with the arm it lies on. */
export function lift(x: number, y: number): number {
  return 0.85 * ease(Math.abs(x), 0.17, 0.33) * ease(y, -0.02, 0.3) * (1 - 0.6 * ease(y, 0.5, 0.6));
}

/** Puts one on somebody who stands straight, on the bones of cowboy.ts. */
export function poncho(
  chest: THREE.Group,
  arms: [HungLimb, HungLimb],
  mats: Mats,
  cloth: PonchoCloth,
  seed: number,
  fine = true,
) {
  const at = drape(seed, cloth.whole);
  /** The same in the cloth as it is cut: 0 at the neck, 1 at the hem. It evens out on the way down,
   * so a band lies level. */
  const cut = (u: number, v: number) => v + neck(u) * (1 - v) ** 2.5;
  const [nu, nv] = fine ? [120, 46] : [72, 28];
  const [base, dirt, band] = [cloth.base, '#4b3423', cloth.band].map(
    (c) => new THREE.Color(c ?? cloth.base),
  );
  const c = new THREE.Color();
  const wear: Wear = {
    ...cloth,
    folds: 0.8,
    dye: (u, down) => {
      const v = cut(u, down);
      c.copy(base);
      if (cloth.band && ((v > 0.7 && v < 0.76) || (v > 0.8 && v < 0.82))) c.copy(band);
      // Dirty from the hem up, in stains.
      const s = u * TURN;
      const stain = noise(Math.sin(s) * 3 + seed, v * 6, Math.cos(s) * 3);
      return `#${c.lerp(dirt, 0.75 * ease(v + 0.16 * stain, 0.68, 1.04)).getHexString()}`;
    },
  };
  const g = sheet((u, v) => at(u, cut(u, v)), [nu, nv], wear, true);
  const on = new Float32Array((nu + 1) * (nv + 1) * 2);
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) on.set([i / nu, cut(i / nu, j / nv)], (j * (nu + 1) + i) * 2);
  g.setAttribute('aOn', new THREE.BufferAttribute(on, 2));
  const m = bent(
    chest,
    g,
    mats.weave,
    [chest, arms[0].group, arms[1].group],
    ({ x, y, z }) => {
      // A whole one has no slits to give way: its back hangs on when an arm goes forward.
      const k = lift(x, y) * (cloth.whole ? 1 - 0.8 * ease(-z, -0.02, 0.1) : 1);
      return [
        [0, 1 - k],
        [x > 0 ? 1 : 2, k],
      ];
    },
    'poncho weave',
  );
  // Plain: of the weave only its grain is left, no pattern of yarns.
  const skin = m.material as THREE.MeshStandardMaterial;
  skin.map = null;
  skin.color.setScalar(0.8);
  torn(skin, cloth);
  // For whoever draws a plainer one of it, from afar.
  m.userData.open = cloth.whole ? () => false : open;

  // Under it only the dark of a body, to be seen through a hole.
  const core = new Piece();
  core.add(
    'metal',
    sleeve(
      [
        [0.15, -0.02],
        [0.13, 0.12],
        [0.17, 0.4],
        [0.09, 0.57],
      ],
      [20, 8],
      { base: '#3b2c20' },
      undefined,
      0.8,
    ),
  );
  core.into(chest, mats, 'chest');

  // The neck is bound with a folded band of the same cloth, crossed over at the point of the V.
  const p = new Piece();
  const edge = fine ? 96 : 56;
  const flat = (from: number, to: number) => (u: number, v: number) => {
    const w = mix(from, to, u);
    const lay = at(w, neck(w));
    const down = at(w, neck(w) + 0.05)
      .sub(lay)
      .setLength(BAND * v);
    const out = V(lay.x, 0, lay.z).normalize();
    // Folded over: thick in its middle, its inner edge turned in.
    return lay.add(down).addScaledVector(out, 0.003 + 0.007 * Math.sin(Math.PI * v) - 0.004 * v);
  };
  const binding: Wear = { base: cloth.worn, worn: cloth.worn, deep: cloth.deep, folds: 0.4 };
  p.add('weave', sheet(flat(0, 1), [edge, 6], binding, true));
  p.into(chest, mats, 'neck cloth');
}
