/**
 * Small tools for things made of many pieces (the petit vélo and its rider): pieces of one material
 * are welded into one mesh, so a bicycle of a hundred parts is only a few things to draw.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type P = [number, number, number];
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0);

export class Weld {
  private pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(mat: THREE.Material, geo: THREE.BufferGeometry, at: P = [0, 0, 0], turn: P = [0, 0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes))
      if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        v3(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
        v3(1, 1, 1),
      ),
    );
    this.pieces.set(mat, [...(this.pieces.get(mat) ?? []), g]);
    return this;
  }

  /** A straight rod between two points. */
  rod(mat: THREE.Material, a: P, b: P, r: number, r2 = r) {
    const [p, q] = [v3(...a), v3(...b)];
    const geo = new THREE.CylinderGeometry(r2, r, p.distanceTo(q), 9);
    geo.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(UP, q.clone().sub(p).normalize()),
    );
    return this.add(mat, geo, p.lerp(q, 0.5).toArray() as P);
  }

  /** A bent tube through points. */
  tube(mat: THREE.Material, pts: P[], r: number, closed = false, seg = 28) {
    const line = new THREE.CatmullRomCurve3(
      pts.map((p) => v3(...p)),
      closed,
    );
    return this.add(mat, new THREE.TubeGeometry(line, seg, r, 8, closed));
  }

  ball(mat: THREE.Material, at: P, r: number, size: P = [1, 1, 1]) {
    const geo = new THREE.SphereGeometry(r, 18, 12);
    geo.scale(...size);
    return this.add(mat, geo, at);
  }

  group(): THREE.Group {
    const g = new THREE.Group();
    for (const [mat, geos] of this.pieces) {
      g.add(new THREE.Mesh(mergeGeometries(geos), mat));
      for (const geo of geos) geo.dispose();
    }
    return g;
  }
}

export interface Limb {
  upper: THREE.Group;
  lower: THREE.Group;
  end: THREE.Group;
  /** Bends the limb from `a` to reach `b` (as near as it can), its joint toward `pole`. */
  reach(a: THREE.Vector3, b: THREE.Vector3, pole: THREE.Vector3): void;
}

/** An arm or a leg: `upper` and `lower` each run along their own +y, for l1 and l2 metres. */
export function limb(parent: THREE.Object3D, l1: number, l2: number): Limb {
  const [upper, lower, end] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  parent.add(upper, lower, end);
  const point = (g: THREE.Group, from: THREE.Vector3, to: THREE.Vector3, face: THREE.Vector3) => {
    const y = to.clone().sub(from).normalize();
    const x = y.clone().cross(face).normalize();
    g.position.copy(from);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  };
  return {
    upper,
    lower,
    end,
    reach(a, b, pole) {
      const way = b.clone().sub(a);
      const d = THREE.MathUtils.clamp(way.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998);
      way.normalize();
      const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
      const side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
      const joint = a.clone().addScaledVector(way, along).addScaledVector(side, out);
      const tip = a.clone().addScaledVector(way, d);
      point(upper, a, joint, side);
      point(lower, joint, tip, side);
      end.position.copy(tip);
    },
  };
}
