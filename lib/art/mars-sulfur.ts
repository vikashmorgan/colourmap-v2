/**
 * The sulfur lakes over Mars (docs/specs/drive-space.md, "Round 24"). Asked 2026-12-24, with four
 * photographs of real ones: "my idea with the sulfur lakes … more a bit orange, beige rocks around
 * them … also work with the red, always working in harmony … it comes in other areas, not just one".
 *
 * Pure: where each lake field lies, and one function that says how high the ground stands in it and
 * where the water is. The view (components/space/sulfur.ts) draws exactly what this says.
 */

export interface SulfurField {
  id: string;
  /** Its middle on the floor and how far it reaches (m). */
  x: number;
  z: number;
  r: number;
  seed: number;
  /** Its water: 0 all pale lime, 1 all deep jade. */
  deep: number;
}

export const SULFUR: SulfurField[] = [
  { id: 'cliff', x: -2010, z: -640, r: 210, seed: 3, deep: 0.55 },
  { id: 'crater', x: -1550, z: 1800, r: 250, seed: 24, deep: 0.75 },
  { id: 'domes', x: -620, z: 1150, r: 190, seed: 40, deep: 0.3 },
  { id: 'house', x: 760, z: -860, r: 180, seed: 46, deep: 0.45 },
  { id: 'mesas', x: 1830, z: -2170, r: 175, seed: 73, deep: 0.65 },
];

/** The water's surface over the floor (m). */
export const SULFUR_LEVEL = 0.8;

const fract = (v: number) => v - Math.floor(v);
const hash = (i: number, j: number) => fract(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
const ease = (t: number) => t * t * (3 - 2 * t);
function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(x - i), ease(y - j)];
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  );
}
export const fbm = (x: number, y: number) =>
  noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 9) * 0.16;

export interface SulfurPoint {
  /** How far from the shore: under 0 is water, over it is crust, then bare orange ground. */
  shore: number;
  /** Which pool: under 0.5 is one water, over it the other; right at 0.5 a crust divides them. */
  pool: number;
  /** How high the ground stands over the floor (m). */
  y: number;
}

/** The field at a point, given from its middle. */
export function sulfurAt(f: SulfurField, dx: number, dz: number): SulfurPoint {
  const far = Math.hypot(dx, dz) / f.r;
  const [u, v] = [(dx / f.r) * 1.9 + f.seed, (dz / f.r) * 1.9 - f.seed];
  // The shore wanders: the noise is itself pushed about by noise.
  const [wu, wv] = [fbm(u * 1.6, v * 1.6) - 0.5, fbm(u * 1.6 + 17, v * 1.6 + 4) - 0.5];
  const lie = fbm(u + wu * 1.5, v + wv * 1.5);
  const shore = (lie - 0.5) * 2.1 + 1.25 * far ** 2.2 - 0.26;
  const pool = fbm(u * 1.25 + 40 + wu * 1.2, v * 1.25 + wv * 1.2);
  const wall = Math.exp(-(((pool - 0.5) / 0.022) ** 2));
  // Crust stands up along the shore and along the walls between pools, in low steps behind it.
  const lip = Math.exp(-(((shore - 0.045) / 0.05) ** 2));
  const steps = shore > 0.08 ? Math.min(3, Math.floor((shore - 0.08) / 0.13)) * 1.1 : 0;
  const out = Math.max(0, (far - 0.82) / 0.18);
  const y =
    shore < 0
      ? SULFUR_LEVEL + 2.2 * wall * Math.min(1, -shore * 12) + 2.6 * lip
      : SULFUR_LEVEL + 2.6 * lip + steps + (lie - 0.5) * 5 * Math.min(1, shore * 4);
  // The field comes down level with the sand at its edge.
  const k = ease(Math.min(1, out));
  return { shore, pool, y: y * (1 - k) + 0.5 * k };
}
