/**
 * Bare robot hands and forearms (docs/specs/drive-mothership.md, "The bare robots"). Asked 2026-12-27
 * about the detective's: "the hands and forearms of Nick Valentine were amazing, and we can use that
 * for some robots. Avec des manches retroussées". Two shells over a dark core with a rod beside them,
 * a ball for a wrist, and a filled hand with jointed fingers ("the hands, not this empty square frame").
 */

import * as THREE from 'three';
import { ARM, type HungLimb } from '@/components/mothership/lantern-suit';
import { DARK, type Mats, STEEL } from '@/components/mothership/metals';
import { cord, mix, Piece, type Point, put, sleeve } from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A bar from a to b with cut corners, `w` across x and `h` across z, narrower at its end. */
function bar(a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, end = 0.86) {
  const long = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(0.5 * end, 0.5, long, 8, 1).toNonIndexed();
  g.rotateY(Math.PI / 8);
  g.scale(w * 1.08, 1, h * 1.08);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()),
  );
  const mid = a.clone().lerp(b, 0.5);
  g.translate(mid.x, mid.y, mid.z);
  g.computeVertexNormals();
  return g;
}

/** The filled middle of a hand: round at the wrist, broad and square at the knuckles. */
function palm(x: number, thick: number, [y0, y1]: Point, size: number) {
  const [rows, turns] = [10, 32];
  const at: number[] = [];
  const index: number[] = [];
  const pow = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    // Its two ends are drawn in, so that no edge is sharp.
    const round = Math.min(1, 0.72 + 2.8 * Math.min(v, 1 - v));
    const [w, h] = [mix(0.03, 0.047, Math.min(1, v * 1.7)) * size, thick * mix(1.12, 0.92, v)];
    for (let i = 0; i <= turns; i++) {
      const a = (i / turns) * Math.PI * 2;
      at.push(x + pow(Math.cos(a)) * h * round, mix(y0, y1, v), pow(Math.sin(a)) * w * round);
      if (j < rows && i < turns) {
        const n = j * (turns + 1) + i;
        index.push(n, n + 1, n + turns + 1, n + 1, n + turns + 2, n + turns + 1);
      }
    }
  }
  // The lids.
  for (const [j, v] of [
    [0, y0],
    [rows, y1],
  ]) {
    const mid = at.length / 3;
    at.push(x, v, 0);
    for (let i = 0; i < turns; i++) {
      const n = j * (turns + 1) + i;
      index.push(...(j ? [mid, n, n + 1] : [mid, n + 1, n]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * The hand on an arm, its fingers closed this far (0 flat and side by side, 1 a fist); gives back what it holds. With
 * `grip` they are shut round the grip of a pistol, the first one along its trigger guard.
 */
export function frameHand(
  arm: HungLimb,
  side: 1 | -1,
  mats: Mats,
  metal: string,
  closed = 0.35,
  grip = false,
): THREE.Object3D {
  const p = new Piece();
  p.add('metal', new THREE.SphereGeometry(0.032, 22, 16), metal);
  // The palm: a dark core with one painted shell over the back of it and round its edges.
  const [top, foot, wide] = [-0.036, -0.112, 0.042];
  p.add('metal', palm(-side * 0.004, 0.0165, [top + 0.006, foot - 0.006], 0.95), DARK);
  p.add('metal', palm(side * 0.005, 0.0165, [top - 0.004, foot + 0.003], 1.04), metal);
  // Fingers: three bones each with a ball between, bending in toward the palm.
  const bones = (line: THREE.Vector3[], thick: number) => {
    for (let k = 0; k < line.length - 1; k++) {
      const [at, to] = [line[k], line[k + 1]];
      const d = to.clone().sub(at).normalize();
      p.add('metal', put(new THREE.SphereGeometry(thick * 0.56, 12, 8), [at.x, at.y, at.z]), DARK);
      p.add(
        'metal',
        bar(
          at.clone().addScaledVector(d, thick * 0.3),
          to,
          thick,
          thick * 1.05,
          k === 2 ? 0.7 : 0.9,
        ),
        metal,
      );
    }
  };
  const finger = (
    from: THREE.Vector3,
    way: THREE.Vector3,
    long: number[],
    thick: number,
    curl: number,
  ) => {
    const line = [from];
    const d = way.clone();
    const hinge = V(-side, 0, 0).cross(way).normalize().negate();
    long.forEach((l, k) => {
      d.applyAxisAngle(hinge, curl * (k ? 1.25 : 0.7));
      line.push(line[k].clone().addScaledVector(d, l));
    });
    bones(line, thick);
  };
  const flat = !grip && closed === 0;
  for (let i = 0; i < 4; i++) {
    const z = 0.0335 - i * 0.0222;
    const k = [0.95, 1.05, 1, 0.82][i];
    finger(
      V(0, foot - 0.008, z),
      V(0, -1, flat ? 0 : z * 1.4).normalize(),
      [0.037 * k, 0.027 * k, 0.022 * k],
      0.0185,
      grip ? (i ? 0.92 : 0.2) : closed * (1 + i * 0.05),
    );
  }
  // The thumb goes over the back of a grip and lies along its other side.
  if (grip)
    bones(
      [
        [0.004, -0.05, 0.046],
        [0.03, -0.068, 0.046],
        [0.051, -0.09, 0.042],
        [0.054, -0.113, 0.04],
      ].map(([x, y, z]) => V(-side * x, y, z)),
      0.02,
    );
  else
    finger(
      V(-side * 0.004, top - 0.012, wide + 0.01),
      V(-side * (flat ? 0.06 : 0.25), -0.75, flat ? 0.02 : 0.62).normalize(),
      [0.034, 0.028, 0.022],
      0.02,
      closed * 0.55,
    );
  // It takes the place of the hand that was there.
  for (const o of arm.tip.children.filter((c) => c.userData.part === 'hand metal')) {
    arm.tip.remove(o);
    if (o instanceof THREE.Mesh) o.geometry.dispose();
  }
  p.into(arm.tip, mats, 'hand');
  const fist = new THREE.Group();
  fist.position.set(-side * 0.03, foot - 0.03, 0);
  arm.tip.add(fist);
  return fist;
}

/** The forearm on an arm: a dark core, two plump shells, a cuff, and a rod down the thumb's side. */
export function shellForearm(arm: HungLimb, mats: Mats, metal: string, second: string) {
  const p = new Piece();
  const l = ARM[1];
  const tube = (line: Point[], base: string, worn: string) =>
    p.add(
      'metal',
      sleeve(
        line,
        [30, 16],
        { base, worn, deep: '#120c09', edges: [0, 0.1, 0.1] },
        undefined,
        1.06,
      ),
    );
  tube(
    [
      [0.026, -l + 0.02],
      [0.034, -0.2],
      [0.04, -0.05],
      [0.03, 0.01],
    ],
    DARK,
    '#54453a',
  );
  // Each shell swells, and its rims turn in.
  const shell = (y0: number, y1: number, r0: number, r1: number, colour: string) =>
    tube(
      [
        [r1 * 0.78, y1],
        [r1, y1 + 0.012],
        [mix(r1, r0, 0.55) * 1.05, mix(y1, y0, 0.5)],
        [r0, y0 - 0.012],
        [r0 * 0.8, y0],
      ],
      colour,
      '#c79a68',
    );
  shell(-0.045, -0.148, 0.069, 0.062, metal);
  shell(-0.164, -0.25, 0.06, 0.05, second);
  shell(-0.262, -0.292, 0.042, 0.042, metal);
  p.add(
    'metal',
    cord(
      [V(0.01, -0.13, 0.066), V(0.008, -0.2, 0.062), V(0.004, -0.275, 0.042)],
      0.0055,
      false,
      8,
      6,
    ),
    STEEL,
  );
  p.add('metal', put(new THREE.SphereGeometry(0.044, 20, 14), [0, 0, 0]), DARK);
  p.into(arm.low, mats, 'forearm');
}
