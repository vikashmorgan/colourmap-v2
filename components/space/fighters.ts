/**
 * The fighters of the space battle (docs/specs/drive-space.md, "The ships"). Asked 2026-12-19:
 * "use the designs we had for the spaceship, for the racing ships, the modern ones, as some of the
 * spaceships, but then you can also create more designs … only with Chrome, … wings on the sides,
 * or maybe wings that are like des parenthèses left and right, or like X-wings", "focus on just warm
 * red, like fire behind them".
 *
 * Ember ships are the Garage's racing ships (components/drive/vehicles.ts buildShip) in chrome with
 * the Blaze fire, three of them with wing kits, and the Garage's UFO Classic saucer. The pirates are a dark arrow-hulled Raider gunship with four
 * hot engine pods on arms (his reference picture), the angular battered Reaver and the Sputnik balls. Each model's nose is +z, centred
 * on its middle.
 */

import * as THREE from 'three';
import { buildBody } from '@/components/drive/bodies';
import { type ReactorShape, reactorFlames, reactorPod } from '@/components/drive/reactors';
import { type FrameMats, finPaint, nacelle as turbine } from '@/components/drive/ship-frames';
import {
  buildShip,
  fireMaterial,
  glowSprite,
  HULL_MATERIAL,
  hullMaterial,
  type VehicleView,
} from '@/components/drive/vehicles';
import { type FrameId, fireById, type ShipParts } from '@/lib/art/drive-design';
import type { CraftKind, EmberKind } from '@/lib/art/space';
import {
  DEFAULT_SHIP_LOOK,
  isOpenShip,
  type ShipEngine,
  type ShipLook,
} from '@/lib/art/space-paint';
import type { Vehicle } from '@/lib/art/vehicle';
import { type Plume, plume, SIDE_FIRE } from './capital-ships';
import { type Cockpit, type Driver, openCockpit } from './open-cockpit';
import { glazeShip, neonColour, shipHull, weather } from './ship-paint';

/** How a ship is flying, for the parts that move with it (the Cross's wings). */
export interface Pose {
  /** -1..1, right is +1. */
  turn: number;
  /** 0..1: how much it is fighting (firing, locked on, chased). */
  fight: number;
  boost: boolean;
}

export const CRUISE_POSE: Pose = { turn: 0, fight: 0, boost: false };

export interface FighterView {
  group: THREE.Group;
  /** From its middle to a wing tip (metres). */
  half: number;
  /** speedN 0..1 (boost is 1), the flicker of the fire; the pose moves wings. */
  update(t: number, dt: number, speedN: number, pose?: Pose): void;
  /** How hurt it is, 0 whole to 1: its hull weathers as it weakens. */
  damage(n: number): void;
  /** A downed ship loses a wing as it spins; mend() puts it back for its next launch. */
  breakWing(): void;
  mend(): void;
  /** Puts your robot in an open ship's seat, or leaves it empty. */
  board(on: boolean): void;
  dispose(): void;
}

/** The Cross's wings: nearly flat at cruise, open into the X in a fight (radians from flat). */
export const WING_CLOSED = 0.07;
export const WING_OPEN = 0.42;
/** How far the wings sweep back on boost, and lean into a turn. */
export const WING_SWEEP = 0.32;
export const WING_LEAN = 0.18;

/** One Cross arm's angle out of flat, for its side (sx, +1 right) and pose. */
export function wingAngle(pose: Pose, sx: number): number {
  const base = WING_CLOSED + (WING_OPEN - WING_CLOSED) * Math.max(0, Math.min(1, pose.fight));
  // The inside of the turn folds in, the outside spreads (seen from behind +x is left).
  const lean = -pose.turn * sx * WING_LEAN;
  return Math.max(0, base + lean);
}

/** The warm red fire every Ember ship flies on for now. */
export const EMBER_FIRE = 'blaze';
/** The hot yellow-orange of the pirates' engine pods. */
export const RAIDER_GLOW = '#ffb050';

const WARM_RED = '#ff5a2a';
/** How much bigger the saucer flies than the Garage's car-sized one. */
export const SAUCER_SCALE = 1.7;

/** The frame each Ember kind is built on. */
export const FRAME_OF: Record<Exclude<EmberKind, 'saucer'>, FrameId> = {
  manta: 'manta',
  dart: 'dart',
  talon: 'dart',
  bracket: 'manta',
  cross: 'classic',
};

/** buildShip's view only reads these from the vehicle: flying, level. */
const FLYING = { air: true, airTime: 1, roll: 0, vLong: 30 } as unknown as Vehicle;

function disposeAll(g: THREE.Object3D) {
  g.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
      o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.dispose();
    }
  });
}

/** A flat wing out of a 2D outline (x out from the body, y along the ship), thin. */
function wingFrom(points: [number, number][], thick: number, mat: THREE.Material): THREE.Mesh {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: true,
    bevelSize: thick * 0.4,
    bevelThickness: thick * 0.4,
    bevelSegments: 1,
  });
  // The outline is drawn in x/y; lay it flat: y becomes the ship's length (z), depth its thickness.
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thick / 2, 0);
  return new THREE.Mesh(geo, mat);
}

/** A small engine nacelle with a warm red glow out of its back. */
function nacelle(mat: THREE.Material, r: number, l: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, l, 14), mat);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const glow = glowSprite(WARM_RED, r * 4.2, 0.9);
  glow.position.z = -l / 2 - r * 0.3;
  glow.userData.glow = r * 4.2;
  g.add(glow);
  return g;
}

/** Talon: long swept wings straight out of the sides, a nacelle under each. */
function talonWings(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const w = wingFrom(
      [
        [0, 1.4],
        [4.6, -0.6],
        [5.2, -1.4],
        [4.6, -1.5],
        [0, -0.4],
      ],
      0.16,
      mat,
    );
    w.scale.x = s;
    w.position.set(s * 1.6, 0.5, 2.4);
    w.rotation.z = s * 0.08;
    w.userData.wing = true;
    g.add(w);
    const n = nacelle(mat, 0.32, 2.2);
    n.position.set(s * 3.6, 0.32, 1.2);
    g.add(n);
  }
  return g;
}

/** Bracket: two curved blade wings standing left and right of the ship, like ( ). */
function bracketWings(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 8, 40, Math.PI * 0.78), mat);
    // The arc's open side faces the ship; stretched along the ship into a blade.
    arc.rotation.z = s > 0 ? -Math.PI * 0.39 : Math.PI - Math.PI * 0.39;
    arc.scale.set(1, 1, 9);
    arc.position.set(s * 1.4, 0.6, 2.2);
    arc.userData.wing = true;
    g.add(arc);
    // A strut from the body to the arc's middle.
    const strut = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.0), mat);
    strut.position.set(s * 2.7, 0.6, 2.2);
    g.add(strut);
    const n = nacelle(mat, 0.26, 1.6);
    n.position.set(s * 4.0, 0.6, 1.4);
    g.add(n);
  }
  return g;
}

/** Cross: four thin wings open in an X, a cannon at each tip and an engine at each root. */
function crossWings(mat: THREE.Material, dark: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const arm = new THREE.Group();
      const w = wingFrom(
        [
          [0, 1.6],
          [4.2, 0.9],
          [4.2, -0.6],
          [0, -1.2],
        ],
        0.12,
        mat,
      );
      arm.add(w);
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8), dark);
      gun.rotation.x = Math.PI / 2;
      gun.position.set(4.25, 0.06, 1.4);
      arm.add(gun);
      const n = nacelle(mat, 0.34, 2.4);
      n.position.set(0.9, 0.06, -0.3);
      arm.add(n);
      // A warm light at the tip, and a thin fire trail behind it that burns on boost.
      const tip = glowSprite(0xffa040, 1.3, 0.9);
      tip.position.set(4.3, 0.06, -0.6);
      tip.userData.tipLight = true;
      arm.add(tip);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 1, 8, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.5),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#ff8a30').multiplyScalar(1.8),
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      flame.position.set(4.3, 0.06, -0.6);
      flame.userData.tipFire = true;
      flame.visible = false;
      arm.add(flame);
      arm.scale.x = sx;
      arm.rotation.z = sx * sy * 0.42;
      arm.position.set(sx * 1.4, 0.55 + sy * 0.35, 2.2);
      arm.userData.xArm = { sx, sy };
      arm.userData.wing = true;
      g.add(arm);
    }
  }
  return g;
}

/**
 * The pirates' gunship (his reference, reworked on "the four rotors are not so good … more cool"):
 * a dark arrow hull with a white skull and crossbones on its back, swept blade wings out to four
 * armoured engine pods, dorsal fins on the top pods, a hot neon intake on each pod and the Drive
 * game's own white-hot flame out of each one.
 */
/**
 * The pirates' paint jobs (asked 2026-12-21: "more black, more dark … some like dark red … red
 * lines … or white lines … a bit like bees or hornets"): a hull colour and a stripe colour. Every
 * gunship wears one, by its number.
 */
/** The faint lift that keeps the pirates' black visible in the dark. */
export const PIRATE_LIFT = '#16161c';

export const PIRATE_LIVERIES = [
  { name: 'Black, red stripes', hull: 0x18181c, stripe: '#c02a1a' },
  { name: 'Dark red hornet', hull: 0x3e1210, stripe: '#121214' },
  { name: 'Black, bone stripes', hull: 0x141416, stripe: '#e8dcc8' },
] as const;

function gunship(
  env: THREE.Texture | null,
  livery = 0,
): {
  group: THREE.Group;
  glows: THREE.Sprite[];
  plumes: Plume[];
} {
  const group = new THREE.Group();
  const paint = PIRATE_LIVERIES[livery % PIRATE_LIVERIES.length];
  group.userData.livery = paint.name;
  // Black that still reads against space (asked 2026-12-21: "black, but that it still looks
  // visible"): satin paint that catches the light, lifted a touch from pure black.
  const hull = new THREE.MeshStandardMaterial({
    name: HULL_MATERIAL,
    color: new THREE.Color(paint.hull).lerp(new THREE.Color(0x4a4a52), 0.35),
    metalness: 0.25,
    roughness: 0.3,
    envMap: env,
    emissive: new THREE.Color(PIRATE_LIFT),
  });
  const stripe = new THREE.MeshStandardMaterial({
    color: paint.stripe,
    metalness: 0.3,
    roughness: 0.5,
    emissive: new THREE.Color(paint.stripe).multiplyScalar(0.25),
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1c22, metalness: 0.6, roughness: 0.6 });
  const rust = new THREE.MeshStandardMaterial({ color: 0x5a3422, metalness: 0.4, roughness: 0.8 });
  const neon = new THREE.MeshBasicMaterial({
    color: new THREE.Color(RAIDER_GLOW).multiplyScalar(1.5),
    toneMapped: false,
  });
  const glows: THREE.Sprite[] = [];
  const plumes: Plume[] = [];
  const fire = fireById(SIDE_FIRE.raider);
  // The hull: a solid chiselled body like the chrome ships', nose forward (+z), broad and deep
  // through the middle where the pod wings join (2026-12-21: "don't make … that flat shape").
  const body = loftHull(
    [
      { z: 6.0, w: 0.08, h: 0.06, y: 0.2 },
      { z: 4.6, w: 0.75, h: 0.5, y: 0.25 },
      { z: 2.4, w: 1.6, h: 0.95, y: 0.3 },
      { z: 0, w: 2.1, h: 1.1, y: 0.3 },
      { z: -2.2, w: 1.9, h: 1.05, y: 0.3 },
      { z: -3.4, w: 1.3, h: 0.8, y: 0.3 },
    ],
    hull,
  );
  group.add(body);
  // Livery: hornet collars round the body (no painted flags, his call).
  for (const [z, w, h] of [
    [-1.4, 2.04, 1.1],
    [-2.3, 1.94, 1.05],
  ] as const) {
    const band = loftHull(
      [
        { z: z + 0.18, w: w * 1.02, h: h * 1.02, y: 0.3 },
        { z: z - 0.18, w: w * 1.02, h: h * 1.02, y: 0.3 },
      ],
      stripe,
    );
    band.userData.stripe = true;
    group.add(band);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 4.4), stripe);
  ridge.position.set(0, 1.42, 1.2);
  ridge.userData.stripe = true;
  group.add(ridge);
  // A short spine aft and a rust plate on one flank.
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 1.6), dark);
  spine.position.set(0, 1.35, -2.1);
  group.add(spine);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 1.6), rust);
  plate.position.set(1.55, 1.0, -0.6);
  plate.rotation.z = -0.1;
  group.add(plate);
  // The cockpit: a dark canopy with a thin warm slit across it.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 10), dark);
  canopy.scale.set(1, 0.55, 1.6);
  canopy.position.set(0, 1.05, 2.4);
  group.add(canopy);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.1), neon);
  slit.position.set(0, 1.2, 3.3);
  slit.rotation.x = -0.35;
  group.add(slit);
  // Twin cannons under the nose.
  for (const x of [-0.6, 0.6]) {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.4, 8), dark);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(x, -0.35, 4.2);
    group.add(gun);
  }
  // Four pods, two high and two low, on swept blade wings: a hot neon intake at the front, armour
  // bands, a fin on each top pod, the Drive white-hot flame out of the back.
  for (const [i, [x, y]] of (
    [
      [-3.9, 0.9],
      [3.9, 0.9],
      [-3.5, -0.8],
      [3.5, -0.8],
    ] as const
  ).entries()) {
    const sx = Math.sign(x);
    const blade = wingFrom(
      [
        [0, 1.2],
        [Math.abs(x) - 1.6, -0.2],
        [Math.abs(x) - 1.6, -1.6],
        [0, -1.0],
      ],
      0.14,
      dark,
    );
    blade.scale.x = sx;
    blade.position.set(sx * 1.6, y * 0.5, -1.0);
    blade.rotation.z = sx * Math.atan2(y * 0.5, Math.abs(x) - 1.6);
    group.add(blade);
    const pod = new THREE.Group();
    // Angular, not round (the pirates' ships are "square, rectangular, angular"): a squared pod,
    // square armour collars in the stripe colour, a square neon intake.
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.82, 3.2, 4), hull);
    shell.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    shell.userData.angular = true;
    pod.add(shell);
    for (const z of [-0.6, 0.5]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.32, 0.18), z < 0 ? stripe : dark);
      band.position.z = z;
      if (z < 0) band.userData.stripe = true;
      pod.add(band);
    }
    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 4, 4), neon);
    intake.rotation.z = Math.PI / 4;
    intake.position.z = 1.62;
    pod.add(intake);
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), dark);
    cap.position.z = 1.6;
    pod.add(cap);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.62, 0.5, 4, 1, true), dark);
    nozzle.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    nozzle.position.z = -1.85;
    pod.add(nozzle);
    if (y > 0) {
      const fin = wingFrom(
        [
          [0, 0.6],
          [1.3, -0.9],
          [1.3, -1.5],
          [0, -1.4],
        ],
        0.08,
        hull,
      );
      fin.rotation.z = Math.PI / 2 + sx * 0.25;
      fin.position.set(0, 0.6, 0);
      pod.add(fin);
    }
    const glow = glowSprite(RAIDER_GLOW, 2.6, 0.8);
    glow.position.z = -2.1;
    glow.userData.glow = 2.6;
    pod.add(glow);
    glows.push(glow);
    const flame = plume(fire, 2.4, i * 3.1);
    flame.group.position.z = -2.05;
    pod.add(flame.group);
    plumes.push(flame);
    pod.position.set(x, y, -1.4);
    group.add(pod);
  }
  return { group, glows, plumes };
}

/** One cross-section of a lofted hull: where along the ship (z), its half width and height, and
 * how high its middle sits. */
export interface HullSection {
  z: number;
  w: number;
  h: number;
  y?: number;
}

/**
 * A solid, chiselled fuselage lofted through cross-sections (asked 2026-12-21: "don't make the body
 * of the spaceships have that flat shape … a cool angular shape or a shape like the chrome ones"):
 * each section is an eight-sided profile with a ridge on top and a keel below, faces flat-shaded so
 * the facets catch the light. The ends close to a point or a flat cap.
 */
export function loftHull(sections: HullSection[], mat: THREE.Material): THREE.Mesh {
  // The profile: ridge, upper shoulders, widest chine, lower shoulders, keel.
  const profile: [number, number][] = [
    [0, 1],
    [0.62, 0.72],
    [1, 0.08],
    [0.74, -0.62],
    [0, -0.82],
    [-0.74, -0.62],
    [-1, 0.08],
    [-0.62, 0.72],
  ];
  const n = profile.length;
  const pos: number[] = [];
  const ring = (s: HullSection) =>
    profile.map(([x, y]) => [x * s.w, (s.y ?? 0) + y * s.h, s.z] as const);
  const rings = sections.map(ring);
  const quad = (
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
    d: readonly number[],
  ) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k]);
    }
  }
  // Caps: a fan at each end.
  for (const [r, flip] of [
    [rings[0], true],
    [rings[rings.length - 1], false],
  ] as const) {
    const c = r.reduce(
      (acc, p) => [acc[0] + p[0] / n, acc[1] + p[1] / n, acc[2] + p[2] / n],
      [0, 0, 0],
    );
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      if (flip) pos.push(...c, ...r[k], ...r[j]);
      else pos.push(...c, ...r[j], ...r[k]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.loft = true;
  return mesh;
}

/** The Reaver's thin red neon. */
export const REAVER_NEON = '#e8261c';

/** A bar of grey metal along a hard edge, from a to b (x across, z along), at height y. */
function edgeStrip(
  a: [number, number],
  b: [number, number],
  y: number,
  w: number,
  mat: THREE.Material,
) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.7, l), mat);
  m.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
  m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return m;
}

/**
 * The Reaver (asked 2026-12-21): the pirates' answer to the chrome ships, "a bit more angular …
 * that Warhammer feel … the edges come out more metallic … some neons". A faceted wedge hull and
 * cranked blade wings in plain black, grey metal on every leading edge and chine, crooked armour
 * plates, thin red neon lines and two square engines with the pirates' fire.
 */
function reaver(env: THREE.Texture | null): {
  group: THREE.Group;
  glows: THREE.Sprite[];
  plumes: Plume[];
} {
  const group = new THREE.Group();
  group.userData.reaver = true;
  // Plain black paint and grey metal, no scratches (his call, 2026-12-21: "just black, gray,
  // black, no scratches").
  const paint = new THREE.MeshStandardMaterial({
    name: HULL_MATERIAL,
    color: 0x2c2c32,
    metalness: 0.25,
    roughness: 0.3,
    envMap: env,
    emissive: new THREE.Color(PIRATE_LIFT),
    flatShading: true,
  });
  paint.userData.paint = 'black';
  const metal = new THREE.MeshStandardMaterial({
    color: 0x9a9aa2,
    metalness: 0.85,
    roughness: 0.35,
    envMap: env,
    flatShading: true,
  });
  metal.userData.worn = true;
  const dark = new THREE.MeshStandardMaterial({
    color: 0x101012,
    metalness: 0.7,
    roughness: 0.5,
    flatShading: true,
  });
  const neon = new THREE.MeshBasicMaterial({
    color: new THREE.Color(REAVER_NEON).multiplyScalar(1.6),
    toneMapped: false,
  });
  const glows: THREE.Sprite[] = [];
  const plumes: Plume[] = [];
  const fire = fireById(SIDE_FIRE.raider);
  // The hull: a solid chiselled fuselage like the chrome ships' bodies, nose forward (+z), with a
  // raised canopy hump and a tall back where the engines sit.
  const hull = loftHull(
    [
      { z: 6.6, w: 0.06, h: 0.05, y: 0.1 },
      { z: 5.2, w: 0.5, h: 0.42, y: 0.15 },
      { z: 3.2, w: 0.95, h: 0.78, y: 0.3 },
      { z: 1.2, w: 1.3, h: 0.9, y: 0.35 },
      { z: -1.6, w: 1.4, h: 0.95, y: 0.35 },
      { z: -3.6, w: 1.15, h: 0.85, y: 0.35 },
      { z: -4.4, w: 0.9, h: 0.7, y: 0.35 },
    ],
    paint,
  );
  group.add(hull);
  // Grey metal along both chines and a grey nose cap.
  for (const sx of [-1, 1]) {
    group.add(edgeStrip([sx * 0.95, 3.2], [sx * 1.3, 1.2], 0.38, 0.14, metal));
    group.add(edgeStrip([sx * 1.3, 1.2], [sx * 1.4, -1.6], 0.38, 0.14, metal));
    group.add(edgeStrip([sx * 1.4, -1.6], [sx * 1.15, -3.6], 0.38, 0.14, metal));
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 4), metal);
  cap.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  cap.position.set(0, 0.1, 6.9);
  group.add(cap);
  // Armour plates on its back, set a little crooked.
  for (const [x, z, tilt] of [
    [0.45, -1.4, 0.08],
    [-0.45, -0.2, -0.06],
    [0.15, -3.0, 0.1],
  ] as const) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.9), z < -2.5 ? metal : dark);
    plate.position.set(x, 1.12, z);
    plate.rotation.set(tilt, tilt * 2, tilt);
    plate.userData.dent = true;
    group.add(plate);
  }
  // The cockpit: an angular dark canopy with a thin red slit.
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.62, 2.4, 4), dark);
  canopy.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  canopy.scale.set(1, 1, 0.55);
  canopy.position.set(0, 1.0, 2.4);
  group.add(canopy);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.06), neon);
  slit.position.set(0, 1.18, 2.8);
  slit.userData.neon = true;
  group.add(slit);
  // A short dorsal blade aft.
  const spine = wingFrom(
    [
      [0, -1.2],
      [1.1, -3.4],
      [1.1, -4.2],
      [0, -3.9],
    ],
    0.1,
    paint,
  );
  spine.rotation.z = Math.PI / 2;
  spine.position.set(0.05, 1.15, 0);
  group.add(spine);
  // Cranked blade wings with a slight droop, metal on the leading edge, red neon on the trailing.
  const wing: [number, number][] = [
    [0, 1.4],
    [2.3, -0.3],
    [4.8, -1.4],
    [5.2, -2.9],
    [4.3, -2.6],
    [2.4, -3.0],
    [0, -3.2],
  ];
  for (const sx of [-1, 1]) {
    const side = new THREE.Group();
    side.userData.wing = true;
    const blade = wingFrom(wing, 0.12, paint);
    side.add(blade);
    side.add(edgeStrip([wing[0][0] + 0.2, wing[0][1]], wing[1], 0.06, 0.14, metal));
    side.add(edgeStrip(wing[1], wing[2], 0.06, 0.14, metal));
    side.add(edgeStrip(wing[2], wing[3], 0.06, 0.12, metal));
    const trail = edgeStrip(
      [wing[5][0], wing[5][1] + 0.12],
      [wing[4][0], wing[4][1] + 0.12],
      0.16,
      0.05,
      neon,
    );
    trail.userData.neon = true;
    side.add(trail);
    const trail2 = edgeStrip(
      [0.4, wing[6][1] + 0.12],
      [wing[5][0], wing[5][1] + 0.12],
      0.16,
      0.05,
      neon,
    );
    trail2.userData.neon = true;
    side.add(trail2);
    // An angular fin at the tip, raked back.
    const fin = wingFrom(
      [
        [0, -1.3],
        [1.2, -2.5],
        [1.2, -3.1],
        [0, -2.9],
      ],
      0.08,
      metal,
    );
    fin.rotation.z = Math.PI / 2 - 0.2;
    fin.position.set(4.9, 0.05, 0);
    side.add(fin);
    side.scale.x = sx;
    side.position.set(sx * 1.1, 0.25, 0);
    side.rotation.z = sx * -0.08;
    group.add(side);
  }
  // A neon line down each flank of the hull.
  for (const sx of [-1, 1]) {
    const line = edgeStrip([sx * 1.36, 0.8], [sx * 1.44, -2.8], 0.62, 0.05, neon);
    line.userData.neon = true;
    group.add(line);
  }
  // Two square engines with the pirates' fire.
  for (const [i, x] of [-0.6, 0.6].entries()) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.9, 4, 1, true), metal);
    nozzle.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    nozzle.position.set(x, 0.35, -4.7);
    group.add(nozzle);
    const glow = glowSprite(REAVER_NEON, 2.2, 0.85);
    glow.position.set(x, 0.4, -5.1);
    glow.userData.glow = 2.2;
    group.add(glow);
    glows.push(glow);
    const flame = plume(fire, 1.8, i * 2.3);
    flame.group.position.set(x, 0.4, -5.0);
    group.add(flame.group);
    plumes.push(flame);
  }
  return { group, glows, plumes };
}

/** Two small running lights at a ship's widest points, warm left and red right. */
function wingLights(inner: THREE.Object3D): THREE.Sprite[] {
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const lights: THREE.Sprite[] = [];
  for (const [x, colour] of [
    [box.max.x, '#ffc070'],
    [box.min.x, '#ff3a20'],
  ] as const) {
    const s = glowSprite(colour, 0.9, 0.9);
    s.position.set(x, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2 - 0.4);
    s.userData.runLight = true;
    lights.push(s);
  }
  return lights;
}

/** The Sputnik ball: a polished sphere with four long antennas swept back. */
/** The big Sputniks' wing kits, by number (asked 2026-12-21: "bigger ones, some with a bit of
 * wings … a Sputnik with parenthèse wings, delta wings"). */
export const BIG_SPUTNIK_WINGS = ['bracket', 'delta', 'none'] as const;
export type SputnikWings = (typeof BIG_SPUTNIK_WINGS)[number];
/** How much bigger a big Sputnik is drawn (was 2.3; asked 2026-12-22: the Sputniks are "a bit too
 * small"). */
export const BIG_SPUTNIK_SCALE = 3.6;
/** How much bigger a small Sputnik drone is drawn than its model. */
export const SPUTNIK_SCALE = 1.6;

function sputnik(
  env: THREE.Texture | null,
  wings: SputnikWings = 'none',
): { group: THREE.Group; glows: THREE.Sprite[] } {
  const group = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({
    name: HULL_MATERIAL,
    color: 0xd8d2c8,
    metalness: 1,
    roughness: 0.12,
    envMap: env,
  });
  const rod = new THREE.MeshStandardMaterial({ color: 0xb8b0a4, metalness: 0.9, roughness: 0.3 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16), shell);
  group.add(ball);
  // A seam round its middle.
  const seam = new THREE.Mesh(new THREE.TorusGeometry(1.41, 0.05, 6, 32), rod);
  group.add(seam);
  for (const [x, y] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ] as const) {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 6.5, 6), rod);
    const dir = new THREE.Vector3(x * 0.42, y * 0.42, -1).normalize();
    a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    a.position.copy(dir.clone().multiplyScalar(1.3 + 3.25));
    group.add(a);
  }
  group.userData.sputnikWings = wings;
  for (const sx of [-1, 1]) {
    if (wings === 'bracket') {
      // A ( ) wing each side: a chrome arc standing up beside the ball, on a short strut.
      const arc = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.08, 8, 32, Math.PI * 0.8), shell);
      arc.rotation.z = sx > 0 ? -Math.PI * 0.4 : Math.PI * 0.6;
      arc.scale.set(1, 1, 3);
      arc.position.set(sx * 1.1, 0, -0.2);
      arc.userData.wing = true;
      group.add(arc);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.4), rod);
      strut.position.set(sx * 1.9, 0, -0.2);
      group.add(strut);
    } else if (wings === 'delta') {
      // A thin delta each side, swept back from the seam.
      const delta = wingFrom(
        [
          [0, 0.6],
          [2.8, -1.6],
          [2.8, -2.0],
          [0, -1.2],
        ],
        0.06,
        shell,
      );
      delta.scale.x = sx;
      delta.position.set(sx * 1.2, -0.03, 0);
      delta.userData.wing = true;
      group.add(delta);
      const tip = glowSprite('#ff3a20', 0.8, 0.8);
      tip.position.set(sx * 4.0, 0, -1.8);
      tip.userData.glow = 0.8;
      group.add(tip);
    }
  }
  // One small red eye at the front, the only light it has.
  const eye = glowSprite('#ff3a20', 1.4, 0.9);
  eye.position.z = 1.45;
  eye.userData.glow = 1.4;
  group.add(eye);
  const glows: THREE.Sprite[] = [];
  group.traverse((o) => {
    if (o instanceof THREE.Sprite && o.userData.glow) glows.push(o);
  });
  return { group, glows };
}

/** A big Sputnik: the ball grown to a heavy's size, with its wing kit by number. */
function bigSputnik(env: THREE.Texture | null, n: number) {
  const inner = sputnik(env, BIG_SPUTNIK_WINGS[n % BIG_SPUTNIK_WINGS.length]);
  const group = new THREE.Group();
  inner.group.scale.setScalar(BIG_SPUTNIK_SCALE);
  group.add(inner.group);
  group.userData.big = true;
  group.userData.sputnikWings = inner.group.userData.sputnikWings;
  return { group, glows: inner.glows };
}

/** The reactors that are a shape of their own; the others are turbines, more or fewer of them. */
const shapeOf = (e: ShipEngine): ReactorShape | undefined =>
  e === 'ring' || e === 'slit' || e === 'cluster' ? e : undefined;

/** The neon a ship really shows, the fire's own when none is chosen. */
const litColour = (look: ShipLook) =>
  neonColour(look) ?? new THREE.Color(...fireById(EMBER_FIRE).stops[1]).multiplyScalar(1.6);

/** One Ember ship: a racing frame in its paint (chrome unless you chose another) with warm red
 * fire, and its wing kit. */
function emberShip(
  kind: EmberKind,
  env: THREE.Texture | null,
  parts?: Partial<ShipParts>,
  look: ShipLook = DEFAULT_SHIP_LOOK,
): { group: THREE.Group; ship: VehicleView; glows: THREE.Sprite[]; cockpit?: Cockpit } {
  const open = isOpenShip(look);
  const hull = shipHull(look.colour);
  if (kind === 'saucer') {
    // The Garage's UFO Classic (asked 2026-12-19: "the saucer, the flying UFO, as a classic one").
    const ship = buildBody('ufo', hull, fireById(EMBER_FIRE), env);
    const group = new THREE.Group();
    const box = new THREE.Box3().setFromObject(ship.group);
    const c = box.getCenter(new THREE.Vector3());
    ship.group.position.set(-c.x, -c.y, -c.z);
    saucerTail(ship.group, open);
    const burn = saucerReactors(ship.group, look);
    saucerLamps(ship.group, look);
    const cockpit = open
      ? openCockpit(ship.group.children[0], look, env, { z: 1.35, size: 1 / SAUCER_SCALE })
      : undefined;
    // Grown to a fighter's size: the Garage's saucer is a car.
    const inner = new THREE.Group();
    inner.add(ship.group);
    inner.scale.setScalar(SAUCER_SCALE);
    group.add(inner);
    glazeShip(group, look.glass, env);
    const update: VehicleView['update'] = (v, t, dt, power, speedN, flame) => {
      ship.update(v, t, dt, power, speedN, flame);
      burn(t, speedN, flame ?? 0);
    };
    return { group, ship: { ...ship, update }, glows: glowsOf(group), cockpit };
  }
  const ship = buildShip(
    hull,
    fireById(EMBER_FIRE),
    env,
    {
      frame: FRAME_OF[kind],
      tail: kind === 'talon' ? 'lean' : 'twin',
      reactors: kind === 'cross' ? 'quad' : 'side',
      bubble: kind === 'bracket' ? 'visor' : 'racer',
      core: 'none',
      ...parts,
      ...(open && { bubble: 'clean' as const }),
      ...(look.engine === 'four' && { reactors: 'quad' as const }),
      ...(look.engine === 'lone' && { reactors: 'top' as const }),
      // The space look sets the windows, over the Garage's glass.
      glass: 'chrome',
    },
    { bare: look.glass === 'none', mouth: shapeOf(look.engine), neon: neonColour(look) },
  );
  const cockpit = open
    ? openCockpit(ship.group.children[0], look, env, { z: 1.75, size: 1 })
    : undefined;
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(ship.group);
  const paint = hullMaterial(hull, env);
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1a20, metalness: 0.8, roughness: 0.4 });
  if (kind === 'talon') inner.add(talonWings(paint));
  if (kind === 'bracket') inner.add(bracketWings(paint));
  if (kind === 'cross') inner.add(crossWings(paint, dark));
  // Centre it: the racing frames run from z = -1 to about 6 with the tail at 0.
  inner.position.set(0, -0.6, -2.4);
  group.add(inner);
  glazeShip(group, look.glass, env);
  for (const l of wingLights(inner)) group.add(l);
  return { group, ship, glows: glowsOf(inner), cockpit };
}

/** The engine glows that breathe with the speed. */
function glowsOf(of: THREE.Object3D): THREE.Sprite[] {
  const glows: THREE.Sprite[] = [];
  of.traverse((o) => {
    if (o instanceof THREE.Sprite && o.userData.glow) glows.push(o);
  });
  return glows;
}

/** The saucer's space tail: two fins in its paint, its thrusters drawn out past the rim, and the
 * dome off when it flies without a hull. */
function saucerTail(ship: THREE.Group, bare: boolean) {
  const body = ship.children[0];
  const cabin: THREE.Object3D[] = [];
  let paint: THREE.Material | undefined;
  body.traverse((o) => {
    if (o.userData.cabin) cabin.push(o);
    if (!(o instanceof THREE.Mesh)) return;
    if (o.material.name === HULL_MATERIAL) paint ??= o.material;
    if (o.userData.thruster) {
      o.scale.set(1.7, 4, 1.7);
      o.position.z = 0;
    } else if (o.userData.lenK) {
      o.scale.set(1.7, 1, 1.7);
      o.position.z = -0.32;
    }
  });
  if (bare)
    for (const o of cabin) {
      o.removeFromParent();
      disposeAll(o);
    }
  if (!paint) return;
  const skin = finPaint(paint);
  for (const s of [-1, 1]) {
    const fire = glowSprite(WARM_RED, 0.5, 0.9);
    fire.position.set(s * 0.3, -0.02, -0.34);
    fire.userData.glow = 0.5;
    body.add(fire);
    const fin = wingFrom(
      [
        [0, 0.62],
        [0.5, 0.14],
        [0.5, -0.1],
        [0, -0.02],
      ],
      0.04,
      skin,
    );
    // Stood up on its root.
    fin.rotation.z = Math.PI / 2;
    fin.position.set(s * 0.52, 0.06, 0.3);
    fin.userData.fin = true;
    body.add(fin);
  }
}

/** Where the saucer's other reactors sit under its rim (how far out), and their size. */
const SAUCER_PODS: Record<Exclude<ShipEngine, 'turbine'>, [number, number][]> = {
  ring: [[0.32, 0.3]],
  slit: [[0.32, 0.3]],
  cluster: [[0.32, 0.3]],
  four: [
    [0.2, 0.2],
    [0.72, 0.2],
  ],
  lone: [[0, 0.42]],
};

/** Puts the chosen reactors in place of the saucer's two thrusters, and returns how they burn. */
function saucerReactors(ship: THREE.Group, look: ShipLook) {
  const flames: { mat: THREE.ShaderMaterial; lenK: number }[] = [];
  const burn = (t: number, speedN: number, flame: number) => {
    for (const f of flames) {
      f.mat.uniforms.uTime.value = t;
      f.mat.uniforms.uPower.value = 0.7 + 0.5 * Math.min(1, speedN + flame);
      f.mat.uniforms.uLenK.value = (1.2 + 3.2 * speedN + 5 * flame) * f.lenK;
    }
  };
  if (look.engine === 'turbine') return burn;
  const body = ship.children[0];
  const old: THREE.Object3D[] = [];
  let paint: THREE.Material | undefined;
  body.traverse((o) => {
    if (o.userData.thruster || o.userData.lenK || o.userData.glow) old.push(o);
    if (o instanceof THREE.Mesh && o.material.name === HULL_MATERIAL) paint ??= o.material;
  });
  if (!paint) return burn;
  for (const o of old) {
    o.removeFromParent();
    disposeAll(o);
  }
  const mats: FrameMats = {
    paint,
    dark: new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.45, metalness: 0.7 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 0.3, metalness: 0.9 }),
    light: new THREE.MeshBasicMaterial({ color: litColour(look), toneMapped: false }),
  };
  const shape = shapeOf(look.engine);
  const fire = fireById(EMBER_FIRE);
  for (const [out, size] of SAUCER_PODS[look.engine])
    for (const side of out ? [-1, 1] : [1]) {
      const pod = new THREE.Group();
      pod.scale.setScalar(size);
      // Its mouth opens just past the rim.
      pod.position.set(side * out, -0.03, -0.14 + 1.22 * size);
      if (shape) reactorPod(pod, shape, mats);
      else turbine(pod, mats);
      for (const [n, { x, y, w, h, lenK }] of reactorFlames(shape).entries()) {
        const mat = fireMaterial(fire, side * (1.3 + 1.4 * n));
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 6, true).scale(w, 1, h), mat);
        cone.rotation.x = -Math.PI / 2;
        cone.position.set(x, y, -1.3);
        cone.renderOrder = 6;
        pod.add(cone);
        flames.push({ mat, lenK });
      }
      const glow = glowSprite(WARM_RED, 1.4, 0.8);
      glow.position.z = -1.35;
      glow.userData.glow = 1.4;
      pod.add(glow);
      body.add(pod);
    }
  return burn;
}

/** The saucer's rim lamps are its neon: their own warm breath with the fire's, or the chosen colour. */
function saucerLamps(ship: THREE.Group, look: ShipLook) {
  const colour = neonColour(look);
  if (!colour) return;
  const mat = new THREE.MeshBasicMaterial({ color: colour, toneMapped: false });
  ship.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.userData.lamp) return;
    o.material.dispose();
    o.material = mat;
  });
}

/** From a ship's middle to its furthest wing tip, fires and lights left out. */
function halfSpan(group: THREE.Group): number {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3();
  group.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.material.transparent) box.expandByObject(o);
  });
  return Math.max(box.max.x, -box.min.x);
}

/** Hides one wing (or, on ships without, one side piece) and brings it back. */
function wingBreaker(group: THREE.Group): Pick<FighterView, 'breakWing' | 'mend'> {
  const wings: THREE.Object3D[] = [];
  group.traverse((o) => {
    if (o.userData.wing || o.userData.angular) wings.push(o);
  });
  return {
    breakWing() {
      const w = wings[0];
      if (w) w.visible = false;
    },
    mend() {
      for (const w of wings) w.visible = true;
    },
  };
}

/** Builds any fighter's model. */
export function buildFighter(
  kind: CraftKind,
  env: THREE.Texture | null,
  parts?: Partial<ShipParts>,
  /** Which pirate paint job a gunship wears (its number in the battle). */
  livery = 0,
  /** An Ember ship's colour and wear (yours, from the ship menu). */
  look: ShipLook = DEFAULT_SHIP_LOOK,
  /** Who sits in an open ship; asked for only when it is one. */
  driver?: Driver,
): FighterView {
  if (kind === 'gunship' || kind === 'sputnik' || kind === 'reaver' || kind === 'bigsputnik') {
    const { group, glows, plumes } =
      kind === 'gunship'
        ? gunship(env, livery)
        : kind === 'reaver'
          ? reaver(env)
          : kind === 'bigsputnik'
            ? { ...bigSputnik(env, livery), plumes: [] as Plume[] }
            : { ...sputnik(env), plumes: [] as Plume[] };
    if (kind === 'sputnik') group.scale.setScalar(SPUTNIK_SCALE);
    let spin = 0;
    return {
      group,
      half: halfSpan(group),
      damage: weather(group),
      update(t, dt, speedN) {
        // The plain balls turn slowly; the winged big ones fly level.
        if (kind === 'sputnik' || group.userData.sputnikWings === 'none') {
          spin += dt * (kind === 'sputnik' ? 0.8 : 0.35);
          group.children[0].rotation.z = spin;
        }
        for (const p of plumes) p.update(t, 1.4 + 2.6 * speedN, 0.8 + 0.6 * speedN);
        for (const g of glows) {
          const k = g.userData.glow * (0.92 + 0.08 * Math.sin(t * 23 + g.id));
          g.scale.set(k, k, 1);
        }
      },
      ...wingBreaker(group),
      board() {},
      dispose: () => disposeAll(group),
    };
  }
  const { group, ship, glows, cockpit } = emberShip(kind, env, parts, look);
  const lights = group.children.filter(
    (o): o is THREE.Sprite => o instanceof THREE.Sprite && o.userData.runLight,
  );
  const arms: THREE.Object3D[] = [];
  group.traverse((o) => {
    if (o.userData.xArm) arms.push(o);
  });
  const half = halfSpan(group);
  const damage = weather(group, {
    finish: look.wear,
    neon: litColour(look),
    lines: look.lines,
    colour: look.colour,
  });
  // Last: the ship's weather and its size are not his.
  if (driver) cockpit?.seat(driver());
  return {
    group,
    half,
    damage,
    update(t, dt, speedN, pose = CRUISE_POSE) {
      ship.update(FLYING, t, dt, 0.8 + speedN, speedN, speedN > 0.8 ? speedN - 0.6 : 0);
      cockpit?.update(t, speedN, pose.turn);
      for (const l of lights) l.visible = (t * 1.2 + l.position.x * 0.01) % 1 < 0.18;
      for (const g of glows) {
        const k = g.userData.glow * (0.85 + 0.35 * speedN + 0.05 * Math.sin(t * 19 + g.id));
        g.scale.set(k, k, 1);
      }
      // The Cross's wings open, sweep and lean (asked 2026-12-21: "the wings kind of close or
      // open … when you boost … fire on the tips or the edges, or just lights").
      const ease = Math.min(1, dt * 6);
      for (const a of arms) {
        const { sx, sy } = a.userData.xArm as { sx: number; sy: number };
        const want = sx * sy * wingAngle(pose, sx);
        a.rotation.z += (want - a.rotation.z) * ease;
        const sweep = pose.boost ? WING_SWEEP * sx : 0;
        a.rotation.y += (sweep - a.rotation.y) * ease;
        for (const c of a.children) {
          if (c.userData.tipFire) {
            c.visible = pose.boost;
            c.scale.set(1, 1, 2.5 + 3 * speedN + Math.sin(t * 31 + a.id) * 0.4);
          }
          if (c.userData.tipLight) {
            const k = 1.1 + 0.5 * speedN + 0.15 * Math.sin(t * 9 + a.id);
            c.scale.set(k, k, 1);
          }
        }
      }
    },
    ...wingBreaker(group),
    board: (on) => cockpit?.board(on),
    dispose() {
      ship.dispose();
      disposeAll(group);
    },
  };
}
