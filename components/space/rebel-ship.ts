/**
 * The Rebels' mothership (docs/specs/drive-towns.md, "The ship"; asked 2026-12-27, of the freighter with
 * its nose open: "even bigger, like a mothership … with domes above it … the whole cockpit in front,
 * like an Antonov cockpit … avec des gros hublots ronds d'avion … the back of the ship can be on the
 * other side of town … and one big wing vertical, as some kind of a monument"). It broke in three when
 * it came down, and the town grew between the pieces.
 *
 * All of it is in the town's plan: x along the street, y up, z across. The bow lies past the end of the
 * street and looks back down it; a round hold runs in through its nose, and that is the hall.
 */

import * as THREE from 'three';
import { SEATS, STERN, STERN_DOOR, STERN_FLOOR } from '@/lib/art/rebel-decks';
import { DOMES, MIDDLE } from '@/lib/art/rebel-plan';
import { antennaMast, bandDome, portholeDome, stackDome, whips } from './flat-domes';
import { chance } from './mars-land';
import { body, engine, LINING, PAINTED, pane, STEEL, skin, steel, wing } from './plane-parts';
import { fireBowl, HALF, TAU, type TownForge, V } from './town-kit';
import { chandelier } from './town-lights';

export const SHIP = {
  /** The bow: where its nose begins and where it is torn off, how high its middle lies, how thick. */
  bow: { nose: 114, end: 268, y: 28, z: 2, r: 46, round: 54 },
  /** The hold through it: how high its middle lies, how wide it is. */
  hold: { y: 12, r: 30 },
  /** The hall's floor: from its mouth to the wall of the control room, its middle, half its width. */
  hall: { mouth: 130, end: 186, z: 2, half: 23 },
  /** The wing that stands on end. */
  wing: { x: MIDDLE.x, z: MIDDLE.z, high: 104 },
} as const;
const { bow, hold } = SHIP;
const CHROME = STEEL;
const RED = PAINTED;

/** How far behind the tip of its nose the bow is `rad` thick. */
const behind = (rad: number) =>
  bow.round * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, rad / bow.r) ** 2)));
/** On the skin of its nose: `rad` out from its middle, `a` round it from the top. */
const face = (rad: number, a: number, out = 0) =>
  V(
    bow.nose + behind(rad) - out,
    bow.y + Math.cos(a) * (rad + out),
    bow.z + Math.sin(a) * (rad + out),
  );
/** How far out from the middle of the bow the hold cuts its nose, `a` round it. */
const cutAt = (a: number) => {
  const d = bow.y - hold.y;
  return -d * Math.cos(a) + Math.sqrt(hold.r ** 2 - (d * Math.sin(a)) ** 2);
};
/** The edge of its mouth, `v` round the hold. */
function lip(v: number, wide = 1): THREE.Vector3 {
  const [y, z] = [Math.cos(v * TAU) * hold.r, Math.sin(v * TAU) * hold.r];
  const x = bow.nose + behind(Math.hypot(hold.y + y - bow.y, z));
  return V(x, hold.y + y * wide, bow.z + z * wide);
}

/** The whole ship, in its three pieces. */
export function rebelShip(f: TownForge) {
  const r = chance(2712);
  theBow(f, r);
  theStern(f);
  monument(f);
  domes(f);
  hall(f);
}

function theBow(f: TownForge, r: () => number) {
  const line = (j: number, n: number) => {
    const k = Math.abs(((j + 0.5) / n) * 2 - 1);
    return k > 0.4 && k < 0.47;
  };
  // Its nose, from the edge of the mouth back to where it is as thick as it gets.
  const N = 56;
  skin(f, {
    at: (u, v) => {
      const a = v * TAU;
      const from = Math.min(cutAt(a), bow.r - 0.01);
      const s = Math.sqrt(1 - (from / bow.r) ** 2) * (1 - u);
      return face(bow.r * Math.sqrt(1 - s * s), a);
    },
    mid: (u) => V(bow.nose + 20 + 34 * u, bow.y, bow.z),
    plates: [11, N],
    dye: (i, j) => (line(j, N) ? RED : steel(i, j)),
  });
  // Behind it a long round hull that goes down into the dunes, and stops where it tore.
  const at = (u: number, v: number) => {
    const x = bow.nose + bow.round + u * (bow.end - bow.nose - bow.round);
    const down = 16 * Math.max(0, (u - 0.2) / 0.8) ** 1.6;
    return V(x, bow.y - down + Math.cos(v * TAU) * bow.r, bow.z + Math.sin(v * TAU) * bow.r);
  };
  const hull = { at, mid: (u: number) => at(u, 0).lerp(at(u, 0.5), 0.5) };
  skin(f, {
    ...hull,
    plates: [19, N],
    dye: (i, j) =>
      i > 15 && r() < (i - 15) * 0.2 ? null : line(j, N) || i === 4 ? RED : steel(i, j),
    lining: LINING,
  });
  // The lip of its mouth, thick and red.
  const edge: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) edge.push(lip(0.36 - (i / 26) * 0.72));
  f.dyed(RED, () =>
    f.pipe(
      edge.map((p): [number, number, number] => [p.x - 0.4, p.y, p.z]),
      1.1,
      'copper',
      12,
    ),
  );
  // A line of light just inside it.
  f.pipe(
    edge.map((p): [number, number, number] => [
      p.x + 2.4,
      hold.y + (p.y - hold.y) * 0.985,
      bow.z + (p.z - bow.z) * 0.985,
    ]),
    0.16,
    'neon',
    6,
  );
  cockpit(f);
  // Great round windows: a bow of them under the cockpit, and a row down each side.
  const nose = {
    at: (u: number, v: number) => face(u * bow.r, v * TAU),
    mid: () => V(bow.nose + 46, bow.y, bow.z),
  };
  for (const s of [-1, 1]) {
    for (const [u, v] of [
      [0.72, 0.16],
      [0.82, 0.2],
      [0.92, 0.215],
    ])
      pane(f, nose, u, s * v, 2.5);
    for (let i = 0; i < 9; i++) pane(f, hull, 0.04 + i * 0.085, s * 0.2, 2.7);
    for (let i = 0; i < 12; i++) if (i % 5 !== 3) pane(f, hull, 0.03 + i * 0.063, s * 0.135, 1.5);
  }
  // The domes on its back, as on the ships that still fly.
  const top = (x: number) =>
    at(Math.max(0, (x - bow.nose - bow.round) / (bow.end - bow.nose - bow.round)), 0).y;
  f.at(182, top(182) - 8.5, bow.z, 0.3, () => stackDome(f, 27));
  f.at(221, top(221) - 5, bow.z, 0, () => portholeDome(f, 18, 14));
  f.at(246, top(246) - 3.4, bow.z, 0, () => bandDome(f, 13));
  f.at(203, top(203) - 2, bow.z + 14, 1, () => antennaMast(f, 26, 6));
  f.at(158, top(158) - 3, bow.z - 12, 0, () => whips(f, 15));
  // Floodlights in the sand: the low sun is behind it.
  for (const s of [-1, 1])
    for (const [x, y, z] of [
      [120, 3, 48],
      [138, 14, 58],
      [160, 4, 60],
      [190, 8, 62],
      [112, 30, 34],
      [108, 46, 20],
    ])
      f.lamp(x, y, bow.z + s * z, 42, 2.4, 0);
  f.lamp(102, 40, bow.z, 40, 2.2, 0);
  f.lamp(112, 72, bow.z, 40, 1.8, 0);
}

/** The flight deck, high in its nose: one long band of glass, still lit, over the whole town. */
function cockpit(f: TownForge) {
  const patch = (r0: number, r1: number, a0: number, a1: number, out: number, lit: boolean) =>
    skin(f, {
      at: (u, v) => face(r0 + (r1 - r0) * u, a0 + (a1 - a0) * v, out),
      mid: () => V(bow.nose + 46, bow.y, bow.z),
      plates: [1, 3],
      dye: () => '#2b1c15',
      glow: lit ? 'window' : undefined,
    });
  for (const s of [-1, 1]) {
    patch(19, 33.4, s * 0.01, s * 0.98, 0.18, false);
    for (const [a, b, low, high] of [
      [0.025, 0.25, 20.2, 32.2],
      [0.285, 0.5, 20.2, 32],
      [0.535, 0.73, 21.2, 31.6],
      [0.765, 0.93, 22.8, 31],
    ])
      patch(low, high, s * a, s * b, 0.36, true);
  }
}

/** Its stern, thrown across the town, and now the arena: it points out from the middle, torn open to the
 * square down to its ribs, and torn open again at the far end, under the tail, where you see the desert.
 * One wing snapped just past its engine; the other lies in the sand, and is a way up. */
function theStern(f: TownForge) {
  const { x, z, yaw, y, up, long, r: R } = STERN;
  const r = chance(415);
  // From here on x runs from its tail at -long to the torn end at 0; the bow lies toward +z.
  f.at(x, 0, z, yaw, () => {
    const rad = (u: number) => R * (1 - 0.78 * Math.max(0, (u - 0.42) / 0.58) ** 1.6);
    const mid = (u: number) => y + up * u;
    const N = 44;
    const hull = body(f, V(0, y, 0), V(-long, y + up, 0), rad, [28, N], {
      dye: (i, j) => {
        const k = Math.abs(((j + 0.5) / N) * 2 - 1);
        if (i < 3 && (k < 0.42 - i * 0.12 || r() < 0.6 - i * 0.2)) return null;
        // The door over the wing.
        if (i === 5 && j === 12) return null;
        // Its belly is gone from here to the tail: that is the view out.
        if (i > 12 && i < 26 && k < 0.45 + 0.04 * ((i * 5 + j * 3) % 3)) return null;
        return i === 7 || (k > 0.4 && k < 0.48) ? RED : steel(i, j);
      },
      lining: '#b59a80',
    });
    // Its ribs. The bare ones broke: each stands up from the sand on both sides, and ends in the air.
    const rib = (u: number, from: number, to: number) => {
      const n = Math.max(2, Math.round((to - from) * 48));
      let last: THREE.Vector3 | null = null;
      for (let k = 0; k <= n; k++) {
        const v = from + ((to - from) * k) / n;
        const p = hull.at(u, v).lerp(hull.mid(u), 0.025);
        if (last && Math.max(p.y, last.y) > -1) f.bar(last, p, 0.62, 'iron');
        last = p;
      }
    };
    const gaps = [
      [0.29, 0.24],
      [0.2, 0.27],
      [0.22, 0.13],
      [0.1, 0.16],
      [0.07, 0.05],
    ];
    for (let i = -2; i < 10; i++) {
      const [a, b] = gaps[i + 2] ?? [0, 0];
      rib(i * 0.045, a, 0.5);
      rib(i * 0.045, 0.5, 1 - b);
    }
    // And where the belly is torn off, over the far end: broken from below.
    for (const [u, a, b] of [
      [0.47, 0.5, 0.5],
      [0.54, 0.36, 0.4],
      [0.61, 0.3, 0.27],
      [0.68, 0.24, 0.31],
    ]) {
      rib(u, 0, a);
      rib(u, 1 - b, 1);
    }
    for (const v of [0.3, 0.7])
      f.bar(hull.at(-0.09, v).lerp(hull.mid(0), 0.03), hull.at(0.1, v), 0.5, 'burnt');
    for (const v of [0.2, 0.8]) for (let i = 0; i < 6; i++) pane(f, hull, 0.14 + i * 0.055, v, 2.5);
    f.at(-77, mid(0.5) + rad(0.5) - 3.4, 0, 0, () => bandDome(f, 17));
    f.at(-34, mid(0.22) + R - 2, 10, 0, () => antennaMast(f, 22, 5));
    // The tail, as tall as anything in town.
    const back = mid(0.7) + rad(0.7);
    wing(
      f,
      { at: V(-long * 0.62, back - 4, 0), back: V(-46, 0, 0), thick: 2.8 },
      { at: V(-long * 0.62 - 44, back + 62, 0), back: V(-19, 0, 0), thick: 1 },
      [14, 8],
    );
    for (const s of [-1, 1])
      wing(
        f,
        { at: V(-long + 26, mid(0.86), s * 8), back: V(-24, 0, 0), thick: 1.8 },
        { at: V(-long + 6, mid(0.86) + 7, s * 52), back: V(-11, 0, 0), thick: 0.7 },
        [9, 6],
      );
    // The long wing, snapped: its engine is the last thing on it, and a tower of the wall.
    const stub = mid(0.3) - 2;
    wing(
      f,
      { at: V(-26, stub, R - 5), back: V(-44, 0, 0), thick: 3.8 },
      { at: V(-41, stub + 7, R + 34), back: V(-31, 0, 0), thick: 2.6 },
      [8, 8],
      true,
    );
    f.box([20, 7, 2], [-42, stub - 5, R + 19], 'burnt');
    engine(f, V(-19, stub - 10, R + 19), V(1, 0.02, 0), 12, 34);
    // The other wing, down on the sand.
    wing(
      f,
      { at: V(-11, 6.2, -R + 7), back: V(-42, 0, 0), thick: 2.6 },
      { at: V(-22, -0.6, -R - 32), back: V(-17, 0, 0), thick: 0.8 },
      [12, 8],
    );
    engine(f, V(8, 5, -R - 17), V(0.9, 0.12, -0.42), 9.5, 26);
    arena(f, mid);
    // The door's frame, and a light over it.
    const { x: at, y: sill, half } = STERN_DOOR;
    for (const s of [-1, 1]) f.box([0.5, 5, 1.2], [at + s * (half + 0.3), sill, -34], 'iron');
    f.box([half * 2 + 1.2, 0.5, 1.4], [at, sill + 4.7, -34], 'iron');
    f.box([half * 2, 0.14, 0.2], [at, sill + 4.5, -34.8], 'neon');
    f.lamp(at, sill + 3, -38, 14, 1.8, 0);
    for (const [a, b, c] of [
      [14, 5, 0],
      [16, 30, 0],
      [8, 4, 40],
      [8, 4, -40],
      [-20, 5, -60],
      [-20, 6, 60],
      [-66, 8, 48],
      [-66, 8, -48],
      [-104, 20, 44],
      [-104, 20, -44],
      [-112, back + 24, 26],
      [-112, back + 24, -26],
    ])
      f.lamp(a, b, c, 42, 2.3, 0);
  });
}

/** The arena in it: a round floor to fight on, rows of seats up both sides, and the great lamp. */
function arena(f: TownForge, mid: (u: number) => number) {
  const { from, to, half } = STERN_FLOOR;
  f.box([from - to, 0.24, half * 2], [(from + to) / 2, -0.1, 0], 'burnt', { plate: 5 });
  const at = (SEATS.from + SEATS.to) / 2;
  f.at(at, 0, 0, 0, () => {
    f.dyed('#4a372c', () =>
      f.shaft([12.4, 12.4, 0.12], [0, 0.05, 0], 'burnt', { seg: 48, plate: 3 }),
    );
    for (const [rad, t, paint] of [
      [12.4, 0.16, 'iron'],
      [11.9, 0.07, 'neon'],
      [4, 0.07, 'iron'],
    ] as const)
      f.hoop(rad, t, 0.24, paint, 0, TAU, 56);
  });
  const long = SEATS.from - SEATS.to;
  const { rows, out, high } = SEATS;
  const deep = (out - half) / rows;
  for (const s of [-1, 1]) {
    for (let k = 0; k < rows; k++) {
      const top = 0.4 + ((k + 0.5) * (high - 0.4)) / rows;
      const z = s * (half + (k + 0.5) * deep);
      f.dyed(k % 4 === 3 ? RED : '#8a7a68', () =>
        f.box([long, 0.5, deep + 0.1], [at, top - 0.5, z], 'burnt', { plate: 3.4 }),
      );
      f.box([long - 0.4, top - 0.3, 0.2], [at, -0.1, z - s * deep * 0.4], 'iron', { plate: 2 });
    }
    // What holds them up, seen from both ends, and three ways up between the seats.
    for (const x of [SEATS.from, at, SEATS.to])
      f.bar(V(x, 0, s * half), V(x, high, s * out), 0.3, 'iron');
    for (const x of [SEATS.from - 0.6, STERN_DOOR.x, SEATS.to + 0.6])
      for (let k = 0; k < rows; k++) {
        const top = 0.4 + ((k + 0.5) * (high - 0.4)) / rows;
        f.box(
          [0.12, 0.06, deep * 0.8],
          [x - 2.4, top + 0.01, s * (half + (k + 0.5) * deep)],
          'neon',
        );
      }
    for (const x of [-14, -35, -56]) f.lamp(x, 7, s * 20, 20, 1.6, 0);
  }
  const roof = mid(-at / STERN.long) + STERN.r;
  f.at(at, 23, 0, 0, () => chandelier(f, 7.2, roof - 23));
}

/** Two domes that came off some station, and fell where they lie: tilted, half sunk in a hill of sand
 * that has blown up against them, one level over the town. */
function domes(f: TownForge) {
  for (const { at, r: rad, lean, turn, hill } of DOMES) {
    const [x, z] = at;
    f.at(x, hill - rad * 0.42, z, turn, () =>
      f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), lean), () =>
        rad > 16 ? stackDome(f, rad) : portholeDome(f, rad, 14),
      ),
    );
    f.round(5, () => f.lamp(x + rad * 1.4, hill + 3, z, 20, 1.6, 0));
  }
}

/** The rest of the wing it lost, stood on end in the middle of the square by the people who live here.
 * Edge on to the gate, it parts the square in two; you see it from every dune. */
function monument(f: TownForge) {
  const { x, z, high } = SHIP.wing;
  f.at(x, 0, z, Math.PI, () => {
    wing(
      f,
      { at: V(17, -4, 0), back: V(-34, 0, 0), thick: 2.9 },
      { at: V(-8, high, 0), back: V(-11, 0, 0), thick: 0.8 },
      [21, 8],
    );
    // A step all round its foot, with fires on it.
    f.shaft([20, 19, 1.1], [0, -0.3, 0], 'burnt', { seg: 40, plate: 4 });
    f.shaft([17.6, 17.2, 1], [0, 0.8, 0], 'burnt', { seg: 40, plate: 4 });
    for (const s of [-1, 1]) {
      for (const k of [-9, 9]) fireBowl(f, k, s * 12, 1.8, k, { r: 1.4 });
      // The Rebels' sign on both of its faces: the ring, the small sun, the tilted orbit.
      f.at(-2.4, 44, s * 2.5, 0, () => {
        const paint = (g: THREE.BufferGeometry) => f.dyed(RED, () => f.add(g, 'copper'));
        paint(new THREE.TorusGeometry(8.4, 0.5, 6, 56).scale(1, 1, 0.5));
        paint(new THREE.TorusGeometry(2.4, 0.5, 6, 32).scale(1, 1, 0.5));
        paint(new THREE.TorusGeometry(11, 0.36, 6, 64).scale(1, 0.3, 0.5).rotateZ(0.45));
      });
      for (const [a, b] of [
        [12, 8],
        [-14, 8],
        [0, 30],
        [-6, 58],
        [-12, 86],
      ])
        f.lamp(a, b, s * 17, 32, 2, 0);
    }
  });
}

/** The hall in its hold, and the control room at the end of it, still switched on. */
function hall(f: TownForge) {
  const { mouth, end, z, half } = SHIP.hall;
  // The round wall of the hold.
  skin(f, {
    at: (u, v) => {
      const p = lip(v);
      return V(p.x + (end + 6 - p.x) * u, p.y, p.z);
    },
    mid: (u) => V(mouth + (end + 6 - mouth) * u, hold.y, z),
    plates: [12, 40],
    dye: (i, j) => steel(i, j),
    lining: '#b59a80',
  });
  const lying = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF);
  for (let x = mouth + 13; x < end; x += 7)
    f.at(x, hold.y, z, lying, () => f.hoop(hold.r - 0.7, 0.62, 0, 'iron', 0, TAU, 56));
  f.at(end + 4, hold.y, z, lying, () => {
    f.shaft([hold.r - 0.6, hold.r - 0.6, 0.8], [0, 0, 0], 'burnt', { seg: 48, plate: 4 });
  });
  f.at(0, 0, z, 0, () => {
    // One clean floor of plates, and a runway of light up the middle to the control room.
    f.box([end - mouth + 6, 0.24, half * 2], [(mouth + end) / 2, -0.1, 0], 'burnt', { plate: 5 });
    for (const s of [-1, 1])
      for (let x = mouth + 3; x < end - 8; x += 4.5) {
        f.box([2.2, 0.06, 0.22], [x, 0.14, s * 4.6], 'neon');
        f.lamp(x, 0.4, s * 4.6, 5, 0.35, 0);
      }
    // Two galleries down both sides, with rooms behind them.
    for (const s of [-1, 1])
      for (const [y, w] of [
        [0, 0],
        [6, 4.6],
        [12, 4.2],
      ]) {
        const back = Math.sqrt(hold.r ** 2 - (y + (y ? 0 : 3) - hold.y) ** 2) - 1.4;
        const long = end - mouth - 18;
        const mid = mouth + 14 + long / 2;
        if (y) {
          f.box([long, 0.3, w + 1.4], [mid, y, s * (back - w / 2)], 'burnt', { plate: 2.4 });
          for (const v of [1, 1.8])
            f.bar(
              V(mid - long / 2, y + v, s * (back - w)),
              V(mid + long / 2, y + v, s * (back - w)),
              0.07,
              'iron',
            );
        }
        for (let i = 0; i < Math.floor(long / 5.4); i++) {
          const x = mid - long / 2 + 2.7 + i * 5.4;
          if (y) f.box([0.3, 6, 0.3], [x + 2.7, y - 6, s * (back - w)], 'iron');
          f.box([5.4, 5.6, 0.2], [x, y, s * back], 'burnt', { plate: 2.7 });
          if ((i * 3 + y) % 5 > 2) continue;
          f.box([3, 3.2, 0.2], [x, y + 1, s * (back - 0.15)], 'window');
          f.lamp(x, y + 2.4, s * (back - 3), 11, 1.1, 0);
        }
      }
    for (let x = mouth + 6; x < end; x += 9) f.lamp(x, 24, 0, 24, 1.3, 0);
    // The great lamp, in the middle of it: what you see from the square.
    f.at(mouth + 22, 24, 0, 0, () => chandelier(f, 7.6, hold.y + hold.r - 24));
    control(f, end);
  });
}

/** The control room: a step up, a bow of desks, and the old wide screen, which still shows the pulse. */
function control(f: TownForge, x: number) {
  f.at(x, 0, 0, 0, () => {
    f.box([11, 0.5, 21], [-3, 0, 0], 'burnt', { plate: 3 });
    f.box([1.2, 0.25, 9], [-9, 0, 0], 'iron');
    f.box([1, 6.6, 33], [2.4, 0, 0], 'burnt', { plate: 4 });
    f.box([1, 9.2, 18], [2.3, 0, 0], 'burnt', { plate: 4 });
    // The screen, in three panes bent toward you.
    for (const i of [-1, 0, 1])
      f.at(1.5 - Math.abs(i) * 0.9, 3, i * 6.1, i * 0.3, () => {
        f.box([0.4, 3.5, 6], [0, 0, 0], 'iron');
        f.box([0.42, 3, 5.6], [-0.05, 0.25, 0], 'deep');
      });
    for (let i = 0; i < 26; i++) {
      const z = -7.8 + i * 0.6;
      const h =
        0.25 + 2.1 * Math.exp(-(((z + 2) / 0.8) ** 2)) + 1.3 * Math.exp(-(((z - 3) / 0.6) ** 2));
      f.box([0.1, h, 0.16], [0.7 - Math.abs(z) * 0.1, 4.7 - h / 2, z], 'neon');
    }
    f.lamp(-1, 4.6, 0, 24, 2.6, 0);
    // Desks in a bow, each with its small lights, and one chair turned to the door.
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.3;
      f.at(-7.5 + Math.cos(a) * 6, 0.5, Math.sin(a) * 8.2, -a, () => {
        f.box([1.4, 1.25, 2.3], [0, 0, 0], 'iron', { taper: 0.9 });
        f.dyed(CHROME[0], () => f.box([1.7, 0.12, 2.4], [-0.1, 1.25, 0], 'sand'));
        for (let k = 0; k < 5; k++)
          f.box([0.12, 0.06, 0.12], [-0.4 + 0.25 * (k % 2), 1.38, -0.9 + k * 0.42], 'neon');
      });
    }
    f.at(-6.4, 0.5, 0, 0, () => {
      f.shaft([0.7, 0.3, 0.7], [0, 0, 0], 'iron', { seg: 14 });
      f.box([1.5, 0.3, 1.7], [0, 0.7, 0], 'burnt');
      f.dyed(RED, () => f.box([0.3, 2.3, 1.6], [0.75, 0.8, 0], 'copper', { taper: 0.86 }));
    });
    f.hoop(4.2, 0.1, 7.2, 'neon', 0, TAU, 40);
    f.bar(V(-0.5, 8, 0), V(-4.2, 7.2, 0), 0.08, 'iron');
  });
}
