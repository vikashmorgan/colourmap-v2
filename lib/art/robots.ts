/**
 * The Garage robots (2026-12-17): small weathered machines that will walk around the Garage and the
 * ship, and later be the characters you play in the walking mode. Each is a mix of a head shape, a
 * finish, eyes, cloth and a build. Pure data, so the choices can be listed and tested without a
 * renderer; the meshes are components/drive/robots.ts.
 */

export type RobotHead = 'dome' | 'box' | 'lantern' | 'stove';
export type RobotFinish = 'rust' | 'chrome' | 'oldChrome' | 'paintedRust';
export type RobotEyes = 'fire' | 'blackGlass' | 'chrome' | 'glass';
export type RobotCloth = 'scarf' | 'longScarf' | 'poncho' | 'hood' | 'none';
export type RobotBuild = 'slim' | 'stocky' | 'small';

export interface RobotSpec {
  id: string;
  name: string;
  head: RobotHead;
  finish: RobotFinish;
  eyes: RobotEyes;
  cloth: RobotCloth;
  /** The cloth's dye, a warm hex. */
  clothColour: string;
  /** The paint left on the plates, for the painted-rust finish. */
  paint?: string;
  build: RobotBuild;
}

export const ROBOT_HEADS: readonly RobotHead[] = ['dome', 'box', 'lantern', 'stove'];
export const ROBOT_FINISHES: readonly RobotFinish[] = [
  'rust',
  'chrome',
  'oldChrome',
  'paintedRust',
];
export const ROBOT_EYES: readonly RobotEyes[] = ['fire', 'blackGlass', 'chrome', 'glass'];
export const ROBOT_CLOTHS: readonly RobotCloth[] = ['scarf', 'longScarf', 'poncho', 'hood', 'none'];
export const ROBOT_BUILDS: readonly RobotBuild[] = ['slim', 'stocky', 'small'];

export const ROBOTS: RobotSpec[] = [
  {
    id: 'rusk',
    name: 'Rusk',
    head: 'dome',
    finish: 'rust',
    eyes: 'fire',
    cloth: 'scarf',
    clothColour: '#8c2a1c',
    build: 'slim',
  },
  {
    id: 'lumen',
    name: 'Lumen',
    head: 'lantern',
    finish: 'oldChrome',
    eyes: 'glass',
    cloth: 'longScarf',
    clothColour: '#c48a2c',
    build: 'slim',
  },
  {
    id: 'moth',
    name: 'Moth',
    head: 'stove',
    finish: 'paintedRust',
    paint: '#c4a060',
    eyes: 'blackGlass',
    cloth: 'longScarf',
    clothColour: '#6e1f24',
    build: 'slim',
  },
  {
    id: 'cinder',
    name: 'Cinder',
    head: 'box',
    finish: 'chrome',
    eyes: 'fire',
    cloth: 'poncho',
    clothColour: '#a8501e',
    build: 'stocky',
  },
  {
    id: 'hollow',
    name: 'Hollow',
    head: 'dome',
    finish: 'rust',
    eyes: 'chrome',
    cloth: 'hood',
    clothColour: '#7a5434',
    build: 'stocky',
  },
  {
    id: 'wick',
    name: 'Wick',
    head: 'box',
    finish: 'paintedRust',
    paint: '#9c3020',
    eyes: 'glass',
    cloth: 'scarf',
    clothColour: '#d4a03c',
    build: 'small',
  },
];

export function robotById(id: string): RobotSpec {
  return ROBOTS.find((r) => r.id === id) ?? ROBOTS[0];
}

/** Proportions per build, in metres: the robots stand about as tall as a person beside the ship. */
export interface RobotProportions {
  height: number;
  shoulder: number;
  torso: number;
  limb: number;
  head: number;
}

export function robotProportions(build: RobotBuild): RobotProportions {
  switch (build) {
    case 'stocky':
      return { height: 1.6, shoulder: 0.36, torso: 0.3, limb: 0.085, head: 1.15 };
    case 'small':
      return { height: 1.05, shoulder: 0.22, torso: 0.2, limb: 0.055, head: 1.2 };
    default:
      return { height: 1.7, shoulder: 0.27, torso: 0.22, limb: 0.06, head: 1 };
  }
}

/**
 * A walk cycle's joint angles (radians) at phase p (one stride = 2π) and pace w (0 standing, 1
 * walking). Opposite arm and leg swing together; the knee bends only forward; the body bobs twice
 * a stride. Kept here so the rig can be tested without a renderer.
 */
export interface WalkPose {
  hipL: number;
  hipR: number;
  kneeL: number;
  kneeR: number;
  shoulderL: number;
  shoulderR: number;
  elbow: number;
  bob: number;
  sway: number;
}

export function walkPose(p: number, w: number): WalkPose {
  const k = Math.max(0, Math.min(1, w));
  const s = Math.sin(p);
  const swing = 0.5 * k;
  return {
    hipL: swing * s,
    hipR: -swing * s,
    kneeL: k * 0.7 * Math.max(0, -Math.cos(p)),
    kneeR: k * 0.7 * Math.max(0, Math.cos(p)),
    shoulderL: -0.6 * swing * s,
    shoulderR: 0.6 * swing * s,
    elbow: -0.25 - 0.25 * k,
    bob: k * 0.025 * Math.abs(Math.cos(p)),
    sway: k * 0.04 * s,
  };
}
