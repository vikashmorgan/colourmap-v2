/**
 * Lantern's body (docs/specs/drive-mothership.md, "You"), one for the hangar, the lizard and the
 * light blade fights. Asked 2026-12-26: "the design of our robot guy's body is not the same as in the
 * arena … it feels very simple still … wider lower legs and bigger forearms". What he liked before
 * stays: the rim helmet, the chrome and the two bottles on the back.
 *
 * A body 1.8 m tall, in metres, before each place scales it. +z is the way it faces.
 */

import * as THREE from 'three';
import { rimHelmet } from './rim-helmet';

/** Upper and lower bone (m). */
export const ARM: [number, number] = [0.33, 0.32];
export const LEG: [number, number] = [0.46, 0.46];
/** Where the spine bends, over the hips. */
export const WAIST = 0.14;
/** From the hips' middle: the hip joints, and from the chest's foot the shoulders and the neck. */
export const HIP_JOINT = [0.125, -0.04] as const;
export const SHOULDER = [0.27, 0.49] as const;
export const NECK = 0.58;
/** From the ankle down to the floor. */
export const SOLE = 0.07;

const WARM = '#ff8a3a';

export interface SuitMats {
  suit: THREE.MeshStandardMaterial;
  plate: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  glow: THREE.MeshBasicMaterial;
}

export function suitMats(env: THREE.Texture | null): SuitMats {
  const metal = (color: number, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env });
  return {
    suit: metal(0x34302c, 0.2, 0.72),
    plate: metal(0xa39d96, 0.95, 0.22),
    dark: metal(0x24211f, 0.6, 0.5),
    glass: metal(0x0e0d0d, 0.3, 0.12),
    glow: new THREE.MeshBasicMaterial({
      color: new THREE.Color(WARM).multiplyScalar(1.8),
      toneMapped: false,
    }),
  };
}

type Line = [r: number, y: number][];

/** A part turned on a lathe, smooth through every point of its outline. */
function lathe(line: Line, mat: THREE.Material, part?: string): THREE.Mesh {
  const curve = new THREE.SplineCurve(line.map(([r, y]) => new THREE.Vector2(r, y)));
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(line.length * 5), 32), mat);
  mesh.castShadow = true;
  if (part) mesh.userData.part = part;
  return mesh;
}

/** A ring round +y. */
function ring(r: number, thick: number, y: number, mat: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, thick, 10, 36), mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

/** Two parts that turn on each other at the waist: the hips, and the chest over them. */
export function torso(
  mat: THREE.Material,
  chest: THREE.Group,
  hips: THREE.Group,
  waist: number,
  broad: number,
) {
  const over = lathe(
    [
      [0.02, WAIST - waist * 0.9],
      [waist * 0.7, WAIST - waist * 0.62],
      [waist * 0.98, WAIST],
      [waist * 1.12, 0.24],
      [broad, 0.38],
      [broad * 1.02, 0.46],
      [broad * 0.8, 0.54],
      [0.09, 0.59],
      [0.07, 0.62],
    ],
    mat,
  );
  const under = lathe(
    [
      [0.02, -0.12],
      [waist * 0.82, -0.09],
      [waist * 1.1, 0],
      [waist * 1.02, WAIST * 0.72],
      [waist * 0.8, WAIST],
      [0.02, WAIST + 0.02],
    ],
    mat,
  );
  for (const half of [over, under]) half.scale.z = 0.74;
  chest.add(over);
  hips.add(under);
}

/** One breastplate, from the collar to the ribs and round to the arms, standing just off the suit. */
function breastplate(mat: THREE.Material): THREE.Mesh {
  const line = new THREE.SplineCurve(
    [
      [0.218, 0.288],
      [0.244, 0.292],
      [0.263, 0.35],
      [0.274, 0.43],
      [0.25, 0.505],
      [0.19, 0.556],
      [0.13, 0.582],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
  );
  const half = 1.3;
  const geo = new THREE.LatheGeometry(line.getPoints(36), 40, -half, half * 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.z = 0.79;
  mesh.castShadow = true;
  mesh.userData.part = 'breastplate';
  return mesh;
}

/** Dresses the chest and the hips, and gives back the helmeted head. */
export function lanternTorso(m: SuitMats, chest: THREE.Group, hips: THREE.Group): THREE.Group {
  torso(m.suit, chest, hips, 0.17, 0.25);
  // The two bottles, as he liked them.
  for (const s of [-1, 1] as const) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.32, 8, 28), m.plate);
    tank.position.set(s * 0.12, 0.34, -0.25);
    tank.userData.tank = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.05, 16), m.dark);
    cap.position.set(s * 0.12, 0.62, -0.25);
    const strap = ring(0.108, 0.012, 0.4, m.dark);
    strap.position.x = s * 0.12;
    strap.position.z = -0.25;
    chest.add(tank, cap, strap);
  }
  chest.add(breastplate(m.plate));
  // The lamp on the breastbone, in a dark cup.
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.05, 32), m.dark);
  cup.rotation.x = Math.PI / 2;
  cup.position.set(0, 0.42, 0.205);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.01, 10, 36), m.plate);
  rim.position.set(0, 0.42, 0.23);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.044, 28), m.glow);
  lamp.position.set(0, 0.42, 0.233);
  chest.add(cup, rim, lamp);
  // The belly bends in ribs, over a padded ring.
  for (const [r, y] of [
    [0.183, 0.165],
    [0.19, 0.215],
    [0.206, 0.262],
  ]) {
    const rib = ring(r, 0.017, y, m.dark);
    rib.scale.y = 0.75;
    chest.add(rib);
  }
  const belt = ring(0.185, 0.045, 0.03, m.plate);
  belt.scale.y = 0.78;
  hips.add(belt);
  for (const s of [-1, 1]) {
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), m.dark);
    hub.position.set(s * 0.15, -0.035, 0);
    hips.add(hub);
  }
  const head = new THREE.Group();
  const helmet = rimHelmet({ chrome: m.plate, dark: m.dark, glass: m.glass, glow: m.glow });
  helmet.scale.setScalar(0.94);
  helmet.position.y = 0.24;
  head.add(helmet);
  return head;
}

/** A shoulder: a chrome cap over a dark, padded edge. */
export function shoulderCap(m: SuitMats): THREE.Group {
  const g = new THREE.Group();
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    m.plate,
  );
  cap.castShadow = true;
  g.add(cap, ring(0.13, 0.016, -0.022, m.dark));
  g.scale.set(1.08, 0.98, 1.08);
  return g;
}

/**
 * One arm or leg, as four parts: the upper half (+y away from the body), the joint, the lower half
 * (+y back up to the joint), and what is on the end of it. Halves are centred on their own middle.
 */
export function suitLimb(m: SuitMats, leg: boolean) {
  const upper = new THREE.Group();
  const joint = new THREE.Group();
  const lower = new THREE.Group();
  const end = new THREE.Group();
  if (leg) {
    upper.add(
      lathe(
        [
          [0.098, -0.24],
          [0.112, -0.13],
          [0.104, 0.02],
          [0.086, 0.15],
          [0.078, 0.23],
        ],
        m.suit,
      ),
      ring(0.093, 0.013, 0.105, m.dark),
      ring(0.088, 0.013, 0.145, m.dark),
    );
    joint.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), m.dark));
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.098, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.4),
      m.plate,
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.012;
    joint.add(cap);
    // The wide lower leg: a full calf that comes in a little and opens again over the boot.
    const greave = lathe(
      [
        [0.092, -0.205],
        [0.123, -0.2],
        [0.126, -0.175],
        [0.112, -0.11],
        [0.12, -0.03],
        [0.138, 0.06],
        [0.137, 0.12],
        [0.118, 0.17],
        [0.098, 0.182],
        [0.08, 0.17],
      ],
      m.plate,
      'greave',
    );
    greave.scale.z = 1.06;
    greave.position.z = -0.008;
    const line = ring(0.1145, 0.006, -0.105, m.glow);
    line.scale.y = 1.06;
    line.position.z = -0.008;
    lower.add(greave, line);
    // The boot: a dark sole and heel under a round chrome toe.
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.106, 0.14, 8, 24), m.dark);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.04, 1, 0.44);
    sole.position.set(0, -0.023, 0.045);
    const toe = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      m.plate,
    );
    toe.scale.set(1.12, 0.78, 1.3);
    toe.position.set(0, -0.022, 0.085);
    const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.088, 24, 16), m.dark);
    end.add(sole, toe, ankle);
  } else {
    upper.add(
      lathe(
        [
          [0.074, -0.17],
          [0.08, -0.08],
          [0.074, 0.02],
          [0.064, 0.1],
          [0.06, 0.165],
        ],
        m.suit,
      ),
      ring(0.068, 0.011, 0.05, m.dark),
      ring(0.065, 0.011, 0.085, m.dark),
    );
    joint.add(new THREE.Mesh(new THREE.SphereGeometry(0.076, 24, 16), m.dark));
    // The big forearm: narrow at the wrist so two fists still fit on one hilt, full to the elbow.
    const gauntlet = lathe(
      [
        [0.044, -0.145],
        [0.062, -0.142],
        [0.066, -0.125],
        [0.068, -0.075],
        [0.092, 0],
        [0.114, 0.07],
        [0.112, 0.112],
        [0.094, 0.135],
        [0.066, 0.128],
      ],
      m.plate,
      'gauntlet',
    );
    lower.add(gauntlet, ring(0.0685, 0.005, -0.078, m.glow));
    // The wrist: a ring the hand turns in.
    end.add(
      new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 12), m.dark),
      ring(0.044, 0.013, 0, m.plate),
    );
  }
  return { parts: [upper, joint, lower, end] as const };
}

/**
 * Where a joint bends: from `a` to `b` with bones `l0` and `l1`, bowed toward `pole`. When `b` is out
 * of reach it is pulled in to where the limb ends.
 */
export function bend(
  a: THREE.Vector3,
  b: THREE.Vector3,
  l0: number,
  l1: number,
  pole: THREE.Vector3,
): THREE.Vector3 {
  const d = b.clone().sub(a);
  const far = d.length() || 1e-4;
  const len = Math.min(far, (l0 + l1) * 0.999);
  d.divideScalar(far);
  if (far > len) b.copy(a).addScaledVector(d, len);
  const along = (l0 * l0 - l1 * l1 + len * len) / (2 * len);
  const out = Math.sqrt(Math.max(0, l0 * l0 - along * along));
  const side = pole.clone().addScaledVector(d, -pole.dot(d));
  if (side.lengthSq() < 1e-6) side.set(0, 0, 1);
  side.normalize();
  return a.clone().addScaledVector(d, along).addScaledVector(side, out);
}

/** A limb hung from one point, bent by turning `low` (the knee or the elbow). Its end is `tip`. */
export interface HungLimb {
  group: THREE.Object3D;
  low: THREE.Object3D;
  tip: THREE.Object3D;
}

/** The same limb for a body that is posed by its joints: straight down when nothing is turned. */
export function hungLimb(m: SuitMats, leg: boolean): HungLimb {
  const [upper, joint, lower, tip] = suitLimb(m, leg).parts;
  const [l0, l1] = leg ? LEG : ARM;
  const group = new THREE.Group();
  const low = new THREE.Group();
  upper.position.y = -l0 / 2;
  upper.rotation.x = Math.PI;
  low.position.y = -l0;
  lower.position.y = -l1 / 2;
  tip.position.y = -l1;
  low.add(joint, lower, tip);
  group.add(upper, low);
  return { group, low, tip };
}

const across = new THREE.Vector3();
const up = new THREE.Vector3();
const ahead = new THREE.Vector3();
const basis = new THREE.Matrix4();

/** The turn that points a hung bone from `a` to `b` with its front toward `front`. */
function along(a: THREE.Vector3, b: THREE.Vector3, front: THREE.Vector3): THREE.Quaternion {
  up.subVectors(a, b).normalize();
  ahead.copy(front).addScaledVector(up, -front.dot(up)).normalize();
  across.crossVectors(up, ahead);
  return new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(across, up, ahead));
}

/** Bends a hung limb so its end is at `to` (its parent's space), its joint out toward `pole`. */
export function reach(
  limb: HungLimb,
  [l0, l1]: [number, number],
  to: THREE.Vector3,
  pole: THREE.Vector3,
  front: THREE.Vector3,
) {
  const from = limb.group.position;
  const end = to.clone();
  const joint = bend(from, end, l0, l1, pole);
  limb.group.quaternion.copy(along(from, joint, front));
  limb.low.quaternion
    .copy(limb.group.quaternion)
    .invert()
    .multiply(along(joint, end, front));
}
