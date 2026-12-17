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
/** What sits on top of the head. */
export type RobotCrest =
  | 'none'
  | 'horns'
  | 'antenna'
  | 'twinAntennas'
  | 'coil'
  | 'dish'
  | 'fin'
  | 'tripleFin'
  | 'comb';
/** Two legs; one wheel in a fork, rolling; or a reactor underneath, hovering just above the ground. */
export type RobotLocomotion = 'legs' | 'wheel' | 'hover';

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
  crest: RobotCrest;
  locomotion: RobotLocomotion;
  /** Two arms, or four: a second, smaller pair below the first. */
  arms: 2 | 4;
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
export const ROBOT_CRESTS: readonly RobotCrest[] = [
  'none',
  'horns',
  'antenna',
  'twinAntennas',
  'coil',
  'dish',
  'fin',
  'tripleFin',
  'comb',
];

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
    crest: 'horns',
    locomotion: 'legs',
    arms: 2,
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
    crest: 'none',
    locomotion: 'legs',
    arms: 2,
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
    crest: 'none',
    locomotion: 'legs',
    arms: 2,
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
    crest: 'antenna',
    locomotion: 'legs',
    arms: 2,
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
    crest: 'none',
    locomotion: 'legs',
    arms: 2,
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
    crest: 'antenna',
    locomotion: 'legs',
    arms: 2,
  },
  {
    id: 'spindle',
    name: 'Spindle',
    head: 'dome',
    finish: 'oldChrome',
    eyes: 'fire',
    cloth: 'longScarf',
    clothColour: '#b8401c',
    build: 'slim',
    crest: 'fin',
    locomotion: 'wheel',
    arms: 2,
  },
  {
    id: 'brute',
    name: 'Brute',
    head: 'box',
    finish: 'rust',
    eyes: 'blackGlass',
    cloth: 'none',
    clothColour: '#7a3a1c',
    build: 'stocky',
    crest: 'tripleFin',
    locomotion: 'legs',
    arms: 4,
  },
  {
    id: 'tumble',
    name: 'Tumble',
    head: 'lantern',
    finish: 'chrome',
    eyes: 'fire',
    cloth: 'scarf',
    clothColour: '#9c2a1c',
    build: 'small',
    crest: 'coil',
    locomotion: 'wheel',
    arms: 2,
  },
  {
    id: 'warden',
    name: 'Warden',
    head: 'stove',
    finish: 'paintedRust',
    paint: '#8c6a30',
    eyes: 'chrome',
    cloth: 'scarf',
    clothColour: '#5e2a18',
    build: 'slim',
    crest: 'comb',
    locomotion: 'legs',
    arms: 4,
  },
  {
    id: 'orbit',
    name: 'Orbit',
    head: 'dome',
    finish: 'chrome',
    eyes: 'glass',
    cloth: 'scarf',
    clothColour: '#c46a24',
    build: 'small',
    crest: 'dish',
    locomotion: 'hover',
    arms: 2,
  },
  {
    id: 'beacon',
    name: 'Beacon',
    head: 'lantern',
    finish: 'rust',
    eyes: 'fire',
    cloth: 'none',
    clothColour: '#7a3a1c',
    build: 'slim',
    crest: 'twinAntennas',
    locomotion: 'hover',
    arms: 4,
  },
];

export const ROBOT_LOCOMOTIONS: readonly RobotLocomotion[] = ['legs', 'wheel', 'hover'];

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

/**
 * The pit robot at the start of a race (2026-12-17: "I want him to be around ship at start of
 * races before race begins"). In the ship's own frame (x to its right, z forward, origin at its
 * middle): it rolls round the ship on an oval while the intro runs; when the countdown starts
 * (leftAt) it rolls out to the right of the grid, turns to face the ship and waves it off.
 */
export interface PitPose {
  x: number;
  z: number;
  /** Which way it faces: 0 is the ship's forward, π/2 its right. */
  yaw: number;
  /** 0 still, 1 rolling. */
  walk: number;
  /** 0 arm down, 1 arm up waving. */
  wave: number;
}

/** How fast it laps the ship (rad/s), and how long it takes to roll out of the way (s). */
export const PIT_LAP = 0.6;
export const PIT_LEAVE = 1.4;
/** How far beyond the ship's side it waits (m). */
export const PIT_ASIDE = 2.6;

export function pitPose(t: number, leftAt: number | null, rx: number, rz: number): PitPose {
  const orbit = (time: number) => {
    const a = time * PIT_LAP;
    return { x: Math.cos(a) * rx, z: Math.sin(a) * rz, a };
  };
  // Facing along the oval's tangent, the way it rolls.
  const tangent = (a: number) => Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz);
  if (leftAt === null || t < leftAt) {
    const o = orbit(t);
    return { x: o.x, z: o.z, yaw: tangent(o.a), walk: 1, wave: 0 };
  }
  const from = orbit(leftAt);
  const to = { x: rx + PIT_ASIDE, z: 0 };
  const k = Math.min(1, (t - leftAt) / PIT_LEAVE);
  const e = k * k * (3 - 2 * k);
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const moving = k < 1 && Math.hypot(dx, dz) > 1e-6;
  return {
    x: from.x + dx * e,
    z: from.z + dz * e,
    // Heads for its spot, then turns to face the ship (to its left, −x).
    yaw: moving && k < 0.8 ? Math.atan2(dx, dz) : -Math.PI / 2,
    walk: moving ? 1 - e : 0,
    wave: k < 1 ? e : 1,
  };
}
