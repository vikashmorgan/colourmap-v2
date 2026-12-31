/**
 * Somebody seen from afar (docs/specs/drive-towns.md, "People"): the same person as up close, in the
 * same pose, with only as many corners as they need across the street. Points that lie together are
 * drawn as one, in their middling colour.
 */

import * as THREE from 'three';

/** Where two sides of a hem become one, it faces out from the body: this much of the say. */
const OUT = 0.5;

/** Light keeps its shape in cells this much finer, a little thicker than it is up close, so that a bar
 * of light is still one across the street. */
const LIT = { finer: 8, swell: 0.18 };
/** `aShine` of what gives light of its own. */
export const GLOWS = 2;

/** The middling colour of a print, for cloth whose colour is all in its picture. */
const middling = new WeakMap<THREE.Texture, THREE.Color>();
function printed(map: THREE.Texture | null | undefined): THREE.Color | null {
  if (!(map instanceof THREE.DataTexture)) return null;
  const had = middling.get(map);
  if (had) return had;
  const data = map.image.data as ArrayLike<number>;
  const [mean, one] = [new THREE.Color(0, 0, 0), new THREE.Color()];
  // One texel in 61 is plenty, and never the same column twice running.
  let n = 0;
  for (let i = 0; i < data.length; i += 4 * 61, n++)
    mean.add(one.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, map.colorSpace));
  middling.set(map, mean.multiplyScalar(1 / n));
  return mean;
}

/** What a point goes with when they walk: the left leg, the right one, or neither. */
const LEG = /trousers|shin|foot|boot|knee/;

/**
 * One shape for all of `body`, in its own space, in cells this wide (m). `aLeg` is 1 for its left leg,
 * −1 for its right and 0 elsewhere; `aShine` is how much of a mirror a point is, or GLOWS.
 *
 * With `joints`, it can still move: `aJoint` says which two of them a point goes with, and `aShare`
 * how much of it goes with the first. With `prints`, cloth has the middling colour of its picture; the
 * people baked to a file (components/canyon) were drawn without.
 */
export function statue(
  body: THREE.Object3D,
  cell: number,
  joints?: THREE.Object3D[],
  prints = false,
): THREE.BufferGeometry {
  body.updateMatrixWorld(true);
  const home = body.matrixWorld.clone().invert();
  const cells = new Map<string, number>();
  const sum: number[][] = [];
  const index: number[] = [];
  const seen = new Set<string>();
  const [p, c, m] = [new THREE.Vector3(), new THREE.Color(), new THREE.Matrix4()];
  const [e, f, turn] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix3()];
  const normal: THREE.Vector3[] = [];
  const shares: number[][] = [];
  /** The joint something hangs from. */
  const joint = (o: THREE.Object3D | null): number =>
    o ? (joints?.indexOf(o) ?? 0) + 1 || joint(o.parent) : 1;
  const [bone, share] = [new THREE.Vector4(), new THREE.Vector4()];
  body.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = o.geometry as THREE.BufferGeometry;
    const mat = o.material as THREE.MeshStandardMaterial;
    // The glow in the air round a lamp is for up close.
    if (mat.blending === THREE.AdditiveBlending) return;
    const lit = mat instanceof THREE.MeshBasicMaterial;
    const print = prints ? printed(mat.map) : null;
    // What has to stay sharp says how fine; from afar it is never much finer than the rest.
    const sharp = Math.min(cell, Math.max(o.userData.cell ?? cell, cell * 0.75));
    const size = lit ? cell / LIT.finer : sharp;
    const leg = LEG.test(o.userData.part ?? '');
    const { position, color, normal: face, aOn } = g.attributes;
    // Where the cloth is cut open there is nothing to draw.
    const open = o.userData.open as ((u: number, v: number) => boolean) | undefined;
    m.multiplyMatrices(home, o.matrixWorld);
    turn.getNormalMatrix(m);
    const cloth = joints && o instanceof THREE.SkinnedMesh ? o.skeleton.bones.map(joint) : null;
    const own = joints ? joint(o) : 0;
    const to: number[] = [];
    for (let i = 0; i < position.count; i++) {
      o.getVertexPosition(i, p).applyMatrix4(m);
      if (face) e.fromBufferAttribute(face, i).applyMatrix3(turn).normalize();
      if (face && lit) p.addScaledVector(e, cell * LIT.swell);
      // Paint, metal and cloth stay apart, so a bright chest never shows through a coat; and so do
      // the two legs, which go their own ways.
      const side = leg ? Math.sign(p.x) : 0;
      const key =
        [p.x, p.y, p.z].map((x) => Math.round(x / size)).join() +
        mat.uuid +
        side +
        (cloth ? '' : own);
      let k = cells.get(key);
      if (k === undefined) {
        k = sum.length;
        cells.set(key, k);
        sum.push([0, 0, 0, 0, 0, 0, 0, 0, 0]);
        normal.push(new THREE.Vector3());
        shares.push(joints ? joints.map(() => 0) : []);
      }
      if (cloth) {
        bone.fromBufferAttribute(g.attributes.skinIndex as THREE.BufferAttribute, i);
        share.fromBufferAttribute(g.attributes.skinWeight as THREE.BufferAttribute, i);
        for (let j = 0; j < 4; j++)
          shares[k][cloth[bone.getComponent(j)] - 1] += share.getComponent(j);
      } else if (joints) shares[k][own - 1] += 1;
      if (color && mat.vertexColors) c.fromBufferAttribute(color, i).multiply(mat.color);
      else c.copy(mat.color);
      if (print) c.multiply(print);
      const s = sum[k];
      const all = [p.x, p.y, p.z, c.r, c.g, c.b, side, lit ? GLOWS : (mat.metalness ?? 0), 1];
      for (let j = 0; j < 9; j++) s[j] += all[j];
      if (face) normal[k].add(e);
      to.push(k);
    }
    const n = g.index ? g.index.count : position.count;
    for (let i = 0; i < n; i += 3) {
      const three = [0, 1, 2].map((j) => (g.index ? g.index.getX(i + j) : i + j));
      if (open && three.every((j) => open(aOn.getX(j), aOn.getY(j)))) continue;
      const [x, y, z] = three.map((j) => to[j]);
      if (x === y || y === z || z === x) continue;
      // Two sides of thin cloth fall on the same corners: once is enough.
      const key = [x, y, z].sort((a, b) => a - b).join();
      if (seen.has(key)) continue;
      seen.add(key);
      index.push(x, y, z);
    }
  });
  const at = (k: number, v: THREE.Vector3) => v.fromArray(sum[k]).divideScalar(sum[k][8]);
  normal.forEach((n, k) => {
    n.divideScalar(sum[k][8]).add(at(k, e).setY(0).normalize().multiplyScalar(OUT)).normalize();
  });
  // Each corner of three is put the way round that it faces.
  for (let i = 0; i < index.length; i += 3) {
    const [x, y, z] = index.slice(i, i + 3);
    at(x, p);
    at(y, e).sub(p);
    e.cross(at(z, f).sub(p));
    if (e.dot(f.copy(normal[x]).add(normal[y]).add(normal[z])) < 0) index.splice(i + 1, 2, z, y);
  }
  const out = new THREE.BufferGeometry();
  const part = (from: number, size: number, f = (x: number) => x) =>
    new THREE.Float32BufferAttribute(
      sum.flatMap((s) => s.slice(from, from + size).map((x) => f(x / s[8]))),
      size,
    );
  out.setAttribute('position', part(0, 3));
  out.setAttribute('color', part(3, 3));
  out.setAttribute('aLeg', part(6, 1, Math.round));
  out.setAttribute('aShine', part(7, 1));
  if (joints) {
    const two = shares.map((all) => {
      const by = all.map((x, j) => [x, j]).sort((a, b) => b[0] - a[0]);
      return [by[0][1], by[1][1], by[0][0] / (by[0][0] + by[1][0])];
    });
    out.setAttribute(
      'aJoint',
      new THREE.Uint8BufferAttribute(
        two.flatMap(([a, b]) => [a, b]),
        2,
      ),
    );
    out.setAttribute(
      'aShare',
      new THREE.Float32BufferAttribute(
        two.map((t) => t[2]),
        1,
      ),
    );
  }
  out.setIndex(index);
  out.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      normal.flatMap((n) => n.toArray()),
      3,
    ),
  );
  return out;
}
