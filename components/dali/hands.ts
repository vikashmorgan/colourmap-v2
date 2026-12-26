/** Dalí's hands (docs/specs/drive-dali.md): one shut round a handle, one laid flat on his pet. */

import type * as THREE from 'three';
import { egg, melt, type P3, rod, type Solid, skinOf } from './solids';

const join =
  (palm: Solid, fingers: Solid[], wrist: Solid): Solid =>
  (x, y, z) => {
    let d = palm(x, y, z);
    for (const f of fingers) d = melt(d, f(x, y, z), 0.008);
    return melt(d, wrist(x, y, z), 0.02);
  };

/** A fist round a handle that runs along y; the wrist is behind it, at -z. */
export function fist(fine = true): THREE.BufferGeometry {
  const fingers: Solid[] = [];
  for (let i = 0; i < 4; i++) {
    const y = 0.036 - i * 0.022;
    const r = i === 3 ? 0.0105 : 0.0125;
    const knuckles: P3[] = [
      [0.026, y, 0],
      [0.024, y, 0.033],
      [-0.013, y - 0.002, 0.037],
      [-0.022, y - 0.003, 0.012],
    ];
    for (let k = 0; k < 3; k++) fingers.push(rod(knuckles[k], knuckles[k + 1], r));
  }
  fingers.push(
    rod([-0.02, 0.03, -0.012], [-0.034, 0.044, 0.018], 0.0135),
    rod([-0.034, 0.044, 0.018], [-0.014, 0.05, 0.046], 0.0115),
  );
  const f = join(
    egg([0, 0, -0.012], [0.03, 0.046, 0.034]),
    fingers,
    rod([0, -0.002, -0.03], [0, -0.004, -0.085], 0.026, 0.024),
  );
  return skinOf(f, [-0.07, -0.07, -0.12], [0.06, 0.075, 0.07], fine ? 0.0042 : 0.007);
}

/** A hand laid on something: palm down, fingers toward +z, the thumb at +x. */
export function flatHand(fine = true): THREE.BufferGeometry {
  const fingers: Solid[] = [];
  for (let i = 0; i < 4; i++) {
    const x = 0.03 - i * 0.02;
    const long = [0.066, 0.078, 0.072, 0.054][i];
    const r = i === 3 ? 0.009 : 0.0105;
    const mid: P3 = [x * 1.35, 0.006, 0.03 + long * 0.5];
    fingers.push(rod([x, 0, 0.03], mid, r), rod(mid, [x * 1.56, -0.01, 0.035 + long], r * 0.88));
  }
  fingers.push(
    rod([0.03, -0.004, -0.02], [0.062, -0.008, 0.016], 0.013),
    rod([0.062, -0.008, 0.016], [0.066, -0.014, 0.044], 0.0105),
  );
  const f = join(
    egg([0, 0, 0], [0.04, 0.017, 0.046]),
    fingers,
    rod([0, 0, -0.03], [0, 0.004, -0.12], 0.024, 0.027),
  );
  return skinOf(f, [-0.07, -0.05, -0.16], [0.09, 0.04, 0.13], fine ? 0.0045 : 0.0075);
}
