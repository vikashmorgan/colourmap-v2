/** The few shapes the small robots are made of that the kit of the big ones does not have. */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { hang, type Site, slab, turned } from '@/components/robots/kit';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
export const TURN = Math.PI * 2;

type Work = Pick<Site, 'p'>;

/** Turned on a lathe that stands: [radius, height] from the bottom up. */
export const pot = (
  s: Work,
  g: THREE.Object3D,
  line: [number, number][],
  m: THREE.Material,
  round = 48,
) => turned(s, hang(g, V(0, 0, 0), UP), line, m, round);

/** A curve through a few [radius, height] points, for a pot with a belly. */
export function belly(points: [number, number][], steps = 18): [number, number][] {
  const c = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  return c.getPoints(steps).map((v): [number, number] => [Math.max(0, v.x), v.y]);
}

/** A flat card with round corners, its middle at 0. */
export function card(w: number, h: number, r: number): THREE.Shape {
  const [x, y] = [w / 2, h / 2];
  const q = Math.min(r, x, y);
  const s = new THREE.Shape();
  s.moveTo(-x + q, -y);
  s.lineTo(x - q, -y);
  s.absarc(x - q, -y + q, q, -Math.PI / 2, 0, false);
  s.lineTo(x, y - q);
  s.absarc(x - q, y - q, q, 0, Math.PI / 2, false);
  s.lineTo(-x + q, y);
  s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + q);
  s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** A tin with round corners and soft edges: its middle at `at`, `w` wide, `h` high, `d` deep. */
export function tin(
  s: Work,
  g: THREE.Object3D,
  at: THREE.Vector3,
  [w, h, d]: [number, number, number],
  r: number,
  m: THREE.Material,
  edge = 0.008,
) {
  const o = hang(g, at);
  const e = Math.min(edge, d * 0.3);
  const body = slab(s, o, card(w - 2 * e, h - 2 * e, Math.max(0.001, r - e)), d - 2 * e, m, e);
  body.position.z = -d / 2 + e;
  return o;
}

/** A thin sheet shaped by a function of u, v (0 to 1). */
export function skin(
  { p }: Work,
  g: THREE.Object3D,
  at: (u: number, v: number) => THREE.Vector3,
  [nu, nv]: [number, number],
  m: THREE.Material,
) {
  const [a, b] = [p.n(nu), p.n(nv)];
  const geo = new THREE.PlaneGeometry(1, 1, a, b);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const q = at(uv.getX(i), uv.getY(i));
    position.setXYZ(i, q.x, q.y, q.z);
  }
  geo.computeVertexNormals();
  return mesh(geo, m, g);
}

/** A coil from z 0 to `long`. */
export function coil(
  { p }: Work,
  g: THREE.Object3D,
  r: number,
  wire: number,
  long: number,
  turns: number,
  m: THREE.Material,
) {
  const steps = Math.round(turns * (p.fine ? 12 : 6));
  const line = Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * turns * TURN;
    return V(Math.cos(a) * r, Math.sin(a) * r, (i / steps) * long);
  });
  const curve = new THREE.CatmullRomCurve3(line);
  return mesh(new THREE.TubeGeometry(curve, steps, wire, p.fine ? 7 : 4), m, g);
}

/** A slotted screw, looking along +z. */
export function screw(
  s: Work,
  g: THREE.Object3D,
  at: THREE.Vector3,
  r: number,
  way = V(0, 0, 1),
  turn = 0.6,
) {
  const o = hang(g, at, way);
  turned(
    s,
    o,
    [
      [r, -0.002],
      [r, r * 0.35],
      [r * 0.7, r * 0.6],
      [0, r * 0.66],
    ],
    s.p.worn('#8b7f70'),
    16,
  );
  const slot = mesh(
    new THREE.BoxGeometry(r * 1.7, r * 0.26, r * 0.2),
    s.p.metal('#17110d', 0.3, 0.7),
    o,
  );
  slot.position.z = r * 0.62;
  slot.rotation.z = turn;
  return o;
}
