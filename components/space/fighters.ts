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

export interface FighterView {
  group: THREE.Group;
  /** speedN 0..1 (boost is 1), the flicker of the fire. */
  update(t: number, dt: number, speedN: number): void;
  dispose(): void;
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
      arm.scale.x = sx;
      arm.rotation.z = sx * sy * 0.42;
      arm.position.set(sx * 1.4, 0.55 + sy * 0.35, 2.2);
      g.add(arm);
    }
  }
  return g;
}

/** The pirates' gunship (his reference): a dark arrow hull, a lit cockpit, four hot pods on arms. */
function gunship(env: THREE.Texture | null): { group: THREE.Group; glows: THREE.Sprite[] } {
  const group = new THREE.Group();
  const hull = new THREE.MeshStandardMaterial({
    color: 0x55565c,
    metalness: 0.75,
    roughness: 0.5,
    envMap: env,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1c22, metalness: 0.6, roughness: 0.6 });
  const rust = new THREE.MeshStandardMaterial({ color: 0x5a3422, metalness: 0.4, roughness: 0.8 });
  const glows: THREE.Sprite[] = [];
  // The hull: an arrow seen from above, nose forward (+z), bevelled into a low wedge.
  const outline = new THREE.Shape();
  for (const [i, [x, z]] of (
    [
      [0, 5.6],
      [1.1, 3.4],
      [2.3, 0.6],
      [2.1, -2.6],
      [0.9, -3.0],
      [-0.9, -3.0],
      [-2.1, -2.6],
      [-2.3, 0.6],
      [-1.1, 3.4],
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
  // A raised spine down the back, a rust-streaked armour plate on one flank.
  const spine = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 4.4), dark);
  spine.position.set(0, 0.55, -0.6);
  group.add(spine);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 2.6), rust);
  plate.position.set(-1.4, 0.45, -0.4);
  plate.rotation.z = 0.12;
  group.add(plate);
  // The cockpit: a dark canopy with a thin warm slit across it.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 10), dark);
  canopy.scale.set(1, 0.55, 1.6);
  canopy.position.set(0, 0.45, 2.2);
  group.add(canopy);
  const slit = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.08, 0.1),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(RAIDER_GLOW).multiplyScalar(1.4),
      toneMapped: false,
    }),
  );
  slit.position.set(0, 0.62, 3.1);
  slit.rotation.x = -0.35;
  group.add(slit);
  // Twin cannons under the nose.
  for (const x of [-0.6, 0.6]) {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.4, 8), dark);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(x, -0.35, 4.0);
    group.add(gun);
  }
  // Four pods on short arms, two high and two low, each with a hot core.
  for (const [x, y] of [
    [-3.3, 0.8],
    [3.3, 0.8],
    [-3.0, -0.7],
    [3.0, -0.7],
  ] as const) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x) - 1.2, 0.22, 1.0), dark);
    arm.position.set(x / 2 + Math.sign(x) * 0.3, y * 0.6, -1.4);
    arm.rotation.z = Math.sign(x) * Math.sign(y) * 0.28;
    group.add(arm);
    const pod = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 2.8, 16), hull);
    shell.rotation.x = Math.PI / 2;
    pod.add(shell);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.9, 16), hull);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 1.85;
    pod.add(nose);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 8, 20), dark);
    ring.position.z = -1.4;
    pod.add(ring);
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 20),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(RAIDER_GLOW).multiplyScalar(1.6),
        toneMapped: false,
      }),
    );
    core.rotation.y = Math.PI;
    core.position.z = -1.42;
    pod.add(core);
    const glow = glowSprite(RAIDER_GLOW, 4.2, 0.95);
    glow.position.z = -1.7;
    glow.userData.glow = 4.2;
    pod.add(glow);
    glows.push(glow);
    pod.position.set(x, y, -1.4);
    group.add(pod);
  }
  return { group, glows };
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

/** Builds any fighter's model. */
export function buildFighter(
  kind: CraftKind,
  env: THREE.Texture | null,
  parts?: Partial<ShipParts>,
): FighterView {
  if (kind === 'gunship' || kind === 'sputnik') {
    const { group, glows } = kind === 'gunship' ? gunship(env) : sputnik(env);
    let spin = 0;
    return {
      group,
      update(t, dt) {
        if (kind === 'sputnik') {
          spin += dt * 0.8;
          group.children[0].rotation.z = spin;
        }
        for (const g of glows) {
          const k = g.userData.glow * (0.92 + 0.08 * Math.sin(t * 23 + g.id));
          g.scale.set(k, k, 1);
        }
      },
      dispose: () => disposeAll(group),
    };
  }
  const { group, ship, glows } = emberShip(kind, env, parts);
  const lights = group.children.filter(
    (o): o is THREE.Sprite => o instanceof THREE.Sprite && o.userData.runLight,
  );
  return {
    group,
    update(t, dt, speedN) {
      ship.update(FLYING, t, dt, 0.8 + speedN, speedN, speedN > 0.8 ? speedN - 0.6 : 0);
      for (const l of lights) l.visible = (t * 1.2 + l.position.x * 0.01) % 1 < 0.18;
      for (const g of glows) {
        const k = g.userData.glow * (0.85 + 0.35 * speedN + 0.05 * Math.sin(t * 19 + g.id));
        g.scale.set(k, k, 1);
      }
    },
    dispose() {
      ship.dispose();
      disposeAll(group);
    },
  };
}
