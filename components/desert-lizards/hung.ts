/**
 * What a desert lizard wears, hanging on him (docs/specs/drive-story.md, "Their cloth"): takes the nets of
 * his garments through his bones, lets them fall, blow and be pushed by his legs and arms
 * (lib/art/hanging-cloth.ts), and hands them to the cloth's shader as a small picture.
 */

import * as THREE from 'three';
import { HangingCloth, type Limb, type Net } from '@/lib/art/hanging-cloth';
import type { BoneName, LizardBones, Pull } from './body';

/** The evening wind of the desert (m/s), the same for everybody. */
const WIND = new THREE.Vector3(-1.5, 0, 1.1);
/** A jump longer than this (m) or a longer wait (s) is a cut: the cloth is laid on him anew. */
const [LEAP, PAUSE] = [1.2, 0.4];
/** From which bone to which, and how far it keeps the cloth off (m). */
const LIMBS: [BoneName, BoneName, number][] = [
  ['kneeL', 'footL', 0.11],
  ['kneeR', 'footR', 0.11],
  ['elbowL', 'wristL', 0.09],
  ['elbowR', 'wristR', 0.09],
];

export class Hung {
  /** Two dots a point, a row of the net a line. */
  readonly net: { value: THREE.DataTexture };
  private cloth: HangingCloth;
  private cut: Float32Array;
  /** The bones that hold it, how each stood when it was cut, and where each has taken it since. */
  private names: BoneName[] = [];
  private bind: THREE.Matrix4[] = [];
  private by: Float32Array;
  /** Which point, which bone, how much: where the first two begin in `cut` and `by`. */
  private weights: number[] = [];
  private stiff: Float32Array;
  private now = new THREE.Matrix4();
  private wide: number;
  private nets: Net[];
  private rows: number[] = [];
  private raw: Float32Array;
  private was = new THREE.Matrix4();

  /** Once he is dressed, still in the pose his clothes were cut on. */
  constructor(
    private bones: LizardBones,
    cloth: { geo: THREE.BufferGeometry; pull: Pull }[],
    fine: boolean,
  ) {
    const p = new THREE.Vector3();
    this.nets = [];
    const pulls: [BoneName, number][][] = [];
    let row = 0;
    for (const { geo, pull } of cloth) {
      const net = geo.userData.net as Net | undefined;
      if (!net) continue;
      this.nets.push(net);
      this.rows.push(row);
      const on = geo.attributes.aNet;
      for (let i = 0; i < on.count; i++) on.setZ(i, row);
      row += net.rows;
      for (let i = 0; i < net.at.length; i += 3) pulls.push(pull(p.fromArray(net.at, i)));
    }
    this.cloth = new HangingCloth(this.nets, fine ? 5 : 3);
    this.cut = this.cloth.at.slice();
    bones.root.updateMatrixWorld(true);
    const inv = bones.root.matrixWorld.clone().invert();
    pulls.forEach((all, i) => {
      const sum = all.reduce((n, [, w]) => n + w, 0);
      for (const [name, w] of all) {
        if (!w) continue;
        if (!this.names.includes(name)) {
          this.names.push(name);
          this.bind.push(inv.clone().multiply(bones.at[name].matrixWorld).invert());
        }
        this.weights.push(i * 3, this.names.indexOf(name) * 16, w / sum);
      }
    });
    this.by = new Float32Array(this.names.length * 16);
    this.stiff = new Float32Array(this.cut.length);
    this.wide = Math.max(...this.nets.map((n) => n.cols)) * 2;
    this.raw = new Float32Array(this.cloth.count * 8);
    const net = new THREE.DataTexture(
      new Float32Array(this.wide * row * 4),
      this.wide,
      row,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    this.net = { value: net };
    this.show();
  }

  /** Where his bones alone would put it. */
  private rest(inv: THREE.Matrix4): Float32Array {
    const { cut, weights } = this;
    const by = this.by;
    const stiff = this.stiff;
    this.names.forEach((name, i) => {
      const m = this.now.multiplyMatrices(inv, this.bones.at[name].matrixWorld);
      by.set(m.multiply(this.bind[i]).elements, i * 16);
    });
    stiff.fill(0);
    for (let q = 0; q < weights.length; q += 3) {
      const k = weights[q];
      const m = weights[q + 1];
      const w = weights[q + 2];
      const x = cut[k];
      const y = cut[k + 1];
      const z = cut[k + 2];
      stiff[k] += w * (by[m] * x + by[m + 4] * y + by[m + 8] * z + by[m + 12]);
      stiff[k + 1] += w * (by[m + 1] * x + by[m + 5] * y + by[m + 9] * z + by[m + 13]);
      stiff[k + 2] += w * (by[m + 2] * x + by[m + 6] * y + by[m + 10] * z + by[m + 14]);
    }
    return stiff;
  }

  private limbs(inv: THREE.Matrix4): Limb[] {
    const at = (o: THREE.Object3D) =>
      new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
    const b = this.bones.at;
    const out = LIMBS.map(([from, to, r]): Limb => {
      const [p, q] = [at(b[from]), at(b[to])];
      return [p.x, p.y, p.z, q.x, q.y, q.z, r];
    });
    for (const [side, n] of [
      [1, 'L'],
      [-1, 'R'],
    ] as const) {
      const hip = b.hips.localToWorld(new THREE.Vector3(side * 0.11, -0.04, 0)).applyMatrix4(inv);
      const knee = at(b[`knee${n}`]);
      out.push([hip.x, hip.y, hip.z, knee.x, knee.y, knee.z, 0.12]);
    }
    const spine = [0.02, 0.42].map((y) =>
      b.chest.localToWorld(new THREE.Vector3(0, y, 0)).applyMatrix4(inv),
    );
    out.push([...spine[0].toArray(), ...spine[1].toArray(), 0.17]);
    const tail = this.bones.links
      .filter((_, i) => i % 2 === 0)
      .slice(0, 4)
      .map(at);
    for (let i = 1; i < tail.length; i++)
      out.push([...tail[i - 1].toArray(), ...tail[i].toArray(), 0.1 - i * 0.012]);
    return out;
  }

  /** Lets it fall into place before anybody sees it. */
  settle() {
    this.lay();
    for (let i = 0; i < 40; i++) this.step(1 / 30);
  }

  private lay() {
    const { root } = this.bones;
    root.updateWorldMatrix(true, true);
    this.was.copy(root.matrixWorld);
    this.cloth.reset(this.rest(root.matrixWorld.clone().invert()));
  }

  /** One frame, after he has moved and taken his pose. */
  step(dt: number) {
    const { root } = this.bones;
    root.updateWorldMatrix(true, true);
    const inv = root.matrixWorld.clone().invert();
    const far = new THREE.Vector3()
      .setFromMatrixPosition(root.matrixWorld)
      .distanceTo(new THREE.Vector3().setFromMatrixPosition(this.was));
    if (far > LEAP || dt > PAUSE) this.lay();
    else if (dt > 0) {
      const size = root.matrixWorld.getMaxScaleOnAxis();
      const wind = WIND.clone()
        .transformDirection(inv)
        .multiplyScalar(WIND.length() / size);
      this.cloth.step(dt, this.rest(inv), inv.clone().multiply(this.was).elements, {
        wind: [wind.x, wind.y, wind.z],
        gravity: 9.8 / size,
        limbs: this.limbs(inv),
      });
      this.was.copy(root.matrixWorld);
    }
    this.show();
  }

  private show() {
    const { wide } = this;
    const raw = this.raw;
    this.cloth.write(raw);
    const data = this.net.value.image.data as Float32Array;
    let from = 0;
    this.nets.forEach(({ cols, rows }, k) => {
      for (let j = 0; j < rows; j++, from += cols * 8)
        data.set(raw.subarray(from, from + cols * 8), (this.rows[k] + j) * wide * 4);
    });
    this.net.value.needsUpdate = true;
  }

  dispose() {
    this.net.value.dispose();
  }
}
