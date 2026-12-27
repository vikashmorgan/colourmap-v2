/**
 * The detective's own gun (docs/specs/drive-mothership.md, "His gun and cover"): a heavy old
 * revolver that shoots light. Its drum is a gear wheel, like the ones in his head, with seven
 * chambers; every shot turns it on by one. The barrel points along +z, the grip runs down through
 * the origin, where his hand is.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glowSprite } from '@/components/drive/vehicles';

/** Shots before he has to load again: one for each ring of the great clocks. */
export const CHAMBERS = 7;
/** The middle of the barrel over the middle of the hand, and how far ahead its mouth is (m). */
export const BORE = 0.088;
export const MUZZLE = 0.335;
const DRUM: [number, number, number] = [0, 0.074, 0.062];

export interface DetectiveGun {
  group: THREE.Group;
  /** Where the light leaves it. */
  tip: THREE.Object3D;
  /**
   * `kick` 1 at a shot, falling to 0; `shots` how many have been fired, which turns the drum; `open`
   * 0..1 swings the drum out to load it.
   */
  update(kick: number, shots: number, open: number): void;
}

type Vec3 = [number, number, number];

export function detectiveGun(env: THREE.Texture | null = null): DetectiveGun {
  const metal = (color: number, roughness: number, metalness = 1) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap: env });
  const steel = metal(0x6e655c, 0.3);
  const bronze = metal(0xa8683a, 0.42);
  const wood = metal(0x5c3018, 0.5, 0);
  const hollow = metal(0x0c0908, 0.9, 0.2);
  const cell = new THREE.MeshBasicMaterial({ toneMapped: false });
  const group = new THREE.Group();
  group.name = 'detective-gun';

  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const put = (
    mat: THREE.Material,
    geo: THREE.BufferGeometry,
    at: Vec3,
    turn: Vec3 = [0, 0, 0],
    size: Vec3 = [1, 1, 1],
  ) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(...size),
    );
    g.applyMatrix4(m);
    parts.set(mat, [...(parts.get(mat) ?? []), g]);
  };
  const flush = (to: THREE.Object3D) => {
    for (const [mat, list] of parts) {
      const mesh = new THREE.Mesh(mergeGeometries(list), mat);
      mesh.castShadow = true;
      to.add(mesh);
    }
    parts.clear();
  };
  /** A shape seen from his left (z ahead, y up), as thick as `w`, its edges broken. */
  const plate = (points: [number, number][], w: number, bevel = 0.003) => {
    const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(s, {
      depth: w - bevel * 2,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
    });
    g.translate(0, 0, -w / 2 + bevel);
    g.rotateY(-Math.PI / 2);
    return g;
  };
  const LONG: Vec3 = [Math.PI / 2, 0, 0];
  const tube = (r0: number, r1: number, len: number, sides: number) =>
    new THREE.CylinderGeometry(r1, r0, len, sides);

  // The frame: over the drum, under it, and the hump the hammer sits in.
  put(
    steel,
    plate(
      [
        [-0.034, 0.03],
        [0.012, 0.022],
        [0.016, 0.026],
        [0.112, 0.026],
        [0.124, 0.05],
        [0.124, 0.114],
        [0.1, 0.12],
        [0.022, 0.122],
        [0.0, 0.112],
        [-0.02, 0.098],
        [-0.04, 0.066],
      ],
      0.024,
    ),
    [0, 0, 0],
  );
  // The barrel: eight-sided, heavy, a rib along the top and a rod under it.
  put(steel, tube(0.0205, 0.0185, 0.2, 8), [0, BORE, 0.224], [Math.PI / 2, Math.PI / 8, 0]);
  put(
    steel,
    plate(
      [
        [0.112, 0.105],
        [0.32, 0.103],
        [0.32, 0.113],
        [0.112, 0.121],
      ],
      0.011,
      0.002,
    ),
    [0, 0, 0],
  );
  put(steel, tube(0.0085, 0.0085, 0.15, 12), [0, 0.058, 0.2], LONG);
  put(bronze, tube(0.0125, 0.0105, 0.018, 12), [0, 0.058, 0.276], LONG);
  put(bronze, tube(0.0255, 0.0255, 0.02, 8), [0, BORE, 0.142], [Math.PI / 2, Math.PI / 8, 0]);
  put(bronze, tube(0.0245, 0.0225, 0.022, 8), [0, BORE, 0.322], [Math.PI / 2, Math.PI / 8, 0]);
  // The sight: a little fin of bronze.
  put(
    bronze,
    plate(
      [
        [0.302, 0.112],
        [0.328, 0.112],
        [0.322, 0.126],
      ],
      0.005,
      0.001,
    ),
    [0, 0, 0],
  );
  // The grip: old dark wood with a bronze cap, and the seven rings let into it.
  put(
    wood,
    plate(
      [
        [-0.036, 0.034],
        [0.012, 0.028],
        [0.012, 0.006],
        [0.006, -0.03],
        [-0.004, -0.066],
        [-0.046, -0.062],
        [-0.04, -0.03],
        [-0.033, 0.0],
      ],
      0.031,
      0.008,
    ),
    [0, 0, 0],
  );
  put(
    bronze,
    plate(
      [
        [-0.002, -0.066],
        [-0.006, -0.078],
        [-0.05, -0.074],
        [-0.048, -0.062],
      ],
      0.032,
      0.004,
    ),
    [0, 0, 0],
  );
  for (const s of [-1, 1])
    for (const r of [0.0095, 0.0062, 0.003])
      put(
        bronze,
        new THREE.TorusGeometry(r, 0.0011, 5, 20),
        [s * 0.0158, 0.006, -0.013],
        [0, Math.PI / 2, 0],
      );
  // The guard round the trigger, and the trigger.
  put(
    bronze,
    new THREE.TorusGeometry(0.021, 0.0032, 7, 28),
    [0, 0.008, 0.034],
    [0, Math.PI / 2, 0],
    [1, 1, 1],
  );
  put(steel, tube(0.003, 0.002, 0.026, 8), [0, 0.012, 0.031], [0.35, 0, 0]);
  // Screws.
  for (const s of [-1, 1])
    for (const [y, z] of [
      [0.045, -0.018],
      [0.108, 0.118],
    ])
      put(
        bronze,
        new THREE.SphereGeometry(0.0055, 10, 6),
        [s * 0.012, y, z],
        [0, 0, 0],
        [0.5, 1, 1],
      );
  // Its mouth: a dark bore with the light waiting deep in it.
  put(hollow, tube(0.0135, 0.0135, 0.002, 20), [0, BORE, 0.3335], LONG);
  put(cell, tube(0.0058, 0.0058, 0.002, 16), [0, BORE, 0.3343], LONG);
  // A slit of light down either side of the barrel.
  for (const s of [-1, 1])
    put(cell, new THREE.BoxGeometry(0.002, 0.004, 0.12), [s * 0.0192, BORE, 0.232]);
  flush(group);

  // The drum swings out to his left on a rod under the barrel.
  const crane = new THREE.Group();
  crane.position.set(0, 0.04, DRUM[2]);
  const drum = new THREE.Group();
  drum.position.set(0, DRUM[1] - 0.04, 0);
  crane.add(drum);
  group.add(crane);
  const teeth = 21;
  const wheel = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? 0.0405 : 0.0352;
    if (i === 0) wheel.moveTo(r * Math.cos(a), r * Math.sin(a));
    else wheel.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  const gear = () => new THREE.ExtrudeGeometry(wheel, { depth: 0.011, bevelEnabled: false });
  put(bronze, gear(), [0, 0, -0.037]);
  put(bronze, gear(), [0, 0, 0.026]);
  put(steel, tube(0.0335, 0.0335, 0.054, 28), [0, 0, 0], LONG);
  put(bronze, tube(0.009, 0.009, 0.09, 12), [0, 0, 0], LONG);
  for (let i = 0; i < CHAMBERS; i++) {
    const a = (i / CHAMBERS) * Math.PI * 2 + Math.PI / 2;
    const at: Vec3 = [Math.cos(a) * 0.0235, Math.sin(a) * 0.0235, 0];
    put(cell, tube(0.0062, 0.0062, 0.079, 12), at, LONG);
    // Light between the teeth.
    put(
      cell,
      new THREE.BoxGeometry(0.004, 0.002, 0.036),
      [Math.cos(a) * 0.0338, Math.sin(a) * 0.0338, 0],
      [0, 0, a + Math.PI / 2],
    );
  }
  flush(drum);

  // The hammer.
  const hammer = new THREE.Group();
  hammer.position.set(0, 0.075, -0.026);
  put(
    bronze,
    plate(
      [
        [-0.006, -0.01],
        [0.008, -0.01],
        [0.012, 0.03],
        [-0.004, 0.034],
        [-0.026, 0.044],
        [-0.028, 0.037],
        [-0.01, 0.024],
      ],
      0.009,
      0.0015,
    ),
    [0, 0, 0],
  );
  flush(hammer);
  group.add(hammer);

  const tip = new THREE.Object3D();
  tip.position.set(0, BORE, MUZZLE);
  const flash = glowSprite('#ffd9a0', 0.5, 0);
  flash.position.copy(tip.position).setZ(MUZZLE + 0.04);
  group.add(tip, flash);

  const cold = new THREE.Color('#ff8a2a').multiplyScalar(1.1);
  const hot = new THREE.Color('#ffe2b0').multiplyScalar(3);
  return {
    group,
    tip,
    update(kick, shots, open) {
      cell.color.copy(cold).lerp(hot, kick);
      const next = 1 - THREE.MathUtils.clamp((1 - kick) * 3, 0, 1);
      drum.rotation.z = -((shots - next) / CHAMBERS) * Math.PI * 2;
      crane.rotation.z = -open * 1.45;
      // It falls at the shot, and is drawn back again as the drum turns.
      hammer.rotation.x = -0.55 * Math.min(1, (1 - kick) * 2.2);
      flash.material.opacity = Math.max(0, kick - 0.55) * 2.2;
      flash.scale.setScalar(0.25 + kick * 0.45);
    },
  };
}
