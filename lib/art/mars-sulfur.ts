/**
 * The sulfur lakes over Mars (docs/specs/drive-space.md, "Round 24"). Asked 2026-12-24, with four
 * photographs of real ones: "my idea with the sulfur lakes … more a bit orange, beige rocks around
 * them … also work with the red, always working in harmony … it comes in other areas, not just one";
 * and, that night: "the Green Lakes can be much bigger".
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
  /** How much farther the water spreads over its crusts (0: many small pools). */
  full: number;
  /** What it bends its shore round, as circles on the floor: [x, z, radius]. */
  round: [number, number, number][];
}

export const SULFUR: SulfurField[] = [
  {
    id: 'cliff',
    x: -1935,
    z: -770,
    r: 350,
    seed: 3,
    deep: 0.55,
    full: 0.12,
    // The landed mothership, the magma at the canyon's mouth, and the crystals under the cliff.
    round: [
      [-1590, -900, 95],
      [-1590, -730, 95],
      [-1580, -560, 95],
      [-2290, -990, 30],
      [-2310, -640, 50],
    ],
  },
  { id: 'crater', x: -1550, z: 1800, r: 268, seed: 24, deep: 0.75, full: 0.42, round: [] },
  {
    id: 'domes',
    x: -650,
    z: 1140,
    r: 460,
    seed: 40,
    deep: 0.3,
    full: 0.12,
    // The nearest dome of the city.
    round: [[-170, 1150, 140]],
  },
  {
    id: 'house',
    x: 745,
    z: -935,
    r: 262,
    seed: 46,
    deep: 0.45,
    full: 0.12,
    // The rock house.
    round: [
      [1015, -950, 45],
      [1015, -850, 45],
    ],
  },
  {
    id: 'mesas',
    x: 1850,
    z: -2340,
    r: 420,
    seed: 73,
    deep: 0.65,
    full: 0.2,
    // The feet of the first and the third mesa.
    round: [
      [1350, -2150, 285],
      [2350, -2550, 215],
    ],
  },
];

/** How far the ground round a lake is paled by it (m). */
export const SHORE_REACH = 170;

/**
 * The ground round the water, from the shore outwards. Asked 2026-12-25: "the sand around it gets like
 * yellower or whiter in 3 progressive steps". `to` is how far from the water a step ends (m), `cover`
 * how much of the desert's own sand it hides.
 */
export const SHORE_STEPS = [
  { to: 38, colour: [0.93, 0.82, 0.56], cover: 0.86 },
  { to: 88, colour: [0.87, 0.65, 0.3], cover: 0.66 },
  { to: 145, colour: [0.79, 0.49, 0.18], cover: 0.4 },
] as const;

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

/** How far out a point lies: 0 in the middle, 1 where the field ends, at its rim or at what it bends
 * round. */
export function sulfurFar(f: SulfurField, dx: number, dz: number): number {
  let sum = (Math.hypot(dx, dz) / f.r) ** 6;
  for (const [x, z, r] of f.round) {
    const gap = Math.hypot(f.x + dx - x, f.z + dz - z) - r;
    sum += Math.min(1, Math.max(0, 1 - gap / (f.r * 0.45))) ** 6;
  }
  return Math.min(1, sum ** (1 / 6));
}

/** The field at a point, given from its middle. */
export function sulfurAt(f: SulfurField, dx: number, dz: number): SulfurPoint {
  const far = sulfurFar(f, dx, dz);
  const [u, v] = [(dx / f.r) * 1.9 + f.seed, (dz / f.r) * 1.9 - f.seed];
  // The shore wanders: the noise is itself pushed about by noise.
  const [wu, wv] = [fbm(u * 1.6, v * 1.6) - 0.5, fbm(u * 1.6 + 17, v * 1.6 + 4) - 0.5];
  const lie = fbm(u + wu * 1.5, v + wv * 1.5);
  const shore = (lie - 0.5) * 2.1 + 1.25 * far ** 2.2 - 0.26 - f.full * (1 - far ** 3);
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
