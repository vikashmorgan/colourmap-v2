/**
 * Bare robot hands and forearms (docs/specs/drive-mothership.md, "The bare robots"). Asked 2026-12-27
 * about the detective's: "the hands and forearms of Nick Valentine were amazing, and we can use that
 * for some robots. Avec des manches retroussées". Two shells over a dark core with a rod beside them,
 * a ball for a wrist, and a hand you can see through: an open frame, its tendons, jointed fingers.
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

/** The hand on an arm, its fingers closed this far (0 open, 1 a fist); gives back what it holds. */
export function frameHand(
  arm: HungLimb,
  side: 1 | -1,
  mats: Mats,
  metal: string,
  closed = 0.35,
): THREE.Object3D {
  const p = new Piece();
  p.add('metal', new THREE.SphereGeometry(0.032, 22, 16), metal);
  // The palm: a frame, thin through x, with the tendons to be seen in it.
  const [top, foot, wide] = [-0.036, -0.112, 0.042];
  for (const z of [-wide, wide])
    p.add('metal', bar(V(0, top, z), V(0, foot, z * 0.98), 0.02, 0.013, 1), metal);
  p.add('metal', bar(V(0, top, -wide - 0.006), V(0, top, wide + 0.006), 0.022, 0.018, 1), metal);
  p.add('metal', bar(V(0, foot, -wide - 0.006), V(0, foot, wide + 0.006), 0.022, 0.014, 1), metal);
  for (let i = 0; i < 4; i++) {
    const z = 0.031 - i * 0.0205;
    p.add(
      'metal',
      cord([V(0, -0.02, z * 0.4), V(0, -0.07, z * 0.8), V(0, foot, z)], 0.0038, false, 6, 4),
      i % 2 ? STEEL : DARK,
    );
  }
  // Fingers: three bones each with a ball between, bending in toward the palm.
  const finger = (
    from: THREE.Vector3,
    way: THREE.Vector3,
    long: number[],
    thick: number,
    curl: number,
  ) => {
    const at = from.clone();
    const d = way.clone();
    const hinge = V(-side, 0, 0).cross(way).normalize().negate();
    long.forEach((l, k) => {
      p.add('metal', put(new THREE.SphereGeometry(thick * 0.56, 12, 8), [at.x, at.y, at.z]), DARK);
      d.applyAxisAngle(hinge, curl * (k ? 1.25 : 0.7));
      const to = at.clone().addScaledVector(d, l);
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
      at.copy(to);
    });
  };
  for (let i = 0; i < 4; i++) {
    const z = 0.0335 - i * 0.0222;
    const k = [0.95, 1.05, 1, 0.82][i];
    finger(
      V(0, foot - 0.008, z),
      V(0, -1, z * 1.4).normalize(),
      [0.037 * k, 0.027 * k, 0.022 * k],
      0.0185,
      closed * (1 + i * 0.05),
    );
  }
  finger(
    V(-side * 0.004, top - 0.012, wide + 0.01),
    V(-side * 0.25, -0.75, 0.62).normalize(),
    [0.034, 0.028, 0.022],
    0.02,
    closed * 0.55,
  );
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
