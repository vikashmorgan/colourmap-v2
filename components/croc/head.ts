/**
 * Crocodile Jack's head (docs/specs/drive-crocodile-jack.md): the long grin, black sunglasses pushed
 * up against the bumps of his eyes. Its origin is where the neck starts; the snout looks along +z.
 */

import * as THREE from 'three';
import {
  ball,
  body,
  carve,
  egg,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
} from '@/components/dali/solids';
import { box } from '@/components/pirates/paint';
import { type Smith, V } from '@/components/tower/smith';
import { JACK } from './skin';

/** The line of his mouth: down along the snout, a wave in it, and up into the cheek. */
const lips = (z: number) =>
  0.098 +
  0.022 * Math.sin((z - 0.2) * 14) * smooth(0.2, 0.3, z) +
  0.135 * smooth(0.27, 0.04, z) ** 1.3;
/** How far the jaws stand apart. */
const gap = (z: number) => 0.003 + 0.0085 * smooth(0.06, 0.4, z);

const both = (f: (s: 1 | -1) => [Solid, number][]): [Solid, number][] => [...f(1), ...f(-1)];

/** His head without the mouth cut in. */
export const SHUT = body([
  [egg([0, 0.2, 0.0], [0.205, 0.165, 0.23]), 0],
  [rod([0, -0.2, -0.07], [0, 0.12, -0.02], 0.215, 0.19), 0.09],
  // The jowls he has eaten himself.
  ...both((s) => [[egg([s * 0.1, 0.07, 0.07], [0.125, 0.115, 0.17]), 0.07]]),
  [egg([0, -0.02, 0.1], [0.16, 0.12, 0.17]), 0.08],
  // The snout, long and flat, wider again at the nose.
  [box([0, 0.145, 0.32], [0.142, 0.07, 0.24], 0.06), 0.1],
  [egg([0, 0.158, 0.585], [0.138, 0.078, 0.095]), 0.07],
  [box([0, 0.052, 0.33], [0.128, 0.052, 0.25], 0.045), 0.06],
  [egg([0, 0.05, 0.56], [0.116, 0.052, 0.085]), 0.05],
  // The bumps he sees and breathes from.
  ...both((s) => [
    [egg([s * 0.1, 0.33, 0.075], [0.066, 0.07, 0.095]), 0.05],
    [ball([s * 0.062, 0.228, 0.61], 0.038), 0.035],
    [egg([s * 0.075, 0.232, 0.36], [0.026, 0.024, 0.13]), 0.05],
    [egg([s * 0.165, 0.215, 0.1], [0.05, 0.045, 0.075]), 0.05],
  ]),
]);
const NOSE = both((s) => [[egg([s * 0.068, 0.262, 0.632], [0.016, 0.02, 0.024]), 0.01]]);
const holes = body(NOSE);
/** Under 0 between his jaws. */
const mouth: Solid = (x, y, z) =>
  Math.max(Math.abs(y - lips(z)) - gap(z), 0.055 - z, Math.abs(x) - 0.3);
const HEAD_SKIN: Solid = (x, y, z) =>
  carve(carve(SHUT(x, y, z), -holes(x, y, z), 0.012), -mouth(x, y, z), 0.012);

/** Where a line from `from` along `way` last leaves a solid. */
export function leaves(f: Solid, from: THREE.Vector3, way: THREE.Vector3, far = 1): THREE.Vector3 {
  const d = way.clone().normalize();
  let t = far;
  for (let i = 0; i < 200 && t > 0; i++) {
    const p = from.clone().addScaledVector(d, t);
    const v = f(p.x, p.y, p.z);
    if (v < 0.0004) break;
    t -= Math.max(0.0006, v * 0.7);
  }
  return from.clone().addScaledVector(d, Math.max(0, t));
}

const C = (c: string) => new THREE.Color(c);
const [BACK, GREEN, PALE, GUM] = [C('#26350f'), C('#4c6220'), C('#8a8a48'), C(JACK.gum.colour)];

/** One skin on the smith's bench, with a colour of its own at every point and how big its scales are. */
export function hide(
  m: Smith,
  f: Solid,
  lo: P3,
  hi: P3,
  h: number,
  tint: (x: number, y: number, z: number) => THREE.Color,
  size: (x: number, y: number, z: number) => number,
) {
  const g = skinOf(f, lo, hi, h, tint);
  const p = g.attributes.position;
  const big = new Float32Array(p.count).map((_, i) => size(p.getX(i), p.getY(i), p.getZ(i)));
  m.add(g, JACK.scales, big, 1, g.attributes.color.array as Float32Array);
}

/** A keeled plate standing on his back, its ridge along `along`. */
export function scute(
  m: Smith,
  at: THREE.Vector3,
  out: THREE.Vector3,
  along: THREE.Vector3,
  r: number,
) {
  const g = new THREE.SphereGeometry(r, 12, 9);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const keel = Math.max(0, 1 - Math.abs(x) / (r * 0.75));
    p.setXYZ(i, x * 0.85, Math.max(-r * 0.3, y * (0.35 + 0.85 * keel)), z * 1.25);
  }
  g.computeVertexNormals();
  const y = out.clone().normalize();
  const z = along.clone().addScaledVector(y, -along.dot(y)).normalize();
  g.applyMatrix4(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(at));
  const n = p.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) BACK.toArray(c, i * 3);
  m.add(g, JACK.scales, new Float32Array(n).fill(0.1), 1, c);
}

function tooth(m: Smith, at: THREE.Vector3, out: THREE.Vector3, long: number, down: 1 | -1) {
  const n = 7;
  const g = new THREE.CylinderGeometry(long * 0.03, long * 0.27, long, 9, n);
  const p = g.attributes.position as THREE.BufferAttribute;
  const rim = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) / long + 0.5;
    rim[i] = smooth(-0.1, 0.35, u);
    // Fat above, drawn to a point, and bent back in toward the jaw.
    const k = 1 + 0.5 * Math.sin(u * Math.PI);
    p.setXYZ(
      i,
      p.getX(i) * k,
      (u - 0.18) * long * -down,
      p.getZ(i) * k + 0.16 * long * (u - u * u * 1.6),
    );
  }
  if (down === 1) g.index?.array.reverse();
  g.computeVertexNormals();
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(out.x, out.z)).setPosition(at));
  m.add(g, JACK.tooth, rim);
}

function teeth(m: Smith) {
  // Round the snout from one cheek to the other, upper and lower by turns.
  for (const s of [1, -1] as const)
    for (let i = 0; i < 17; i++) {
      const u = i / 16;
      const front = Math.max(0, (u - 0.72) / 0.28);
      const z = 0.13 + 0.4 * Math.min(1, u / 0.72);
      const way = V(s * Math.cos(front * 1.42), 0, Math.sin(front * 1.42));
      const y = lips(z + 0.07 * front);
      const down = i % 2 === 0 ? 1 : -1;
      const at = leaves(SHUT, V(0, y + down * 0.014, z), way, 0.3).addScaledVector(way, -0.004);
      const big = [0.7, 1.15, 0.85, 1.3][(i * 3) % 4];
      tooth(m, at.setY(y + down * (gap(at.z) + 0.004)), way, 0.041 * big * (0.75 + 0.25 * u), down);
    }
}

function sunglasses(m: Smith, h: number) {
  const pane =
    (s: number, k: number, deep: number): Solid =>
    (x, y, z) => {
      // A little wider above than below, and wrapped round the face.
      const [a, b] = [x - s * 0.093, y];
      const w = 0.079 * (1 + b * 1.6);
      const c = z + x * x * 0.9;
      return Math.max(
        (Math.hypot(
          Math.max(Math.abs(a) - w + 0.028, 0),
          Math.max(Math.abs(b) - 0.052 + 0.028, 0),
        ) -
          0.028 -
          k) *
          0.85,
        Math.abs(c) - deep,
      );
    };
  const rims: Solid = (x, y, z) => {
    const s = x < 0 ? -1 : 1;
    const d = Math.max(pane(s, 0.013, 0.012)(x, y, z), -pane(s, -0.004, 0.05)(x, y, z));
    return Math.min(d, box([0, 0.026, 0], [0.024, 0.011, 0.011], 0.008)(x, y, z)) - 0.002;
  };
  const glass: Solid = (x, y, z) => pane(x < 0 ? -1 : 1, 0, 0.005)(x, y, z);
  m.at(V(0, 0.296, 0.205), [-0.12, 0, 0], () => {
    m.add(skinOf(rims, [-0.22, -0.09, -0.08], [0.22, 0.09, 0.03], h * 0.55), JACK.shade);
    m.add(skinOf(glass, [-0.21, -0.08, -0.07], [0.21, 0.08, 0.02], h * 0.7), JACK.shade);
    m.both((s) => {
      const arm = rod([s * 0.187, 0.035, -0.03], [s * 0.212, 0.0, -0.27], 0.0105, 0.009);
      m.add(skinOf(arm, [-0.24, -0.04, -0.3], [0.24, 0.07, 0], h * 0.7), JACK.shade);
      m.add(new THREE.SphereGeometry(0.0075, 8, 6).translate(s * 0.172, 0.035, -0.012), JACK.gold);
    });
  });
}

/** Without his glasses: gold eyes half shut under heavy lids, sure of himself. */
function eyes(m: Smith, h: number) {
  m.both((s) => {
    const at = V(s * 0.124, 0.336, 0.112);
    const look = V(s * 0.62, -0.04, 0.78).normalize();
    m.ball(0.05, JACK.iris, at);
    // The slit, and a wet light in it.
    const slit = new THREE.SphereGeometry(0.0512, 20, 14).scale(0.2, 0.72, 1);
    const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), look);
    m.add(slit.applyQuaternion(turn).translate(at.x, at.y, at.z), JACK.shade);
    const lid = (up: 1 | -1, cut: number) => {
      const f: Solid = (x, y, z) => {
        const [a, b, c] = [x - at.x, y - at.y, z - at.z];
        const ahead = a * look.x + c * look.z;
        const r = Math.hypot(a, b, c);
        return Math.max(Math.abs(r - 0.054) - 0.0075, up * (cut + ahead * 0.12 - b));
      };
      const w = 0.07;
      hide(
        m,
        f,
        [at.x - w, at.y - w, at.z - w],
        [at.x + w, at.y + w, at.z + w],
        Math.min(0.009, h * 0.6),
        () => (up > 0 ? BACK.clone().lerp(GREEN, 0.6) : GREEN),
        () => 0.05,
      );
    };
    lid(1, 0.004);
    lid(-1, -0.026);
  });
}

/** Hanging out over his front teeth, for the effort. */
function tongue(m: Smith, h: number) {
  const f = body([
    [egg([0, 0.092, 0.6], [0.05, 0.013, 0.1]), 0],
    [egg([0, 0.072, 0.7], [0.047, 0.015, 0.045]), 0.05],
    [egg([0.004, 0.022, 0.728], [0.043, 0.055, 0.016]), 0.05],
  ]);
  // A line down the middle, no more.
  const groove: Solid = (x, y, z) => f(x, y, z) + 0.004 * Math.exp(-((x / 0.008) ** 2));
  m.add(
    skinOf(groove, [-0.08, -0.06, 0.45], [0.08, 0.13, 0.78], Math.min(0.009, h * 0.7)),
    JACK.tongue,
  );
}

/** `h` is how big a cell of his skin is; `bare`: no glasses, and his tongue out. */
export function jackHead(m: Smith, h: number, bare = false) {
  hide(
    m,
    HEAD_SKIN,
    [-0.29, -0.3, -0.34],
    [0.29, 0.44, 0.72],
    h,
    (x, y, z) => {
      if (z > 0.06 && Math.abs(y - lips(z)) < gap(z) + 0.006 && SHUT(x, y, z) < -0.012) return GUM;
      if (holes(x, y, z) < 0.004) return C('#0c0f06');
      const low = smooth(lips(z) + 0.01, lips(z) - 0.06, y);
      return GREEN.clone()
        .lerp(BACK, smooth(0.2, 0.36, y) * 0.75 + 0.5 * smooth(0, -0.2, z) * (1 - low))
        .lerp(PALE, low * 0.8);
    },
    (_, y, z) => 0.1 + 0.55 * smooth(0.1, -0.2, z) + 0.2 * smooth(0.05, -0.1, y),
  );
  teeth(m);
  if (bare) {
    eyes(m, h);
    tongue(m, h);
  } else sunglasses(m, h);
  // Heavy lids over the glasses, and the crest that runs down his neck.
  m.both((s) => {
    for (let i = 0; i < 4; i++) {
      const z = 0.0 - i * 0.075;
      const way = V(s * (0.3 + 0.06 * i), 1, -0.35 * i);
      const from = V(0, 0.16 - i * 0.03, z);
      scute(m, leaves(SHUT, from, way, 0.5), way, V(0, 0, 1), 0.036 + 0.003 * i);
      const wide = V(s * (1 + 0.12 * i), 0.75, -0.3 * i);
      if (i) scute(m, leaves(SHUT, from, wide, 0.5), wide, V(0, 0, 1), 0.03);
    }
  });
}
