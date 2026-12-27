/**
 * The old-school Tommy gun (docs/specs/drive-mafia-made-men.md): walnut stock and grips, blued steel,
 * a finned barrel, and the round drum. Asked 2026-12-27: "that old school Tommy gun".
 *
 * It lies along z with the muzzle ahead, its underside down -y. The top of the pistol grip is at the
 * origin; it is held by two hands that close round y.
 */

import { body, carve, egg, rod, type Solid, skinOf } from '@/components/dali/solids';
import { box } from '@/components/pirates/paint';
import { type Coat, PI, type Smith, V } from '@/components/tower/smith';
import { M } from './skin';

/** Where the middle of each hand goes. */
export const GRIP = V(0, -0.045, -0.012);
export const FOREGRIP = V(0, -0.035, 0.335);
export const MUZZLE = V(0, 0.045, 0.645);

const LINE = 0.045;

const PISTOL: Solid = body([
  [rod([0, 0.0, 0.0], [0, -0.1, -0.034], 0.021, 0.0235), 0],
  [egg([0, -0.118, -0.04], [0.023, 0.014, 0.031]), 0.02],
]);
/** Four hollows for the fingers down the front of a grip. */
const grooved =
  (f: Solid, z: number, slant: number): Solid =>
  (x, y, g) => {
    let d = f(x, y, g);
    for (let i = 0; i < 4; i++) {
      const c = -0.022 - i * 0.023;
      d = carve(d, -(Math.hypot(y - c, g - z - c * slant) - 0.0125), 0.007);
    }
    return d;
  };
const FORE: Solid = body([
  [rod([0, 0.012, 0.335], [0, -0.092, 0.327], 0.02, 0.022), 0],
  [box([0, 0.016, 0.335], [0.021, 0.013, 0.06], 0.01), 0.018],
]);
const STOCK: Solid = body([
  [rod([0, 0.02, -0.085], [0, -0.012, -0.17], 0.021, 0.024), 0],
  [box([0, -0.052, -0.3], [0.02, 0.052, 0.075], 0.018), 0.09],
  [rod([0, -0.008, -0.17], [0, -0.03, -0.36], 0.022, 0.021), 0.05],
]);

/** `trim` is gold for a boss: the drum's face, the fins, the plate on the butt. */
export function tommyGun(m: Smith, trim: Coat = M.steel) {
  const h = m.fine > 0.6 ? 0.0042 : 0.011;
  const wood = (f: Solid, lo: [number, number, number], hi: [number, number, number]) =>
    m.add(skinOf(f, lo, hi, h), M.walnut);
  wood(grooved(PISTOL, 0.022, 0.34), [-0.04, -0.15, -0.09], [0.04, 0.035, 0.04]);
  wood(grooved(FORE, 0.359, 0.08), [-0.04, -0.13, 0.26], [0.04, 0.045, 0.41]);
  wood(STOCK, [-0.045, -0.13, -0.4], [0.045, 0.06, -0.05]);
  m.block([0.04, 0.115, 0.009], V(0, -0.054, -0.379), trim, 0.3);

  // The receiver, its rounded top, and the frame under it.
  m.block([0.044, 0.042, 0.29], V(0, LINE, 0.065), M.blued, 0.16);
  m.bar(V(0, LINE + 0.013, -0.075), V(0, LINE + 0.013, 0.205), 0.02, 0.02, M.blued, 20);
  m.block([0.036, 0.034, 0.2], V(0, 0.012, 0.03), M.blued, 0.2);
  m.bar(V(0, LINE + 0.03, 0.09), V(0, LINE + 0.054, 0.09), 0.0085, 0.0115, trim, 14);
  m.block([0.02, 0.022, 0.012], V(0, LINE + 0.038, -0.05), M.blued, 0.25);
  // The port, a selector and two pins.
  m.block([0.004, 0.015, 0.06], V(-0.022, LINE + 0.004, 0.12), M.steel, 0.2);
  m.both((s) => {
    for (const z of [-0.03, 0.03])
      m.at(V(s * 0.0185, 0.012, z), [0, 0, 0], () => m.ball(0.0062, trim, V(), V(0.5, 1, 1)));
  });
  // Trigger and its guard.
  m.tube(
    [V(0, -0.002, 0.082), V(0, -0.036, 0.075), V(0, -0.04, 0.045), V(0, -0.028, 0.022)],
    0.0038,
    M.blued,
    { seg: 20, sides: 8 },
  );
  m.tube([V(0, 0.0, 0.052), V(0, -0.015, 0.056), V(0, -0.026, 0.05)], 0.0036, trim, { seg: 8 });

  // The barrel: cooling fins, bare steel, and the slotted brake.
  m.bar(V(0, LINE, 0.2), V(0, LINE, 0.6), 0.0135, 0.0105, M.blued, 20);
  const fins: [number, number][] = [];
  const n = 20;
  for (let i = 0; i <= n; i++) {
    const z = 0.215 + (i / n) * 0.2;
    const r = 0.0235 - 0.005 * (i / n);
    fins.push([0.013, z], [r, z + 0.0012], [r, z + 0.0048], [0.013, z + 0.006]);
  }
  m.at(V(0, LINE, 0), [PI / 2, 0, 0], () => m.turned(fins, M.blued, 28, 0.5));
  m.at(V(0, LINE, 0.56), [PI / 2, 0, 0], () =>
    m.turned(
      [
        [0.011, 0],
        [0.017, 0.003],
        [0.0185, 0.03],
        [0.0185, 0.078],
        [0.016, 0.083],
        [0.0085, 0.083],
        [0.0085, 0.06],
        [0, 0.06],
      ],
      M.blued,
      28,
    ),
  );
  for (let i = 0; i < 4; i++)
    m.block([0.024, 0.005, 0.0055], V(0, LINE + 0.0172, 0.583 + i * 0.0125), M.glass, 0.1);
  m.block([0.005, 0.02, 0.013], V(0, LINE + 0.026, 0.63), M.blued, 0.2);

  drum(m, trim);
}

/** Fifty rounds, wound up with a key. Its flat face looks the way the gun does. */
function drum(m: Smith, trim: Coat) {
  const [r, half] = [0.1, 0.029];
  m.at(V(0, -0.078, 0.158), [PI / 2, 0, 0], () => {
    m.turned(
      [
        [0, -half],
        [r * 0.9, -half],
        [r * 0.97, -half * 0.8],
        [r, -half * 0.55],
        [r * 0.985, -half * 0.4],
        [r * 0.985, half * 0.4],
        [r, half * 0.55],
        [r * 0.97, half * 0.8],
        [r * 0.9, half],
        [r * 0.84, half],
        [r * 0.82, half * 0.8],
        [r * 0.44, half * 0.8],
        [r * 0.42, half],
        [r * 0.3, half * 1.06],
        [0, half * 1.06],
      ],
      M.blued,
      64,
    );
    m.turned(
      [
        [r * 0.8, half * 0.78],
        [r * 0.79, half * 0.98],
        [r * 0.72, half * 0.98],
        [r * 0.71, half * 0.78],
      ],
      trim,
      64,
    );
  });
  m.at(V(0, -0.078, 0.158 + half), [0, 0, 0], () => {
    // Pressed ribs, and the winding key.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + 0.2;
      const p = (k: number) => V(Math.cos(a) * r * k, Math.sin(a) * r * k, -0.005);
      m.bar(p(0.46), p(0.7), 0.0048, 0.0042, M.blued, 8);
    }
    m.at(V(0, 0, 0.004), [0, 0, 0.5], () => {
      m.ball(0.013, trim, V(), V(1, 1, 0.6));
      m.bar(V(-0.027, 0, 0.004), V(0.027, 0, 0.004), 0.0058, 0.0058, trim, 10);
      m.both((s) => m.ball(0.0085, trim, V(s * 0.027, 0, 0.004), V(1, 1, 0.7)));
    });
  });
  m.block([0.034, 0.03, 0.05], V(0, 0.012, 0.158), M.blued, 0.2);
}
