/**
 * What a robot carries on its back (docs/specs/drive-robot-builder.md). Asked 2026-12-27: "on his back
 * we can add like jetpacks or … like our original first robot. And so different jetpacks, like our
 * first robot was the first Chrome guy we had."
 *
 * In the chest's own space (components/mothership/cowboy.ts: the waist at 0, the shoulders at 0.5),
 * but with z 0 on whatever covers the back, so it sits as well on a coat as on bare metal: hang the
 * group at `behind(chest)`. Away from the back is -z.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { V } from '@/components/dali/solids';
import { noise } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { airPack, mapCase, minersFrame, radio, rucksack, type Worn } from './army-packs';
import { bar, bolts, hang, lamp, lens, pipe, ring, type Site, slab, turned } from './kit';

/** `hosed`: with an air hose over the shoulder, which leaves no room for a glass bubble. */
type Pack = (s: Site, hosed?: boolean, worn?: Worn) => void;

/** How far back whatever is on the chest reaches, between the shoulder blades (z, below 0). */
export function behind(chest: THREE.Object3D): number {
  chest.updateWorldMatrix(true, true);
  const ray = new THREE.Raycaster();
  const way = V(0, 0, 1).transformDirection(chest.matrixWorld);
  let far = -0.1;
  for (const x of [-0.12, 0, 0.12])
    for (const y of [0.22, 0.36, 0.48]) {
      ray.set(chest.localToWorld(V(x, y, -1)), way);
      const hit = ray.intersectObject(chest, true)[0];
      if (hit) far = Math.min(far, chest.worldToLocal(hit.point).z);
    }
  return Math.max(far, -0.34);
}

/** A group whose +z is up, for turned things that stand. */
const upright = (g: THREE.Object3D, x: number, y: number, z: number) =>
  hang(g, V(x, y, z), V(0, 1, 0));

/** The outline of a bottle from 0 up to `high`, round at both ends. */
const capsule = (r: number, high: number): [number, number][] => {
  const steps = 9;
  const end = (k: number): [number, number] => {
    const a = (k / steps) * (Math.PI / 2);
    return [r * Math.sin(a), r * (1 - Math.cos(a))];
  };
  const foot = Array.from({ length: steps + 1 }, (_, k) => end(k));
  return [...foot, ...foot.map(([x, y]): [number, number] => [x, high - y]).reverse()];
};

/** A hose from the pack over a shoulder, down to the chest. */
function hose(s: Site, side: number, from: THREE.Vector3) {
  // Its own back is at z 0 here, so the front of the chest is this far in front of it.
  const front = -s.g.position.z;
  const line = [
    from,
    V(side * 0.115, 0.64, -0.03),
    V(side * 0.13, 0.655, front * 0.55),
    V(side * 0.125, 0.6, front + 0.12),
    V(side * 0.1, 0.5, front + 0.165),
  ];
  pipe(s, s.g, line, 0.0125, s.p.pad('#2b211b'));
  const end = hang(s.g, line[4], V(0, 0, 1));
  bar(s, end, 0.021, -0.03, 0.008, s.p.worn(s.t.trim), 20);
}

/** Two bars across the back that hold it all. */
function frame(s: Site, wide: number, ys: number[]) {
  for (const y of ys)
    pipe(s, s.g, [V(-wide, y, -0.012), V(wide, y, -0.012)], 0.012, s.p.worn(s.t.dark));
}

/** The first robot's two bottles, "so simple": with a dark cap, and one strap round each. They wear the
 * robot's own paint: "two bottles should be in paint like main paint". */
const bottles: Pack = (s, hosed = true) => {
  const paint = s.p.worn(s.t.plate, s.t.painted);
  const dark = s.p.worn(s.t.dark);
  frame(s, 0.17, [0.26, 0.42]);
  for (const x of [-0.112, 0.112]) {
    const g = upright(s.g, x, 0.07, -0.108);
    turned(s, g, capsule(0.1, 0.52), paint, 56);
    bar(s, g, 0.036, 0.5, 0.56, dark, 24);
    ring(s, g, 0.101, 0.009, 0.33, dark);
  }
  if (hosed) hose(s, 1, V(0.112, 0.63, -0.108));
};

/** One bottle in the robot's paint, `r` thick: a dark cap with a small valve, and thin straps. */
function bottle(s: Site, g: THREE.Object3D, r: number, high: number, paint: THREE.Material) {
  const { p, t } = s;
  const [dark, trim] = [p.worn(t.dark), p.worn(t.trim)];
  turned(s, g, capsule(r, high), paint, 40);
  for (const at of [0.24, 0.7]) ring(s, g, r + 0.0005, 0.005, high * at, dark);
  bar(s, g, r * 0.42, high - 0.012, high + 0.022, dark, 20);
  bar(s, g, r * 0.2, high + 0.02, high + 0.045, trim, 16);
}

/** Two thin bottles close to the spine: lighter than the first robot's. */
const slim: Pack = (s, hosed = true) => {
  frame(s, 0.09, [0.2, 0.4]);
  for (const x of [-0.058, 0.058])
    bottle(s, upright(s.g, x, 0.08, -0.06), 0.05, 0.46, s.p.worn(s.t.plate, s.t.painted));
  if (hosed) hose(s, 1, V(0.058, 0.6, -0.06));
};

/** One thin bottle down the middle. */
const single: Pack = (s, hosed = true) => {
  frame(s, 0.075, [0.2, 0.42]);
  bottle(s, upright(s.g, 0, 0.07, -0.07), 0.06, 0.5, s.p.worn(s.t.plate, s.t.painted));
  if (hosed) hose(s, 1, V(0, 0.61, -0.07));
};

/** Two short bottles high between the shoulders. */
const small: Pack = (s, hosed = true) => {
  frame(s, 0.11, [0.3, 0.45]);
  for (const x of [-0.072, 0.072])
    bottle(s, upright(s.g, x, 0.23, -0.072), 0.062, 0.28, s.p.worn(s.t.plate, s.t.painted));
  if (hosed) hose(s, 1, V(0.072, 0.55, -0.072));
};

/** One thin bottle slung across the back, from a hip up to the other shoulder. */
const slung: Pack = (s) => {
  const lean = V(0.52, 0.85, 0).normalize();
  const g = hang(s.g, V(-0.14, 0.1, -0.066), lean);
  for (const at of [0.13, 0.35]) {
    const m = V(-0.14, 0.1, 0).addScaledVector(lean, at);
    pipe(
      s,
      s.g,
      [V(m.x - 0.075, m.y + 0.046, 0), V(m.x + 0.075, m.y - 0.046, 0)],
      0.011,
      s.p.worn(s.t.dark),
    );
  }
  bottle(s, g, 0.054, 0.5, s.p.worn(s.t.plate, s.t.painted));
};

/** A diver's three painted tanks, their valves joined over the top. */
const trio: Pack = (s, hosed = true) => {
  const { p, t } = s;
  const [paint, trim] = [p.worn(t.plate, t.painted), p.worn(t.trim)];
  frame(s, 0.2, [0.2, 0.4]);
  const tops: THREE.Vector3[] = [];
  for (const [x, high, z] of [
    [-0.152, 0.44, -0.084],
    [0, 0.54, -0.1],
    [0.152, 0.44, -0.084],
  ]) {
    const g = upright(s.g, x, 0.06, z);
    turned(s, g, capsule(0.074, high), x ? paint : p.worn(t.second, t.painted), 44);
    for (const at of [0.12, high - 0.13]) ring(s, g, 0.075, 0.006, at, trim);
    bar(s, g, 0.02, high - 0.01, high + 0.035, trim, 20);
    tops.push(V(x, 0.06 + high + 0.025, z));
  }
  pipe(s, s.g, tops, 0.009, trim);
  if (hosed) hose(s, -1, tops[0]);
};

/** A nozzle under something, open downward, with the fire's glow left in it. `r` its mouth. */
function nozzle(s: Site, g: THREE.Object3D, r: number) {
  const { p, t } = s;
  const down = hang(g, V(0, 0, 0), V(0, 0, -1));
  turned(
    s,
    down,
    [
      [r * 0.5, -0.02],
      [r * 0.55, 0.012],
      [r * 0.8, 0.05],
      [r, 0.098],
      [r * 0.93, 0.098],
      [r * 0.72, 0.05],
      [r * 0.48, 0.02],
      [0, 0.018],
    ],
    p.worn(t.dark, false, 0.4),
    40,
  );
  ring(s, down, r * 0.97, r * 0.05, 0.097, p.worn(t.trim));
  bar(s, down, r * 0.5, 0.016, 0.026, lamp(s, 1.7), 28);
}

/** Two painted engines side by side on a flat box, a fin on the outside of each. */
const jets: Pack = (s) => {
  const { p, t } = s;
  const [paint, second, trim] = [
    p.worn(t.plate, t.painted),
    p.worn(t.second, t.painted),
    p.worn(t.trim),
  ];
  frame(s, 0.18, [0.24, 0.44]);
  const card = new THREE.Shape();
  card.moveTo(-0.07, 0.16);
  card.lineTo(0.07, 0.16);
  card.lineTo(0.085, 0.5);
  card.lineTo(-0.085, 0.5);
  hang(s.g, V(0, 0, -0.1)).add(slab(s, s.g, card, 0.085, second, 0.008));
  for (const side of [-1, 1]) {
    const g = upright(s.g, side * 0.145, 0.12, -0.105);
    turned(
      s,
      g,
      [
        [0.05, 0],
        [0.082, 0.04],
        [0.092, 0.15],
        [0.09, 0.3],
        [0.072, 0.4],
        [0.036, 0.465],
        [0, 0.485],
      ],
      paint,
      48,
    );
    ring(s, g, 0.0925, 0.0055, 0.2, trim);
    ring(s, g, 0.0905, 0.0055, 0.3, trim);
    nozzle(s, g, 0.078);
    const fin = new THREE.Shape();
    fin.moveTo(0, 0.02);
    fin.lineTo(0.085, -0.05);
    fin.lineTo(0.092, 0.04);
    fin.lineTo(0, 0.2);
    const blade = hang(s.g, V(side * 0.226, 0.17, -0.11));
    blade.rotation.y = side > 0 ? 0 : Math.PI;
    slab(s, blade, fin, 0.01, second, 0.002);
  }
  const plate = hang(s.g, V(0, 0.35, -0.108), V(0, 0, -1));
  bar(s, plate, 0.034, 0, 0.014, trim, 36);
  bar(s, plate, 0.022, 0.012, 0.019, lamp(s, 1.2), 30);
  bolts(s, plate, 4, 0.052, 0.004, 0.005, trim);
};

/** One fat rocket, its nose over his shoulders, on three fins. */
const rocket: Pack = (s) => {
  const { p, t } = s;
  const [paint, second, trim] = [
    p.worn(t.plate, t.painted),
    p.worn(t.second, t.painted),
    p.worn(t.trim),
  ];
  frame(s, 0.15, [0.22, 0.44]);
  const g = upright(s.g, 0, 0.02, -0.135);
  turned(
    s,
    g,
    [
      [0.06, 0],
      [0.098, 0.06],
      [0.122, 0.2],
      [0.124, 0.36],
      [0.108, 0.5],
    ],
    paint,
    56,
  );
  turned(
    s,
    g,
    [
      [0.108, 0.5],
      [0.082, 0.6],
      [0.046, 0.68],
      [0, 0.725],
    ],
    second,
    56,
  );
  ring(s, g, 0.109, 0.007, 0.5, trim);
  ring(s, g, 0.124, 0.006, 0.26, trim);
  nozzle(s, g, 0.095);
  const fin = new THREE.Shape();
  fin.moveTo(0.08, 0.22);
  fin.lineTo(0.2, 0.05);
  fin.lineTo(0.215, -0.1);
  fin.lineTo(0.17, -0.07);
  fin.lineTo(0.07, 0.03);
  for (const a of [0, Math.PI / 2, Math.PI]) {
    const blade = hang(s.g, V(0, 0.02, -0.135));
    blade.rotation.y = a;
    slab(s, blade, fin, 0.012, second, 0.003);
  }
  const eye = hang(s.g, V(0, 0.4, -0.25), V(0, 0, -1));
  lens(s, eye, V(0, 0, 0), 0.03, false, 0.8);
};

/** Two short wings folded back, three blades each, on a small engine. */
const wings: Pack = (s) => {
  const { p, t } = s;
  const trim = p.worn(t.trim);
  frame(s, 0.14, [0.28, 0.44]);
  const g = upright(s.g, 0, 0.14, -0.09);
  turned(
    s,
    g,
    [
      [0.045, 0],
      [0.07, 0.04],
      [0.078, 0.18],
      [0.07, 0.31],
      [0.03, 0.37],
      [0, 0.375],
    ],
    p.worn(t.second, t.painted),
    44,
  );
  ring(s, g, 0.0785, 0.006, 0.2, trim);
  nozzle(s, g, 0.066);
  for (const side of [-1, 1])
    [0, 1, 2].forEach((k) => {
      const long = 0.56 - k * 0.11;
      const blade = new THREE.Shape();
      blade.moveTo(0, -0.035);
      blade.lineTo(long * 0.7, -0.05);
      blade.lineTo(long, 0.012);
      blade.lineTo(long * 0.55, 0.045);
      blade.lineTo(0, 0.04);
      const arm = hang(s.g, V(side * 0.05, 0.42 - k * 0.075, -0.1 - k * 0.012));
      // Up and out, and swept back behind the arms.
      arm.rotation.set(0, side > 0 ? 0.5 : Math.PI - 0.5, 0.62 - k * 0.42, 'YXZ');
      slab(
        s,
        arm,
        blade,
        0.009,
        k === 1 ? p.worn(t.second, t.painted) : p.worn(t.plate, t.painted),
      );
      bar(s, hang(arm, V(0.03, 0, -0.004)), 0.017, 0, 0.022, trim, 20);
    });
  mesh(new THREE.SphereGeometry(0.03, p.n(24), p.n(16)), trim, s.g).position.set(0, 0.42, -0.15);
};

/** All a traveller owns (docs/specs/drive-canyon-race.md): a sack with a flap, a blanket rolled on top, a
 * pouch on each side and a pot below; two leather straps come round to the chest. */
const bundle: Pack = (s) => {
  const { p, t } = s;
  const [cloth, wool, hide] = [p.pad('#8a6d48'), p.pad(t.second), p.pad('#4a2e1b')];
  const [iron, brass] = [p.worn(t.dark), p.worn(t.trim)];
  /** Something soft and full: a box that bulges, a little uneven. */
  const sack = (at: THREE.Vector3, size: THREE.Vector3, r: number, m: THREE.Material) => {
    const g = new RoundedBoxGeometry(size.x, size.y, size.z, p.n(12), r);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const v = V(q.getX(i), q.getY(i), q.getZ(i));
      const k = 1 + 0.045 * noise(v.x * 9 + at.x * 20, v.y * 9, v.z * 9) - 0.06 * (v.y / size.y);
      q.setXYZ(i, v.x * k, v.y, v.z * k);
    }
    g.computeVertexNormals();
    mesh(g, m, s.g).position.copy(at);
  };
  sack(V(0, 0.26, -0.115), V(0.36, 0.44, 0.2), 0.07, cloth);
  sack(V(0, 0.415, -0.12), V(0.375, 0.17, 0.225), 0.06, hide);
  for (const x of [-1, 1]) {
    sack(V(x * 0.205, 0.17, -0.105), V(0.1, 0.2, 0.13), 0.04, hide);
    // The flap's straps, each with a buckle.
    pipe(
      s,
      s.g,
      [V(x * 0.09, 0.4, -0.236), V(x * 0.09, 0.28, -0.232), V(x * 0.09, 0.2, -0.222)],
      0.009,
      hide,
    );
    ring(s, hang(s.g, V(x * 0.09, 0.3, -0.244), V(0, 0, -1)), 0.017, 0.0045, 0, brass);
    // Round the shoulder to the chest and back under the arm.
    const front = -s.g.position.z;
    pipe(
      s,
      s.g,
      [
        V(x * 0.1, 0.46, -0.01),
        V(x * 0.125, 0.63, 0.02),
        V(x * 0.135, 0.645, front * 0.7),
        V(x * 0.15, 0.55, front + 0.13),
        V(x * 0.185, 0.36, front + 0.125),
        V(x * 0.235, 0.2, front * 0.6),
        V(x * 0.15, 0.12, -0.03),
      ],
      0.0145,
      hide,
    );
  }
  // The blanket: its end is wound in a spiral.
  const roll = hang(s.g, V(-0.245, 0.575, -0.12), V(1, 0, 0));
  const ends: [number, number][] = [
    [0, 0.012],
    [0.03, 0.004],
    [0.066, 0],
    [0.078, 0.012],
  ];
  turned(
    s,
    roll,
    [...ends, ...ends.map(([r, z]): [number, number] => [r, 0.49 - z]).reverse()],
    wool,
    32,
  );
  for (const z of [0.1, 0.39]) ring(s, roll, 0.0785, 0.009, z, hide);
  for (const z of [0.0015, 0.4885])
    for (const r of [0.022, 0.044, 0.064]) ring(s, roll, r, 0.003, z, hide);
  // The pot, hung by its handle.
  const pot = hang(s.g, V(0.1, -0.075, -0.16), V(0, 1, 0));
  turned(
    s,
    pot,
    [
      [0, 0],
      [0.05, 0.004],
      [0.063, 0.028],
      [0.06, 0.07],
      [0.066, 0.076],
      [0.058, 0.078],
      [0, 0.072],
    ],
    iron,
    32,
  );
  const handle = ring(s, hang(s.g, V(0.1, 0.002, -0.16)), 0.058, 0.0035, 0, brass, Math.PI);
  handle.position.y = 0;
};

const strapped =
  (make: (s: Site, worn?: Worn) => void): Pack =>
  (s, _, worn) =>
    make(s, worn);

export const PACKS = {
  bottles,
  slim,
  single,
  small,
  slung,
  trio,
  jets,
  rocket,
  wings,
  bundle,
  rucksack: strapped(rucksack),
  radio: strapped(radio),
  miners: strapped(minersFrame),
  mapcase: strapped(mapCase),
  air: strapped(airPack),
} satisfies Record<string, Pack>;
export type PackKind = keyof typeof PACKS;
export const PACK_KINDS = Object.keys(PACKS) as PackKind[];
