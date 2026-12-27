/**
 * The Rebels' wall (docs/specs/drive-towns.md, "The wall"; asked 2026-12-27: "a bit of like a fortress
 * feeling to it, so that it's protected on the sides by like walls and fortresses and defenses"): hull
 * plates on end, towers made of engines with a gun on each, and a gate under a wing. Sand lies halfway
 * up the outside of it (rebel-plan.ts, drift).
 */

import * as THREE from 'three';
import { DOMES, GATE, ringOf, WALLS } from '@/lib/art/rebel-plan';
import { engine, fin, PAINTED, STEEL, wing } from './plane-parts';
import { HALF, TAU, type TownForge, V } from './town-kit';
import { chandelier } from './town-lights';

const HIGH = 10;

/** One length of wall, from x 0 to `long`, its outside toward -z. */
function length(f: TownForge, long: number, i: number) {
  const lean = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.09);
  f.at(0, 0, 0, lean, () => {
    // Plates of a hull, one in five missing its upper half; a red band runs through all of them.
    const low = i % 7 === 3 ? 7.4 : HIGH;
    f.dyed(STEEL[i % 3], () =>
      f.box([long + 0.1, low - 2.2, 1.5], [long / 2, -0.8, 0], 'sand', { plate: 2.6 }),
    );
    f.dyed(PAINTED, () =>
      f.box([long + 0.1, 1.5, 1.7], [long / 2, low - 3, 0], 'copper', { plate: 2.6 }),
    );
    f.dyed(STEEL[(i + 1) % 3], () =>
      f.box([long + 0.1, 1.5, 1.5], [long / 2, low - 1.5, 0], 'sand', { plate: 2.6 }),
    );
    // Teeth along the top: stubs of ribs.
    const n = 3;
    for (let k = 0; k < n; k++)
      f.dyed(k === 1 ? PAINTED : '#6b4a35', () =>
        f.box([1.5, 1.5, 1.1], [((k + 0.5) * long) / n, low, 0], 'burnt', { taper: 0.7 }),
      );
  });
  // Its ribs, leaning on it from inside, and a walk for whoever keeps watch.
  for (const x of [0, long / 2]) f.bar(V(x, -0.6, 4.6), V(x, HIGH - 1.2, 1.2), 0.3, 'iron');
  f.box([long + 0.2, 0.18, 1.9], [long / 2, HIGH - 2.6, 1.9], 'burnt', { plate: 1.2 });
  f.bar(V(0, HIGH - 1.4, 2.8), V(long, HIGH - 1.4, 2.8), 0.06, 'iron');
}

/** A gun with two long barrels on a round foot, looking along +x, its foot at y 0. */
function gun(f: TownForge, k: number) {
  f.shaft([1.7 * k, 2.1 * k, 0.8 * k], [0, 0, 0], 'iron', { seg: 20 });
  f.dyed(PAINTED, () =>
    f.box([3 * k, 1.6 * k, 2.4 * k], [-0.2 * k, 0.8 * k, 0], 'copper', { taper: 0.7 }),
  );
  for (const s of [-1, 1]) {
    f.bar(V(0.6 * k, 1.7 * k, s * 0.6 * k), V(7 * k, 2.5 * k, s * 0.6 * k), 0.24 * k, 'iron');
    f.bar(V(6 * k, 2.38 * k, s * 0.6 * k), V(7.2 * k, 2.53 * k, s * 0.6 * k), 0.36 * k, 'burnt');
  }
}

/** A tower: an engine set on end, a deck round its rim, and a gun or a lamp looking out over the sand. */
export function wallTower(f: TownForge, rad: number, high: number, armed: boolean) {
  engine(f, V(0, high, 0), V(0, 1, 0), rad, high * 1.05, { lit: false });
  f.shaft([rad * 1.35, rad * 1.2, 0.5], [0, high - 0.3, 0], 'burnt', { seg: 28, plate: 1.6 });
  f.hoop(rad * 1.3, 0.09, high + 1.5, 'iron', 0, TAU, 28);
  f.round(10, () => f.bar(V(rad * 1.3, high, 0), V(rad * 1.3, high + 1.5, 0), 0.08, 'iron'));
  f.hoop(rad * 1.08, 0.12, high - 2.2, 'neon', 0, TAU, 28);
  f.at(0, high + 0.2, 0, 0, () => {
    if (armed) return gun(f, rad / 4.4);
    f.bar(V(0, 0, 0), V(0, 3, 0), 0.3, 'iron');
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF - 0.18);
    f.at(0, 3.4, 0, q, () => {
      f.shaft([1.5, 1, 1.8], [0, -0.6, 0], 'iron', { seg: 20 });
      f.shaft([1.3, 1.3, 0.1], [0, 1.2, 0], 'window', { seg: 20 });
    });
    f.lamp(2, 3.4, 0, 26, 1.6, 7);
  });
  f.lamp(rad * 2.4, 5, 0, 24, 1.5, 0);
}

/** The gate: two great engines on end, a wing laid over them, the Rebels' sign and a lamp under it. */
function gate(f: TownForge) {
  const { x, half } = GATE;
  for (const s of [-1, 1]) {
    f.at(x, 0, s * (half + 6), Math.PI, () => wallTower(f, 5.6, 17 + s, true));
    f.at(x - 11, 0, s * (half + 5.4), 0, () => fin(f, 0, 0.6, 0, s > 0 ? 15 : 13, s * 1.2));
  }
  wing(
    f,
    { at: V(x - 4, 17.4, -half - 13), back: V(9, 0.6, 0), thick: 0.9 },
    { at: V(x - 2.4, 19.4, half + 15), back: V(5, 0.4, 0), thick: 0.5 },
    [12, 8],
  );
  f.at(x - 4.8, 21.4, 0, HALF, () =>
    f.dyed(PAINTED, () => {
      f.add(new THREE.TorusGeometry(2.9, 0.2, 6, 44), 'copper');
      f.add(new THREE.TorusGeometry(0.85, 0.2, 6, 26), 'copper');
      f.add(new THREE.TorusGeometry(3.9, 0.15, 6, 50).scale(1, 0.3, 1).rotateZ(0.45), 'copper');
    }),
  );
  f.at(x, 11.4, 0, 0, () => chandelier(f, 1.7, 6.4));
}

/** All of it. */
export function walls(f: TownForge) {
  let n = 0;
  for (const line of WALLS)
    for (let i = 0; i + 1 < line.length; i++, n++) {
      const [a, b] = [line[i], line[i + 1]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Its inside is where the middle of the town lies.
      const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      const { deg } = ringOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      const out = (-deg * Math.PI) / 180;
      const flip = Math.sin(yaw - out) > 0;
      const [from, turn] = flip ? [b, yaw + Math.PI] : [a, yaw];
      const steps = Math.max(1, Math.round(long / 9));
      f.at(from[0], 0, from[1], turn, () => {
        for (let k = 0; k < steps; k++)
          f.at((k * long) / steps, 0, 0, 0, () => length(f, long / steps, n * 3 + k));
      });
      // Where a dome lies on the wall, it is the tower.
      const taken = DOMES.some((d) => Math.hypot(a[0] - d.at[0], a[1] - d.at[1]) < d.r + 8);
      if (i && i % 4 === 0 && !taken)
        f.at(a[0], 0, a[1], (-ringOf(...a).deg * Math.PI) / 180, () =>
          wallTower(f, 4.2, 13.5, i % 8 === 0),
        );
    }
  gate(f);
}
