/**
 * How the robot lizard's pieces are made (docs/specs/drive-lizard.md): turned, bent and lofted metal,
 * joined so one skin covers it.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { V3 } from '@/lib/art/lizard';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
/** Clean gold for rims and rings, and near-black for joints. */
export const RIM = '#e0a95c';
export const DARK = '#2a1b13';

export interface Piece {
  geo: THREE.BufferGeometry;
  colour: string;
  /** Keeps the piece's uv as plates; otherwise it is all one plate. */
  plates?: boolean;
}

/** Joins pieces into one geometry the lizard's metal can be laid on. */
export function forge(pieces: Piece[], seed = 0): THREE.BufferGeometry {
  const ready = pieces.map(({ geo, colour, plates }) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count;
    const c = new THREE.Color(colour);
    const tint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(tint, i * 3);
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    out.setAttribute(
      'aPlate',
      plates ? g.attributes.uv : new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.5), 2),
    );
    return out;
  });
  const all = mergeGeometries(ready);
  const n = all.attributes.position.count;
  all.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(n).fill(seed), 1));
  return all;
}

export const moved = (
  geo: THREE.BufferGeometry,
  at: V3,
  turn: V3 = [0, 0, 0],
  size: V3 = [1, 1, 1],
) =>
  geo.applyMatrix4(
    new THREE.Matrix4().compose(
      V(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      V(...size),
    ),
  );

export const lathe = (profile: [number, number][], seg = 28) =>
  new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );

/** A tapering, curved horn or claw through some points. */
export function horn(pts: V3[], r0: number, r1: number, flat = 1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
  const seg = 14;
  const round = 10;
  const geo = new THREE.TubeGeometry(curve, seg, 1, round, false);
  const p = geo.attributes.position;
  for (let i = 0; i <= seg; i++) {
    const at = curve.getPointAt(i / seg);
    const r = r0 + (r1 - r0) * (i / seg) ** 0.85;
    for (let j = 0; j <= round; j++) {
      const k = i * (round + 1) + j;
      p.setXYZ(
        k,
        at.x + (p.getX(k) - at.x) * r * flat,
        at.y + (p.getY(k) - at.y) * r,
        at.z + (p.getZ(k) - at.z) * r,
      );
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** A body drawn through round-cornered slices: z, half width, top, bottom. */
export function loft(
  slices: [number, number, number, number][],
  square: number,
): THREE.BufferGeometry {
  const curveOf = (k: number) =>
    new THREE.CatmullRomCurve3(slices.map((s, i) => V(i, s[k], 0))).getPoints(48).map((p) => p.y);
  const [zs, ws, tops, lows] = [0, 1, 2, 3].map(curveOf);
  const round = 40;
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const pow = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square);
  zs.forEach((z, i) => {
    const mid = (tops[i] + lows[i]) / 2;
    const half = (tops[i] - lows[i]) / 2;
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * TAU;
      pos.push(Math.max(0, ws[i]) * pow(Math.sin(a)), mid + half * pow(Math.cos(a)), z);
      uv.push((j / round) * 6, (i / (zs.length - 1)) * 4);
    }
  });
  for (let i = 0; i < zs.length - 1; i++)
    for (let j = 0; j < round; j++) {
      const a = i * (round + 1) + j;
      const b = a + round + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  // Its outside is out whether the slices run forward or back.
  if (zs[zs.length - 1] > zs[0]) geo.index?.array.reverse();
  geo.computeVertexNormals();
  // The last and first corners of each slice are one place: they share a normal, so no seam shows.
  const n = geo.attributes.normal;
  for (let i = 0; i < zs.length; i++) {
    const a = i * (round + 1);
    const both = V(n.getX(a), n.getY(a), n.getZ(a))
      .add(V(n.getX(a + round), n.getY(a + round), n.getZ(a + round)))
      .normalize();
    n.setXYZ(a, both.x, both.y, both.z);
    n.setXYZ(a + round, both.x, both.y, both.z);
  }
  return geo;
}
