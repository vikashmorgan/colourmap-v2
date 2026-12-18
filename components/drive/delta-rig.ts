/**
 * Shared build for the Delta Heroes (docs/specs/drive-arena.md, Delta Heroes): the mesh helpers,
 * a two-legged rig (hips → spine → head, shoulder → elbow → hand, hip → knee → foot) like the
 * robots' and creatures', the walk and strike that drive it, and the poses for the special moves.
 * Each hero's own look is in components/drive/{crab,octopus,owl,human}.ts.
 */

import * as THREE from 'three';

import { strikePose } from '@/lib/art/creatures';
import { type Move, strikeBlend } from '@/lib/art/melee';
import { walkPose } from '@/lib/art/robots';

export interface DeltaJoints {
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
}

/** What the fight tells the model each frame, besides the walk and the strike. */
export interface DeltaPose {
  /** The special move under way, if any. */
  move: Move | null;
  /** Rearing for a charge (scuttle, swoop), or rushing in it. */
  rearing: boolean;
  rush: boolean;
  /** Enraged as a boss: eyes glow red. */
  rage: boolean;
}

export const REST_POSE: DeltaPose = { move: null, rearing: false, rush: false, rage: false };

export interface DeltaView {
  group: THREE.Group;
  joints: DeltaJoints;
  /** walk 0 stands, 1 walks; strike 0..1 runs one attack (see strikeAmount). */
  update(t: number, walk: number, strike: number, pose: DeltaPose): void;
  dispose(): void;
}

export const canDraw = () =>
  typeof document !== 'undefined' && !!document.createElement('canvas').getContext?.('2d');

export function sphere(r: number, mat: THREE.Material, seg = 24) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat);
}

export function cone(r: number, h: number, mat: THREE.Material, seg = 12) {
  return new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
}

export function box(w: number, h: number, d: number, mat: THREE.Material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

/** A limb segment hanging down from its joint: a tapered rounded tube with its top at 0. */
export function segment(r0: number, r1: number, len: number, mat: THREE.Material, seg = 16) {
  const pts: THREE.Vector2[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    let r = r0 + (r1 - r0) * k;
    if (k < 0.1) r *= Math.sqrt(k / 0.1) * 0.6 + 0.4;
    if (k > 0.9) r *= Math.sqrt((1 - k) / 0.1) * 0.6 + 0.4;
    pts.push(new THREE.Vector2(Math.max(0.001, r), -len * k));
  }
  pts.reverse();
  return new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat);
}

/** A curling tube along points, tapering from r0 to r1 (tentacles, crab legs, feathers). */
export function tube(
  points: THREE.Vector3[],
  r0: number,
  r1: number,
  mat: THREE.Material,
  seg = 10,
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const steps = 24;
  const geo = new THREE.TubeGeometry(curve, steps, 1, seg, false);
  // Taper: scale each ring about its centre.
  const pos = geo.attributes.position;
  const ring = seg + 1;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const c = curve.getPointAt(k);
    const r = r0 + (r1 - r0) * k;
    for (let j = 0; j < ring; j++) {
      const n = i * ring + j;
      pos.setXYZ(
        n,
        c.x + (pos.getX(n) - c.x) * r,
        c.y + (pos.getY(n) - c.y) * r,
        c.z + (pos.getZ(n) - c.z) * r,
      );
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/** A painted texture from a per-pixel colour function (for shells, plumage). */
export function paint(size: number, fill: (x: number, y: number) => [number, number, number]) {
  if (!canDraw()) return null;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [r, gg, b] = fill(x / size, y / size);
      const i = (y * size + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = gg;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A hash noise in 0..1 for textures. */
export const noise = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export interface Biped {
  group: THREE.Group;
  joints: DeltaJoints;
  /** Where things are held: the end of each forearm. */
  handL: THREE.Group;
  handR: THREE.Group;
  /** Hips' height at rest. */
  hipsY: number;
}

export interface BipedOpts {
  /** Lengths, metres. */
  thigh: number;
  shin: number;
  torso: number;
  upperArm: number;
  foreArm: number;
  /** Half the width between the shoulders; leg spread from the middle. */
  shoulder: number;
  hip: number;
  /** Limb radii. */
  arm: number;
  leg: number;
  /** Materials for the arms and legs. */
  armMat: THREE.Material;
  legMat: THREE.Material;
  /** Leave the meshes off (a model draws its own); the joints are still made. */
  bareArms?: boolean;
  bareLegs?: boolean;
}

/** The bones and plain limbs of a two-legged hero; the model hangs its own look on them. */
export function biped(o: BipedOpts): Biped {
  const group = new THREE.Group();
  const hipsY = o.thigh + o.shin + o.leg;
  const hips = new THREE.Group();
  hips.position.y = hipsY;
  group.add(hips);
  const spine = new THREE.Group();
  hips.add(spine);
  const head = new THREE.Group();
  head.position.y = o.torso;
  spine.add(head);
  const arm = (side: 1 | -1) => {
    const sh = new THREE.Group();
    sh.position.set(side * o.shoulder, o.torso * 0.86, 0);
    spine.add(sh);
    const el = new THREE.Group();
    el.position.y = -o.upperArm;
    sh.add(el);
    const hand = new THREE.Group();
    hand.position.y = -o.foreArm;
    el.add(hand);
    if (!o.bareArms) {
      sh.add(sphere(o.arm * 1.15, o.armMat, 14));
      sh.add(segment(o.arm, o.arm * 0.85, o.upperArm, o.armMat));
      el.add(segment(o.arm * 0.85, o.arm * 0.7, o.foreArm, o.armMat));
    }
    return { sh, el, hand };
  };
  const leg = (side: 1 | -1) => {
    const hp = new THREE.Group();
    hp.position.set(side * o.hip, 0, 0);
    hips.add(hp);
    const kn = new THREE.Group();
    kn.position.y = -o.thigh;
    hp.add(kn);
    if (!o.bareLegs) {
      hp.add(segment(o.leg, o.leg * 0.85, o.thigh, o.legMat));
      kn.add(segment(o.leg * 0.85, o.leg * 0.7, o.shin, o.legMat));
    }
    return { hp, kn };
  };
  const L = arm(1);
  const R = arm(-1);
  const LL = leg(1);
  const RL = leg(-1);
  return {
    group,
    hipsY,
    handL: L.hand,
    handR: R.hand,
    joints: {
      hips,
      spine,
      head,
      shoulderL: L.sh,
      shoulderR: R.sh,
      elbowL: L.el,
      elbowR: R.el,
      hipL: LL.hp,
      hipR: RL.hp,
      kneeL: LL.kn,
      kneeR: RL.kn,
    },
  };
}

/**
 * Walks the rig and swings the right arm through a strike, then lays a special move's pose over
 * it (both arms, the body): the walk is the base, the move wins where it sets a joint.
 */
export function animate(
  rig: Biped,
  t: number,
  walk: number,
  strike: number,
  pose: DeltaPose,
  pace = 5,
) {
  const j = rig.joints;
  const w = walkPose(t * pace, walk);
  const st = strikePose(strike, 0);
  j.hipL.rotation.x = -w.hipL - st.crouch;
  j.hipR.rotation.x = -w.hipR - st.crouch;
  j.kneeL.rotation.x = w.kneeL + st.crouch * 2;
  j.kneeR.rotation.x = w.kneeR + st.crouch * 2;
  j.hips.position.y = rig.hipsY + w.bob - st.crouch * 0.2;
  j.shoulderL.rotation.set(-0.45 + w.shoulderL * 0.6, 0, 0.12);
  j.elbowL.rotation.set(-1.0, 0, 0);
  j.shoulderR.rotation.set(-0.35 + w.shoulderR * 0.6 + st.shoulder, 0, -0.12);
  j.elbowR.rotation.set(-0.9 + st.elbow, 0, 0);
  rig.handR.rotation.x = st.wrist;
  j.spine.rotation.set(st.lean, st.twist + w.sway, 0);
  j.head.rotation.set(0, (1 - walk) * 0.2 * Math.sin(t * 0.5), 0);
  specialPose(rig, t, strike, pose);
}

/** The special moves as poses, on top of the walk. */
export function specialPose(rig: Biped, t: number, strike: number, pose: DeltaPose) {
  const j = rig.joints;
  const { load, hit } = strikeBlend(strike);
  const both = (x: number, z: number, elbow: number) => {
    j.shoulderL.rotation.set(x, 0, z);
    j.shoulderR.rotation.set(x, 0, -z);
    j.elbowL.rotation.x = elbow;
    j.elbowR.rotation.x = elbow;
  };
  if (pose.rearing) {
    // Arms (or wings, or claws) up and back, weight back: the tell for a charge.
    both(-2.6, 0.5, -0.4);
    j.spine.rotation.x = -0.25;
    return;
  }
  if (pose.rush) {
    both(-1.3, 1.1, -0.2);
    j.spine.rotation.x = 0.35;
    return;
  }
  switch (pose.move) {
    case 'slam':
      // Both up high, then smashed down into the sand in front.
      both(-2.9 * load - 0.6 * hit, 0.3, -0.5 * load - 0.2 * hit);
      j.spine.rotation.x = -0.3 * load + 0.5 * hit;
      break;
    case 'rave': {
      // A dance: arms up, clacking, side to side.
      const s = Math.sin(t * 14);
      both(-2.4, 0.4 + 0.25 * s, -0.6 - 0.3 * Math.abs(s));
      j.spine.rotation.z = 0.22 * s;
      j.hips.position.y += 0.06 * Math.abs(Math.cos(t * 14));
      break;
    }
    case 'sweep':
    case 'gust':
      // Arms (wings) out wide, then round.
      both(-1.4 * load - 1.0 * hit, 1.45, -0.15);
      break;
    case 'pull':
      // One arm lashes straight out.
      j.shoulderR.rotation.set(-1.6 * (load * 0.6 + hit), 0, -0.1);
      j.elbowR.rotation.x = -0.6 * load;
      break;
    case 'uppercut':
      // Low and back, then up past the chin.
      j.shoulderR.rotation.set(0.7 * load - 2.6 * hit, 0, -0.15);
      j.elbowR.rotation.x = -1.6 * load - 0.5 * hit;
      j.spine.rotation.x = 0.35 * load - 0.25 * hit;
      break;
    case 'guards':
      // A snap of the fingers, hand up high.
      j.shoulderR.rotation.set(-2.7 * (load + hit * 0.8), 0, -0.3);
      j.elbowR.rotation.x = -0.7;
      break;
    case 'matrix':
      // Palms out, arms wide.
      both(-1.2 * (load + hit), 1.0, -0.2);
      break;
    case 'tunnel':
      // Both hands out in front, sending the tunnel.
      both(-1.55 * (load * 0.7 + hit), 0.1, -0.15);
      break;
    case 'bullet':
      // Bent over backwards, arms out (the funny one).
      both(-1.4, 1.2, -0.3);
      j.spine.rotation.x = -1.05;
      j.kneeL.rotation.x = 0.9;
      j.kneeR.rotation.x = 0.9;
      j.hipL.rotation.x = 0.4;
      j.hipR.rotation.x = 0.4;
      break;
    case 'tonic':
    case 'beer':
      // Left hand up to the mouth (a drink), then (beer) flung forward.
      j.shoulderL.rotation.set(-2.1 * load - 1.4 * hit, 0, 0.35 * load);
      j.elbowL.rotation.x = -1.7 * load - 0.2 * hit;
      j.head.rotation.x = -0.35 * load;
      break;
    case 'spit':
    case 'coins':
    case 'potion':
    case 'darts':
      // A throw with the right hand: back, then out.
      j.shoulderR.rotation.set(-2.4 * load - 1.3 * hit, 0, -0.2);
      j.elbowR.rotation.x = -1.4 * load - 0.2 * hit;
      break;
    default:
      break;
  }
}

/** Frees every geometry and material under a group (textures too). */
export function disposeAll(group: THREE.Object3D) {
  group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      (m as THREE.MeshStandardMaterial).map?.dispose();
      m.dispose();
    }
  });
}
