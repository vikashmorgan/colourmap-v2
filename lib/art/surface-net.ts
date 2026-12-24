/**
 * Turns a shape given as "how far is this point from the rock" into one closed skin of triangles
 * (naive surface nets). It lets an arch, its legs and the sand at their feet be a single piece.
 * Pure: the view (components/space/formations.ts) puts the material on.
 */

/** How far a point is from the surface (m): below 0 inside, above 0 outside. */
export type Field = (x: number, y: number, z: number) => number;

export interface Net {
  position: Float32Array;
  index: Uint32Array;
  /** The field again, read from the grid: quick enough to march a ray through. */
  look: Field;
}

/** Blocks of this many cells are skipped whole when the surface is nowhere near. */
const BLOCK = 4;

/**
 * The skin of `field` inside a box, on a grid `cell` metres wide. It is left open where it meets
 * the box, so a formation's underside costs nothing.
 */
export function surfaceNet(
  field: Field,
  min: [number, number, number],
  max: [number, number, number],
  cell: number,
): Net {
  const dims = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / cell / BLOCK) * BLOCK + 1);
  const [nx, ny, nz] = dims;
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const d = new Float32Array(nx * ny * nz);
  // Far from the surface one reading does for a whole block.
  const far = BLOCK * cell * 1.8;
  for (let k = 0; k < nz; k += BLOCK)
    for (let j = 0; j < ny; j += BLOCK)
      for (let i = 0; i < nx; i += BLOCK) {
        const half = (BLOCK / 2) * cell;
        const mid = field(
          min[0] + i * cell + half,
          min[1] + j * cell + half,
          min[2] + k * cell + half,
        );
        const whole = Math.abs(mid) > far;
        for (let c = k; c < Math.min(nz, k + BLOCK); c++)
          for (let b = j; b < Math.min(ny, j + BLOCK); b++)
            for (let a = i; a < Math.min(nx, i + BLOCK); a++)
              d[id(a, b, c)] = whole
                ? mid
                : field(min[0] + a * cell, min[1] + b * cell, min[2] + c * cell);
      }
  const step = [1, nx, nx * ny];
  const corner = (c: number) => (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nx * ny;
  const position: number[] = [];
  const at = new Int32Array(d.length).fill(-1);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        // Most cells are all rock or all air: skip them before any sums.
        const o = id(i, j, k);
        const inside = d[o] < 0;
        let same = true;
        for (let c = 1; same && c < 8; c++) same = d[o + corner(c)] < 0 === inside;
        if (same) continue;
        let n = 0;
        const sum = [0, 0, 0];
        for (let axis = 0; axis < 3; axis++)
          for (let e = 0; e < 4; e++) {
            const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
            const from = o + (e & 1) * step[u] + (e >> 1) * step[v];
            const a = d[from];
            const b = d[from + step[axis]];
            if (a < 0 === b < 0) continue;
            sum[axis] += a / (a - b);
            sum[u] += e & 1;
            sum[v] += e >> 1;
            n++;
          }
        at[id(i, j, k)] = position.length / 3;
        position.push(
          min[0] + (i + sum[0] / n) * cell,
          min[1] + (j + sum[1] / n) * cell,
          min[2] + (k + sum[2] / n) * cell,
        );
      }
  const index: number[] = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const here = id(i, j, k);
        const spot = [i, j, k];
        for (let axis = 0; axis < 3; axis++) {
          const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
          if (!spot[u] || !spot[v]) continue;
          const inside = d[here] < 0;
          if (inside === d[here + step[axis]] < 0) continue;
          const [a, b, c, e] = [
            at[here],
            at[here - step[u]],
            at[here - step[u] - step[v]],
            at[here - step[v]],
          ];
          if (inside) index.push(a, b, c, a, c, e);
          else index.push(a, c, b, a, e, c);
        }
      }
  const [cx, cy, cz] = dims.map((n) => n - 1.001);
  const look: Field = (x, y, z) => {
    const gx = Math.max(0, Math.min(cx, (x - min[0]) / cell));
    const gy = Math.max(0, Math.min(cy, (y - min[1]) / cell));
    const gz = Math.max(0, Math.min(cz, (z - min[2]) / cell));
    const [i, j, k] = [Math.floor(gx), Math.floor(gy), Math.floor(gz)];
    const [u, v, w] = [gx - i, gy - j, gz - k];
    const o = id(i, j, k);
    const along = (q: number) => d[q] + (d[q + 1] - d[q]) * u;
    const near = along(o) + (along(o + nx) - along(o)) * v;
    const up = o + nx * ny;
    const far = along(up) + (along(up + nx) - along(up)) * v;
    return near + (far - near) * w;
  };
  return { position: new Float32Array(position), index: new Uint32Array(index), look };
}
