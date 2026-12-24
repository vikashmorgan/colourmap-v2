/**
 * The dunes' shape (docs/specs/drive-space.md, "Round 27: one world"): one small square of sand
 * that repeats without a seam, worked out once. The wind blows from the sun's side, so every dune
 * climbs gently toward it and drops steeply behind: lit faces and dark ones, the way real dunes
 * read under a low sun. Pure: no three.js.
 */

/** Samples along each side of the square. */
export const SAND_SIZE = 256;
/** Crests across one square. */
const CRESTS = 4;
/** How steeply the picture's slopes are written, so the steepest just fits in a byte. */
const SLOPE = 0.95;
/** How much of a dune is its long windward side. */
const WINDWARD = 0.85;

const wrap = (i: number, n: number) => ((i % n) + n) % n;

function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Soft noise over the square with `n` cells a side, the same on both edges. */
function noise(u: number, v: number, n: number, seed: number): number {
  const x = u * n;
  const y = v * n;
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - i, y - j];
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const at = (a: number, b: number) => hash(wrap(a, n) + seed, wrap(b, n) + seed * 1.7);
  const top = at(i, j) + (at(i + 1, j) - at(i, j)) * sx;
  const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * sx;
  return top + (low - top) * sy;
}

/** A dune cut through along the wind: 0 at its foot, 1 at its crest, `s` from 0 to 1 downwind. */
export function duneProfile(s: number): number {
  if (s < WINDWARD) {
    const k = s / WINDWARD;
    return k * k * (3 - 2 * k) * 0.35 + k * 0.65;
  }
  const k = (s - WINDWARD) / (1 - WINDWARD);
  return 1 - k * k * (3 - 2 * k);
}

/** The sand's height (0..1) at a place in the square; u runs into the wind. */
export function sandHeight(u: number, v: number): number {
  const bend = (noise(u, v, 3, 5) - 0.5) * 2.2 + (noise(u, v, 7, 11) - 0.5) * 0.7;
  const p = -u * CRESTS + bend;
  const big = 0.3 + 0.7 * noise(u, v, 4, 23);
  return duneProfile(p - Math.floor(p)) * big;
}

/** The square as a picture: red and green its slope along u and v, blue its height, alpha grain. */
export function sandTile(): Uint8Array<ArrayBuffer> {
  const n = SAND_SIZE;
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = sandHeight(i / n, j / n);
  const out = new Uint8Array(n * n * 4);
  const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const at = (a: number, b: number) => h[wrap(b, n) * n + wrap(a, n)];
      const k = (j * n + i) * 4;
      out[k] = byte(0.5 + (at(i + 1, j) - at(i - 1, j)) * SLOPE);
      out[k + 1] = byte(0.5 + (at(i, j + 1) - at(i, j - 1)) * SLOPE);
      out[k + 2] = byte(h[j * n + i]);
      out[k + 3] = byte(0.5 + (hash(i * 1.3 + 7, j * 1.9 + 3) - 0.5) * 0.9);
    }
  return out;
}

/** Metres of desert one square of the picture covers, for the dunes and for the ripples on them. */
export const DUNE_TILE = 1180;
export const RIPPLE_TILE = 74;

/** How far the open desert dips below its floor (m, 0 or less): broad swells under the dunes. */
export function floorDip(x: number, z: number): number {
  const dune = Math.abs(Math.sin(x * 0.004 + Math.sin(z * 0.002) * 1.5));
  const swell = 0.5 + 0.5 * Math.sin(x * 0.0011 - z * 0.0017);
  return -(dune * 22 + swell * 34);
}

/** Places on the dunes' crests, for the sand that streams off them. `far` is how wide a field to
 * look over, `clear` says where the desert is open. Always the same places. */
export function crests(
  n: number,
  far: number,
  wind: [number, number],
  clear: (x: number, z: number) => boolean,
): [number, number][] {
  const out: [number, number][] = [];
  const fract = (v: number) => v - Math.floor(v);
  const high = (x: number, z: number) =>
    sandHeight(
      fract(-(x * wind[0] + z * wind[1]) / DUNE_TILE),
      fract((x * wind[1] - z * wind[0]) / DUNE_TILE),
    );
  for (let i = 0; out.length < n && i < n * 40; i++) {
    let x = (hash(i, 3) * 2 - 1) * far;
    let z = (hash(i, 8) * 2 - 1) * far;
    // Climb to the crest just downwind.
    let h = high(x, z);
    for (let k = 0; k < 30; k++) {
      const next = high(x + wind[0] * 10, z + wind[1] * 10);
      if (next < h) break;
      h = next;
      x += wind[0] * 10;
      z += wind[1] * 10;
    }
    if (h > 0.6 && clear(x, z)) out.push([x, z]);
  }
  return out;
}
