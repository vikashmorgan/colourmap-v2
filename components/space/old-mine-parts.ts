/** What the old mine and its carts are put together from: logs, boards, bars, plates and lumps of ore. */

import * as THREE from 'three';
import { chanceAt, soft } from '@/lib/art/deep-mine';

export const TAU = Math.PI * 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** What a skin is told about a corner (old-mine-skin.ts). */
export type K = [number, number, number, number];

/** Gathers pieces of one stuff into one mesh. */
export class Pile {
  private at: number[] = [];
  private uv: number[] = [];
  private k: number[] = [];
  private nor: number[] = [];
  private idx: number[] = [];
  private seed = 0;
  /** A number of its own for the next piece, 0 to 1. */
  next(): number {
    this.seed++;
    return chanceAt(this.seed, 5.5);
  }
  /** Any shape already made, moved by `m`. */
  add(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, k: K) {
    if (m) g.applyMatrix4(m);
    const from = this.at.length / 3;
    const { position, normal, uv, aK } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      this.at.push(position.getX(i), position.getY(i), position.getZ(i));
      this.nor.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      this.uv.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0);
      if (aK) this.k.push(aK.getX(i), aK.getY(i), aK.getZ(i), aK.getW(i));
      else this.k.push(...k);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(from + g.index.getX(i));
    else for (let i = 0; i < position.count; i++) this.idx.push(from + i);
    g.dispose();
  }
  /** A sheet through points, `nu` by `nv` steps, smooth all over. */
  sheet(
    nu: number,
    nv: number,
    point: (i: number, j: number) => THREE.Vector3,
    k: (i: number, j: number) => K,
    keep: (i: number, j: number) => boolean = () => true,
  ) {
    const g = new THREE.BufferGeometry();
    const at: number[] = [];
    const ks: number[] = [];
    const uv: number[] = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const p = point(i, j);
        at.push(p.x, p.y, p.z);
        ks.push(...k(i, j));
        uv.push(i / nu, j / nv);
      }
    const idx: number[] = [];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        if (!keep(i, j)) continue;
        const a = j * (nu + 1) + i;
        idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(ks, 4));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.add(g, null, [0, 0, 0, 0]);
  }
  /** A log from `a` to `b`, thicker at its foot, never quite round or straight. Its ends are sawn. */
  log(a: THREE.Vector3, b: THREE.Vector3, r: number, shut = 0, sides = 12) {
    const l = a.distanceTo(b);
    const id = this.next();
    const rows = Math.max(3, Math.round(l / 0.28));
    const g = new THREE.CylinderGeometry(r * 0.92, r, l, sides, rows, false);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    const bow = (id - 0.5) * 0.05 * l;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const t = Math.atan2(z, x);
      const n = soft(Math.cos(t) * 1.4 + id * 50, y * 1.3, Math.sin(t) * 1.4) - 0.5;
      const f = 1 + 0.26 * n;
      const c = bow * Math.cos((y / l) * Math.PI);
      p.setXYZ(i, x * f + c, y, z * f);
      if (Math.abs(g.attributes.normal.getY(i)) > 0.9) uv.setXY(i, x * 3, z * 3);
      else uv.setY(i, uv.getY(i) * l);
    }
    g.computeVertexNormals();
    const m = new THREE.Matrix4().compose(
      a.clone().add(b).multiplyScalar(0.5),
      new THREE.Quaternion()
        .setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), id * TAU)),
      V(1, 1, 1),
    );
    this.add(g, m, [id, shut, 0, 0]);
  }
  /** A squared piece from `a` to `b`: `w` wide, `h` high (toward `up`), its edges taken off. */
  bar(
    a: THREE.Vector3,
    b: THREE.Vector3,
    w: number,
    h: number,
    { up = V(0, 1, 0), k = null as K | null, warp = 0 } = {},
  ) {
    const l = a.distanceTo(b);
    const id = this.next();
    const c = Math.min(w, h) * 0.13;
    const out: [number, number][] = [
      [-w / 2 + c, -h / 2],
      [w / 2 - c, -h / 2],
      [w / 2, -h / 2 + c],
      [w / 2, h / 2 - c],
      [w / 2 - c, h / 2],
      [-w / 2 + c, h / 2],
      [-w / 2, h / 2 - c],
      [-w / 2, -h / 2 + c],
    ];
    const at: number[] = [];
    const uv: number[] = [];
    const n = warp ? 5 : 1;
    const spot = ([x, y]: [number, number], t: number): V3 => [
      x + warp * (soft(id * 90, t * 2.2) - 0.5),
      y + warp * (soft(id * 50, t * 1.7, 4) - 0.5),
      (t - 0.5) * l,
    ];
    type V3 = [number, number, number];
    const quad = (p: V3[], q: [number, number][]) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        at.push(...p[i]);
        uv.push(...q[i]);
      }
    };
    let run = 0;
    for (let i = 0; i < 8; i++) {
      const [e, f] = [out[i], out[(i + 1) % 8]];
      const wide = Math.hypot(f[0] - e[0], f[1] - e[1]);
      for (let j = 0; j < n; j++) {
        const [t, u] = [j / n, (j + 1) / n];
        quad(
          [spot(e, t), spot(f, t), spot(f, u), spot(e, u)],
          [
            [run * 1.5, t * l],
            [(run + wide) * 1.5, t * l],
            [(run + wide) * 1.5, u * l],
            [run * 1.5, u * l],
          ],
        );
      }
      run += wide;
    }
    for (const t of [0, 1]) {
      const ring = out.map((o) => spot(o, t));
      for (let i = 1; i < 7; i++) {
        const tri = t ? [ring[0], ring[i], ring[i + 1]] : [ring[0], ring[i + 1], ring[i]];
        for (const p of tri) {
          at.push(...p);
          uv.push(p[0] * 3, p[1] * 3);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const z = b.clone().sub(a).normalize();
    const x = up.clone().cross(z).normalize();
    const m = new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z);
    m.setPosition(a.clone().add(b).multiplyScalar(0.5));
    this.add(g, m, k ?? [id, 0, 0, 0]);
  }
  /** A round bar or pipe along some points. */
  pipe(pts: THREE.Vector3[], r: number, k: K, sides = 8, every = 0.5) {
    const line = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const l = line.getLength();
    this.add(
      new THREE.TubeGeometry(line, Math.max(2, Math.round(l / every)), r, sides, false),
      null,
      k,
    );
  }
  /** Something turned, its axle along `way`: a wheel, a collar, a drum. Outline: [radius, along]. */
  turned(line: [number, number][], at: THREE.Vector3, way: THREE.Vector3, k: K, sides = 24) {
    const g = new THREE.LatheGeometry(
      line.map(([r, y]) => new THREE.Vector2(r, y)),
      sides,
    ).toNonIndexed();
    g.computeVertexNormals();
    this.add(g, this.facing(at, way), k);
  }
  facing(at: THREE.Vector3, way: THREE.Vector3) {
    return new THREE.Matrix4().compose(
      at,
      new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize()),
      V(1, 1, 1),
    );
  }
  /** A broken lump of rock, `r` across. */
  lump(at: THREE.Vector3, r: number, k: K, fine = 1) {
    const id = this.next();
    const g = new THREE.IcosahedronGeometry(r, fine);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V(p.getX(i), p.getY(i), p.getZ(i));
      const n = v.clone().normalize();
      const cut = soft(n.x * 1.3 + id * 90, n.y * 1.3 + 5, n.z * 1.3);
      v.multiplyScalar(0.62 + 0.7 * cut);
      p.setXYZ(i, v.x, v.y * (0.65 + 0.3 * id), v.z);
    }
    g.computeVertexNormals();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(id * 9, id * 23, id * 41));
    this.add(g, new THREE.Matrix4().compose(at, q, V(1, 1, 1)), k);
  }
  mesh(mat: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 4));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}
