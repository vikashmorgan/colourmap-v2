/**
 * Hands that hold a light blade (docs/specs/drive-blade.md). Asked 2026-12-25: "the lightsaber's not
 * touching the hands of our robot guys". The hilt runs through both fists, the light starts at its
 * mouth right above them, and where two arms cannot both reach, the hilt comes to the hands.
 */

import * as THREE from 'three';

/** Along the hilt from the middle of the upper fist (m, before scaling): the lower fist, both ends. */
export const GRIP = 0.122;
export const MOUTH = 0.125;
export const POMMEL = 0.245;
/** From the middle of a fist back to its wrist. */
const WRIST = 0.062;

export interface HandMats {
  plate: THREE.Material;
  dark: THREE.Material;
  glow: THREE.Material;
}

/** The hilt, along +y, its origin in the middle of the upper fist. */
export function buildHilt(m: HandMats, double: boolean): THREE.Group {
  const g = new THREE.Group();
  const turned = (points: [number, number][], mat: THREE.Material) => {
    const at = points.map(([r, y]) => new THREE.Vector2(r, y));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(at, 24), mat));
  };
  // The grip the fists close on, dark and ribbed.
  const ribs: [number, number][] = [];
  for (let i = 0; i <= 26; i++) ribs.push([i % 2 ? 0.0275 : 0.0245, -0.17 + (i / 26) * 0.23]);
  turned(ribs, m.dark);
  // The mouth: a collar, a neck and a lip the light comes out of.
  const mouth: [number, number][] = [
    [0.0275, 0.058],
    [0.035, 0.064],
    [0.035, 0.082],
    [0.026, 0.09],
    [0.026, 0.1],
    [0.037, 0.108],
    [0.034, MOUTH + 0.006],
    [0.02, MOUTH - 0.004],
    [0, MOUTH - 0.004],
  ];
  turned(mouth, m.plate);
  const foot: [number, number][] = double
    ? [
        [0, -POMMEL + 0.004],
        [0.02, -POMMEL + 0.004],
        [0.034, -POMMEL - 0.006],
        [0.037, -0.225],
        [0.027, -0.215],
        [0.0275, -0.17],
      ]
    : [
        [0, -POMMEL],
        [0.024, -POMMEL + 0.002],
        [0.034, -0.222],
        [0.034, -0.19],
        [0.0275, -0.18],
        [0.0275, -0.17],
      ];
  turned(foot, m.plate);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.0355, 0.0035, 8, 28), m.glow);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.073;
  g.add(band);
  return g;
}

/**
 * A hand: the hilt runs up its +y through the origin, its knuckles face +z, its wrist is behind it.
 * `side` 1 is the left hand, -1 the right. Shows either the fist or the open palm.
 */
export function buildHand(m: HandMats, side: 1 | -1, k: number) {
  const group = new THREE.Group();
  const fist = new THREE.Group();
  const open = new THREE.Group();
  const add = (
    to: THREE.Group,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    at: [number, number, number],
    turn: [number, number, number] = [0, 0, 0],
    size: [number, number, number] = [1, 1, 1],
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...at);
    mesh.rotation.set(...turn);
    mesh.scale.set(...size);
    to.add(mesh);
  };
  const ball = () => new THREE.SphereGeometry(0.05, 18, 14);
  // The heel of the hand, behind the hilt.
  add(fist, ball(), m.dark, [-side * 0.008, 0, -0.036], [0, 0, 0], [0.92, 1.02, 0.66]);
  // Four fingers closed right round it, and one plate over their knuckles.
  for (let i = 0; i < 4; i++) {
    const y = 0.038 - i * 0.0255;
    const finger = new THREE.TorusGeometry(0.0385, 0.0142, 8, 22, Math.PI * 1.5);
    add(
      fist,
      finger,
      m.dark,
      [0, y, 0],
      [Math.PI / 2, 0, side > 0 ? -Math.PI * 0.62 : Math.PI * 0.12],
    );
  }
  add(fist, ball(), m.plate, [side * 0.034, 0, 0.026], [0, side * 0.85, 0], [0.62, 0.92, 0.36]);
  // The thumb across them, up toward the light.
  add(
    fist,
    new THREE.CapsuleGeometry(0.0145, 0.042, 5, 12),
    m.dark,
    [-side * 0.03, 0.03, 0.028],
    [0.5, 0, side * 0.75],
  );
  add(fist, ball(), m.plate, [side * 0.03, 0.002, -0.034], [0, side * 0.5, 0], [0.42, 0.72, 0.42]);
  // Open: the palm faces +z, the fingers spread up.
  add(open, ball(), m.dark, [0, 0, -0.01], [0, 0, 0], [0.95, 1, 0.46]);
  for (let i = 0; i < 4; i++) {
    const out = (i - 1.5) * 0.024;
    add(
      open,
      new THREE.CapsuleGeometry(0.0128, 0.056, 5, 12),
      m.dark,
      [out * 1.25, 0.074 - Math.abs(out) * 0.25, 0.002],
      [0.18, 0, -out * 6],
    );
  }
  add(
    open,
    new THREE.CapsuleGeometry(0.0145, 0.04, 5, 12),
    m.dark,
    [-side * 0.056, 0.014, 0.008],
    [0.2, 0, side * 0.95],
  );
  add(open, ball(), m.plate, [0, 0.004, -0.024], [0, 0, 0], [0.72, 0.74, 0.3]);
  open.visible = false;
  group.add(fist, open);
  group.scale.setScalar(k);
  return { group, fist, open };
}

export type Hand = ReturnType<typeof buildHand>;

const x = new THREE.Vector3();
const y = new THREE.Vector3();
const z = new THREE.Vector3();
const basis = new THREE.Matrix4();

/** Where the wrist is for a fist at `at` round a hilt along `dir`, on an arm from `shoulder`. */
export function wristOf(at: THREE.Vector3, dir: THREE.Vector3, shoulder: THREE.Vector3) {
  const back = shoulder.clone().sub(at);
  back.addScaledVector(dir, -0.8 * back.dot(dir));
  if (back.lengthSq() < 1e-6) back.set(0, 0, -1);
  return back.setLength(WRIST).add(at);
}

/** Turns a hand so the hilt runs through it and its wrist is where the arm comes in. */
export function turnHand(
  hand: THREE.Object3D,
  at: THREE.Vector3,
  dir: THREE.Vector3,
  wrist: THREE.Vector3,
) {
  y.copy(dir);
  z.copy(at).sub(wrist);
  z.addScaledVector(y, -z.dot(y));
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(y, -y.z);
  z.normalize();
  x.crossVectors(y, z);
  hand.position.copy(at);
  hand.quaternion.setFromRotationMatrix(basis.makeBasis(x, y, z));
}

/**
 * Moves a hilt (`at`: the upper fist) until both arms reach it. `reach` is an arm's whole length;
 * `both` is how much the lower hand counts: 0 when it has let go; `apart` is where that one is along it.
 */
export function bringTo(
  at: THREE.Vector3,
  dir: THREE.Vector3,
  upper: THREE.Vector3,
  lower: THREE.Vector3,
  reach: number,
  both: number,
  apart = -GRIP,
) {
  const pull = (shoulder: THREE.Vector3, along: number, k: number) => {
    const wrist = wristOf(at.clone().addScaledVector(dir, along), dir, shoulder);
    const short = shoulder.clone().sub(wrist);
    const over = short.length() - reach;
    if (over > 0) at.addScaledVector(short.normalize(), over * k);
  };
  for (let i = 0; i < 14; i++) {
    if (both > 0) pull(lower, apart, both);
    pull(upper, 0, 1);
  }
  return at;
}
