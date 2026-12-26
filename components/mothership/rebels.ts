/**
 * The Space Rebels (docs/specs/drive-mothership.md, "The Rebels"). Our own designs from his
 * pictures, asked 2026-12-19:
 *
 * - The Nomad: "hooded desert wanderers", brown cloak, glossy black helmet, rust and chrome gear,
 *   holding "lances with a red light on top, like a red spade … a red like electric pole …
 *   holding it straight and up, which makes them look cool and proud", standing "on both sides of
 *   the doors inside the mothership".
 * - The Hunter: a wide desert hat, a black helmet with a glowing orange visor slit, a worn coat.
 * - The Lantern, three kinds: "one has the visor more like all orange, the other has more the glow
 *   around it … Or the whole ball … bigger and beefier and stronger". The big one is you; since
 *   2026-12-24 it wears the neon rim helmet (rim-helmet.ts) in place of the glowing ball.
 *
 * Each is a small rig (hips, legs, arms) that stands, breathes and walks. +z is the way it faces.
 */

import * as THREE from 'three';
import { buildHand } from '@/components/blade/hands';
import { glowSprite } from '@/components/drive/vehicles';
import {
  ARM,
  HIP_JOINT,
  type HungLimb,
  hungLimb,
  LEG,
  lanternTorso,
  NECK,
  reach,
  SHOULDER,
  SOLE,
  shoulderCap,
  suitMats,
} from '@/components/mothership/lantern-suit';
import { shadesHead, skinMaterial } from '@/components/mothership/shades-head';
import { shirt } from '@/components/mothership/shades-shirt';
import { amberGlass } from '@/components/space/amber';
import type { MainCharacter } from '@/lib/art/main-character';

export type RebelKind =
  | 'nomad'
  | 'hunter'
  | 'lanternVisor'
  | 'lanternRim'
  | 'lanternBall'
  | 'robotGlass'
  | 'shades';

/** Each main character among the Rebels. */
export const YOU: Record<MainCharacter, RebelKind> = {
  lantern: 'lanternBall',
  shades: 'shades',
};

export const REBEL_KINDS: RebelKind[] = [
  'nomad',
  'hunter',
  'lanternVisor',
  'lanternRim',
  'lanternBall',
  'robotGlass',
  'shades',
];

export const REBEL_NAMES: Record<RebelKind, string> = {
  nomad: 'Nomad',
  hunter: 'Hunter',
  lanternVisor: 'Lantern (orange visor)',
  lanternRim: 'Lantern (neon rim)',
  lanternBall: 'Lantern (you)',
  robotGlass: 'Robot (glass helmet)',
  shades: 'Shades (extra)',
};

export interface RebelView {
  group: THREE.Group;
  kind: RebelKind;
  /** walk 0 stands (a slow breath), 1 walks; a guard keeps its lance arm still. */
  update(t: number, walk: number): void;
  /** Raises both arms to point a gun: how far up (0..1), its tilt (radians, down is +), its kick. */
  aim(up: number, tilt?: number, kick?: number): void;
  /** Puts a gun (built pointing along +z) in the right hand. */
  hold(gun: THREE.Object3D): void;
  /**
   * Sits astride: knees out, the left hand on a grip and the right one free to point its gun. Call
   * it after update(); null gets back on its feet.
   */
  ride(pose: RidePose | null): void;
  dispose(): void;
}

export interface RidePose {
  /** What the left hand holds, in the group's own space. */
  grip: THREE.Vector3;
  /** Which way the gun points, from straight ahead (+ to the left), and how far down. */
  yaw: number;
  tilt: number;
  /** 0 the gun rests low, 1 it is up and pointing. */
  up: number;
  kick: number;
  /** How far the body leans forward (radians), and into a turn. */
  lean: number;
  bank: number;
}

const ORANGE = '#ff8a3a';
/** How much bigger than the others the one you are is. */
const YOURS = 1.2;
/** Lantern is 1.8 m tall before scaling, and this big here. */
const LANTERN = 1.3;
/** From his wrist to the middle of his fist (m, before scaling). */
const FIST = 0.062;
/** How far his knees and elbows give when he just stands. */
const EASE = { knee: 0.1, elbow: -0.22 };
/** How high over the feet everybody's hips are once they sit on a mount (m). */
const SADDLE = 0.95 * YOURS;

function mats(env: THREE.Texture | null) {
  return {
    cloak: new THREE.MeshStandardMaterial({ color: 0x5a3e2a, roughness: 0.95 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.75 }),
    suit: new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.8, metalness: 0.2 }),
    gear: new THREE.MeshStandardMaterial({
      color: 0x8a8580,
      metalness: 0.85,
      roughness: 0.35,
      envMap: env,
    }),
    rust: new THREE.MeshStandardMaterial({ color: 0x6a3a20, metalness: 0.4, roughness: 0.8 }),
    helmet: new THREE.MeshPhysicalMaterial({
      color: 0x0e0d0d,
      metalness: 0.3,
      roughness: 0.12,
      clearcoat: 1,
      envMap: env,
    }),
    glow: new THREE.MeshBasicMaterial({
      color: new THREE.Color(ORANGE).multiplyScalar(1.8),
      toneMapped: false,
    }),
    red: new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff2a1a').multiplyScalar(2),
      toneMapped: false,
    }),
  };
}

type Mats = ReturnType<typeof mats>;

interface Rig {
  root: THREE.Group;
  hips: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  /** Lantern bends at the knees and the elbows, and holds things in the middle of his right fist. */
  joints?: { legs: [HungLimb, HungLimb]; arms: [HungLimb, HungLimb]; fist: THREE.Object3D };
}

/** A plain rig: legs from the hips, a chest, arms from the shoulders, a head. `k` scales it. */
function rig(m: Mats, k: number, legMat: THREE.Material, bodyMat: THREE.Material): Rig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.95 * k;
  root.add(hips);
  const limb = (r: number, l: number, mat: THREE.Material) => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 8), mat);
    mesh.position.y = -l / 2 - r;
    g.add(mesh);
    return g;
  };
  const legL = limb(0.11 * k, 0.72 * k, legMat);
  legL.position.x = 0.13 * k;
  const legR = limb(0.11 * k, 0.72 * k, legMat);
  legR.position.x = -0.13 * k;
  for (const leg of [legL, legR]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2 * k, 0.14 * k, 0.32 * k), m.leather);
    boot.position.set(0, -0.92 * k, 0.05 * k);
    leg.add(boot);
  }
  hips.add(legL, legR);
  const chest = new THREE.Group();
  hips.add(chest);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24 * k, 0.42 * k, 4, 10), bodyMat);
  torso.position.y = 0.42 * k;
  torso.scale.z = 0.75;
  chest.add(torso);
  const armL = limb(0.08 * k, 0.6 * k, bodyMat);
  armL.position.set(0.34 * k, 0.72 * k, 0);
  const armR = limb(0.08 * k, 0.6 * k, bodyMat);
  armR.position.set(-0.34 * k, 0.72 * k, 0);
  for (const arm of [armL, armR]) {
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.09 * k, 8, 6), m.leather);
    glove.position.y = -0.78 * k;
    arm.add(glove);
  }
  chest.add(armL, armR);
  const head = new THREE.Group();
  head.position.y = 0.98 * k;
  chest.add(head);
  return { root, hips, chest, head, legL, legR, armL, armR };
}

/** The Nomad's lance: a long dark pole held upright, a red spade of light crackling on top. */
function lance(m: Mats, k: number): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * k, 0.03 * k, 2.6 * k, 8), m.gear);
  pole.position.y = 0.6 * k;
  g.add(pole);
  const spade = new THREE.Shape();
  spade.moveTo(0, 0.32);
  spade.quadraticCurveTo(0.16, 0.12, 0.1, -0.02);
  spade.lineTo(0.02, -0.04);
  spade.lineTo(0, -0.12);
  spade.lineTo(-0.02, -0.04);
  spade.lineTo(-0.1, -0.02);
  spade.quadraticCurveTo(-0.16, 0.12, 0, 0.32);
  const head = new THREE.Mesh(
    new THREE.ExtrudeGeometry(spade, { depth: 0.02, bevelEnabled: false }),
    m.red,
  );
  head.scale.setScalar(k);
  head.position.set(0, 1.95 * k, -0.01 * k);
  g.add(head);
  const spark = glowSprite('#ff3a20', 0.9 * k, 0.9);
  spark.position.y = 2.05 * k;
  spark.userData.spark = true;
  g.add(spark);
  return g;
}

/**
 * Ski goggles in his amber (asked 2026-12-21, with a picture: matte amber, yellower to the edges,
 * no white reflection): a wide curved lens across the face in a black frame, on a black strap.
 */
export function goggles(r: number, m: Mats): THREE.Group {
  const g = new THREE.Group();
  g.userData.goggles = true;
  const wide = Math.PI * 0.78;
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(
      r * 1.08,
      28,
      10,
      Math.PI / 2 - wide / 2,
      wide,
      Math.PI * 0.4,
      Math.PI * 0.3,
    ),
    amberGlass(1.05),
  );
  lens.userData.lens = true;
  g.add(lens);
  // The black strap round the back of the head (only the back half, so it never crosses the lens).
  const strap = new THREE.Mesh(
    new THREE.TorusGeometry(r * 1.08, r * 0.08, 6, 24, Math.PI),
    m.helmet,
  );
  strap.rotation.x = Math.PI / 2;
  strap.rotation.z = Math.PI;
  strap.position.y = r * 0.12;
  g.add(strap);
  return g;
}

function nomad(m: Mats): { rig: Rig; lance: THREE.Group } {
  const r = rig(m, 1, m.cloak, m.cloak);
  // The cloak: a long cone from the shoulders to the shins, a hood over the helmet.
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.55, 14, 1, true), m.cloak);
  cloak.material.side = THREE.DoubleSide;
  cloak.position.y = 0.05;
  r.chest.add(cloak);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m.helmet);
  helmet.scale.set(1, 1.1, 1.05);
  r.head.add(helmet);
  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    m.cloak,
  );
  hood.rotation.x = -0.35;
  hood.position.set(0, 0.03, -0.05);
  r.head.add(hood);
  r.head.add(goggles(0.2, m));
  // Rust and chrome gear: a chest plate and a belt.
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.06), m.gear);
  plate.position.set(0, 0.55, 0.2);
  r.chest.add(plate);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 6, 16), m.rust);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.05;
  r.chest.add(belt);
  const l = lance(m, 1);
  l.position.set(0, -0.7, 0.06);
  r.armR.add(l);
  return { rig: r, lance: l };
}

function hunter(m: Mats): Rig {
  const r = rig(m, 1, m.leather, m.leather);
  // A worn long coat.
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.46, 1.1, 12, 1, true), m.leather);
  coat.material.side = THREE.DoubleSide;
  coat.position.y = 0.05;
  r.chest.add(coat);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), m.helmet);
  helmet.scale.set(1, 1.08, 1.05);
  r.head.add(helmet);
  // Amber ski goggles under the hat brim, in place of the old visor slit.
  r.head.add(goggles(0.19, m));
  // The wide desert hat.
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 20), m.leather);
  brim.position.y = 0.17;
  r.head.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.2, 14), m.leather);
  crown.position.y = 0.27;
  r.head.add(crown);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 6, 14), m.rust);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = -0.17;
  r.head.add(scarf);
  return r;
}

function lantern(m: Mats, kind: RebelKind): Rig {
  const r = rig(m, 1, m.suit, m.suit);
  // Bulky worn suit: shoulder pads, a chest pack, a back pack.
  for (const sx of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), m.gear);
    pad.scale.set(1.2, 0.8, 1);
    pad.position.set(sx * 0.32, 0.74, 0);
    r.chest.add(pad);
  }
  // Rounded, not boxy (his Lantern pictures): twin air tanks on the back, a round chest plate,
  // and a padded waist ring.
  for (const sx of [-1, 1]) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 12), m.gear);
    tank.position.set(sx * 0.11, 0.5, -0.24);
    tank.userData.tank = true;
    r.chest.add(tank);
  }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20), m.rust);
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, 0.48, 0.19);
  r.chest.add(plate);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), m.glow);
  lamp.position.set(0, 0.48, 0.22);
  r.chest.add(lamp);
  const waist = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 24), m.gear);
  waist.rotation.x = Math.PI / 2;
  waist.scale.y = 0.8;
  waist.position.y = 0.12;
  r.chest.add(waist);
  const helmetR = 0.26;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(helmetR, 20, 14), m.gear);
  r.head.add(shell);
  const visorGeo = new THREE.SphereGeometry(
    helmetR * 1.02,
    20,
    12,
    Math.PI / 2 - Math.PI * 0.32,
    Math.PI * 0.64,
    Math.PI * 0.3,
    Math.PI * 0.36,
  );
  if (kind === 'lanternVisor') {
    r.head.add(new THREE.Mesh(visorGeo, amberGlass(1.3)));
    const g = glowSprite(ORANGE, 1.2, 0.7);
    g.position.z = helmetR;
    r.head.add(g);
  } else {
    r.head.add(new THREE.Mesh(visorGeo, m.helmet));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(helmetR * 0.62, 0.018, 6, 32), m.glow);
    rim.position.z = helmetR * 0.8;
    r.head.add(rim);
    const g = glowSprite(ORANGE, 1, 0.5);
    g.position.z = helmetR;
    r.head.add(g);
  }
  return r;
}

/** You: the jointed Lantern of the light blade fights, in the very same suit (lantern-suit.ts). */
function you(env: THREE.Texture | null): Rig {
  const m = suitMats(env);
  const root = new THREE.Group();
  root.scale.setScalar(LANTERN);
  const hips = new THREE.Group();
  hips.position.y = SOLE + LEG[0] + LEG[1] - HIP_JOINT[1];
  root.add(hips);
  const chest = new THREE.Group();
  hips.add(chest);
  const head = lanternTorso(m, chest, hips);
  head.position.y = NECK;
  chest.add(head);
  // The warm light the ball gave off stays: it is what makes the shoulders and tanks shine.
  const light = new THREE.PointLight(ORANGE, 6, 8, 2);
  light.position.set(0, 0.24, 0);
  head.add(light);
  const legs = [1, -1].map((s) => {
    const leg = hungLimb(m, true);
    leg.group.position.set(s * HIP_JOINT[0], HIP_JOINT[1], 0);
    hips.add(leg.group);
    return leg;
  }) as [HungLimb, HungLimb];
  const fists: THREE.Object3D[] = [];
  const arms = ([1, -1] as const).map((s) => {
    const arm = hungLimb(m, false);
    arm.group.position.set(s * SHOULDER[0], SHOULDER[1], 0);
    const cap = shoulderCap(m);
    cap.position.copy(arm.group.position);
    cap.rotation.z = -s * 0.35;
    chest.add(arm.group, cap);
    // Knuckles away from the arm, thumb to the front.
    const hand = buildHand(m, s, 1.06);
    hand.group.rotation.x = Math.PI / 2;
    hand.group.position.y = -FIST;
    arm.tip.add(hand.group);
    const fist = new THREE.Group();
    fist.position.y = -FIST;
    // What he holds keeps its own size.
    fist.scale.setScalar(1 / LANTERN);
    fist.name = s === 1 ? 'left fist' : 'right fist';
    arm.tip.add(fist);
    fists.push(fist);
    return arm;
  }) as [HungLimb, HungLimb];
  return {
    root,
    hips,
    chest,
    head,
    legL: legs[0].group,
    legR: legs[1].group,
    armL: arms[0].group,
    armR: arms[1].group,
    joints: { legs, arms, fist: fists[1] },
  };
}

/**
 * A preview for him (asked 2026-12-21: "a robot head with antenna", then "this guy with a glass
 * helmet like the UFO glass … just show it to me"): the Lantern's suit, but a chrome robot head
 * with two amber eye slits and an antenna with a glowing tip, inside a clear, shiny glass dome.
 */
function robotGlass(m: Mats): Rig {
  const r = lantern(m, 'lanternRim');
  // Off with the Lantern's helmet: the robot head goes in its place.
  r.head.clear();
  const R = 0.3;
  // A sleek chrome egg of a head, a touch taller than wide.
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 24), m.gear);
  head.scale.set(1, 1.12, 1.02);
  r.head.add(head);
  // Nothing else on it but one thin amber line across the face (his play-test: "head details
  // unnecessary").
  const line = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.006, 6, 40, Math.PI * 0.5), m.glow);
  line.rotation.set(Math.PI / 2, 0, Math.PI * 0.25);
  line.position.y = 0.015;
  r.head.add(line);
  // The antenna: a thin rod up through the dome's top, a glowing bead at its tip.
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.32, 6), m.gear);
  rod.position.set(0.06, 0.3, 0);
  r.head.add(rod);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), m.glow);
  tip.position.set(0.06, 0.47, 0);
  tip.userData.antenna = true;
  r.head.add(tip);
  const tipGlow = glowSprite(ORANGE, 0.5, 0.8);
  tipGlow.position.copy(tip.position);
  r.head.add(tipGlow);
  // The glass dome, clear and shiny like the UFO saucer's.
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(R, 32, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.12,
      envMap: m.gear.envMap,
      envMapIntensity: 3,
      depthWrite: false,
    }),
  );
  dome.position.y = 0.04;
  dome.renderOrder = 2;
  dome.userData.glassDome = true;
  r.head.add(dome);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(R * 0.85, 0.035, 8, 28), m.gear);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = -R * 0.55;
  r.head.add(collar);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.86, 0.008, 6, 40), m.glow);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -R * 0.5;
  r.head.add(ring);
  return r;
}

/** A round-toed boot. */
const bootGeometry = (k: number) =>
  new THREE.CapsuleGeometry(0.095 * k, 0.17 * k, 6, 20).rotateX(Math.PI / 2).scale(1, 0.8, 1);

/**
 * Shades, an extra you can swap to (asked 2026-12-25, with a photo: "Add this guy as main character
 * too"): bare-headed in round dark glasses and an open black shirt, as tall as your Lantern, with
 * the same two chrome bottles on his back.
 */
function shades(m: Mats, env: THREE.Texture | null): Rig {
  const k = YOURS;
  const cloth = new THREE.MeshStandardMaterial({ color: 0x17151a, roughness: 0.82 });
  const boots = new THREE.MeshStandardMaterial({ color: 0x1b1613, roughness: 0.5 });
  const r = rig({ ...m, leather: boots }, k, m.suit, cloth);
  // The plain body and gloves of the rig make way for the shirt and his own hands.
  r.chest.remove(r.chest.children[0]);
  const skin = skinMaterial();
  for (const arm of [r.armL, r.armR]) {
    const hand = arm.children[1] as THREE.Mesh;
    hand.material = skin;
    hand.scale.set(0.8, 1.15, 0.95);
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088 * k, 0.092 * k, 0.09 * k, 20),
      cloth,
    );
    cuff.position.y = -0.68 * k;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.088 * k, 20, 14), cloth);
    shoulder.scale.y = 1.5;
    shoulder.position.y = -0.1 * k;
    arm.add(cuff, shoulder);
    arm.position.x *= 0.88;
  }
  // Round-toed boots in place of the plain ones.
  for (const leg of [r.legL, r.legR]) {
    const boot = leg.children[1] as THREE.Mesh;
    boot.geometry.dispose();
    boot.geometry = bootGeometry(k);
  }
  const top = shirt(cloth, m.gear, [
    [0.2, -0.04],
    [0.205, 0.1],
    [0.225, 0.3],
    [0.275, 0.52],
    [0.295, 0.66],
    [0.265, 0.75],
    [0.15, 0.82],
    [0.085, 0.86],
  ]);
  top.scale.setScalar(k);
  r.chest.add(top);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.2 * k, 0.03 * k, 8, 32), m.helmet);
  belt.rotation.x = Math.PI / 2;
  belt.scale.y = 0.72;
  belt.position.y = -0.03 * k;
  const buckle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04 * k, 0.04 * k, 0.03 * k, 24),
    m.gear,
  );
  buckle.rotation.x = Math.PI / 2;
  buckle.position.set(0, -0.03 * k, 0.165 * k);
  r.chest.add(belt, buckle);
  for (const sx of [-1, 1]) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.1 * k, 0.32 * k, 6, 20), m.gear);
    tank.position.set(sx * 0.11 * k, 0.46 * k, -0.27 * k);
    tank.userData.tank = true;
    r.chest.add(tank);
  }
  const head = shadesHead(env);
  head.position.y = 0.09;
  r.head.add(head);
  // The same warm light as the Lantern's, from behind: it is what makes the bottles shine.
  const light = new THREE.PointLight(ORANGE, 1.6, 6, 2);
  light.position.set(0, 0.1 * k, -0.95);
  r.chest.add(light);
  return r;
}

/** An arm or a leg with a joint in it: put() sets both ends and the joint, in its parent's space. */
function jointed(r: number, mat: THREE.Material, end: THREE.Object3D, joint: THREE.Material) {
  const g = new THREE.Group();
  const bones = [0, 1].map((i) => {
    const bone = new THREE.Mesh(new THREE.CapsuleGeometry(r * (1 - i * 0.12), 1, 4, 10), mat);
    g.add(bone);
    return bone;
  });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(r * 1.25, 14, 10), joint);
  g.add(knob, end);
  const up = new THREE.Vector3(0, 1, 0);
  const d = new THREE.Vector3();
  const put = (a: THREE.Vector3, k: THREE.Vector3, b: THREE.Vector3) => {
    [
      [a, k],
      [k, b],
    ].forEach(([from, to], i) => {
      d.subVectors(to, from);
      bones[i].position.copy(from).addScaledVector(d, 0.5);
      bones[i].scale.y = d.length() / (1 + r);
      bones[i].quaternion.setFromUnitVectors(up, d.normalize());
    });
    knob.position.copy(k);
    end.position.copy(b);
  };
  return { g, put };
}

/**
 * The bent legs and the holding arm a rider wears in place of the straight ones, dressed as the ones
 * they stand in for: `bare` is plain cloth with no metal at the joints.
 */
function astride(r: Rig, m: Mats, k: number, bare: boolean) {
  const worn = (limb: THREE.Group, i: number) => (limb.children[i] as THREE.Mesh).material;
  const [cloth, foot] = [worn(r.legL, 0), worn(r.legL, 1)] as THREE.Material[];
  const [sleeve, hand] = [worn(r.armL, 0), worn(r.armL, 1)] as THREE.Material[];
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).multiplyScalar(k);
  const legs = [1, -1].map((x) => {
    const boot = new THREE.Mesh(
      bare ? bootGeometry(k) : new THREE.BoxGeometry(0.2 * k, 0.15 * k, 0.36 * k),
      foot,
    );
    const leg = jointed(0.12 * k, cloth, boot, bare ? cloth : m.gear);
    leg.put(v(x * 0.13, 0, 0), v(x * 0.56, -0.02, 0.4), v(x * 0.72, -0.48, 0.14));
    boot.position.z += 0.06 * k;
    boot.rotation.set(0.12, x * 0.3, 0);
    r.hips.add(leg.g);
    return leg.g;
  });
  const glove = new THREE.Mesh(new THREE.SphereGeometry((bare ? 0.085 : 0.105) * k, 12, 10), hand);
  const arm = jointed(0.085 * k, sleeve, glove, bare ? sleeve : m.gear);
  r.chest.add(arm.g);
  const shoulder = r.armL.position.clone();
  const parts = [...legs, arm.g];
  return {
    show(on: boolean) {
      for (const p of parts) p.visible = on;
      for (const p of [r.legL, r.legR, r.armL]) p.visible = !on;
    },
    /** Reaches for a grip given in the chest's own space, elbow out and down. */
    reach(grip: THREE.Vector3) {
      const mid = shoulder.clone().lerp(grip, 0.5);
      const bend = Math.max(0.08, 0.42 * k - shoulder.distanceTo(grip) * 0.35);
      arm.put(shoulder, mid.add(new THREE.Vector3(bend * 0.8, -bend, 0)), grip);
    },
  };
}

const OUT = new THREE.Vector3(0.8, -1, -0.2);
const FRONT = new THREE.Vector3(0, 0, 1);

/** Lantern astride: his own knees out over the flanks, his left fist on the grip. */
function sit(j: NonNullable<Rig['joints']>, grip: THREE.Vector3, up: number) {
  j.legs.forEach((leg, i) => {
    const s = i === 0 ? 1 : -1;
    const foot = new THREE.Vector3(s * 0.6, -0.42, 0.12);
    const front = new THREE.Vector3(s * 0.5, 0.2, 1);
    reach(leg, LEG, foot, new THREE.Vector3(s * 0.5, 0.6, 1), front);
    leg.tip.rotation.set(0.12, 0, 0);
  });
  const shoulder = j.arms[0].group.position;
  // The fist goes on along the forearm, so the wrist settles behind it in a few steps.
  const back = shoulder.clone().sub(grip).normalize();
  for (let i = 0; i < 4; i++) {
    reach(j.arms[0], ARM, grip.clone().addScaledVector(back, FIST), OUT, FRONT);
    const { group, low } = j.arms[0];
    back.set(0, 1, 0).applyQuaternion(low.quaternion).applyQuaternion(group.quaternion);
  }
  // The right arm is straight when it points, and hangs easy when it rests.
  j.arms[1].low.rotation.set(-0.5 * (1 - up), 0, 0);
}

/** Builds one Rebel. A guard (`guard`) holds its lance (or stands) still and proud. */
export function buildRebel(kind: RebelKind, env: THREE.Texture | null = null): RebelView {
  const m = mats(env);
  let r: Rig;
  let pole: THREE.Group | null = null;
  if (kind === 'nomad') {
    const n = nomad(m);
    r = n.rig;
    pole = n.lance;
  } else if (kind === 'hunter') r = hunter(m);
  else if (kind === 'robotGlass') r = robotGlass(m);
  else if (kind === 'shades') r = shades(m, env);
  else if (kind === 'lanternBall') r = you(env);
  else r = lantern(m, kind);
  const group = new THREE.Group();
  group.add(r.root);
  group.userData.kind = kind;
  const hipsY = r.hips.position.y;
  const size = kind === 'shades' ? YOURS : 1;
  const j = r.joints;
  let rider: ReturnType<typeof astride> | null = null;
  const spark = pole?.children.find((c) => c.userData.spark) as THREE.Sprite | undefined;
  return {
    group,
    kind,
    update(t, walk) {
      const s = Math.sin(t * 6.5);
      const w = Math.max(0, Math.min(1, walk));
      r.legL.rotation.x = s * 0.6 * w;
      r.legR.rotation.x = -s * 0.6 * w;
      r.armL.rotation.x = -s * 0.45 * w;
      // The lance arm holds the lance straight up, always.
      r.armR.rotation.x = pole ? 0 : s * 0.45 * w;
      r.hips.position.y = hipsY + Math.abs(s) * 0.04 * w;
      if (j) {
        // The knee folds while its foot comes forward, and the elbows bend with the pace.
        const c = Math.cos(t * 6.5);
        let long = 0;
        j.legs.forEach((leg, i) => {
          const swing = Math.max(0, i === 0 ? -c : c);
          leg.group.rotation.x = leg.group.rotation.x * 0.75 - EASE.knee * 0.5 - 0.22 * w * swing;
          leg.low.rotation.set(EASE.knee + 0.95 * swing * w, 0, 0);
          // The foot stays level.
          const thigh = leg.group.rotation.x;
          const shin = thigh + leg.low.rotation.x;
          leg.tip.rotation.x = -shin * 0.7;
          leg.group.rotation.z = (i === 0 ? 1 : -1) * 0.04;
          long = Math.max(long, LEG[0] * Math.cos(thigh) + LEG[1] * Math.cos(shin));
        });
        // The hips ride as high as the longer leg lets them, so that foot is on the floor.
        r.hips.position.y = SOLE + long - HIP_JOINT[1];
        for (const arm of j.arms) arm.low.rotation.set(EASE.elbow - 0.55 * w, 0, 0);
        r.armL.rotation.z = 0.1;
        r.armR.rotation.z = -0.1;
      }
      r.chest.rotation.x = 0.04 * w + 0.015 * Math.sin(t * 1.6);
      r.head.rotation.y = 0.15 * Math.sin(t * 0.4) * (1 - w);
      if (spark) {
        const k = 0.9 * (0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 17));
        spark.scale.set(k, k, 1);
      }
    },
    aim(up, tilt = 0, kick = 0) {
      const to = -Math.PI / 2 + tilt - kick * 0.25;
      r.armR.rotation.x += (to - r.armR.rotation.x) * up;
      // The left hand reaches across to the barrel.
      r.armL.rotation.x += (to + 0.12 - r.armL.rotation.x) * up;
      r.armL.rotation.z += (-0.5 - r.armL.rotation.z) * up;
      if (j) {
        r.armR.rotation.z *= 1 - up;
        for (const arm of j.arms) arm.low.rotation.x *= 1 - up;
      }
      r.chest.rotation.x -= kick * 0.08;
    },
    hold(gun) {
      gun.rotation.x = Math.PI / 2;
      gun.position.y = j ? 0 : -0.8 * size;
      (j?.fist ?? r.armR).add(gun);
    },
    ride(pose) {
      if (!pose) {
        rider?.show(false);
        r.chest.rotation.set(0, 0, 0);
        for (const limb of [r.legL, r.legR, r.armL, r.armR]) limb.rotation.set(0, 0, 0, 'XYZ');
        for (const limb of j ? [...j.legs, ...j.arms] : []) {
          limb.low.rotation.set(0, 0, 0);
          limb.tip.rotation.set(0, 0, 0);
        }
        return;
      }
      if (!j) {
        rider ??= astride(r, m, size, kind === 'shades');
        rider.show(true);
      }
      r.hips.position.y = SADDLE / r.root.scale.y;
      // The body turns part of the way with the gun, and the arm goes the rest.
      const twist = pose.yaw * 0.5 * pose.up;
      r.chest.rotation.set(pose.lean - pose.kick * 0.07, twist, pose.bank, 'YXZ');
      r.head.rotation.set(-pose.lean * 0.7, pose.yaw * pose.up * 0.35, 0);
      const rest = -0.5;
      const point = -Math.PI / 2 + pose.tilt - pose.lean - pose.kick * 0.22;
      r.armR.rotation.set(
        rest + (point - rest) * pose.up,
        (pose.yaw - twist) * pose.up,
        -0.12 * (1 - pose.up),
        'YXZ',
      );
      r.root.updateMatrixWorld(true);
      const grip = r.chest.worldToLocal(group.localToWorld(pose.grip.clone()));
      rider?.reach(grip);
      if (j) sit(j, grip, pose.up);
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    },
  };
}
