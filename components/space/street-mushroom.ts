/**
 * A mushroom as it grows (docs/specs/drive-street-food.md). Asked 2026-12-31: "Make mushrooms look like
 * real natural things, not iron base stem. In alien places." A bent, fibrous stem that swells at its
 * foot and wears a torn skirt, a cap that is never quite round, and gills under it. No metal anywhere.
 *
 * Plain geometry with its colours in its points, so that it goes into the baked kit of the street and
 * stands in its light. (The aliens' tent at the race has mushrooms with a skin of their own.)
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type P3 = readonly [number, number, number];
export interface MushroomLook {
  /** Where it comes out of the ground, and where the middle of its cap is. */
  foot: P3;
  top: P3;
  /** How far the rim is from the middle, and how high the cap swells over it (of that). */
  wide: number;
  dome?: number;
  /** How thick the stem is in the middle (m). */
  thick: number;
  /** The cap at its crown and at its rim; pale warts on it, or none. */
  crown: string;
  rim: string;
  warts?: boolean;
  /** One number for each, so that no two are alike. */
  seed: number;
  /** Fewer corners, for a small one. */
  small?: boolean;
}
export interface Mushroom {
  /** Stem, skirt and cap. */
  flesh: THREE.BufferGeometry;
  /** What light falls out of, if it is a lamp. */
  gills: THREE.BufferGeometry;
}

const TAU = Math.PI * 2;
const STEM = ['#6a4c30', '#b8a078', '#cdb88e'].map((c) => new THREE.Color(c));
const GILL = ['#b98a5a', '#f0dcb0'].map((c) => new THREE.Color(c));
const WART = new THREE.Color('#efe0be');

/** A sheet of points, `round` of them about and `rows` along, closed about itself. */
function sheet(
  rows: number,
  round: number,
  at: (row: number, a: number, j: number) => { p: THREE.Vector3; c: THREE.Color },
): THREE.BufferGeometry {
  const [pos, col, index]: number[][] = [[], [], []];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < round; j++) {
      const { p, c } = at(i / rows, (j / round) * TAU, j);
      pos.push(p.x, p.y, p.z);
      col.push(c.r, c.g, c.b);
      if (i === rows) continue;
      const [a, b] = [i * round + j, i * round + ((j + 1) % round)];
      index.push(a, a + round, b, b, a + round, b + round);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // One dot of any picture for all of it: no seams of plates run over what has grown.
  g.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2).fill(0.5), 2),
  );
  return g;
}

export function mushroomShape(m: MushroomLook): Mushroom {
  const { wide: R, dome = 0.6, thick, seed: s, small } = m;
  const [foot, top] = [new THREE.Vector3(...m.foot), new THREE.Vector3(...m.top)];
  const long = foot.distanceTo(top);
  // It goes up first and only then leans to where the light is.
  const line = new THREE.CubicBezierCurve3(
    foot,
    foot.clone().add(new THREE.Vector3(0.11 * long * Math.sin(s * 5), long * 0.42, 0.05 * long)),
    top.clone().add(new THREE.Vector3(0, -long * 0.32, 0.1 * long * Math.cos(s * 3))),
    top,
  );
  const [rows, round] = small ? [5, 8] : [10, 12];
  const stem = sheet(rows, round, (u, a, j) => {
    const swell = 1 + 0.95 * Math.exp(-u * 7) + 0.35 * Math.max(0, u - 0.8) * 5;
    const fibre =
      1 +
      0.08 * Math.sin(j * 2.4 + s) +
      0.13 * Math.sin(a * 2 + s + u * 6) +
      0.07 * Math.sin(u * 17 + s);
    const r = thick * swell * fibre;
    const p = line.getPoint(u).add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    const c = STEM[0].clone().lerp(STEM[1], Math.min(1, u * 3.2));
    return {
      p,
      c: c
        .lerp(STEM[2], Math.max(0, u - 0.4))
        .multiplyScalar(0.8 + 0.22 * Math.sin(j * 2.4 + s + u * 2)),
    };
  });
  // The cap leans the way the stem does, and its rim waves.
  const lean = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    line
      .getTangent(1)
      .lerp(new THREE.Vector3(0, 1, 0), 0.6)
      .normalize(),
  );
  const rim = (a: number) => 1 + 0.045 * Math.sin(a * 2 + s * 3) + 0.03 * Math.sin(a * 5 + s * 7);
  const droop = (a: number) => R * (0.05 * Math.sin(a * 3 + s * 2) - 0.03);
  const put = (r: number, y: number, a: number) =>
    new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(lean).add(top);
  const [crown, edge] = [new THREE.Color(m.crown), new THREE.Color(m.rim)];
  const [bands, about] = small ? [7, 22] : [10, 34];
  /** A point of the cap's skin: `k` is 0 at the crown and 1 at the rim. */
  const skin = (along: number, a: number, lift = 0) => {
    const k = THREE.MathUtils.clamp(along, 0, 1);
    const w = Math.sin((k * Math.PI) / 2) ** 0.85;
    const y = R * dome * Math.cos((k * Math.PI) / 2) ** 0.9 + droop(a) * k * k;
    return put(Math.max(0.001, R * w * rim(a) * (1 + lift)), y + R * lift, a);
  };
  const cap = sheet(bands, about, (u, a) => {
    const k = 1 - u;
    const c = crown.clone().lerp(edge, k ** 2.2);
    return { p: skin(k, a), c: c.multiplyScalar(0.9 + 0.1 * Math.sin(a * 9 + s) * k) };
  });
  const leaves = small ? 22 : 72;
  const gills = sheet(small ? 1 : 2, leaves, (u, a, j) => {
    const r = THREE.MathUtils.lerp(thick * 1.2, R * 0.995 * rim(a), u);
    const deep = j % 2 ? 0 : R * 0.1 * Math.sin(Math.min(1, u * 1.1 + 0.12) * Math.PI);
    const y = R * 0.07 * (1 - u) - deep + droop(a) * u * u;
    return { p: put(r, y, a), c: GILL[j % 2 ? 0 : 1].clone().multiplyScalar(1.1 - 0.35 * u) };
  });
  const parts = [stem, cap];
  // Warts: what is left of the veil it broke through, small crusts of any size, never in a row.
  if (m.warts)
    for (let i = 0; i < (small ? 12 : 24); i++) {
      const k = 0.16 + 0.76 * Math.sqrt((i + 0.5) / (small ? 12 : 24));
      const a0 = i * 2.4 + s;
      const size = 0.055 + 0.035 * Math.sin(i * 5.3 + s);
      parts.push(
        sheet(1, 6, (u, a) => {
          const far = (1 - u) * size * (1 + 0.3 * Math.sin(a * 2 + i));
          const lift = u ? 0.028 : 0.002;
          return {
            p: skin(k + far * Math.cos(a), a0 + (far * 1.4 * Math.sin(a)) / k, lift),
            c: WART,
          };
        }),
      );
    }
  if (!small) {
    // The skirt that the cap tore from as it opened.
    const at = line.getPoint(0.76);
    parts.push(
      sheet(2, 22, (u, a, j) => {
        const k = 1 - u;
        const r = thick * (0.95 + 1.15 * k);
        const y = -thick * k * (1.1 + 0.5 * (j % 3 ? 0 : 1) + 0.3 * Math.sin(a * 3 + s));
        return {
          p: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).add(at),
          c: STEM[2].clone().multiplyScalar(1 - 0.25 * k),
        };
      }),
    );
  }
  const flesh = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const p of parts) p.dispose();
  return { flesh, gills };
}
