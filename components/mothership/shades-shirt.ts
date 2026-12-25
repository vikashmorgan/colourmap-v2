/**
 * The black shirt of Shades (docs/specs/drive-mothership.md, "You"): one turned body with the neck
 * in it, open at the collar, the collar laid out over the shoulders and buttons down the front.
 */

import * as THREE from 'three';
import { skinMaterial } from '@/components/mothership/shades-head';

/** A body is this deep for its width. */
const DEEP = 0.72;
/** Half how wide the shirt stands open at its widest (m), and how far round the neck (radians). */
const WIDE = 0.07;
const OPEN = 0.8;
const AROUND = 72;
const UP = 64;

/** Fills between lines of points, each as long as the others. */
function sheet(lines: THREE.Vector3[][]): THREE.BufferGeometry {
  const n = lines[0].length;
  const index: number[] = [];
  for (let j = 0; j + 1 < lines.length; j++)
    for (let i = 0; i + 1 < n; i++) {
      const a = j * n + i;
      index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  const g = new THREE.BufferGeometry().setFromPoints(lines.flat());
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * `body` is its outline from the hem to the neck: how wide (half) at each height. The V reaches a
 * fifth of the way down.
 */
export function shirt(
  cloth: THREE.MeshStandardMaterial,
  metal: THREE.Material,
  body: [number, number][],
): THREE.Group {
  const g = new THREE.Group();
  const skin = skinMaterial();
  const line = new THREE.SplineCurve(body.map(([r, y]) => new THREE.Vector2(r, y)));
  const outline = line.getPoints(UP);
  const [low, high] = [body[0][1], body[body.length - 1][1]];
  const bottom = high - (high - low) * 0.27;
  const wide = (y: number) => {
    const i = outline.findIndex((p) => p.y >= y);
    if (i < 0) return outline[UP].x;
    if (i === 0) return outline[0].x;
    const [a, b] = [outline[i - 1], outline[i]];
    return a.x + ((b.x - a.x) * (y - a.y)) / Math.max(1e-6, b.y - a.y);
  };
  /** On the cloth, `a` round from the front, `off` over it. */
  const at = (a: number, y: number, off = 0) => {
    const r = wide(y) + off;
    return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r * DEEP);
  };
  /** How far round the opening reaches at this height. */
  const gap = (y: number) => {
    const w = WIDE * Math.max(0, (y - bottom) / (high - bottom)) ** 0.85;
    return Math.min(OPEN, Math.asin(Math.min(1, w / wide(y))));
  };
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, part: string) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.part = part;
    g.add(mesh);
    return mesh;
  };

  // Skin all the way, just inside, and the shirt over it from one edge of the opening to the other.
  const rows = outline.map((p) => p.y);
  const round = (from: (y: number) => number, off: number, ys: number[]) =>
    ys.map((y) =>
      Array.from({ length: AROUND + 1 }, (_, i) => {
        const a = from(y);
        return at(a + ((Math.PI * 2 - 2 * a) * i) / AROUND, y, off);
      }),
    );
  add(
    sheet(
      round(
        () => 0,
        -0.006,
        rows.filter((y) => y > bottom - 0.05),
      ),
    ),
    skin,
    'chest',
  );
  const outer = cloth.clone();
  outer.side = THREE.DoubleSide;
  add(sheet(round(gap, 0, rows)), outer, 'shirt');
  const neck = add(new THREE.CylinderGeometry(0.07, 0.086, 0.2, 28), skin, 'neck');
  neck.position.set(0, high + 0.05, 0.005);
  neck.rotation.x = 0.1;

  // The collar: it stands at the neck and folds over, longest at its two points in front.
  const ends = Array.from({ length: 41 }, (_, i) => (i / 40) * 2 - 1);
  const collar = [0, 0.35, 0.7, 1].map((u) =>
    ends.map((s) => {
      const a = Math.PI + s * (Math.PI - OPEN * 0.78);
      const point = Math.abs(s) ** 7;
      const long = 0.055 + 0.075 * point;
      const top = high + 0.035 - 0.035 * point;
      const y = top - u * long;
      const out = 0.012 + Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * 0.03;
      return at(a - Math.sign(s) * point * u * 0.12, Math.min(y, high), out).setY(y);
    }),
  );
  add(sheet(collar), outer, 'collar');
  // The edges of the opening, turned back a little.
  for (const side of [-1, 1]) {
    const ys = Array.from({ length: 24 }, (_, i) => bottom - 0.004 + ((high - bottom) * i) / 23);
    const fold = [0, 0.5, 1].map((u) =>
      ys.map((y) => {
        const k = Math.min(1, ((y - bottom) / (high - bottom)) * 3 + 0.25);
        return at(
          side * (gap(y) + (u * 0.028 * k) / wide(y)),
          y,
          0.004 + 0.014 * Math.sin(u * Math.PI) * k,
        );
      }),
    );
    add(sheet(fold), outer, 'fold');
  }
  // The band the buttons are on.
  const down = Array.from({ length: 30 }, (_, i) => low + ((bottom - low) * i) / 29);
  add(
    sheet([-1, 0, 1].map((s) => down.map((y) => at((s * 0.018) / wide(y), y, 0.007)))),
    outer,
    'band',
  );
  for (let i = 0; i < 4; i++) {
    const y = bottom - 0.02 - ((bottom - low) * i) / 4.2;
    const button = add(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16), metal, 'button');
    button.position.copy(at(0, y, 0.014));
    button.rotation.x = Math.PI / 2;
  }
  return g;
}
