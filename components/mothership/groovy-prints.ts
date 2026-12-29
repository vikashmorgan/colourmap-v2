/**
 * What the clothes of the jazz bar guests are printed with (docs/specs/drive-groovy-clothes.md): "shirts
 * not overloaded" (2026-12-29), so each has one idea, in two or three faded colours, with plain cloth
 * around it. A print is a colour for every place on the cloth, painted once into a picture.
 */

import * as THREE from 'three';
import { clamp, ease, mix, noise } from '@/components/mothership/tailor';

export type PrintKind = 'daisy' | 'swirl' | 'waves' | 'vine';
type RGB = readonly [number, number, number];
/**
 * The colour at a place: on the body `x` metres round it from the middle of the front (0.9 is the middle
 * of the back) and y over the waist; on a sleeve round it from the outside, and y under the shoulder.
 */
type Print = (x: number, y: number, sleeve: boolean) => RGB;

/** How much cloth a picture covers (m), and how low it begins. */
export const BODY = { wide: 1.8, high: 0.9, low: -0.27 };
export const SLEEVE = { wide: 0.6, high: 0.8, low: -0.68 };

const rgb = (hex: string): RGB => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const over = (a: RGB, b: RGB, k: number): RGB =>
  k <= 0 ? a : k >= 1 ? b : [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** 1 inside, 0 outside, soft over a millimetre or two of ink. */
const ink = (d: number, soft = 0.0012) => clamp(0.5 - d / (2 * soft));
const chance = (i: number, j: number, k: number) => {
  const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

const CREAM = rgb('#d9c8a4');
const RUST = rgb('#7a4329');
const OCHRE = rgb('#c08a35');
const BROWN = rgb('#4f3122');
const INDIGO = rgb('#3d5a6c');
const WINE = rgb('#74322c');
const OLIVE = rgb('#66693c');

/** Fourteen flowers go round him, so they meet at the back. */
const CELL = BODY.wide / 14;
/** Few flowers, far apart, no two turned the same. */
const daisy: Print = (x, y) => {
  const [i, j] = [Math.floor(x / CELL), Math.floor(y / CELL)];
  let c: RGB = RUST;
  for (let di = -1; di <= 1; di++)
    for (let dj = -1; dj <= 1; dj++) {
      const [p, q] = [i + di, j + dj];
      const own = ((p % 14) + 14) % 14;
      const fx =
        (p + 0.5 + (((q % 2) + 2) % 2) * 0.5 - 0.25 + (chance(own, q, 1) - 0.5) * 0.3) * CELL;
      const fy = (q + 0.5 + (chance(own, q, 2) - 0.5) * 0.3) * CELL;
      const [dx, dy] = [x - fx, y - fy];
      const d = Math.hypot(dx, dy);
      const r = chance(own, q, 3) < 0.3 ? 0.019 : 0.034;
      if (d > r * 1.1) continue;
      const a = Math.atan2(dy, dx) + chance(own, q, 4) * 6;
      const petal = r * (0.5 + 0.5 * Math.abs(Math.cos(a * 4)) ** 0.55);
      c = over(c, CREAM, ink(d - petal));
      c = over(c, OCHRE, ink(d - r * 0.27));
    }
  return c;
};

/** One spiral, dyed by hand: it turns round the heart and pales to the hem. */
const swirl: Print = (x, y, sleeve) => {
  // The back has its own, so there is no seam to see at the sides but a change of hand.
  const behind = !sleeve && Math.abs(x) > 0.45;
  const dx = behind ? x - 0.9 * Math.sign(x) : x;
  const bleed = 0.5 * noise(dx * 14, y * 14, 3) + 0.25 * noise(dx * 45, y * 45, 5);
  if (sleeve) {
    const band = 0.5 + 0.5 * Math.sin((y + 0.012 * bleed) * 62 + bleed * 1.4);
    return over(CREAM, INDIGO, ease(band, 0.35, 0.85) * 0.9);
  }
  const dy = y - (behind ? 0.28 : 0.14);
  const r = Math.hypot(dx, dy * 0.95);
  const arm = 0.5 + 0.5 * Math.sin(Math.atan2(dy, dx) * 3 + r * 33 + bleed * 1.5);
  return over(CREAM, INDIGO, ease(arm, 0.3, 0.8) * mix(1, 0.72, ease(r, 0.1, 0.45)));
};

/** Three stripes that run round him in one long wave; the rest is plain. */
const waves: Print = (x, y, sleeve) => {
  const mid = sleeve ? -0.2 : 0.235 + 0.034 * Math.sin((x / BODY.wide) * Math.PI * 2 * 3 + 0.9);
  let c: RGB = CREAM;
  [BROWN, RUST, OCHRE].forEach((tone, i) => {
    c = over(c, tone, ink(Math.abs(y - mid - (1 - i) * 0.034) - 0.0135));
  });
  return c;
};

/** Plain cloth, and one stitched vine down each side of the opening. */
const vine: Print = (x, y, sleeve) => {
  let c: RGB = CREAM;
  // On a sleeve it goes once round, over the hem.
  const [along, across] = sleeve ? [x, y + 0.545] : [y, Math.abs(x) - 0.105];
  if (!sleeve && (y < -0.04 || y > 0.5)) return c;
  const STEP = 0.075;
  const wave = 0.009 * Math.sin((along / STEP) * Math.PI);
  c = over(c, OLIVE, ink(Math.abs(across - wave) - 0.0016));
  const k = Math.round(along / STEP - 0.5);
  const s = k % 2 ? 1 : -1;
  const [dx, dy] = [along - (k + 0.5) * STEP, across - s * -0.012];
  const d = Math.hypot(dx, dy);
  const petal = 0.0135 * (0.72 + 0.28 * Math.cos(Math.atan2(dy, dx) * 5));
  c = over(c, WINE, ink(d - petal));
  return over(c, OCHRE, ink(d - 0.0042));
};

export const PRINTS: Record<PrintKind, Print> = { daisy, swirl, waves, vine };

/** A picture that tiles, from a colour for each of its dots. */
function picture(w: number, h: number, at: (i: number, j: number) => RGB) {
  const data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) data.set([...at(i, j).map(Math.round), 255], (j * w + i) * 4);
  const t = new THREE.DataTexture(data, w, h);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const printed = new Map<string, THREE.DataTexture>();

/** A shirt's cloth: its print, washed out in places. Made once; a phone gets fewer dots. */
export function printOf(kind: PrintKind, sleeve: boolean, fine: boolean): THREE.DataTexture {
  const key = `${kind} ${sleeve} ${fine}`;
  const had = printed.get(key);
  if (had) return had;
  const { wide, high, low } = sleeve ? SLEEVE : BODY;
  const [w, h] = (sleeve ? [384, 512] : [1280, 640]).map((n) => (fine ? n : n / 2));
  const made = picture(w, h, (i, j) => {
    const [x, y] = [((i + 0.5) / w - 0.5) * wide, low + ((j + 0.5) / h) * high];
    const c = PRINTS[kind](x, y, sleeve);
    const wash = 1 + 0.03 * noise(x * 9, y * 9, 1) + 0.03 * noise(x * 60, y * 60, 2);
    return c.map((v) => clamp(v * wash, 0, 255)) as unknown as RGB;
  });
  printed.set(key, made);
  return made;
}

let ribs: THREE.DataTexture | null = null;
/** Corduroy: soft ribs down the leg. */
export function corduroy(): THREE.DataTexture {
  ribs ??= picture(256, 64, (i, j) => {
    const rib = Math.sin((((i + 0.5) % 6.4) / 6.4) * Math.PI);
    const v = 150 + 92 * rib ** 0.7 + 12 * noise(i * 0.4, j * 0.3, 8);
    return [v, v, v];
  });
  return ribs;
}

let beads: THREE.DataTexture | null = null;
/** A band of glass beads, eight rows of them: small steps in turquoise on cream, a line of rust each side. */
export function beadwork(): THREE.DataTexture {
  const [TURQUOISE, SMOKE] = [rgb('#4f8a86'), rgb('#3a2a20')];
  beads ??= picture(128, 64, (i, j) => {
    const [bi, bj] = [Math.floor(i / 8), Math.floor(j / 8)];
    const up = bj < 4 ? bj : 7 - bj;
    const step = Math.min(bi % 16, 15 - (bi % 16));
    const tone = up === 0 ? RUST : step >> 1 >= 4 - up ? TURQUOISE : CREAM;
    const d = Math.hypot((i % 8) - 3.5, (j % 8) - 3.5);
    return over(SMOKE, tone, clamp((4.4 - d) / 1.2));
  });
  return beads;
}

/** A place on the daisy cloth with nothing on it, for a collar in plain rust. */
export const PLAIN_SPOT: readonly [number, number] = (() => {
  for (let k = 0; ; k++) {
    const [x, y] = [(k % 40) * 0.02 - 0.4, 0.1 + Math.floor(k / 40) * 0.02];
    const clear = [-1, 0, 1].every((i) =>
      [-1, 0, 1].every((j) => daisy(x + i * 0.012, y + j * 0.012, false) === RUST),
    );
    if (clear) return [x, y];
  }
})();
