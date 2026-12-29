/**
 * A hand that plays (docs/specs/drive-band.md): a palm, four fingers and a thumb, every joint its own,
 * so a finger can come down on a key.
 *
 * The wrist is at 0, 0, 0; the fingers run along +y and curl toward +z, the way the palm faces. The
 * index finger is at +x on a right hand and at -x on a left one.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import { bar, type Shop, turned } from '@/components/robots/kit';

/** How far each of a finger's three joints is bent, in radians. */
export type Curl = [number, number, number];
export interface HandShape {
  /** Index to little finger. */
  fingers: Curl[];
  /** The thumb: how far round it swings toward the palm, and its two joints. */
  thumb: Curl;
}

const LONG = [0.96, 1.06, 1, 0.8];
const PARTS = [0.047, 0.034, 0.026];
export const KNUCKLE = 0.092;

export class Hand {
  readonly group = new THREE.Group();
  private fingers: THREE.Group[][] = [];
  private thumb: THREE.Group[] = [];

  constructor(
    p: Shop,
    /** 1 the left hand, -1 the right. */
    readonly side: 1 | -1,
    look: { plate: string; joint: string; tip?: string; painted?: boolean },
    size = 1.18,
  ) {
    const g = new THREE.Group();
    g.scale.setScalar(size);
    this.group.add(g);
    const plate = p.worn(look.plate, look.painted);
    const joint = p.worn(look.joint, false, 0.28);
    const tip = p.worn(look.tip ?? look.plate, false, 0.4);
    const dark = p.worn('#1b1512', false, 0.45);
    const s = { p };
    mesh(new THREE.SphereGeometry(0.027, p.n(24), p.n(16)), joint, g);
    const palm = mesh(new RoundedBoxGeometry(0.082, 0.074, 0.028, 4, 0.012), plate, g);
    palm.position.set(0, 0.052, -0.004);
    const back = mesh(new RoundedBoxGeometry(0.066, 0.05, 0.014, 3, 0.006), dark, g);
    back.position.set(0, 0.05, 0.012);
    // Rods over the back of the hand, one to a finger.
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.0215;
      const rod = mesh(new THREE.CapsuleGeometry(0.0032, 0.05, 4, 8), joint, g);
      rod.position.set(x, 0.054, -0.0205);
    }
    const link = (to: THREE.Object3D, long: number, r: number, last: boolean) => {
      const o = new THREE.Group();
      to.add(o);
      const pin = mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, r * 2.1, p.n(18)), joint, o);
      pin.rotation.z = Math.PI / 2;
      const tube = new THREE.Group();
      tube.rotation.x = -Math.PI / 2;
      o.add(tube);
      if (last)
        turned(
          s,
          tube,
          [
            [r * 0.86, r * 0.5],
            [r, r * 0.9],
            [r * 0.96, long * 0.7],
            [r * 0.72, long * 0.95],
            [r * 0.3, long * 1.04],
            [0, long * 1.05],
          ],
          tip,
          24,
        );
      else bar(s, tube, r, r * 0.7, long - r * 0.75, plate, 24);
      return o;
    };
    for (let i = 0; i < 4; i++) {
      // From the index on: that is the thumb's side.
      const x = -side * (1.5 - i) * 0.0218;
      const root = new THREE.Group();
      root.position.set(x, KNUCKLE - Math.abs(i - 1.2) * 0.003, -0.003);
      root.rotation.z = -x * 1.1;
      g.add(root);
      const chain: THREE.Group[] = [];
      let on: THREE.Object3D = root;
      PARTS.forEach((l, j) => {
        const o = link(on, l * LONG[i], 0.0098 - j * 0.0008, j === 2);
        if (j) o.position.y = PARTS[j - 1] * LONG[i];
        chain.push(o);
        on = o;
      });
      this.fingers.push(chain);
    }
    const root = new THREE.Group();
    root.position.set(-side * 0.036, 0.028, 0.002);
    root.rotation.set(0, 0, side * 0.95);
    g.add(root);
    let on: THREE.Object3D = root;
    [0.044, 0.036, 0.028].forEach((l, j) => {
      const o = link(on, l, 0.0115 - j * 0.0008, j === 2);
      if (j) o.position.y = [0.044, 0.036][j - 1];
      this.thumb.push(o);
      on = o;
    });
    this.group.traverse((o) => {
      o.castShadow = o.receiveShadow = true;
    });
  }

  shape({ fingers, thumb }: HandShape) {
    this.fingers.forEach((f, i) => {
      f.forEach((o, j) => {
        o.rotation.x = fingers[i][j];
      });
    });
    this.thumb[0].rotation.set(thumb[0], this.side * 0.5, 0);
    this.thumb[1].rotation.x = thumb[1];
    this.thumb[2].rotation.x = thumb[2];
  }
  /** What a finger's last part carries: a bottleneck. */
  finger(i: number, part: number): THREE.Group {
    return this.fingers[i][part];
  }
  /** Where the tip of a finger is, in the space the hand hangs in. */
  tip(i: number): THREE.Vector3 {
    this.group.updateMatrixWorld(true);
    const at = this.fingers[i][2].localToWorld(V(0, PARTS[2] * LONG[i], 0));
    return this.group.parent ? this.group.parent.worldToLocal(at) : at;
  }
}
