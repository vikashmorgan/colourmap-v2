/**
 * The fighters of the space battle (docs/specs/drive-space.md, "The ships"). Asked 2026-12-19:
 * "use the designs we had for the spaceship, for the racing ships, the modern ones, as some of the
 * spaceships, but then you can also create more designs … only with Chrome, … wings on the sides,
 * or maybe wings that are like des parenthèses left and right, or like X-wings", "focus on just warm
 * red, like fire behind them".
 *
 * Ember ships are the Garage's racing ships (components/drive/vehicles.ts buildShip) in chrome with
 * the Blaze fire, three of them with wing kits, and the Garage's UFO Classic saucer. The pirates are a dark arrow-hulled Raider gunship with four
 * hot engine pods on arms (his reference picture) and the Sputnik balls. Each model's nose is +z, centred
 * on its middle.
 */

import * as THREE from 'three';
import { buildBody } from '@/components/drive/bodies';
import { buildShip, glowSprite, hullMaterial, type VehicleView } from '@/components/drive/vehicles';
import { type FrameId, fireById, hullById, type ShipParts } from '@/lib/art/drive-design';
import type { CraftKind, EmberKind } from '@/lib/art/space';
import type { Vehicle } from '@/lib/art/vehicle';
import { type Plume, plume, SIDE_FIRE, skullDecal } from './capital-ships';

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
  /** speedN 0..1 (boost is 1), the flicker of the fire; the pose moves wings. */
  update(t: number, dt: number, speedN: number, pose?: Pose): void;
  /** A downed ship loses a wing as it spins; mend() puts it back for its next launch. */
  breakWing(): void;
  mend(): void;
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
      n.position.set(0.9, 0.06, 0.2);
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
  const hull = new THREE.MeshStandardMaterial({
    color: paint.hull,
    metalness: 0.6,
    roughness: 0.45,
    envMap: env,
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
  // The hull: an arrow seen from above, nose forward (+z), bevelled into a low wedge.
  const outline = new THREE.Shape();
  for (const [i, [x, z]] of (
    [
      [0, 5.8],
      [1.0, 3.6],
      [2.4, 0.8],
      [2.6, -1.6],
      [1.6, -3.2],
      [0.7, -2.7],
      [-0.7, -2.7],
      [-1.6, -3.2],
      [-2.6, -1.6],
      [-2.4, 0.8],
      [-1.0, 3.6],
    ] as const
  ).entries()) {
    if (i === 0) outline.moveTo(x, z);
    else outline.lineTo(x, z);
  }
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outline, {
      depth: 0.7,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.35,
      bevelSegments: 2,
    }),
    hull,
  );
  // The shape is drawn in x/y: lay it flat so y becomes the nose direction (+z).
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.35;
  group.add(body);
  // The skull and crossbones painted big across its back, so you know who they are.
  const skull = skullDecal(2.1);
  skull.position.set(0, 0.72, -0.2);
  group.add(skull);
  // Paint: two thin lines down the back past the skull, and hornet bands across the tail.
  for (const x of [-1.25, 1.25]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 5.2), stripe);
    line.position.set(x, 0.74, 0.6);
    line.userData.stripe = true;
    group.add(line);
  }
  for (const z of [-1.6, -2.2]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.05, 0.3), stripe);
    band.position.set(0, 0.73, z);
    band.userData.stripe = true;
    group.add(band);
  }
  // A short spine aft and a rust plate on one flank.
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 1.6), dark);
  spine.position.set(0, 0.8, -2.1);
  group.add(spine);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 1.6), rust);
  plate.position.set(1.7, 0.66, -1.4);
  plate.rotation.z = -0.1;
  group.add(plate);
  // The cockpit: a dark canopy with a thin warm slit across it.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 10), dark);
  canopy.scale.set(1, 0.55, 1.6);
  canopy.position.set(0, 0.55, 2.4);
  group.add(canopy);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.1), neon);
  slit.position.set(0, 0.72, 3.3);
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
function sputnik(env: THREE.Texture | null): { group: THREE.Group; glows: THREE.Sprite[] } {
  const group = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({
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
  // One small red eye at the front, the only light it has.
  const eye = glowSprite('#ff3a20', 1.4, 0.9);
  eye.position.z = 1.45;
  eye.userData.glow = 1.4;
  group.add(eye);
  return { group, glows: [eye] };
}

/** One Ember ship: a racing frame in chrome with warm red fire, and its wing kit. */
function emberShip(
  kind: EmberKind,
  env: THREE.Texture | null,
  parts?: Partial<ShipParts>,
): { group: THREE.Group; ship: VehicleView; glows: THREE.Sprite[] } {
  const chromeHull = hullById('chrome');
  if (kind === 'saucer') {
    // The Garage's UFO Classic (asked 2026-12-19: "the saucer, the flying UFO, as a classic one").
    const ship = buildBody('ufo', chromeHull, fireById(EMBER_FIRE), env);
    const group = new THREE.Group();
    const box = new THREE.Box3().setFromObject(ship.group);
    const c = box.getCenter(new THREE.Vector3());
    ship.group.position.set(-c.x, -c.y, -c.z);
    // Grown to a fighter's size: the Garage's saucer is a car.
    const inner = new THREE.Group();
    inner.add(ship.group);
    inner.scale.setScalar(SAUCER_SCALE);
    group.add(inner);
    return { group, ship, glows: [] };
  }
  const ship = buildShip(chromeHull, fireById(EMBER_FIRE), env, {
    frame: FRAME_OF[kind],
    tail: kind === 'talon' ? 'lean' : 'twin',
    glass: 'chrome',
    reactors: kind === 'cross' ? 'quad' : 'side',
    bubble: kind === 'bracket' ? 'visor' : 'racer',
    core: 'none',
    ...parts,
  });
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(ship.group);
  const chrome = hullMaterial(chromeHull, env);
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1a20, metalness: 0.8, roughness: 0.4 });
  if (kind === 'talon') inner.add(talonWings(chrome));
  if (kind === 'bracket') inner.add(bracketWings(chrome));
  if (kind === 'cross') inner.add(crossWings(chrome, dark));
  // Centre it: the racing frames run from z = -1 to about 6 with the tail at 0.
  inner.position.set(0, -0.6, -2.4);
  group.add(inner);
  for (const l of wingLights(inner)) group.add(l);
  const glows: THREE.Sprite[] = [];
  inner.traverse((o) => {
    if (o instanceof THREE.Sprite && o.userData.glow) glows.push(o);
  });
  return { group, ship, glows };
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
): FighterView {
  if (kind === 'gunship' || kind === 'sputnik') {
    const { group, glows, plumes } =
      kind === 'gunship' ? gunship(env, livery) : { ...sputnik(env), plumes: [] as Plume[] };
    let spin = 0;
    return {
      group,
      update(t, dt, speedN) {
        if (kind === 'sputnik') {
          spin += dt * 0.8;
          group.children[0].rotation.z = spin;
        }
        for (const p of plumes) p.update(t, 1.4 + 2.6 * speedN, 0.8 + 0.6 * speedN);
        for (const g of glows) {
          const k = g.userData.glow * (0.92 + 0.08 * Math.sin(t * 23 + g.id));
          g.scale.set(k, k, 1);
        }
      },
      ...wingBreaker(group),
      dispose: () => disposeAll(group),
    };
  }
  const { group, ship, glows } = emberShip(kind, env, parts);
  const lights = group.children.filter(
    (o): o is THREE.Sprite => o instanceof THREE.Sprite && o.userData.runLight,
  );
  const arms: THREE.Object3D[] = [];
  group.traverse((o) => {
    if (o.userData.xArm) arms.push(o);
  });
  return {
    group,
    update(t, dt, speedN, pose = CRUISE_POSE) {
      ship.update(FLYING, t, dt, 0.8 + speedN, speedN, speedN > 0.8 ? speedN - 0.6 : 0);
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
    dispose() {
      ship.dispose();
      disposeAll(group);
    },
  };
}
