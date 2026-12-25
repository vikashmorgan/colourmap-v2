/**
 * Skins a shape given as a distance (lib/art/mound-shape.ts): one smooth piece, whatever it is
 * joined from. "Surface nets": one point in every small cube the surface runs through, pulled to the
 * middle of where it crosses. Cubes far from the surface are never looked at.
 */

import * as THREE from 'three';
import type { Field, Vec3 } from '@/lib/art/mound-shape';

const BLOCK = 6;

export function skin(f: Field, lo: Vec3, hi: Vec3, cell: number, inward = false) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell / BLOCK) * BLOCK + 1);
  const [nx, ny, nz] = n;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const field = new Float32Array(nx * ny * nz);
  const reach = (BLOCK * cell * Math.sqrt(3)) / 2 + cell;
  for (let bk = 0; bk < nz; bk += BLOCK)
    for (let bj = 0; bj < ny; bj += BLOCK)
      for (let bi = 0; bi < nx; bi += BLOCK) {
        const mid = f(
          lo[0] + (bi + BLOCK / 2) * cell,
          lo[1] + (bj + BLOCK / 2) * cell,
          lo[2] + (bk + BLOCK / 2) * cell,
        );
        const far = Math.abs(mid) > reach * 1.5;
        for (let k = bk; k < Math.min(nz, bk + BLOCK); k++)
          for (let j = bj; j < Math.min(ny, bj + BLOCK); j++)
            for (let i = bi; i < Math.min(nx, bi + BLOCK); i++)
              field[at(i, j, k)] = far
                ? mid
                : f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
      }

  const spot = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const index: number[] = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++)
          if (field[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) mask |= 1 << c;
        if (mask === 0 || mask === 255) continue;
        let [x, y, z, m] = [0, 0, 0, 0];
        for (let c = 0; c < 8; c++)
          for (let axis = 0; axis < 3; axis++) {
            const o = c | (1 << axis);
            if (o === c || ((mask >> c) & 1) === ((mask >> o) & 1)) continue;
            const a = field[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
            const b = field[at(i + (o & 1), j + ((o >> 1) & 1), k + (o >> 2))];
            const u = a / (a - b);
            x += (c & 1) + (axis === 0 ? u : 0);
            y += ((c >> 1) & 1) + (axis === 1 ? u : 0);
            z += (c >> 2) + (axis === 2 ? u : 0);
            m++;
          }
        spot[at(i, j, k)] = pos.length / 3;
        pos.push(
          lo[0] + (i + x / m) * cell,
          lo[1] + (j + y / m) * cell,
          lo[2] + (k + z / m) * cell,
        );
      }

  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const here = field[at(i, j, k)] < 0;
        const s = (a: number, b: number, c: number) => spot[at(a, b, c)];
        if (here !== field[at(i + 1, j, k)] < 0)
          quad(s(i, j - 1, k - 1), s(i, j, k - 1), s(i, j, k), s(i, j - 1, k), here === inward);
        if (here !== field[at(i, j + 1, k)] < 0)
          quad(s(i - 1, j, k - 1), s(i - 1, j, k), s(i, j, k), s(i, j, k - 1), here === inward);
        if (here !== field[at(i, j, k + 1)] < 0)
          quad(s(i - 1, j - 1, k), s(i, j - 1, k), s(i, j, k), s(i - 1, j, k), here === inward);
      }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}
