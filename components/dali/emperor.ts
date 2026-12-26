/**
 * The emperor of the universe (docs/specs/drive-dali.md): Dalí seated in a great winter fur, one big
 * stone on each hand, his anteater lying along his arms. His hips are at y 1 and he faces +z.
 */

import * as THREE from 'three';
import { buildAnteater } from './anteater';
import { buildDali, type DaliPose } from './dali';
import { furMaterial, furOn } from './fur';
import {
  body,
  carve,
  egg,
  letGo,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  uneven,
  V,
} from './solids';

export interface EmperorView {
  group: THREE.Group;
  update(t: number, look?: P3, blink?: number): void;
  /** Draws only this share of all the fur, 0 to 1. */
  thin(share: number): void;
  dispose(): void;
}

const SEAT: NonNullable<DaliPose['sit']> = {
  hip: [0, 1.0, 0.02],
  feet: [
    [-0.2, 0.455, 0.6],
    [0.19, 0.455, 0.66],
  ],
  hands: [
    [
      [-0.27, 1.36, 0.43],
      [0.35, 0.95, 0.1],
    ],
    [
      [0.2, 1.36, 0.46],
      [0.3, -1.0, -0.1],
    ],
  ],
};

/** The coat: a body, two sleeves held forward, skirts over the knees, and a thick collar. */
const coat: Solid = (() => {
  const parts: [Solid, number][] = [
    [egg([0, 1.3, -0.05], [0.33, 0.4, 0.25]), 0],
    [egg([0, 1.02, -0.02], [0.42, 0.24, 0.32]), 0.12],
    [rod([-0.25, 1.6, -0.03], [0.25, 1.6, -0.03], 0.135), 0.12],
  ];
  for (const s of [-1, 1])
    parts.push(
      [rod([s * 0.29, 1.56, -0.02], [s * 0.46, 1.27, 0.06], 0.135, 0.14), 0.06],
      [rod([s * 0.46, 1.27, 0.06], [s * 0.385, 1.385, 0.345], 0.135, 0.082), 0.06],
      [rod([s * 0.3, 1.02, 0.02], [s * 0.47, 0.97, 0.4], 0.17, 0.13), 0.12],
      [rod([s * 0.47, 0.95, 0.38], [s * 0.6, 0.7, 0.44], 0.13, 0.075), 0.12],
      [rod([s * 0.42, 0.95, 0], [s * 0.62, 0.74, 0.08], 0.16, 0.1), 0.14],
    );
  // The collar is higher behind his head than under his chin.
  parts.push([
    (x, y, z) => {
      const a = Math.abs(Math.atan2(x, z));
      const high = 1.72 + 0.08 * smooth(0.6, 2.6, a) - 0.16 * smooth(0.9, 0.1, a);
      const round = 0.185 + 0.02 * Math.cos(a * 2);
      return Math.hypot(Math.hypot(x, (z + 0.03) * 1.05) - round, y - high) - 0.09;
    },
    0.05,
  ]);
  const whole = body(parts);
  // It stands open down the front, off his lap, and round his neck.
  const front: Solid = (x, y, z) =>
    Math.max(Math.abs(x) - 0.1 - 0.05 * smooth(1.2, 1.6, y), 0.02 - z, 0.95 - y);
  const lap: Solid = (x, y, z) =>
    Math.max(Math.abs(x) - 0.25 - 0.12 * smooth(1, 0.5, y), 0.12 - z, y - 1.15);
  const neck = rod([0, 1.6, 0.03], [0, 2.1, 0.03], 0.1, 0.13);
  return (x, y, z) =>
    carve(
      carve(carve(whole(x, y, z), -front(x, y, z), 0.06), -lap(x, y, z), 0.06),
      -neck(x, y, z),
      0.05,
    );
})();

/** Dark rosettes strewn evenly over the coat: each a place and a size. */
function rosettes(skin: THREE.BufferGeometry): THREE.Vector4[] {
  const at = skin.attributes.position;
  const out: THREE.Vector4[] = [];
  const p = V(0, 0, 0);
  for (let i = 0; i < 9000 && out.length < 260; i++) {
    p.fromBufferAttribute(at, Math.floor(uneven(i, 1) * at.count));
    if (out.every((q) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) > 0.088))
      out.push(new THREE.Vector4(p.x, p.y, p.z, 0.021 + 0.013 * uneven(i, 2)));
  }
  return out;
}

function furCoat(env: THREE.Texture | null, fine: boolean): THREE.Mesh[] {
  const skin = skinOf(
    coat,
    [-0.85, 0.25, -0.42],
    [0.85, 1.95, 0.8],
    fine ? 0.02 : 0.032,
    () => new THREE.Color(fine ? '#8a6a4c' : '#c4a27c'),
  );
  const spots = rosettes(skin);
  const [ivory, smoke, spot, tan] = ['#f7e6c8', '#8f6a48', '#23130c', '#c98d4e'].map(
    (c) => new THREE.Color(c),
  );
  // Asked for once per bend of the same hair: the last answer is kept.
  const last = { p: null as THREE.Vector3 | null, k: 9 };
  const near = (p: THREE.Vector3) => {
    if (last.p === p) return last.k;
    let k = 9;
    for (const s of spots) k = Math.min(k, Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) / s.w);
    Object.assign(last, { p, k });
    return k;
  };
  const collar = (p: THREE.Vector3) => p.y > 1.62 && Math.hypot(p.x, p.z + 0.03) < 0.31;
  const hair = furOn(
    skin,
    {
      count: 60000,
      long: (p, r) => (collar(p) ? 0.13 : 0.075 + 0.03 * smooth(1.3, 0.6, p.y)) * (0.55 + 0.7 * r),
      tint: (p, u) => {
        const c = smoke.clone().lerp(ivory, smooth(0.05, 0.7, u));
        const k = collar(p) ? 9 : near(p);
        return k < 1.55 ? c.lerp(k < 0.62 ? tan : spot, 0.92 * (1 - 0.25 * u)) : c;
      },
      lay: (_p, n) => V(n.x * 0.5, -1, n.z * 0.3),
      wide: 0.0039,
      lift: 0.75,
      seed: 3,
    },
    fine,
  );
  return [
    new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })),
    new THREE.Mesh(hair, furMaterial(env)),
  ];
}

/** One great stone on each hand, on two gold bands. */
function rings(env: THREE.Texture | null): THREE.Group {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: '#e9ae45',
    metalness: 1,
    roughness: 0.18,
    envMap: env,
  });
  const gem = new THREE.MeshPhysicalMaterial({
    color: '#0a8f8a',
    roughness: 0.05,
    clearcoat: 1,
    envMap: env,
    emissive: '#04605e',
    emissiveIntensity: 0.7,
  });
  SEAT.hands.forEach(([at, turn], i) => {
    const hand = new THREE.Group();
    hand.position.set(...at);
    hand.rotation.set(...turn);
    hand.scale.set(i === 0 ? 1.25 : -1.25, 1.25, 1.25);
    for (const x of [0.013, -0.035]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0035, 6, 20), gold);
      band.position.set(x, 0.003, 0.05);
      const stone = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 14, 10), gem);
      stone.position.set(x, 0.018, 0.05);
      stone.scale.set(1, 0.7, 1.25);
      hand.add(band, stone);
    }
    group.add(hand);
  });
  return group;
}

export function buildEmperor(env: THREE.Texture | null, fine = true): EmperorView {
  const group = new THREE.Group();
  const dali = buildDali(env, fine);
  const pet = buildAnteater(env, { fine, bottles: false });
  const [skin, hair] = furCoat(env, fine);
  // The pet lies along his arms, its nose over one and its tail over the other.
  const lap = new THREE.Group();
  lap.add(pet.group);
  pet.group.position.y = -0.55;
  lap.scale.setScalar(0.74);
  lap.position.set(0.03, 1.235, 0.4);
  lap.rotation.y = Math.PI / 2 - 0.16;
  group.add(dali.group, skin, hair, rings(env), lap);
  return {
    group,
    update(t, look = [0, 0, 0], blink = 0) {
      dali.update(t, { phase: 0, walk: 0, sit: SEAT, look, blink });
      pet.lie(t);
    },
    thin(share) {
      const count = hair.geometry.index?.count ?? 0;
      hair.geometry.setDrawRange(0, 3 * Math.round((share * count) / 3));
      pet.thin(share);
    },
    dispose() {
      dali.dispose();
      pet.dispose();
      letGo(group);
    },
  };
}
