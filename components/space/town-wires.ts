/**
 * What the Rebels bolted on to their planes (docs/specs/drive-towns.md, "The Rebel town"; asked
 * 2026-12-27: "tubes, satellites, dishes up above, cables, elements that add cyberpunk vibe …
 * staircases, maybe 1 or 2 to go behind"). Few and big, with calm between them: one pipeline, a few
 * dishes, two satellites, and long cables from one piece of the ship to the next.
 */

import * as THREE from 'three';
import { DECKS, type Deck } from '@/lib/art/rebel-decks';
import { ringAt } from '@/lib/art/rebel-plan';
import { STEEL } from './plane-parts';
import { HALF, TAU, type TownForge, V } from './town-kit';

type P3 = [number, number, number];

/** A dish on a mast, `rad` wide, its foot at y 0. */
export function dish(f: TownForge, rad: number, h: number) {
  f.truss(V(0, 0, 0), V(0, h, 0), Math.min(2, rad * 0.4), 0.13, 'iron');
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0.6, -0.6));
  f.at(0, h + rad * 0.3, 0, q, () => {
    const bowl = Array.from({ length: 9 }, (_, i): [number, number] => [
      Math.max(0.02, (i / 8) * rad),
      (i / 8) ** 2 * rad * 0.36,
    ]);
    f.dyed(STEEL[2], () => {
      f.turned([...bowl].reverse(), [0, 0.05, 0], 'sand', { seg: 40, plate: 1.7 });
      f.turned(bowl, [0, 0, 0], 'sand', { seg: 40, plate: 1.7 });
    });
    f.hoop(rad, 0.1, rad * 0.36, 'burnt', 0, TAU, 40);
    f.round(3, () => f.bar(V(rad * 0.86, rad * 0.3, 0), V(0, rad * 0.8, 0), 0.07, 'iron'));
    f.shaft([0.3, 0.2, 0.7], [0, rad * 0.75, 0], 'iron', { seg: 10 });
  });
  f.lamp(0, h + rad * 1.35, 0, 6, 0.7, 4, 3);
}

/** An old satellite, its middle at the origin: a steel can, two long wings of cells, one small dish. */
export function satellite(f: TownForge, k: number) {
  f.dyed(STEEL[0], () =>
    f.shaft([1.5 * k, 1.5 * k, 4.4 * k], [0, -2.2 * k, 0], 'sand', { seg: 8, plate: 1.2 * k }),
  );
  f.hoop(1.56 * k, 0.12 * k, 1.1 * k, 'iron', 0, TAU, 8);
  f.hoop(1.56 * k, 0.12 * k, -1.2 * k, 'neon', 0, TAU, 8);
  for (const s of [-1, 1]) {
    f.bar(V(0, 0, s * 1.4 * k), V(0, 0, s * 3 * k), 0.16 * k, 'iron');
    for (const i of [0, 1, 2])
      f.dyed('#33241d', () =>
        f.box([0.14 * k, 2.8 * k, 2.5 * k], [0, -1.4 * k, s * (4.3 + i * 2.7) * k], 'burnt', {
          plate: 0.7 * k,
        }),
      );
    f.bar(V(0.12 * k, 0, s * 3 * k), V(0.12 * k, 0, s * 11 * k), 0.08 * k, 'iron');
  }
  f.dyed(STEEL[2], () =>
    f.turned(
      [
        [1.5 * k, 3.5 * k],
        [0.9 * k, 2.8 * k],
        [0.05 * k, 2.5 * k],
      ],
      [0, 0, 0],
      'sand',
      { seg: 24 },
    ),
  );
  f.bar(V(0, 2.4 * k, 0), V(0, 4 * k, 0), 0.07 * k, 'iron');
}

/** Three cables that go the same way, each hanging a little lower than the last. */
export function cables(f: TownForge, a: P3, b: P3, sag: number, thick = 0.16) {
  for (const [i, k] of [1, 1.12, 1.3].entries())
    f.cable([a[0], a[1] - i * 0.5, a[2]], [b[0], b[1] - i * 0.4, b[2]], sag * k, thick);
}

/** Two fat pipes in the lane behind the north houses, bent round the town with it: in and out of the
 * sand, a ring of light at every joint. */
function pipeline(f: TownForge) {
  const [first, last] = [204, 322];
  for (const [y, r, rad, tone] of [
    [1.35, 62.6, 1.05, STEEL[1]],
    [3.05, 61.5, 0.62, '#8f2d1f'],
  ] as const) {
    const at = (deg: number, high: number): P3 => {
      const [x, z] = ringAt(r, deg);
      return [x, high, z];
    };
    const line = [at(first - 6, -3), at(first - 3, y * 0.7)];
    for (let d = first; d <= last; d += 5.9) line.push(at(d, y));
    line.push(at(last + 3, y * 0.7), at(last + 6, -3));
    f.dyed(tone, () => f.pipe(line, rad, 'copper', 16));
    const lying = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
    for (let d = first + 3; d < last; d += 8.4) {
      const [x, , z] = at(d, y);
      f.at(x, y, z, (-d * Math.PI) / 180, () =>
        f.at(0, 0, 0, lying, () => {
          f.hoop(rad * 1.06, rad * 0.16, 0, 'iron', 0, TAU, 20);
          if (rad > 1) f.hoop(rad * 1.05, 0.07, 0.4, 'neon', 0, TAU, 24);
        }),
      );
      if (rad > 1) continue;
      f.box([0.5, 2.7, 0.5], [x, 0, z], 'iron');
      const [lx, lz] = ringAt(r + 4, d);
      f.lamp(lx, 1.6, lz, 9, 0.9, 0);
    }
  }
}

/** Planks, stringers, legs and railings of one deck or stair. */
export function deck(f: TownForge, d: Deck) {
  if (d.bare) return;
  const [a, b] = [V(...d.a), V(...d.b)];
  const flat = V(b.x - a.x, 0, b.z - a.z);
  const long = flat.length();
  const yaw = Math.atan2(-flat.z, flat.x);
  const rise = b.y - a.y;
  // From here on x runs from a to b.
  f.at(a.x, 0, a.z, yaw, () => {
    const y = (x: number) => a.y + (rise * x) / long;
    const n = Math.max(1, Math.round(long / 0.9));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * long) / n;
      f.box([(long / n) * 0.94, 0.14, d.half * 2], [x, y(x) - 0.14, 0], 'burnt');
    }
    for (const s of [-1, 1]) {
      const z = s * d.half;
      f.bar(V(0, y(0) - 0.22, z), V(long, y(long) - 0.22, z), 0.13, 'iron');
      for (let x = 2; x < long; x += 4.4)
        if (y(x) > 1.6) f.bar(V(x, -0.4, z), V(x, y(x) - 0.2, z), 0.11, 'iron');
      const part = s < 0 ? d.left : d.right;
      if (!part) continue;
      const [x0, x1] = [part[0] * long, part[1] * long];
      for (const h of [0.95, 1.8]) f.bar(V(x0, y(x0) + h, z), V(x1, y(x1) + h, z), 0.06, 'iron');
      const posts = Math.max(1, Math.round((x1 - x0) / 2.6));
      for (let i = 0; i <= posts; i++) {
        const x = x0 + ((x1 - x0) * i) / posts;
        f.bar(V(x, y(x) - 0.2, z), V(x, y(x) + 1.85, z), 0.07, 'iron');
      }
    }
    if (d.shut)
      for (const h of [0.95, 1.8])
        f.bar(V(long, y(long) + h, -d.half), V(long, y(long) + h, d.half), 0.06, 'iron');
    for (let x = 1.5; x < long; x += 9) f.lamp(x, y(x) + 1.2, 0, 8, 0.8, 0);
  });
}

/** All of it, where it stands in the town. */
export function wires(f: TownForge) {
  for (const d of DECKS) deck(f, d);
  pipeline(f);
  // Dishes up on the roofs, and one great one behind the houses.
  for (const [r, deg, y, rad, h, turn] of [
    [44.6, 253, 11.8, 3.6, 3.2, 0.4],
    [44.6, 152, 11.8, 3, 2.6, 2.2],
    [47, 232, 8.4, 2.6, 2, 5],
    [82, 340, 0, 7.6, 15, 0.9],
  ]) {
    const [x, z] = ringAt(r, deg);
    f.at(x, y, z, turn, () => dish(f, rad, h));
  }
  // One satellite on a mast behind the houses; the other hangs over the market, where the cables caught it.
  const [mx, mz] = ringAt(98, 272);
  f.at(mx, 0, mz, 0.5, () => {
    f.truss(V(0, 0, 0), V(0, 19, 0), 1.6, 0.14, 'iron');
    f.at(0, 21, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0.3, 0.2)), () =>
      satellite(f, 0.95),
    );
  });
  const hung: P3 = [76, 44, -30];
  cables(f, [15, 74, 2], hung, 3);
  cables(f, hung, [123, 55, -19], 3);
  f.at(hung[0], hung[1] - 4.5, hung[2], 0.9, () => {
    for (const s of [-1, 1]) f.bar(V(0, 0, s * 1.4), V(0, 4.6, 0), 0.1, 'iron');
    f.at(0, -1, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0, 0.35)), () =>
      satellite(f, 1.3),
    );
  });
  // Long lines out from the tall wing, like the rigging of a ship.
  cables(f, [15, 82, 2], [45, 50, 67], 8, 0.2);
  for (const [deg, r, y] of [
    [226, 101, 19],
    [318, 108, 13],
    [165, 100, 12],
  ] as const) {
    const [x, z] = ringAt(r, deg);
    cables(f, [14, 66, 2], [x, y, z], 13, 0.14);
  }
}
