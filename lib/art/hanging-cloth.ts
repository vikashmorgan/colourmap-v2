/**
 * Cloth that hangs (docs/specs/drive-story.md, "Their cloth"). Asked 2026-12-27: "improve how the ponchos
 * move with the lizards". A coarse net of points per garment, worked out as real cloth: it has weight, the
 * air holds it back, legs and arms push it out and the ground stops it. The fine weave that is drawn rides
 * on the net (components/desert-lizards/cloth.ts).
 *
 * Numbers only. Everything is in the wearer's own space, but nothing in it is carried along: `step` is told
 * how the wearer moved, and the cloth stays behind until it is pulled.
 */

/** One garment: `cols` by `rows` points, row by row from where it is tied down to its hem. */
export interface Net {
  cols: number;
  rows: number;
  /** x, y, z of every point as it was cut. */
  at: number[];
  /** How free every point is: 0 sewn on, 1 hanging loose. */
  give: number[];
  /** How far a free point may sink in toward the body (m); left out, only the limbs stop it. */
  inward?: number;
  /** How light it is: the air takes a thin scarf further than a heavy cloak (1). */
  light?: number;
}

/** A limb, from one end to the other, and how far it keeps the cloth off: x, y, z, x, y, z, r. */
export type Limb = readonly [number, number, number, number, number, number, number];

export interface Weather {
  /** The wind (m/s), in the wearer's space. */
  wind: readonly [number, number, number];
  gravity: number;
  limbs: readonly Limb[];
}

/** Four rows of a 4×4 matrix, column by column, as three.js has them. */
export type Matrix = ArrayLike<number>;

/** How hard the air pushes on the face of the cloth, and along it (1/s). */
const [FACE, ALONG] = [2.6, 0.32];
/** One step of the working out (s), and the most of them in one frame. */
const STEP = 1 / 60;
const MOST = 3;
/** The cloth is this thick over the ground (m). */
const GROUND = 0.02;
/** Edges cut this close to each other are sewn together (m). */
const SEAM = 0.06;

export class HangingCloth {
  readonly count: number;
  /** Where every point is. */
  readonly at: Float32Array;
  private was: Float32Array;
  private rest = new Float32Array(0);
  private restNormals: Float32Array;
  private normals: Float32Array;
  /** Where what it is sewn to is, within a frame. */
  private now: Float32Array;
  private give: Float32Array;
  private inward: Float32Array;
  private light: Float32Array;
  /** Which two (where their x is). */
  private two: Uint16Array;
  /** How far apart, how stiff when pulled and when pushed together, and how much of it each one moves. */
  private how: Float32Array;
  private pairs: { two: number[]; how: number[] } = { two: [], how: [] };
  private starts: number[] = [];
  private t = 0;

  constructor(
    private nets: readonly Net[],
    private rounds = 5,
  ) {
    this.count = nets.reduce((n, s) => n + s.cols * s.rows, 0);
    this.at = Float32Array.from(nets.flatMap((s) => s.at));
    this.was = this.at.slice();
    this.give = Float32Array.from(nets.flatMap((s) => s.give));
    this.inward = Float32Array.from(
      nets.flatMap((s) => s.give.map((g) => (s.inward === undefined ? 9 : s.inward * g))),
    );
    this.light = Float32Array.from(nets.flatMap((s) => s.give.map(() => s.light ?? 1)));
    this.normals = new Float32Array(this.at.length);
    this.now = new Float32Array(this.at.length);
    this.restNormals = new Float32Array(this.at.length);
    let from = 0;
    for (const { cols, rows } of nets) {
      this.starts.push(from);
      const tie = (i: number, j: number, di: number, dj: number, pull: number, push: number) => {
        if (i + di < 0 || i + di >= cols || j + dj >= rows) return;
        const a = from + j * cols + i;
        this.tie(a, a + dj * cols + di, pull, push);
      };
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          tie(i, j, 1, 0, 1, 0.35);
          tie(i, j, 0, 1, 1, 0.5);
          tie(i, j, 1, 1, 0.35, 0.1);
          tie(i, j, -1, 1, 0.35, 0.1);
          // It would rather not fold sharply.
          tie(i, j, 2, 0, 0.1, 0.12);
          tie(i, j, 0, 2, 0.1, 0.12);
        }
      from += cols * rows;
    }
    this.sew();
    this.two = Uint16Array.from(this.pairs.two);
    this.how = Float32Array.from(this.pairs.how);
    this.pairs = { two: [], how: [] };
  }

  private gap(a: number, b: number) {
    const p = this.at;
    return Math.hypot(
      p[a * 3] - p[b * 3],
      p[a * 3 + 1] - p[b * 3 + 1],
      p[a * 3 + 2] - p[b * 3 + 2],
    );
  }

  private tie(a: number, b: number, pull: number, push: number) {
    const [ga, gb] = [this.give[a] ? 1 : 0, this.give[b] ? 1 : 0];
    if (!ga && !gb) return;
    this.pairs.two.push(a * 3, b * 3);
    this.pairs.how.push(this.gap(a, b), pull, push, ga / (ga + gb), gb / (ga + gb));
  }

  /** Where one side edge was cut along another, they are one cloth: a poncho closes round him. */
  private sew() {
    const edges = this.nets.flatMap(({ cols, rows }, k) =>
      cols < 4 ? [] : [0, cols - 1].map((i) => ({ i: this.starts[k] + i, cols, rows })),
    );
    edges.forEach((e, k) => {
      for (const o of edges.slice(k + 1)) {
        if (o.rows !== e.rows) continue;
        for (let j = 0; j < e.rows; j++) {
          const [a, b] = [e.i + j * e.cols, o.i + j * o.cols];
          if (this.gap(a, b) < SEAM) this.tie(a, b, 1, 1);
        }
      }
    });
  }

  /** Lays it where it was cut, at rest. */
  reset(rest: Float32Array) {
    this.rest = rest.slice();
    this.at.set(rest);
    this.was.set(rest);
    this.faces(this.at, this.normals);
  }

  /**
   * One frame. `rest`: where every point would be if it were stiff. `moved`: from the wearer's space a frame
   * ago to its space now.
   */
  step(dt: number, rest: Float32Array, moved: Matrix, weather: Weather) {
    if (this.rest.length !== rest.length) this.reset(rest);
    if (dt <= 0) return;
    for (const p of [this.at, this.was, this.rest]) carry(p, moved);
    const n = Math.min(MOST, Math.max(1, Math.round(dt / STEP)));
    const h = Math.min(dt / n, STEP * 1.5);
    this.faces(rest, this.restNormals);
    const now = this.now;
    for (let k = 1; k <= n; k++) {
      // What it is sewn to gets there bit by bit.
      for (let i = 0; i < now.length; i++)
        now[i] = this.rest[i] + ((rest[i] - this.rest[i]) * k) / n;
      this.fall(h, weather);
      for (let r = 0; r < this.rounds; r++) {
        this.pull();
        this.bound(now);
      }
      this.push(weather.limbs);
      this.bound(now);
    }
    this.rest.set(rest);
    this.faces(this.at, this.normals);
  }

  /** Weight, and the air: it presses on the face of the cloth and hardly on its edge. */
  private fall(h: number, { wind, gravity }: Weather) {
    const { at, was, normals: n, give, light } = this;
    this.t += h;
    for (let i = 0; i < this.count; i++) {
      if (!give[i]) continue;
      const k = i * 3;
      const vx = (at[k] - was[k]) / h;
      const vy = (at[k + 1] - was[k + 1]) / h;
      const vz = (at[k + 2] - was[k + 2]) / h;
      // Gusts run through it as waves.
      const gust = 1 + 0.45 * Math.sin(this.t * 3.1 + at[k] * 3 + at[k + 1] * 5 + at[k + 2] * 4);
      const ax = wind[0] * gust - vx;
      const ay = wind[1] * gust - vy;
      const az = wind[2] * gust - vz;
      const along = ALONG * light[i];
      const face = Math.min(0.5 / h, FACE * light[i]) * (ax * n[k] + ay * n[k + 1] + az * n[k + 2]);
      was[k] = at[k];
      was[k + 1] = at[k + 1];
      was[k + 2] = at[k + 2];
      at[k] += (vx + (face * n[k] + along * ax) * h) * h;
      at[k + 1] += (vy + (face * n[k + 1] + along * ay - gravity) * h) * h;
      at[k + 2] += (vz + (face * n[k + 2] + along * az) * h) * h;
    }
  }

  // Run some thousand times a frame: plain numbers only, nothing made on the way.
  private pull() {
    const at = this.at;
    const { two, how } = this;
    for (let p = 0, q = 0; p < two.length; p += 2, q += 5) {
      const i = two[p];
      const j = two[p + 1];
      const x = at[j] - at[i];
      const y = at[j + 1] - at[i + 1];
      const z = at[j + 2] - at[i + 2];
      const d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      const far = how[q];
      const k = ((d - far) / d) * (d > far ? how[q + 1] : how[q + 2]);
      const a = k * how[q + 3];
      const b = k * how[q + 4];
      at[i] += x * a;
      at[i + 1] += y * a;
      at[i + 2] += z * a;
      at[j] -= x * b;
      at[j + 1] -= y * b;
      at[j + 2] -= z * b;
    }
  }

  /** Sewn on where it is sewn on, never through the body, never under the ground. */
  private bound(rest: Float32Array) {
    const { at, give, inward, restNormals: n } = this;
    for (let i = 0; i < this.count; i++) {
      const k = i * 3;
      const hold = (1 - give[i]) ** 2;
      if (hold)
        for (let c = k; c < k + 3; c++) at[c] += (rest[c] - at[c]) * (give[i] ? hold * 0.5 : 1);
      if (!give[i]) continue;
      const deep =
        (rest[k] - at[k]) * n[k] +
        (rest[k + 1] - at[k + 1]) * n[k + 1] +
        (rest[k + 2] - at[k + 2]) * n[k + 2] -
        inward[i];
      if (deep > 0) for (let c = 0; c < 3; c++) at[k + c] += n[k + c] * deep;
      if (at[k + 1] < GROUND) {
        at[k + 1] = GROUND;
        this.rub(k);
      }
    }
  }

  private push(limbs: readonly Limb[]) {
    const { at, give, count } = this;
    for (const limb of limbs) {
      const x0 = limb[0];
      const y0 = limb[1];
      const z0 = limb[2];
      const ux = limb[3] - x0;
      const uy = limb[4] - y0;
      const uz = limb[5] - z0;
      const r = limb[6];
      const long = ux * ux + uy * uy + uz * uz || 1e-6;
      for (let i = 0, k = 0; i < count; i++, k += 3) {
        if (!give[i]) continue;
        const px = at[k] - x0;
        const py = at[k + 1] - y0;
        const pz = at[k + 2] - z0;
        const s = Math.min(1, Math.max(0, (px * ux + py * uy + pz * uz) / long));
        const x = px - ux * s;
        const y = py - uy * s;
        const z = pz - uz * s;
        const d2 = x * x + y * y + z * z;
        if (d2 >= r * r || d2 < 1e-9) continue;
        const out = (r / Math.sqrt(d2) - 1) * give[i];
        at[k] += x * out;
        at[k + 1] += y * out;
        at[k + 2] += z * out;
        this.rub(k);
      }
    }
  }

  /** What it lies on holds it back. */
  private rub(k: number) {
    for (let c = k; c < k + 3; c++) this.was[c] += (this.at[c] - this.was[c]) * 0.35;
  }

  /** Which way the cloth faces at every point: out, away from the middle of its owner, as it was cut. */
  private faces(p: Float32Array, out: Float32Array) {
    this.nets.forEach(({ cols, rows }, s) => {
      const from = this.starts[s];
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const a = (from + j * cols + Math.max(0, i - 1)) * 3;
          const b = (from + j * cols + Math.min(cols - 1, i + 1)) * 3;
          const c = (from + Math.max(0, j - 1) * cols + i) * 3;
          const d = (from + Math.min(rows - 1, j + 1) * cols + i) * 3;
          const ux = p[b] - p[a];
          const uy = p[b + 1] - p[a + 1];
          const uz = p[b + 2] - p[a + 2];
          const vx = p[c] - p[d];
          const vy = p[c + 1] - p[d + 1];
          const vz = p[c + 2] - p[d + 2];
          const x = uy * vz - uz * vy;
          const y = uz * vx - ux * vz;
          const z = ux * vy - uy * vx;
          const l = Math.sqrt(x * x + y * y + z * z) || 1;
          const k = (from + j * cols + i) * 3;
          out[k] = x / l;
          out[k + 1] = y / l;
          out[k + 2] = z / l;
        }
    });
  }

  /**
   * What the drawn cloth needs, 8 numbers a point into `out`: how far the point is from where the bones put
   * it, and the turn (x, y, z, w) of its face from there.
   */
  write(out: Float32Array) {
    const { at, rest, normals: b, restNormals: a } = this;
    for (let i = 0; i < this.count; i++) {
      const [k, o] = [i * 3, i * 8];
      for (let c = 0; c < 3; c++) out[o + c] = at[k + c] - rest[k + c];
      const w = 1 + a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2];
      const x = a[k + 1] * b[k + 2] - a[k + 2] * b[k + 1];
      const y = a[k + 2] * b[k] - a[k] * b[k + 2];
      const z = a[k] * b[k + 1] - a[k + 1] * b[k];
      const l = Math.hypot(x, y, z, w);
      // Turned right round there is no one way to turn: it keeps its face.
      const ok = l > 0.05;
      out[o + 4] = ok ? x / l : 0;
      out[o + 5] = ok ? y / l : 0;
      out[o + 6] = ok ? z / l : 0;
      out[o + 7] = ok ? w / l : 1;
    }
  }
}

/** Puts every point through a matrix. */
export function carry(p: Float32Array, m: Matrix): Float32Array {
  for (let k = 0; k < p.length; k += 3) {
    const [x, y, z] = [p[k], p[k + 1], p[k + 2]];
    p[k] = m[0] * x + m[4] * y + m[8] * z + m[12];
    p[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    p[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
  return p;
}
