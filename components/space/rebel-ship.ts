/**
 * The Rebels' ship (docs/specs/drive-towns.md, "The ship"; asked 2026-12-27: "a big triangular ship,
 * like a big V-shaped ship, half in the sand, and that has this big space inside … cut in half … with
 * a control room"). A flying V that went in nose first past the end of the street. Its arms open
 * toward the town and rise over it, so you walk down the street into the V. Where they meet its back
 * has broken open, and that is the hall. One arm is whole; the other snapped half way.
 *
 * On its own axes the nose is at 0, x runs forward, y up and z along its span.
 */

import * as THREE from 'three';
import { chance } from './mars-land';
import { bulbs, TAU, type TownForge, V } from './town-kit';

const LONG = 168;
/** Half its span. */
const WIDE = 100;
/** From the nose to the open back of its middle. */
const BACK = 102;
export const SHIP = {
  /** Where its nose lies, deep in the sand, in the town's plan. */
  nose: V(223, -31, 4),
  pitch: 0.4,
  roll: 0.07,
  /** How far out the broken arm goes (0 the middle, 1 the tip). */
  snapped: 0.62,
  /** The hall's floor in the plan: from its mouth to the wall of the control room, and its middle. */
  hall: { mouth: 130, end: 161, z: 2, half: 17 },
} as const;
const turn = new THREE.Quaternion()
  .setFromAxisAngle(V(0, 0, 1), -SHIP.pitch)
  .multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), SHIP.roll));

const CHROME = ['#cbc3b7', '#c4bbae', '#d1c9bc'];
const RED = '#86281c';
const DARK = '#94694c';

const ease = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Its skin: `s` out along an arm, `q` from the leading edge back, `up` 1 the back or -1 the belly. */
function skin(side: number, s: number, q: number, up: number, full = 1): THREE.Vector3 {
  const lead = LONG * 0.87 * s ** 1.04;
  const trail = BACK + (LONG - BACK) * s ** 0.92;
  const far = Math.abs(s) * WIDE;
  // Thick where the arms meet, thin as a blade at the tips.
  const deep = 1.6 + 5.6 * (1 - s) ** 1.3 + 9.4 * Math.exp(-((far / 21) ** 4));
  const nose = Math.sqrt(1 - (1 - Math.min(1, q / 0.42)) ** 2);
  const open = 1 - ease(0.18, 0.3, s);
  const tail = 1 - (0.9 - 0.8 * open) * ease(0.45, 1, q);
  const y = deep * nose * tail * (up > 0 ? 1 : 0.62) * up * full;
  return V(-(lead + (trail - lead) * q), y, side * far * (full < 1 ? 0.97 : 1));
}

/** A run of plates over part of its skin, smooth across every seam. */
function shell(
  f: TownForge,
  side: number,
  [s0, s1, ns]: readonly number[],
  [q0, q1, nq]: readonly number[],
  up: number,
  colour: (i: number, j: number) => string | null,
  inside = false,
) {
  const [pos, nor, uv, col, idx]: number[][] = [[], [], [], [], []];
  const full = inside ? 0.93 : 1;
  const at = (s: number, q: number) => skin(side, Math.max(0, s), q, up, full);
  const c = new THREE.Color();
  for (let i = 0; i < ns; i++)
    for (let j = 0; j < nq; j++) {
      const dye = colour(i, j);
      if (!dye) continue;
      c.set(dye);
      const k = pos.length / 3;
      for (const b of [0, 0.5, 1])
        for (const a of [0, 1]) {
          const s = s0 + ((s1 - s0) * (i + a)) / ns;
          const q = q0 + ((q1 - q0) * (j + b)) / nq;
          const p = at(s, q);
          const e = 0.004;
          const n = at(s + e, q)
            .sub(at(Math.max(0, s - e), q))
            .cross(at(s, Math.min(1, q + e)).sub(at(s, Math.max(0.002, q - e))))
            .normalize();
          // Out from the skin, or in toward the hall.
          if (n.y * up < 0 !== inside) n.negate();
          pos.push(p.x, p.y, p.z);
          nor.push(n.x, n.y, n.z);
          uv.push(i + a, j + b);
          col.push(c.r, c.g, c.b);
        }
      const flip = side * up > 0 === inside;
      for (const m of [0, 2])
        idx.push(
          ...(flip
            ? [k + m, k + m + 1, k + m + 2, k + m + 1, k + m + 3, k + m + 2]
            : [k + m, k + m + 2, k + m + 1, k + m + 1, k + m + 2, k + m + 3]),
        );
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  f.add(g, 'sand', new Float32Array(col));
}

/** A rib across one arm at `s`, following the skin from inside, from `q0` back. */
function rib(f: TownForge, side: number, s: number, up: number, q0: number, w: number) {
  let last: THREE.Vector3 | null = null;
  for (let i = 0; i <= 8; i++) {
    const p = skin(side, s, q0 + ((1 - q0) * i) / 8, up, 0.9);
    if (last) f.bar(last, p, w, 'burnt');
    last = p;
  }
}

/** The whole ship, where it lies in the town. */
export function rebelShip(f: TownForge) {
  const r = chance(2712);
  const { nose, snapped } = SHIP;
  f.at(nose.x, nose.y, nose.z, turn, () => {
    for (const side of [-1, 1]) {
      const end = side > 0 ? snapped : 1;
      const ns = Math.round(26 * end);
      for (const up of [1, -1])
        shell(f, side, [0, end, ns], [0.002, 1, 9], up, (i, j) => {
          // The skin has gone in ragged steps at the break, and in one long wound over the hall.
          if (side > 0 && i > ns - 4 && r() < (i - ns + 4) * 0.24) return null;
          if (up > 0 && side > 0 && i > 0 && i < 5 && j > 6) return null;
          // Red down its leading edges and once across each arm: nothing else is painted.
          if (j < 2 || i === 13 || i === 14) return RED;
          return CHROME[Math.floor(r() * 3)];
        });
      // Inside: the dark back of the same skin, over the hall.
      for (const up of [1, -1])
        shell(
          f,
          side,
          [0, 0.24, 6],
          [0.3, 1, 6],
          up,
          (i, j) => (up > 0 && side > 0 && i > 0 && i < 4 && j > 3 ? null : DARK),
          true,
        );
      for (const s of [0.002, 0.045, 0.09, 0.135, 0.18]) rib(f, side, s, 1, 0.3, 0.42);
      // The lip of the broken back: torn metal all round the mouth.
      for (let i = 0; i < 22; i++) {
        const s = (i / 22) * 0.25;
        const [a, b] = [skin(side, s, 0.995, 1), skin(side, s + 0.012, 0.995, 1, 0.9)];
        f.bar(a, b.setX(b.x - 1.5 * r()), 0.3, i % 3 ? 'burnt' : 'iron');
      }
    }
    // Along the middle of its back: a low spine, and the bridge's long window.
    f.dyed(CHROME[1], () => {
      f.at(-64, 15.6, 0, 0, () =>
        f.box([26, 4.4, 9], [0, 0, 0], 'sand', { taper: 0.72, plate: 4 }),
      );
    });
    f.at(-64, 17.6, 0, 0, () => f.box([21.6, 0.8, 8], [0, 0, 0], 'window'));
    broken(f, r);
  });
  // Floodlights in the sand under both arms: the low sun is behind them, and they would hang there black.
  for (const side of [-1, 1])
    for (const s of side > 0 ? [0.2, 0.34, 0.48] : [0.2, 0.36, 0.52, 0.68])
      for (const q of [0.3, 0.75]) {
        const p = skin(side, s, q, -1).applyQuaternion(turn).add(nose);
        if (p.y > 7) f.lamp(p.x - 4, Math.max(1.4, p.y - 13), p.z, 34, 2.4, 0);
      }
  fallen(f);
  hall(f);
}

/** How high the middle of the ship's shell lies over a place in the town's plan. */
export function shellAt(x: number): number {
  const d = (SHIP.nose.x - x) / Math.cos(SHIP.pitch);
  return SHIP.nose.y + d * Math.sin(SHIP.pitch);
}

/** Where the arm snapped: floors, frames and a few rooms with a light on, open to the air. */
function broken(f: TownForge, r: () => number) {
  const s = SHIP.snapped - 0.05;
  const line = (up: number, k: number) => skin(1, s, 0.06 + 0.9 * k, up, 0.95);
  for (let i = 0; i < 12; i++) {
    const [a, b] = [line(1, i / 12), line(-1, i / 12)];
    const [c, d] = [line(1, (i + 1) / 12), line(-1, (i + 1) / 12)];
    f.bar(a, b, 0.3, 'iron');
    f.bar(a, c, 0.36, 'burnt');
    f.bar(b, d, 0.36, 'burnt');
    const mid = a.clone().lerp(b, 0.5);
    const tall = a.y - b.y;
    f.box([Math.abs(c.x - a.x), tall * 0.98, 0.3], [(a.x + c.x) / 2, b.y, a.z - 1.6], 'burnt');
    if (i > 1 && i < 10 && r() < 0.6) {
      f.box([3.4, tall * 0.34, 0.3], [(a.x + c.x) / 2, mid.y, a.z - 1.35], 'window');
      f.lamp((a.x + c.x) / 2, mid.y, a.z + 1, 12, 1.1, 0);
    }
    f.bar(mid, mid.clone().add(V(0.8 * r(), -0.4, 2 + 5 * r())), 0.22, 'iron');
  }
}

/** The piece that broke off, standing in the sand like a fin. */
function fallen(f: TownForge) {
  // Its broken end is deep in the sand and its tip in the air.
  const out = V(0.42, 0.62, 0.66).normalize();
  const fore = V(0.75, 0.1, -0.6).cross(out).cross(out).negate().normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(fore, out.clone().cross(fore), out),
  );
  const c = chance(61);
  f.at(74, -3, 74, q, () => {
    const mid = skin(1, 0.62, 0.5, 1, 0).negate();
    f.at(mid.x, mid.y, mid.z, 0, () => {
      for (const up of [1, -1])
        shell(f, 1, [0.6, 1, 10], [0.002, 1, 6], up, (i, j) =>
          i < 2 && c() < 0.4 ? null : j < 2 ? RED : CHROME[Math.floor(c() * 3)],
        );
    });
  });
}

/** The hall in its broken back, and the control room at the end of it, still switched on. */
function hall(f: TownForge) {
  const { mouth, end, z, half } = SHIP.hall;
  f.at(0, 0, z, 0, () => {
    // One clean floor of plates, and a runway of light up the middle to the control room.
    f.box([end - mouth + 6, 0.24, half * 2], [(mouth + end) / 2, -0.1, 0], 'burnt', { plate: 5 });
    for (const s of [-1, 1])
      for (let x = mouth + 3; x < end - 8; x += 4.5) {
        f.box([2.2, 0.06, 0.22], [x, 0.14, s * 4.6], 'neon');
        f.lamp(x, 0.4, s * 4.6, 5, 0.35, 0);
      }
    // Galleries down both sides, with rooms under them.
    for (const s of [-1, 1]) {
      const at = s * (half - 2.4);
      f.box([25, 0.3, 4.6], [mouth + 14.5, 5.2, at], 'burnt', { plate: 2.4 });
      for (const v of [6.2, 7])
        f.bar(V(mouth + 2, v, at - s * 2.3), V(mouth + 27, v, at - s * 2.3), 0.07, 'iron');
      for (let i = 0; i <= 5; i++) {
        const x = mouth + 2 + i * 5;
        f.box([0.3, 7, 0.3], [x, 0, at - s * 2.3], 'iron');
        if (i === 5) continue;
        f.box([4.6, 5, 0.2], [x + 2.5, 0, at + s * 2], 'burnt', { plate: 2.4 });
        if (i % 2) continue;
        f.box([2.4, 3, 0.2], [x + 2.5, 0.9, at + s * 1.85], 'window');
        f.lamp(x + 2.5, 2.4, at, 9, 1, 0);
      }
    }
    // Walls from the floor up into the shell, in tall quiet plates, with a pillar at every joint.
    for (const s of [-1, 1])
      for (let x = mouth + 1; x < end + 2; x += 5.2) {
        const h = Math.min(Math.max(7, shellAt(x + 2.6) + 1.5), shellAt(x + 5) + 9);
        f.dyed(CHROME[2], () =>
          f.box([5.2, h, 0.5], [x + 2.6, 0, s * (half + 0.4)], 'sand', { plate: 5.2 }),
        );
        f.box([0.7, h, 0.9], [x, 0, s * (half + 0.1)], 'iron');
        f.lamp(x + 2.6, 8.5, s * (half - 5), 15, 1.5, 0);
      }
    // Two strings of bulbs hung in one long curve each, from the mouth to the back.
    for (const s of [-1, 1]) bulbs(f, [mouth, 17, s * 11], [end - 6, 8, s * 5], 4.5);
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
