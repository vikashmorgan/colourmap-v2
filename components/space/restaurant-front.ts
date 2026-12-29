/**
 * The ground floor of the mafia restaurant on the neon street (docs/specs/drive-mafia-restaurant.md).
 * The quiet house of the street: no neon and no sign. Dark wood, half curtains with a low light over
 * them, hats against that light, and one lamp above the door.
 */

import * as THREE from 'three';
import { HALF, TAU, type TownForge, V } from './town-kit';

const WOOD = '#5a3220';
const DARK = '#120c0a';
const CLOTH = '#8a1c24';
const GREEN = '#1c2a1c';
/** The way in: its middle is the front's middle, half its width and its height (m). */
const DOOR = { half: 1.7, high: 4.5 };
/** The windows: how far their middle is from the door's, their size, and the top of the curtain. */
const GLASS = { off: 8.4, wide: 9.4, foot: 1.2, high: 3.3, curtain: 2.75 };

/** The room's light: old lamps, not neon. */
const GLOW = new THREE.Color('#c47a34').multiplyScalar(0.8);
function lit(m: TownForge, size: [number, number, number], [x, y, z]: [number, number, number]) {
  const g = new THREE.BoxGeometry(...size).translate(x, y + size[1] / 2, z);
  const own = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < own.length; i += 3) own.set([GLOW.r, GLOW.g, GLOW.b], i);
  m.add(g, 'window', own);
}

/** Somebody at a table with a hat on, seen against the light: shoulders, a head, a brim, a crown. */
function guest(m: TownForge, z: number, up: number) {
  const x = -1.25;
  m.shaft([0.66, 0.4, 0.8], [x, 2 + up, z], 'iron', { seg: 12 });
  m.shaft([0.2, 0.24, 0.55], [x, 2.75 + up, z], 'iron', { seg: 12 });
  m.shaft([0.46, 0.44, 0.04], [x, 3.24 + up, z], 'iron', { seg: 16 });
  m.shaft([0.28, 0.21, 0.24], [x, 3.27 + up, z], 'iron', { seg: 12 });
}

/** A window with half a curtain on a brass rod, and the room's low light over it. */
function curtained(m: TownForge, z: number, hats: readonly [number, number][]) {
  const { wide, foot, high, curtain } = GLASS;
  lit(m, [0.1, high, wide], [-1.6, foot, z]);
  for (const s of [-1, 1]) lit(m, [1.1, high, 0.1], [-1.1, foot, z + s * (wide / 2 - 0.05)]);
  m.dyed(DARK, () => {
    m.box([1.7, 0.2, wide + 0.4], [-0.85, foot + high, z], 'iron');
    for (const [dz, up] of hats) guest(m, z + dz, up);
  });
  // The cloth hangs in folds, one beside the other.
  m.dyed(CLOTH, () => {
    const n = Math.floor(wide / 0.3);
    for (let i = 0; i < n; i++) {
      const at = z + ((i + 0.5) / n - 0.5) * (wide - 0.3);
      const x = -0.55 + (i % 2) * 0.12;
      m.bar(V(x, foot, at), V(x, curtain, at), 0.34, 'sand', 6);
    }
  });
  m.bar(V(-0.45, curtain, z - wide / 2), V(-0.45, curtain, z + wide / 2), 0.07, 'copper', 6);
  m.dyed(WOOD, () => {
    for (const u of [-0.5, -1 / 6, 1 / 6, 0.5])
      m.box([0.2, high, 0.2], [-0.05, foot, z + u * wide], 'sand', { plate: 3 });
    m.box([0.2, 0.16, wide], [-0.05, foot + high * 0.74, z], 'sand', { plate: 3 });
  });
  m.lamp(0.6, foot + high * 0.8, z, 8, 1.1, 0);
}

/** Two leaves of dark wood, each with a tall pane, and brass to pull them by. */
function doors(m: TownForge, wood: TownForge) {
  const { half, high } = DOOR;
  for (const s of [-1, 1]) {
    const z = (s * half) / 2;
    wood.dyed(WOOD, () =>
      wood.box([0.16, high, half - 0.06], [-0.5, 0.1, z], 'sand', { plate: 4 }),
    );
    lit(m, [0.06, 2.3, 0.84], [-0.4, 1.75, z]);
    m.dyed(DARK, () => {
      for (const dz of [-0.46, 0.46]) m.box([0.12, 2.5, 0.08], [-0.38, 1.65, z + dz], 'iron');
      for (const y of [1.65, 2.9, 4.07]) m.box([0.12, 0.08, 1], [-0.38, y, z], 'iron');
      m.box([0.1, 0.9, 0.95], [-0.4, 0.45, z], 'iron');
    });
    m.bar(V(-0.25, 1.5, s * 0.16), V(-0.25, 2.5, s * 0.16), 0.08, 'copper', 6);
  }
  m.dyed('#6a5a4a', () => m.box([1.6, 0.12, half * 2 + 0.8], [0.1, 0, 0], 'sand', { plate: 2 }));
}

/** A small tree cut to a point, in a pot. */
function cypress(m: TownForge, z: number) {
  m.dyed('#6a3424', () =>
    m.shaft([0.34, 0.46, 0.8], [0.62, 0, z], 'copper', { seg: 14, plate: 1 }),
  );
  m.dyed(GREEN, () => {
    m.shaft([0.46, 0.34, 0.9], [0.62, 0.78, z], 'sand', { seg: 9, plate: 0.6 });
    m.shaft([0.36, 0.05, 1.5], [0.62, 1.6, z], 'sand', { seg: 9, plate: 0.6 });
  });
}

/** The whole ground floor `w` wide and `high` to the floor over it, looking along +x. */
export function restaurantFront(m: TownForge, wood: TownForge, w: number, high: number) {
  const { off, wide, foot } = GLASS;
  // The wood under the windows, between them and over it all.
  wood.dyed(WOOD, () => {
    for (const s of [-1, 1]) {
      wood.box([1.7, foot, wide + 0.4], [-0.85, 0, s * off], 'sand', { plate: 2.4 });
      wood.box([1.7, high - 1, 1.6], [-0.85, 0, s * (DOOR.half + 1)], 'sand', { plate: 2.4 });
      wood.box([1.7, high - 1, 1.4], [-0.85, 0, s * (w / 2 - 1.7)], 'sand', { plate: 2.4 });
    }
    wood.box([1.9, high - 4.5, w - 1.8], [-0.85, 4.5, 0], 'sand', { plate: 3 });
  });
  m.dyed(DARK, () => m.box([0.3, DOOR.high + 0.2, DOOR.half * 2 + 0.4], [-0.8, 0, 0], 'iron'));
  m.box([0.5, 0.4, w], [0.15, high - 0.4, 0], 'burnt');
  // Two thin lines of old brass along the wood.
  for (const y of [4.72, high - 0.62]) m.box([0.05, 0.05, w - 2.2], [0.12, y, 0], 'copper');
  curtained(m, -off, [
    [-2.4, 0],
    [-0.7, -0.12],
    [2.9, 0.06],
  ]);
  curtained(m, off, [[1.9, 0]]);
  doors(m, wood);
  for (const s of [-1, 1]) cypress(m, s * (DOOR.half + 1));
  // A short plain awning over the door, and the lamp under its edge.
  const reach = DOOR.half + 0.9;
  m.sail(
    [V(0.1, 5.5, -reach), V(0.1, 5.5, reach), V(1.9, 4.75, reach), V(1.9, 4.75, -reach)],
    0.08,
    'wine',
  );
  for (const s of [-1, 1]) m.bar(V(0.1, 4.7, s * reach), V(1.9, 4.75, s * reach), 0.05, 'iron');
  m.bar(V(1.9, 4.75, -reach), V(1.9, 4.75, reach), 0.05, 'iron');
  m.bar(V(0.9, 5.1, 0), V(0.9, 4.62, 0), 0.04, 'iron');
  m.shaft([0.3, 0.08, 0.2], [0.9, 4.5, 0], 'copper', { seg: 12 });
  m.at(0.9, 4.44, 0, 0, () => m.hoop(0.28, 0.03, 0, 'copper', 0, TAU, 16));
  m.add(new THREE.SphereGeometry(0.17, 10, 8).rotateX(HALF).translate(0.9, 4.4, 0), 'window');
  m.lamp(1.3, 4.1, 0, 11, 3, 0);
}
