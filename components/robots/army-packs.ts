/**
 * Leather bags for the army and the miners (docs/specs/drive-army-coats.md). Asked 2026-12-29: "bags
 * behind them as well". A soldier's rucksack, a field radio, the frame a miner carries his things on,
 * and an officer's map case with a holster. In the same space as the other packs (packs.ts); their
 * straps lie on whatever the robot has on.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { pickaxe } from '@/components/canyon/pickaxe';
import { V } from '@/components/dali/solids';
import { ease, noise, strap } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { bar, hang, lens, pipe, ring, type Site, turned } from './kit';

/** A place on the clothes, and the way they face there; both in the chest's space. */
export interface Spot {
  at: THREE.Vector3;
  out: THREE.Vector3;
}
/** The clothes seen from `from` along `way`, or nothing there. */
export type Worn = (from: THREE.Vector3, way: THREE.Vector3) => Spot | null;

/** Looks at what is on the chest, but for its arms and its head. Straps sink a little into fur. */
export function wornOn(chest: THREE.Object3D, but: THREE.Object3D[]): Worn {
  chest.updateWorldMatrix(true, true);
  const found: THREE.Mesh[] = [];
  let furry = false;
  const seek = (o: THREE.Object3D) => {
    if (but.includes(o)) return;
    if (o.userData.part === 'army fur') furry = true;
    else if (o instanceof THREE.Mesh) found.push(o);
    o.children.forEach(seek);
  };
  seek(chest);
  const ray = new THREE.Raycaster();
  return (from, way) => {
    ray.set(
      chest.localToWorld(from.clone()),
      way.clone().normalize().transformDirection(chest.matrixWorld),
    );
    const hit = ray.intersectObjects(found, false)[0];
    if (!hit) return null;
    const out = way.clone().normalize().negate();
    return {
      at: chest.worldToLocal(hit.point.clone()).addScaledVector(out, furry ? 0.03 : 0),
      out,
    };
  };
}

/** Shoulders and ribs of nobody in particular, for a pack that is looked at alone. */
const anyone =
  (back: number): Worn =>
  (from, way) => {
    const d = way.clone().normalize();
    const size = V(0.25, 0.32, Math.max(0.1, -back));
    const [p, q] = [
      from
        .clone()
        .sub(V(0, 0.27, 0))
        .divide(size),
      d.clone().divide(size),
    ];
    const [a, b, c] = [q.dot(q), 2 * p.dot(q), p.dot(p) - 1];
    const k = b * b - 4 * a * c;
    if (k < 0) return null;
    return { at: from.clone().addScaledVector(d, (-b - Math.sqrt(k)) / (2 * a)), out: d.negate() };
  };

const HIDE = '#54321c';
const FLAP = '#643d23';
const DARK = '#352014';
const range = (n: number, from: number, to: number) =>
  Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

/** A flat strap through the spots, pulled straight where the cloth is hollow. */
function lay(s: Site, spots: (Spot | null)[], wide: number, m: THREE.Material) {
  const on = spots.filter((q): q is Spot => !!q);
  if (on.length < 3) return;
  const smooth = on.map((q, i) => {
    const [a, b] = [on[Math.max(0, i - 1)], on[Math.min(on.length - 1, i + 1)]];
    const mid = a.at.clone().add(b.at).add(q.at).divideScalar(3);
    const gap = q.at.clone().sub(mid).dot(q.out);
    return q.at
      .clone()
      .lerp(mid, 0.6)
      .addScaledVector(q.out, Math.max(0, gap * 0.6) + 0.009)
      .sub(V(0, 0, s.g.position.z));
  });
  const way = new THREE.CatmullRomCurve3(smooth);
  const out = new THREE.CatmullRomCurve3(on.map((q) => q.out));
  mesh(
    strap(
      (k) => way.getPoint(k),
      (k) => out.getPoint(k).normalize(),
      wide,
      0.008,
      s.p.n(70),
      { base: '#ffffff' },
    ),
    m,
    s.g,
  );
  return (k: number) => ({ at: way.getPoint(k), out: out.getPoint(k).normalize() });
}

/** Seen from all round at a height: `a` 0 in front, to the robot's left. */
const round = (worn: Worn, a: number, y: number) => {
  const d = V(Math.sin(a), 0, Math.cos(a));
  return worn(V(d.x, y, d.z), d.clone().negate());
};

/** Over a shoulder, down the chest, and back under the arm. */
function shoulderStraps(s: Site, worn: Worn, wide = 0.042) {
  const { p, t } = s;
  for (const side of [1, -1]) {
    const over = range(11, 2.3, -0.12).map((k) => {
      const x = side * (0.15 + 0.03 * ease(k, 0.9, -0.1));
      const d = V(0, Math.sin(k), Math.cos(k));
      return worn(V(x, 0.36 + d.y, d.z), d.clone().negate());
    });
    const under = range(9, 0.85, 2.8).map((a) =>
      round(worn, side * a, 0.27 - 0.11 * ease(a, 0.8, 1.7)),
    );
    const at = lay(s, [...over, ...under], wide, p.pad(HIDE));
    if (!at) continue;
    const { at: q, out } = at(0.5);
    buckle(s, q.addScaledVector(out, 0.008), out, wide * 0.62, p.worn(t.trim));
  }
}

function buckle(s: Site, at: THREE.Vector3, out: THREE.Vector3, half: number, m: THREE.Material) {
  const g = hang(s.g, at, out);
  const [w, h] = [half, half * 0.8];
  pipe(s, g, [V(-w, -h, 0), V(w, -h, 0), V(w, h, 0), V(-w, h, 0)], 0.0035, m, true);
  pipe(s, g, [V(0, -h, 0.002), V(0, h, 0.002)], 0.0025, m);
}

/** Something soft and full: a box that bulges and sags a little. */
function sack(
  s: Site,
  at: THREE.Vector3,
  size: THREE.Vector3,
  r: number,
  m: THREE.Material,
  sag = 0.08,
) {
  const g = new RoundedBoxGeometry(size.x, size.y, size.z, s.p.n(14), r);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const v = V(q.getX(i), q.getY(i), q.getZ(i));
    const k = 1 + 0.05 * noise(v.x * 9 + at.x * 20, v.y * 9 + at.y, v.z * 9) - (sag * v.y) / size.y;
    q.setXYZ(i, v.x * k, v.y, v.z * k);
  }
  g.computeVertexNormals();
  const o = mesh(g, m, s.g);
  o.position.copy(at);
  return o;
}

/** A blanket rolled up across the back, its ends wound in a spiral. */
function blanket(s: Site, y: number, z: number, long: number, r: number, wool: THREE.Material) {
  const { p } = s;
  const roll = hang(s.g, V(-long / 2, y, z), V(1, 0, 0));
  const ends: [number, number][] = [
    [0, 0.012],
    [r * 0.4, 0.004],
    [r * 0.85, 0],
    [r, 0.012],
  ];
  const other = ends.map(([x, k]): [number, number] => [x, long - k]).reverse();
  turned(s, roll, [...ends, ...other], wool, 32);
  for (const k of [0.2, 0.8]) ring(s, roll, r + 0.001, 0.009, long * k, p.pad(HIDE));
  for (const k of [0.0015, long - 0.0015])
    for (const f of [0.28, 0.56, 0.82]) ring(s, roll, r * f, 0.003, k, p.pad('#4a4336'));
}

/** Two straps with buckles down a flap. */
function flapStraps(s: Site, x: number, top: number, low: number, z: number) {
  const { p, t } = s;
  for (const side of [-1, 1]) {
    const o = mesh(new RoundedBoxGeometry(0.026, top - low, 0.009, 2, 0.003), p.pad(DARK), s.g);
    o.position.set(side * x, (top + low) / 2, z);
    buckle(s, V(side * x, low + 0.05, z - 0.006), V(0, 0, -1), 0.018, p.worn(t.trim));
  }
}

/** The soldier's: a worn leather sack, his blanket, his mess tin and his spade. */
export function rucksack(s: Site, worn: Worn = anyone(s.g.position.z)) {
  const { p, t } = s;
  const [hide, dark] = [p.pad(HIDE), p.pad(DARK)];
  shoulderStraps(s, worn);
  sack(s, V(0, 0.27, -0.12), V(0.35, 0.42, 0.21), 0.075, hide);
  sack(s, V(0, 0.4, -0.127), V(0.368, 0.2, 0.232), 0.07, p.pad(FLAP), 0.02);
  sack(s, V(0, 0.18, -0.232), V(0.22, 0.17, 0.07), 0.03, p.pad(FLAP));
  sack(s, V(-0.205, 0.19, -0.11), V(0.085, 0.2, 0.13), 0.035, dark);
  flapStraps(s, 0.11, 0.43, 0.24, -0.252);
  blanket(s, 0.565, -0.12, 0.47, 0.072, p.pad('#5f5849'));
  // His mess tin on the flap.
  const tin = hang(s.g, V(0, 0.385, -0.24), V(0, 0, -1));
  turned(
    s,
    tin,
    [
      [0, 0.002],
      [0.056, 0.002],
      [0.06, 0.03],
      [0.057, 0.034],
      [0.05, 0.036],
      [0.047, 0.032],
      [0, 0.031],
    ],
    p.worn('#8a8271', false, 0.5),
    36,
  );
  const across = mesh(new RoundedBoxGeometry(0.15, 0.018, 0.006, 2, 0.002), dark, s.g);
  across.position.set(0, 0.385, -0.279);
  // The short spade of a soldier, head up.
  const spade = hang(s.g, V(0.215, 0.05, -0.12), V(0.05, 1, 0));
  bar(s, spade, 0.0145, 0, 0.3, p.pad('#80592f'), 18);
  bar(s, spade, 0.022, 0.29, 0.34, p.worn(t.dark), 18);
  const blade = new THREE.Shape();
  blade.moveTo(-0.055, 0);
  blade.lineTo(0.055, 0);
  blade.lineTo(0.06, 0.1);
  blade.quadraticCurveTo(0.045, 0.15, 0, 0.172);
  blade.quadraticCurveTo(-0.045, 0.15, -0.06, 0.1);
  const o = mesh(
    new THREE.ExtrudeGeometry(blade, { depth: 0.004, bevelSize: 0.002, bevelThickness: 0.002 }),
    p.worn('#6d675d', false, 0.5),
    s.g,
  );
  o.position.set(0.234, 0.37, -0.12);
  o.rotation.set(0, Math.PI / 2, 0);
  for (const y of [0.17, 0.3])
    ring(s, hang(s.g, V(0.222, y, -0.12), V(0, 1, 0)), 0.021, 0.006, 0, dark);
}

/** A field radio in a leather case, its glass lit red, its ear piece on a hook. */
export function radio(s: Site, worn: Worn = anyone(s.g.position.z)) {
  const { p, t } = s;
  const [hide, dark, iron] = [p.pad(HIDE), p.pad(DARK), p.worn(t.dark)];
  const olive = p.worn('#5c6040', true);
  shoulderStraps(s, worn);
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    r = 0.012,
  ) => {
    const o = mesh(new RoundedBoxGeometry(w, h, d, p.n(4), r), m, s.g);
    o.position.set(x, y, z);
    return o;
  };
  box(0, 0.33, -0.11, 0.33, 0.44, 0.17, olive, 0.02);
  // Its case: leather up to the middle, a belt round the top.
  box(0, 0.2, -0.11, 0.35, 0.2, 0.19, hide, 0.02);
  box(0, 0.5, -0.11, 0.342, 0.034, 0.182, hide, 0.008);
  for (const x of [-0.12, 0.12]) box(x, 0.4, -0.198, 0.026, 0.23, 0.008, dark, 0.003);
  // Its face looks back: a round glass, two knobs, a row of slots.
  const eye = hang(s.g, V(-0.03, 0.42, -0.196), V(0, 0, -1));
  lens({ ...s, t: { ...t, light: t.light ?? '#ff3a1a' } }, eye, V(0, 0, 0), 0.043, false, 0.8);
  for (const [x, y] of [
    [0.06, 0.45],
    [0.06, 0.39],
  ]) {
    const knob = hang(s.g, V(x, y, -0.193), V(0, 0, -1));
    bar(s, knob, 0.016, 0, 0.022, iron, 24);
    bar(s, knob, 0.004, 0.022, 0.025, p.worn(t.trim), 10);
  }
  for (const y of [0.325, 0.34, 0.355]) box(-0.02, y, -0.196, 0.12, 0.005, 0.006, iron, 0.002);
  // The ear piece hangs at the side on its coiled wire.
  const hook = [V(0.18, 0.45, -0.11), V(0.205, 0.44, -0.11), V(0.21, 0.42, -0.11)];
  pipe(s, s.g, hook, 0.005, iron);
  const ear = hang(s.g, V(0.21, 0.27, -0.11), V(0, 1, 0));
  bar(s, ear, 0.014, 0, 0.16, iron, 18);
  for (const z of [0.0, 0.15]) {
    const cup = hang(ear, V(-0.012, 0, z), V(1, 0, 0));
    bar(s, cup, 0.026, 0, 0.03, iron, 24);
  }
  const coil = range(70, 0, 1).map((k) =>
    V(
      0.205 + 0.013 * Math.cos(k * 60) - 0.03 * ease(k, 0.8, 1),
      0.26 - 0.16 * Math.sin(k * Math.PI) - 0.04 * k,
      -0.11 - 0.05 * k + 0.013 * Math.sin(k * 60),
    ),
  );
  pipe({ p: { ...p, fine: false } }, s.g, coil, 0.0035, iron);
  // A whip aerial, bent back by its own weight, and a short thick one.
  const whip = range(6, 0, 1).map((k) =>
    V(-0.13 - 0.02 * k, 0.55 + 0.42 * k, -0.11 - 0.09 * k * k),
  );
  bar(s, hang(s.g, V(-0.13, 0.54, -0.11), V(0, 1, 0)), 0.014, 0, 0.05, p.worn(t.trim), 20);
  pipe(s, s.g, whip, 0.0032, iron);
  bar(s, hang(s.g, V(0.12, 0.54, -0.11), V(0, 1, 0)), 0.02, 0, 0.055, iron, 24);
}

/** What a miner owns, on two poles: a leather trunk, a coil of rope, his lamp, and two crossed picks. */
export function minersFrame(s: Site, worn: Worn = anyone(s.g.position.z)) {
  const { p, t } = s;
  const [hide, wood, iron] = [p.pad(HIDE), p.pad('#7a5632'), p.worn(t.dark)];
  shoulderStraps(s, worn);
  for (const x of [-0.15, 0.15])
    bar(s, hang(s.g, V(x, -0.03, -0.022), V(0, 1, 0)), 0.015, 0, 0.72, wood, 18);
  for (const y of [0.05, 0.62]) {
    pipe(s, s.g, [V(-0.185, y, -0.03), V(0.185, y, -0.03)], 0.0125, wood);
    for (const x of [-0.15, 0.15])
      ring(s, hang(s.g, V(x, y, -0.026), V(0, 1, 0)), 0.02, 0.006, 0, hide);
  }
  sack(s, V(0, 0.21, -0.125), V(0.36, 0.28, 0.17), 0.035, hide, 0.02);
  sack(s, V(0, 0.3, -0.127), V(0.372, 0.13, 0.186), 0.035, p.pad(FLAP), 0.02);
  flapStraps(s, 0.12, 0.33, 0.13, -0.226);
  // The rope, thrown over the top of one pole.
  for (let i = 0; i < 5; i++) {
    const r = ring(
      s,
      hang(s.g, V(-0.02 + i * 0.004, 0.475, -0.05 - i * 0.017), V(0.05, 0, 1)),
      0.088 + 0.004 * (i % 2),
      0.0095,
      0,
      p.pad('#9a8258'),
    );
    r.scale.set(1.25, 0.8, 1);
  }
  // Their sign: two picks, crossed.
  for (const x of [-1, 1]) {
    const pick = pickaxe(s);
    pick.scale.setScalar(0.66);
    pick.position.set(x * 0.2, 0.02, -0.238 - (x > 0 ? 0.03 : 0));
    const up = V(-x * 0.5, 0.866, 0);
    const across = V(0.866, x * 0.5, 0);
    pick.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(across, up.clone().cross(across), up),
    );
    s.g.add(pick);
  }
  // A small lamp, always lit.
  const lamp = hang(s.g, V(0.235, 0.12, -0.1), V(0, 1, 0));
  bar(s, lamp, 0.036, 0, 0.02, iron, 28);
  bar(s, lamp, 0.03, 0.1, 0.122, iron, 28);
  ring(s, hang(s.g, V(0.235, 0.262, -0.1)), 0.02, 0.003, 0, iron);
  const glow = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffa03c').multiplyScalar(1.6),
  });
  const flame = mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.078, p.n(20)), glow, lamp);
  flame.rotation.x = Math.PI / 2;
  flame.position.z = 0.06;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const [x, y] = [Math.cos(a) * 0.032, Math.sin(a) * 0.032];
    pipe(s, lamp, [V(x, y, 0.018), V(x * 0.92, y * 0.92, 0.104)], 0.0028, iron);
  }
}

/** An officer's: a flat map case at the hip on a long strap, a pistol case in front on the other side. */
export function mapCase(s: Site, worn: Worn = anyone(s.g.position.z)) {
  const { p, t } = s;
  const [hide, dark, brass] = [p.pad(HIDE), p.pad(DARK), p.worn(t.trim)];
  const way = [
    ...range(9, -2.05, 0.42).map((a) => round(worn, a, 0.06 + 0.4 * ease(a, -2.0, 0.42))),
    ...range(5, 1.1, 2.05).map((k) => {
      const d = V(0, Math.sin(k), Math.cos(k));
      return worn(V(0.15, 0.36 + d.y, d.z), d.clone().negate());
    }),
    ...range(9, 2.72, 4.15).map((a) => round(worn, a, 0.46 - 0.4 * ease(a, 2.72, 4.15))),
  ];
  const at = lay(s, way, 0.034, hide);
  if (at) {
    const { at: q, out } = at(0.27);
    buckle(s, q.addScaledVector(out, 0.008), out, 0.022, brass);
  }
  const place = (a: number, y: number) => {
    const spot = round(worn, a, 0.05) ?? {
      at: V(Math.sin(a) * 0.25, 0.05, Math.cos(a) * 0.2),
      out: V(Math.sin(a), 0, Math.cos(a)),
    };
    const o = hang(
      s.g,
      spot.at
        .clone()
        .sub(V(0, 0, s.g.position.z))
        .setY(y),
    );
    o.rotation.y = a;
    return o;
  };
  const put = (
    on: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    r = 0.012,
  ) => {
    const o = mesh(new RoundedBoxGeometry(w, h, d, p.n(4), r), m, on);
    o.position.set(x, y, z);
  };
  // The case, with its long flap and three pencils.
  const bag = place(-2.02, -0.06);
  put(bag, 0, 0, 0.045, 0.27, 0.22, 0.06, hide, 0.02);
  put(bag, 0, 0.035, 0.05, 0.28, 0.165, 0.066, p.pad(FLAP), 0.02);
  put(bag, 0, -0.045, 0.086, 0.03, 0.07, 0.008, dark, 0.003);
  const stud = hang(bag, V(0, -0.055, 0.09));
  bar(s, stud, 0.011, 0, 0.007, brass, 20);
  // The pistol case, its flap shut.
  const gun = place(1.0, -0.045);
  gun.rotation.z = -0.12;
  put(gun, 0, -0.02, 0.035, 0.085, 0.2, 0.045, dark, 0.018);
  put(gun, 0, 0.055, 0.04, 0.115, 0.09, 0.056, hide, 0.018);
  bar(s, hang(gun, V(0, 0.028, 0.068)), 0.009, 0, 0.006, brass, 18);
}

/** A cosmonaut's: two steel bottles of air in an enamel frame, a fan behind its grille, one long hose. */
export function airPack(s: Site, worn: Worn = anyone(s.g.position.z)) {
  const { p, t } = s;
  const [cream, dark, iron, steel] = [
    p.worn('#b9ac8c', true),
    p.pad(DARK),
    p.worn(t.dark),
    p.worn('#8b8478', false, 0.42),
  ];
  shoulderStraps(s, worn);
  const box = (at: THREE.Vector3, size: THREE.Vector3, m: THREE.Material, r = 0.016) => {
    mesh(new RoundedBoxGeometry(size.x, size.y, size.z, p.n(4), r), m, s.g).position.copy(at);
  };
  box(V(0, 0.27, -0.075), V(0.36, 0.5, 0.11), cream, 0.03);
  for (const x of [-0.092, 0.092]) {
    const b = hang(s.g, V(x, 0.03, -0.165), V(0, 1, 0));
    turned(
      s,
      b,
      [
        [0, 0],
        [0.05, 0.006],
        [0.076, 0.035],
        [0.078, 0.06],
        [0.078, 0.4],
        [0.068, 0.445],
        [0.036, 0.472],
        [0.022, 0.476],
        [0.022, 0.5],
        [0, 0.5],
      ],
      steel,
      44,
    );
    // A band of red round each, and the tap on its neck.
    ring(s, b, 0.0785, 0.006, 0.375, p.worn('#8f2a1e', true));
    bar(s, b, 0.016, 0.5, 0.53, p.worn('#a07a42'), 20);
    ring(s, hang(s.g, V(x, 0.575, -0.165), V(0, 1, 0)), 0.03, 0.006, 0, p.worn('#8f2018', true));
  }
  for (const y of [0.13, 0.33]) {
    box(V(0, y, -0.165), V(0.35, 0.034, 0.168), dark, 0.03);
    box(V(0, y, -0.252), V(0.05, 0.046, 0.012), iron, 0.004);
  }
  // The pipe from tap to tap, and a dial for whoever floats behind him.
  pipe(
    s,
    s.g,
    [V(-0.092, 0.55, -0.165), V(-0.05, 0.59, -0.15), V(0.05, 0.59, -0.15), V(0.092, 0.55, -0.165)],
    0.008,
    p.worn('#a07a42'),
  );
  const eye = hang(s.g, V(0, 0.565, -0.16), V(0, 0.25, -1));
  bar(s, eye, 0.034, 0, 0.022, p.worn('#a07a42'), 30);
  bar(s, eye, 0.028, 0.021, 0.0235, p.pad('#d8ccaa'), 30);
}
