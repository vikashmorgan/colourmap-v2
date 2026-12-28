/** The piranhas (docs/specs/drive-jack-lake.md): one fish, drawn as often as it is wanted. */

import * as THREE from 'three';
import { body, egg, skinOf } from '@/components/dali/solids';
import { DECK, SHOAL, swimmer, TANK } from '@/lib/art/jack-lake';
import { Kit, place, type Stuff } from './kit';

const SCALE: Stuff = { colour: '#ffffff', metal: 0.2, rough: 0.35, glow: 0.85 };
const FIN: Stuff = { colour: '#d8752a', metal: 0.1, rough: 0.5, glow: 0.8 };
const TOOTH: Stuff = { colour: '#fff4d6', metal: 0, rough: 0.3, glow: 0.35 };
const EYE: Stuff = { colour: '#ffb020', metal: 0, rough: 0.2, glow: 0.9 };
const DARK: Stuff = { colour: '#0a0503', metal: 0, rough: 0.2 };

/** One piranha about a metre long, its nose toward +x. */
export function piranha(fine: boolean): THREE.BufferGeometry {
  const k = new Kit();
  const [red, green, pale] = ['#c23c0c', '#2a6a48', '#8a8a38'].map((c) => new THREE.Color(c));
  const tint = (x: number, y: number) =>
    red
      .clone()
      .lerp(green, Math.min(1, Math.max(0, (y + 0.12) * 4.5)))
      .lerp(pale, x > 0.3 ? 0.35 : 0.1);
  const solid = body([
    [egg([0, 0, 0], [0.5, 0.36, 0.15]), 0],
    [egg([0.36, -0.17, 0], [0.25, 0.13, 0.12]), 0.05],
    [egg([0.33, 0.17, 0], [0.17, 0.05, 0.15]), 0.04],
    [egg([-0.52, 0, 0], [0.12, 0.09, 0.05]), 0.1],
  ]);
  k.add(
    skinOf(solid, [-0.7, -0.45, -0.25], [0.65, 0.45, 0.25], fine ? 0.045 : 0.09, tint),
    SCALE,
    undefined,
    true,
  );
  const fin = (pts: [number, number][]) => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    k.add(new THREE.ShapeGeometry(s), FIN);
  };
  fin([
    [-0.55, 0.02],
    [-0.92, 0.32],
    [-0.8, 0],
    [-0.92, -0.32],
    [-0.55, -0.02],
  ]);
  fin([
    [-0.1, 0.3],
    [-0.28, 0.62],
    [-0.38, 0.55],
    [-0.4, 0.2],
  ]);
  fin([
    [-0.05, -0.3],
    [-0.3, -0.56],
    [-0.42, -0.16],
  ]);
  for (let i = 0; i < 7; i++)
    for (const s of [1, -1]) {
      const at = place(0.6 - i * 0.055, -0.08 - 0.014 * i, s * (0.05 + i * 0.013));
      k.add(new THREE.ConeGeometry(0.03, 0.13, 4).rotateZ(i % 2 ? Math.PI : 0), TOOTH, at);
    }
  for (const s of [1, -1]) {
    k.add(new THREE.SphereGeometry(0.062, 10, 8), EYE, place(0.31, 0.09, s * 0.11));
    k.add(new THREE.SphereGeometry(0.033, 8, 6), DARK, place(0.325, 0.09, s * 0.155));
  }
  return k.done();
}

const IN_TANK = 5;

export class Shoal {
  readonly group = new THREE.Group();
  private lake: THREE.InstancedMesh;
  private tank: THREE.InstancedMesh;
  private o = new THREE.Object3D();

  constructor(skin: THREE.Material, fine: boolean) {
    const geo = piranha(fine);
    this.lake = new THREE.InstancedMesh(geo, skin, SHOAL);
    this.tank = new THREE.InstancedMesh(geo, skin, IN_TANK);
    this.lake.name = 'shoal';
    for (const m of [this.lake, this.tank]) m.frustumCulled = false;
    this.group.add(this.lake, this.tank);
    this.update(0);
  }

  private put(m: THREE.InstancedMesh, i: number, yaw: number, tilt: number, size: number) {
    // Its nose is at +x, and yaw 0 looks along +z.
    this.o.rotation.set(0, yaw - Math.PI / 2, tilt, 'YXZ');
    this.o.scale.setScalar(size);
    this.o.updateMatrix();
    m.setMatrixAt(i, this.o.matrix);
  }

  update(t: number) {
    for (let i = 0; i < SHOAL; i++) {
      const s = swimmer(i, t);
      this.o.position.set(s.x, s.y, s.z);
      const wag = Math.sin(t * 7 + i * 2) * 0.12;
      this.put(this.lake, i, s.yaw + wag, s.tilt, 1.15 + 0.5 * ((i * 0.37) % 1));
    }
    for (let i = 0; i < IN_TANK; i++) {
      const way = i % 2 ? 1 : -1;
      const a = i * 1.7 + t * 0.32 * way;
      const r = TANK.r * (0.62 + 0.06 * (i % 3));
      const y = TANK.low + 0.9 + i * 0.78 + Math.sin(t * 0.5 + i) * 0.15;
      this.o.position.set(TANK.x + Math.sin(a) * r, DECK.y + y, TANK.z + Math.cos(a) * r);
      this.put(this.tank, i, a + (Math.PI / 2) * way + Math.sin(t * 5 + i) * 0.1, 0, 0.72);
    }
    this.lake.instanceMatrix.needsUpdate = true;
    this.tank.instanceMatrix.needsUpdate = true;
  }
}
