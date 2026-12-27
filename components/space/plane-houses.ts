/**
 * The Rebels' houses, each made of a piece of a plane (docs/specs/drive-towns.md, "The Rebel town").
 * All of them stand with their front on +x at x 0, `w` wide across z.
 */

import * as THREE from 'three';
import {
  body,
  engine,
  fin,
  halfRound,
  LINING,
  PAINTED,
  pane,
  STEEL,
  steel,
  wing,
} from './plane-parts';
import { HALF, type Smoke, TAU, type TownForge, V, wallLamp } from './town-kit';

type R = () => number;

/** A door in warm light, `h` high. */
function way(f: TownForge, x: number, z: number, w = 2, h = 3.4) {
  f.box([0.14, h + 0.3, w + 0.6], [x, 0, z], 'iron');
  f.box([0.18, h, w], [x + 0.03, 0, z], 'window');
  f.lamp(x + 2, 1.9, z, 12, 1.6, 0);
}

function chimney(f: TownForge, x: number, y: number, z: number, smoke: Smoke[]) {
  f.shaft([0.24, 0.24, 3], [x, y, z], 'iron', { seg: 10 });
  f.shaft([0.46, 0.1, 0.4], [x, y + 3.2, z], 'iron', { seg: 10 });
  smoke.push({ at: f.where(x, y + 3.4, z), wide: 0.8, high: 14 });
}

/** A round hangar, its two great doors rolled open, and what is left of a plane on its roof. */
export function hangar(
  f: TownForge,
  w: number,
  d: number,
  top: 'fin' | 'wing' | 'bare',
  r: R,
  smoke: Smoke[],
) {
  const rad = w / 2;
  const band = Math.floor(r() * 3);
  body(f, V(0, 0, 0), V(-d, 0, 0), () => rad, [Math.round(d / 2.4), 14], {
    from: -0.25,
    to: 0.25,
    dye: (i, j) => (i === band ? PAINTED : steel(i, j)),
    lining: LINING,
  });
  for (let k = 0; k <= 3; k++)
    f.at(
      -0.05 - (k * (d - 0.1)) / 3,
      0,
      0,
      new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF),
      () => f.hoop(rad + 0.05, 0.13, 0, 'burnt', 0, TAU, 36),
    );
  // Its front, set back under the edge, with a gap in the middle where the light comes out.
  const face = (x: number, k: number, colour: string) =>
    f.dyed(colour, () => f.add(halfRound(rad * k).translate(x, 0, 0), 'sand'));
  face(-1.1, 0.985, STEEL[1]);
  const open = w * 0.36;
  const h = rad * 0.68;
  f.box([0.2, h, open], [-1, 0, 0], 'deep');
  for (const s of [-1, 1]) {
    f.dyed(PAINTED, () =>
      f.box([0.24, h + 0.2, open * 0.46], [-0.72, 0, s * open * 0.74], 'sand', { plate: 1.5 }),
    );
    f.box([0.3, h, 0.22], [-0.8, 0, s * open * 0.5], 'iron');
  }
  f.box([0.3, 0.26, w * 0.84], [-0.7, h + 0.2, 0], 'iron');
  for (const z of [-0.2, 0, 0.2])
    f.at(
      -1.05,
      rad * 0.82,
      z * rad,
      new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF),
      () => {
        f.shaft([rad * 0.085, rad * 0.085, 0.14], [0, 0, 0], 'window', { seg: 16 });
      },
    );
  f.lamp(1.6, 2, 0, 14, 1.9, 0);
  f.lamp(-0.2, h + 0.6, 0, 9, 1.1, 3);
  const back = new THREE.ShapeGeometry(
    new THREE.Shape(
      Array.from({ length: 29 }, (_, i) => {
        const a = Math.PI * (i / 28);
        return new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad);
      }),
    ),
  );
  f.add(back.rotateY(-HALF).translate(-d + 0.1, 0, 0), 'burnt');
  if (top === 'fin') fin(f, -d * 0.55, rad * 0.98, 0, 8 + 2 * r());
  if (top === 'wing')
    wing(
      f,
      { at: V(-d * 0.18, rad * 0.94, -w * 0.72), back: V(-d * 0.42, 0.5, 0), thick: 0.42 },
      { at: V(-d * 0.42, rad * 1.24, w * 0.86), back: V(-d * 0.24, 0.3, 0), thick: 0.2 },
      [8, 6],
    );
  if (r() < 0.6) chimney(f, -d * 0.8, rad * 0.8, rad * 0.4, smoke);
}

/** A jet engine lying where it fell, half in the sand: somebody lives behind its fan. */
export function jetHouse(f: TownForge, w: number, r: R, smoke: Smoke[]) {
  const rad = w * 0.46;
  const long = 10 + 2 * r();
  engine(f, V(0.7, rad * 0.8, 0), V(1, 0.05, 0), rad, long, { gate: true });
  way(f, -rad * 0.62, 0, 1.8, 3);
  f.box([rad * 0.8, 0.24, rad * 1.1], [0.1, -0.06, 0], 'burnt', { plate: 1.4 });
  f.lamp(0.6, rad * 0.8, 0, 13, 1.8, 0);
  f.box([1.6, 2.6, 0.7], [-long * 0.4, rad * 1.72, 0], 'burnt', { taper: 0.7 });
  chimney(f, -long * 0.62, rad * 1.5, rad * 0.3, smoke);
  // Its cowling came off, and leans on it.
  f.dyed(STEEL[2], () =>
    f.at(0.9, 0, rad * 1.02, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.28), () =>
      f.box([2.6, 3.1, 0.12], [0, -0.2, 0], 'sand', { plate: 1.3 }),
    ),
  );
}

/** An engine stood on end: a round tower of two floors, its mouth to the sky. */
export function jetTower(f: TownForge, w: number, r: R) {
  const rad = w * 0.4;
  const high = 11 + 2.5 * r();
  const at = V(-rad * 1.05, high, 0);
  engine(f, at, V(0, 1, 0), rad, high * 1.02, { lit: false });
  const wall = {
    at: (u: number, v: number) =>
      V(at.x + Math.sin(v * TAU) * rad * 0.99, u * high, Math.cos(v * TAU) * rad * 0.99),
    mid: (u: number) => V(at.x, u * high, 0),
  };
  way(f, -rad * 0.12, 0, 1.8, 3.2);
  for (const v of [0.13, 0.25, 0.37]) pane(f, wall, 0.62, v, 0.7);
  // A gallery all the way round it, and a ladder.
  f.at(at.x, 0, 0, 0, () => {
    f.shaft([rad * 1.34, rad * 1.34, 0.2], [0, high * 0.42, 0], 'burnt', { seg: 28, plate: 1.4 });
    for (const y of [0.9, 1.7]) f.hoop(rad * 1.3, 0.05, high * 0.42 + y, 'iron', 0, TAU, 32);
    f.round(10, () =>
      f.bar(V(rad * 1.3, high * 0.42, 0), V(rad * 1.3, high * 0.42 + 1.7, 0), 0.06, 'iron'),
    );
    f.round(
      8,
      () => f.bar(V(rad * 1.28, high * 0.42, 0), V(rad * 0.84, high * 0.2, 0), 0.1, 'iron'),
      0.4,
    );
  });
  f.lamp(0.6, high * 0.4, 0, 12, 1.4, 3);
  for (const s of [-1, 1]) fin(f, at.x, 0.5, s * rad * 0.9, 4.2, -s * HALF);
}

/** One whole wing for a roof, over a low round-cornered house, with an engine still under it. */
export function wingHouse(f: TownForge, w: number, d: number, r: R, smoke: Smoke[]) {
  const [a, b] = [d / 2, w * 0.46];
  const h = 4.6;
  const oval = (x: number) => Math.sign(x) * Math.abs(x) ** 0.62;
  const band = r() < 0.5 ? 0 : 1;
  round(f, a, b, h, oval, band);
  way(f, -0.02, w * 0.2, 1.9, 3.2);
  f.box([0.16, 1.5, w * 0.34], [-0.02, 1.8, -w * 0.14], 'iron');
  f.box([0.2, 1.24, w * 0.31], [0, 1.93, -w * 0.14], 'window');
  const lean = r() < 0.5 ? 1 : -1;
  const y = (z: number) => h + 0.95 + lean * z * 0.09;
  const [z0, z1] = [-w * 0.66, w * 0.66];
  const big = lean > 0 ? z0 : z1;
  const small = lean > 0 ? z1 : z0;
  wing(
    f,
    { at: V(3.1, y(big), big), back: V(-d - 5, 0.5, 0), thick: 0.62 },
    { at: V(1.4, y(small), small), back: V(-d * 0.62, 0.3, 0), thick: 0.26 },
    [9, 8],
  );
  for (const z of [-w * 0.4, w * 0.4]) f.bar(V(2.2, 0, z), V(1.8, y(z), z), 0.13, 'iron');
  engine(f, V(3.3, y(big * 0.62) - 1.75, big * 0.62), V(1, 0, 0), 1.15, 3.8);
  if (r() < 0.7) chimney(f, -d * 0.7, h + 0.8, small * 0.4, smoke);
  wallLamp(f, 0.1, 4, w * 0.02);
}

/** The house under a wing: a wall that goes round without a corner. */
function round(
  f: TownForge,
  a: number,
  b: number,
  h: number,
  oval: (x: number) => number,
  band: number,
) {
  const n = 22;
  for (let i = 0; i < n; i++) {
    const p = (k: number) => {
      const t = (k / n) * TAU;
      return V(-a + oval(Math.cos(t)) * a, 0, oval(Math.sin(t)) * b);
    };
    const [p0, p1] = [p(i), p(i + 1)];
    const mid = p0.clone().lerp(p1, 0.5);
    const run = p1.clone().sub(p0);
    f.at(mid.x, 0, mid.z, Math.atan2(run.x, run.z), () => {
      for (const [y, tall, colour] of [
        [0, h * 0.34, band ? PAINTED : steel(i, 1)],
        [h * 0.34, h * 0.66, steel(i, 2)],
      ] as const)
        f.dyed(colour, () =>
          f.box([0.16, tall, run.length() + 0.1], [0, y, 0], 'sand', { plate: 1.6 }),
        );
    });
  }
}

/** A small plane that came down along the street: round windows, one wing over the pavement for a
 * porch, the other in the air behind, and its tail. */
export function planeHouse(f: TownForge, w: number, smoke: Smoke[]) {
  const R = 3.5;
  const nose = V(-R, R * 0.86, w * 0.52);
  const tail = V(-R - 0.6, R * 1.02, -w * 0.52);
  const rad = (u: number) =>
    u < 0.22
      ? R * Math.sqrt(Math.max(0.0004, 1 - ((0.22 - u) / 0.222) ** 2.1))
      : R * (1 - 0.62 * Math.max(0, (u - 0.55) / 0.45) ** 1.5);
  const hull = body(f, nose, tail, rad, [18, 16], {
    dye: (i, j) => {
      // The pilot's windows, and a red line from there to the tail.
      if (i === 2 && (j < 3 || j > 12)) return '#e8b46a';
      return i > 2 && (j === 4 || j === 11) ? PAINTED : steel(i, j);
    },
  });
  f.at(nose.x, nose.y, nose.z, 0, () => {
    f.dyed(PAINTED, () => f.add(new THREE.SphereGeometry(0.62, 16, 12), 'sand'));
  });
  for (let k = 0; k < 7; k++) {
    const u = 0.27 + k * 0.07;
    if (k === 3) continue;
    // The side that looks at the street.
    const v = hull.at(u, 0.21).x > hull.at(u, 0.79).x ? 0.21 : 0.79;
    pane(f, hull, u, v, 0.55);
  }
  way(f, 0.02, nose.z + (tail.z - nose.z) * 0.48, 1.8, 3.2);
  const mid = nose.z + (tail.z - nose.z) * 0.42;
  wing(
    f,
    { at: V(-1.6, 5.3, mid + 2.6), back: V(0, 0.2, -6.4), thick: 0.5 },
    { at: V(3.2, 5.7, mid + 1.2), back: V(0, 0.2, -5), thick: 0.36 },
    [3, 8],
  );
  for (const z of [mid + 0.4, mid - 3.2]) f.bar(V(2.6, 0, z), V(2.5, 5.6, z), 0.13, 'iron');
  wing(
    f,
    { at: V(-R - 2, R, mid + 2.6), back: V(0, 0.2, -6.4), thick: 0.6 },
    { at: V(-R - 17, R + 8, mid - 3.4), back: V(0, 0.1, -3), thick: 0.2 },
    [9, 8],
  );
  engine(f, V(-R - 7.5, R + 1, mid + 2.8), V(0, 0, 1), 1.5, 5);
  // Broken off behind the tail, and boarded up.
  f.at(
    tail.x,
    tail.y,
    tail.z + 0.15,
    new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF),
    () => f.shaft([R * 0.37, R * 0.37, 0.12], [0, 0, 0], 'burnt', { seg: 20 }),
  );
  // Its tail: one fin up, and two small wings.
  wing(
    f,
    { at: V(tail.x, R * 1.3, tail.z + 4.4), back: V(0, 0, -4.4), thick: 0.35 },
    { at: V(tail.x, R * 1.3 + 7, tail.z - 0.4), back: V(0, 0, -2.4), thick: 0.14 },
    [5, 6],
  );
  for (const s of [-1, 1])
    wing(
      f,
      { at: V(tail.x + s * 0.8, R * 1.15, tail.z + 2.8), back: V(0, 0, -2.6), thick: 0.24 },
      { at: V(tail.x + s * 4.4, R * 1.5, tail.z + 0.8), back: V(0, 0, -1.6), thick: 0.1 },
      [3, 6],
    );
  chimney(f, -R - 1, R * 1.7, mid - 4.6, smoke);
  f.lamp(1.6, 4.6, mid, 13, 1.5, 3);
}
