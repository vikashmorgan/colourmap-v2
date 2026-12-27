/**
 * Long shadows worked out once (docs/specs/drive-trails.md). A phone's one moving shadow covers a few
 * metres round you, but in a low sun a mast throws one forty metres long. So everything that never
 * moves beside a road has its shadow laid into one narrow picture that follows the road. Pure: no
 * three.js.
 */

export interface Strip {
  /** The stretch of the road it covers (m along x), and how far to each side of it. */
  from: number;
  to: number;
  half: number;
  /** Where the road's middle is, at x. */
  middle: (x: number) => number;
}

/** How far apart the ground's heights are read (m): the dunes are smooth, and asking is slow. */
const GRID = 4;

export class ShadeMap {
  /** 0 in the sun, 255 in the shade, row by row across the road. */
  readonly data: Uint8Array;
  private heights: Float32Array;
  private cols: number;
  private rows: number;
  private z0: number;

  constructor(
    private strip: Strip,
    readonly wide: number,
    readonly high: number,
    floor: (x: number, z: number) => number,
  ) {
    this.data = new Uint8Array(wide * high);
    const { from, to, half, middle } = strip;
    let [lo, hi] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (let x = from; x <= to; x += GRID) {
      lo = Math.min(lo, middle(x));
      hi = Math.max(hi, middle(x));
    }
    this.z0 = lo - half - GRID;
    this.cols = Math.ceil((to - from) / GRID) + 2;
    this.rows = Math.ceil((hi - lo + 2 * half) / GRID) + 4;
    this.heights = new Float32Array(this.cols * this.rows);
    for (let j = 0; j < this.rows; j++)
      for (let i = 0; i < this.cols; i++)
        this.heights[j * this.cols + i] = floor(from + i * GRID, this.z0 + j * GRID);
  }

  /** Where a place lies in the picture, 0 to 1 both ways. */
  at(x: number, z: number): [number, number] {
    const { from, to, half, middle } = this.strip;
    return [(x - from) / (to - from), (z - middle(x) + half) / (2 * half)];
  }

  /** The sand's height, between the places it was read at. */
  ground(x: number, z: number): number {
    const u = Math.min(this.cols - 1.001, Math.max(0, (x - this.strip.from) / GRID));
    const v = Math.min(this.rows - 1.001, Math.max(0, (z - this.z0) / GRID));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const h = (p: number, q: number) => this.heights[(j + q) * this.cols + i + p];
    return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b;
  }

  /** Where the shadow of a point falls, with the sun standing toward `sun`. */
  fall(x: number, y: number, z: number, sun: readonly [number, number, number]): [number, number] {
    let t = 0;
    for (let i = 0; i < 5; i++) {
      const over = y - sun[1] * t - this.ground(x - sun[0] * t, z - sun[2] * t);
      t = Math.max(0, t + (0.8 * over) / sun[1]);
    }
    return [x - sun[0] * t, z - sun[2] * t];
  }

  /** Lays the shadow of every triangle of a shape. */
  cast(
    position: ArrayLike<number>,
    index: ArrayLike<number> | null,
    sun: readonly [number, number, number],
  ) {
    const n = position.length / 3;
    const [px, py] = [new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) {
      const [x, z] = this.fall(position[i * 3], position[i * 3 + 1], position[i * 3 + 2], sun);
      const [u, v] = this.at(x, z);
      px[i] = u * this.wide;
      py[i] = v * this.high;
    }
    const count = index ? index.length : n;
    for (let k = 0; k < count; k += 3) {
      const [a, b, c] = index ? [index[k], index[k + 1], index[k + 2]] : [k, k + 1, k + 2];
      this.fill(px[a], py[a], px[b], py[b], px[c], py[c]);
    }
  }

  private fill(ax: number, ay: number, bx: number, by: number, cx: number, cy: number) {
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area === 0) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const x1 = Math.min(this.wide - 1, Math.floor(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const y1 = Math.min(this.high - 1, Math.floor(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const [p, q] = [x + 0.5, y + 0.5];
        const u = ((bx - p) * (cy - q) - (by - q) * (cx - p)) / area;
        const v = ((cx - p) * (ay - q) - (cy - q) * (ax - p)) / area;
        if (u >= 0 && v >= 0 && u + v <= 1) this.data[y * this.wide + x] = 255;
      }
  }

  /** Takes the hard steps off its edges, as air and distance do. */
  soften() {
    const { wide, high, data } = this;
    const was = data.slice();
    for (let y = 1; y < high - 1; y++)
      for (let x = 1; x < wide - 1; x++) {
        const k = y * wide + x;
        const side = was[k - 1] + was[k + 1] + was[k - wide] + was[k + wide];
        data[k] = (was[k] * 4 + side * 2) / 12;
      }
  }
}
