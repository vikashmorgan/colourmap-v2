/**
 * Lamps: a whole head that is one, without eyes or anything else, or a small one on top of a head
 * (docs/specs/drive-robot-heads.md). Asked 2026-12-27: "a classic genius lamp, you know, like the symbol of
 * ideas, or … the one you use for music amps … more like long pills."
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import { bar, blown, hang, lamp, pipe, ring, type Site, turned } from './kit';

/** Builds a lamp up along +z from 0; about 0.2 high. */
type Lamp = (s: Site, o: THREE.Object3D) => void;

/** The glow in the glass. */
function glow(s: Site, o: THREE.Object3D, z: number, r: number, tall = 1, k = 0.75) {
  if (!s.t.light) return;
  const m = mesh(new THREE.SphereGeometry(r, s.p.n(32), s.p.n(20)), s.p.aura(s.t.light, k), o);
  m.position.z = z;
  m.scale.z = tall;
}
/** A line through points, eased, as [radius, height]. */
const eased = (pts: [number, number][], n: number): [number, number][] =>
  new THREE.SplineCurve(pts.map(([r, z]) => new THREE.Vector2(r, z)))
    .getPoints(n)
    .map((v) => [Math.max(0, v.x), v.y]);

/** The light bulb that means an idea. */
const bulb: Lamp = (s, o) => {
  const { p, t } = s;
  turned(
    s,
    o,
    [
      [0, 0],
      [0.05, 0],
      [0.052, 0.004],
      [0.052, 0.018],
      [0.046, 0.024],
      [0, 0.024],
    ],
    p.worn(t.plate, t.painted),
  );
  // The screw of it, in brass.
  const screw: [number, number][] = Array.from({ length: 33 }, (_, i) => [
    0.036 + 0.0026 * Math.cos((i / 32) * Math.PI * 8),
    0.022 + (i / 32) * 0.032,
  ]);
  turned(s, o, screw, p.worn('#b98a52', false, 0.26));
  bar(s, o, 0.038, 0.052, 0.058, p.pad(t.pad), 40);
  // Its post, two wires, and the thread that glows between them.
  turned(
    s,
    o,
    [
      [0.015, 0.056],
      [0.009, 0.072],
      [0.006, 0.094],
      [0, 0.096],
    ],
    p.clear(),
    20,
  );
  const wire = p.worn(t.trim, false, 0.2);
  for (const q of [-1, 1])
    pipe(
      s,
      o,
      [V(q * 0.006, 0, 0.056), V(q * 0.008, 0, 0.092), V(q * 0.027, 0, 0.128)],
      0.0011,
      wire,
    );
  const thread = Array.from({ length: 61 }, (_, i) => {
    const u = (i / 60) * 2 - 1;
    const a = i * 1.25;
    return V(u * 0.027, Math.cos(a) * 0.0036, 0.128 + 0.013 * (1 - u * u) + Math.sin(a) * 0.0036);
  });
  pipe(s, o, thread, 0.0014, lamp(s, 2.6));
  glow(s, o, 0.134, 0.062);
  blown(
    s,
    o,
    eased(
      [
        [0.034, 0.056],
        [0.038, 0.074],
        [0.057, 0.1],
        [0.07, 0.132],
        [0.061, 0.17],
        [0.034, 0.194],
        [0, 0.201],
      ],
      p.n(40),
    ),
  );
};

/** The long glass tube of a music amplifier. */
const valve: Lamp = (s, o) => {
  const { p, t } = s;
  turned(
    s,
    o,
    [
      [0, 0],
      [0.054, 0],
      [0.056, 0.004],
      [0.056, 0.03],
      [0.05, 0.036],
      [0, 0.036],
    ],
    p.worn(t.plate, t.painted),
  );
  ring(s, o, 0.0485, 0.0034, 0.038, p.worn('#b98a52', false, 0.26));
  // Dark plates round the heater, which shows over and under them.
  const plate = p.metal('#4b423b', 0.7, 0.48);
  for (const q of [-1, 1]) {
    const half = mesh(
      new THREE.CylinderGeometry(0.021, 0.021, 0.078, p.n(24), 1, true, -1.15, 2.3),
      plate,
      o,
    );
    half.rotation.x = Math.PI / 2;
    half.rotation.y = q > 0 ? 0 : Math.PI;
    half.position.z = 0.118;
    for (const z of [0.084, 0.118, 0.152]) {
      const rib = mesh(new THREE.BoxGeometry(0.06, 0.0022, 0.004), plate, o);
      rib.position.set(0, q * 0.0085, z);
    }
  }
  const mica = p.metal('#a89a84', 0.1, 0.5);
  for (const z of [0.07, 0.166]) bar(s, o, 0.036, z, z + 0.0022, mica, 32);
  for (const q of [-1, 1])
    bar(s, hang(o, V(q * 0.03, 0, 0)), 0.0018, 0.036, 0.18, p.worn(t.trim, false, 0.2), 8);
  for (const x of [-0.0085, 0, 0.0085])
    pipe(s, o, [V(x, 0, 0.044), V(x, 0, 0.118), V(x, 0, 0.184)], 0.0024, lamp(s, 2.4));
  glow(s, o, 0.056, 0.034, 0.8);
  glow(s, o, 0.12, 0.043, 1.6, 0.32);
  // The silver inside its top, and the little tip where it was sealed.
  const cap = (from: number, r: number): [number, number][] =>
    Array.from({ length: p.n(14) + 1 }, (_, i) => {
      const a = from + (i / p.n(14)) * (Math.PI / 2 - from);
      return [r * Math.cos(a), 0.182 + r * Math.sin(a)];
    });
  turned(s, o, cap(0.86, 0.0445), p.worn('#8e8a86', false, 0.12));
  blown(s, o, [
    [0.046, 0.034],
    [0.046, 0.182],
    ...cap(0.02, 0.046).slice(0, -1),
    [0.004, 0.229],
    [0.0026, 0.236],
    [0, 0.238],
  ]);
};

export const LAMPS = { bulb, valve };
export type LampKind = keyof typeof LAMPS;
export const LAMP_KINDS = Object.keys(LAMPS) as LampKind[];

/** A lamp whose foot is at `at`, standing up. */
export function putLamp(s: Site, kind: LampKind, at: THREE.Vector3, size = 1) {
  const o = hang(s.g, at, V(0, 1, 0));
  o.scale.setScalar(size);
  LAMPS[kind](s, o);
  return o;
}
