/**
 * How Emperor Tantrum looks (docs/specs/drive-tantrum.md): a cartoon parody villain. A huge sculpted golden
 * sweep of hair, an orange scowl, a suit too big, a red tie too long, very small hands.
 * Organic parts are blended solids (signed distances) turned into one smooth skin.
 */
import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { fuse } from './lobster';

type P3 = [number, number, number];
type Sdf = (x: number, y: number, z: number) => number;

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const ball =
  (c: P3, r: number): Sdf =>
  (x, y, z) =>
    Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
const egg =
  (c: P3, r: P3): Sdf =>
  (x, y, z) => {
    const [a, b, d] = [x - c[0], y - c[1], z - c[2]];
    const k0 = Math.hypot(a / r[0], b / r[1], d / r[2]);
    const k1 = Math.hypot(a / (r[0] * r[0]), b / (r[1] * r[1]), d / (r[2] * r[2]));
    return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };
const rod = (a: P3, b: P3, r0: number, r1 = r0): Sdf => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]];
    const t = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l));
    return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - (r0 + (r1 - r0) * t);
  };
};

/** One smooth skin round a solid (surface nets), its normals from the solid itself. */
function skinOf(
  f: Sdf,
  lo: P3,
  hi: P3,
  h: number,
  tint?: (x: number, y: number, z: number) => THREE.Color,
) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1);
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const g = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        g[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const pos: number[] = [];
  const id = new Int32Array(g.length).fill(-1);
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        let [sx, sy, sz, c] = [0, 0, 0, 0];
        const v = (a: number) => g[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
        for (let a = 0; a < 8; a++)
          for (const b of [1, 2, 4]) {
            if (a & b) continue;
            const [p, q] = [v(a), v(a | b)];
            if (p < 0 === q < 0) continue;
            const t = p / (p - q);
            sx += (a & 1) + (b === 1 ? t : 0);
            sy += ((a >> 1) & 1) + (b === 2 ? t : 0);
            sz += (a >> 2) + (b === 4 ? t : 0);
            c++;
          }
        if (!c) continue;
        id[at(i, j, k)] = pos.length / 3;
        pos.push(lo[0] + (i + sx / c) * h, lo[1] + (j + sy / c) * h, lo[2] + (k + sz / c) * h);
      }
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const s = g[at(i, j, k)] < 0;
        if (s !== g[at(i + 1, j, k)] < 0)
          quad(
            id[at(i, j - 1, k - 1)],
            id[at(i, j, k - 1)],
            id[at(i, j, k)],
            id[at(i, j - 1, k)],
            !s,
          );
        if (s !== g[at(i, j + 1, k)] < 0)
          quad(
            id[at(i - 1, j, k - 1)],
            id[at(i - 1, j, k)],
            id[at(i, j, k)],
            id[at(i, j, k - 1)],
            !s,
          );
        if (s !== g[at(i, j, k + 1)] < 0)
          quad(
            id[at(i - 1, j - 1, k)],
            id[at(i, j - 1, k)],
            id[at(i, j, k)],
            id[at(i - 1, j, k)],
            !s,
          );
      }
  const nor: number[] = [];
  const col: number[] = [];
  const e = h * 0.6;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    const d = [
      f(x + e, y, z) - f(x - e, y, z),
      f(x, y + e, z) - f(x, y - e, z),
      f(x, y, z + e) - f(x, y, z - e),
    ];
    const l = Math.hypot(d[0], d[1], d[2]) || 1;
    nor.push(d[0] / l, d[1] / l, d[2] / l);
    if (tint) {
      const c = tint(x, y, z);
      col.push(c.r, c.g, c.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (tint) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return geo;
}

/** A lock of hair: a flat strand along a curve, fat in the middle, lying on the head round `core`. */
function lock(points: P3[], wide: number, thick: number, core: THREE.Vector3, tail = 0.12) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const [N, M] = [18, 7];
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = c.getPoint(t);
    const d = c.getTangent(t);
    const out = p.clone().sub(core).normalize();
    const side = new THREE.Vector3().crossVectors(d, out).normalize();
    out.crossVectors(side, d).normalize();
    const w =
      Math.min(1, Math.sqrt(t * 9)) *
      (t > 0.7 ? tail + (1 - tail) * Math.cos(((t - 0.7) / 0.3) * Math.PI * 0.5) : 1);
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2;
      const q = p
        .clone()
        .addScaledVector(side, Math.cos(a) * wide * w)
        .addScaledVector(out, Math.sin(a) * thick * w);
      pos.push(q.x, q.y, q.z);
      if (i < N) {
        const [u, v] = [i * M + j, i * M + ((j + 1) % M)];
        idx.push(u, v, u + M, v, v + M, u + M);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const EYE: P3 = [0.27, 0.07, 0.655];

function faceSdf(): Sdf {
  const parts: [Sdf, number][] = [
    [egg([0, 0.28, -0.1], [0.76, 0.82, 0.82]), 0],
    [egg([0, -0.3, 0.08], [0.72, 0.66, 0.68]), 0.3],
    [ball([0.44, -0.55, 0.27], 0.33), 0.22],
    [ball([0, -0.76, 0.52], 0.2), 0.2],
    [egg([0, -0.93, 0.18], [0.54, 0.26, 0.46]), 0.12],
    [ball([0.4, -0.15, 0.5], 0.24), 0.16],
    [rod([0.13, 0.215, 0.76], [0.52, 0.34, 0.5], 0.1, 0.09), 0.12],
    [rod([0, 0.18, 0.74], [0, -0.12, 0.94], 0.085, 0.11), 0.1],
    [ball([0, -0.15, 0.95], 0.125), 0.06],
    [ball([0.115, -0.17, 0.85], 0.085), 0.05],
    [egg([0, -0.44, 0.62], [0.3, 0.22, 0.24]), 0.16],
    [egg([0.79, 0.02, -0.08], [0.09, 0.21, 0.15]), 0.05],
  ];
  const socket = ball([EYE[0], EYE[1], EYE[2] + 0.12], 0.165);
  const fold = rod([0.19, -0.16, 0.89], [0.4, -0.52, 0.7], 0.042);
  const frown = rod([0.05, 0.2, 0.9], [0.065, 0.38, 0.85], 0.034);
  const bag = rod([0.14, -0.1, 0.84], [0.42, -0.07, 0.72], 0.016);
  const crease = rod([0, -0.655, 0.78], [0.2, -0.64, 0.74], 0.03);
  const gap = rod([0, -0.463, 0.955], [0.16, -0.492, 0.86], 0.012);
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = parts[0][0](x, y, z);
    for (let i = 1; i < parts.length; i++) d = smin(d, parts[i][0](x, y, z), parts[i][1]);
    d = smax(d, -socket(x, y, z), 0.09);
    for (const c of [fold, frown, crease, bag]) d = smax(d, -c(x, y, z), 0.09);
    // Lines across the forehead.
    if (y > 0.4 && z > 0)
      d += 0.006 * Math.cos((y - 0.46 - 0.08 * x * x) * 62) * Math.min(1, (y - 0.4) * 8);
    d = smin(d, lipUp(x, y, z), 0.05);
    d = smin(d, lipDown(x, y, z), 0.05);
    return smax(d, -gap(x, y, z), 0.03);
  };
}
const lipUp = rod([0, -0.405, 0.885], [0.17, -0.45, 0.8], 0.052, 0.03);
const lipDown = rod([0, -0.53, 0.87], [0.15, -0.51, 0.8], 0.062, 0.035);

const C = (s: string) => new THREE.Color(s);

export function tantrumMats(env: THREE.Texture | null) {
  const metal = (color: string, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env });
  return {
    suit: metal('#1d2740', 0.1, 0.62),
    lapel: metal('#141b30', 0.25, 0.36),
    shirt: metal('#efe3cf', 0, 0.75),
    tie: new THREE.MeshPhysicalMaterial({
      color: '#c8140c',
      roughness: 0.34,
      clearcoat: 0.5,
      envMap: env,
      emissive: '#5a0400',
      emissiveIntensity: 0.5,
      side: THREE.DoubleSide,
    }),
    skin: metal('#c96a2a', 0, 0.58),
    gold: metal('#e8a93c', 0.95, 0.24),
    shoe: metal('#120e0d', 0.3, 0.2),
    hair: new THREE.MeshPhysicalMaterial({
      color: '#e9a62c',
      metalness: 0.4,
      roughness: 0.36,
      sheen: 0.4,
      sheenColor: C('#ffe2a0'),
      envMap: env,
      side: THREE.DoubleSide,
    }),
  };
}
export type TantrumMats = ReturnType<typeof tantrumMats>;

export function tantrumHead(m: TantrumMats, env: THREE.Texture | null) {
  const head = new THREE.Group();
  const base = C('#c96a2a');
  const pale = C('#eab582');
  const lip = C('#b8503f');
  const hot = C('#b8431a');
  const tint = (x0: number, y: number, z: number) => {
    const x = Math.abs(x0);
    const c = base.clone();
    const e = Math.hypot((x - EYE[0]) / 1.25, y - EYE[1] + 0.01, (z - 0.72) * 0.6);
    c.lerp(pale, 0.85 * (1 - THREE.MathUtils.smoothstep(e, 0.11, 0.22)));
    const cheek = Math.hypot(x - 0.42, y + 0.18, z - 0.62);
    c.lerp(hot, 0.45 * (1 - THREE.MathUtils.smoothstep(cheek, 0.05, 0.3)));
    if (z > 0.7)
      c.lerp(hot, 0.35 * (1 - THREE.MathUtils.smoothstep(Math.hypot(x, y + 0.15), 0.03, 0.16)));
    const l = Math.min(lipUp(x, y, z), lipDown(x, y, z));
    c.lerp(lip, 1 - THREE.MathUtils.smoothstep(l, 0.004, 0.022));
    c.lerp(
      C('#4a120c'),
      0.9 *
        (1 - THREE.MathUtils.smoothstep(Math.abs(y + 0.463 + x * 0.18), 0.004, 0.02)) *
        (1 - THREE.MathUtils.smoothstep(x, 0.14, 0.2)) *
        (z > 0.7 ? 1 : 0),
    );
    c.lerp(pale, 0.35 * THREE.MathUtils.smoothstep(y, 0.5, 0.75));
    return c;
  };
  const face = new THREE.Mesh(
    skinOf(faceSdf(), [-1, -1.25, -1], [1, 1.2, 1.15], 0.036, tint),
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.58,
      clearcoat: 0.08,
      clearcoatRoughness: 0.5,
      envMap: env,
    }),
  );
  head.add(face);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.5, 32), m.skin);
  neck.position.set(0, -1.1, -0.02);
  head.add(neck);
  // The eyes: small, squinting, a red light in them.
  const evil: THREE.Object3D[] = [];
  const dizzy: THREE.Object3D[] = [];
  const lidMat = new THREE.MeshStandardMaterial({
    color: '#bd7034',
    roughness: 0.8,
    envMap: env,
    envMapIntensity: 0.4,
    side: THREE.DoubleSide,
  });
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(s * EYE[0], EYE[1], EYE[2]);
    eye.rotation.y = s * 0.16;
    eye.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 18, 14),
        new THREE.MeshStandardMaterial({
          color: '#d8c0a0',
          roughness: 0.45,
          envMap: env,
          envMapIntensity: 0.4,
        }),
      ),
    );
    const disc = (open: number, c: string, r: number, k = 1) => {
      const d = new THREE.Mesh(
        new THREE.SphereGeometry(r, 18, 6, 0, Math.PI * 2, 0, open),
        new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), toneMapped: false }),
      );
      d.rotation.set(Math.PI / 2, 0, s * 0.1);
      return d;
    };
    const iris = new THREE.Group();
    iris.add(
      disc(0.62, '#7a0a04', 0.1262),
      disc(0.52, '#ff2a10', 0.1275, 1.7),
      disc(0.2, '#ffd0a0', 0.129),
    );
    const glow = glowSprite('#ff2a1a', 0.4, 0.3);
    glow.position.z = 0.16;
    iris.add(glow);
    eye.add(iris);
    evil.push(iris);
    const lids = new THREE.Group();
    const lid = (from: number, len: number, tilt: number) => {
      const l = new THREE.Mesh(
        new THREE.SphereGeometry(0.143, 24, 12, 0, Math.PI * 2, from, len),
        lidMat,
      );
      l.rotation.set(from ? 0 : 0.16, 0, tilt, 'ZXY');
      lids.add(l);
    };
    lid(0, Math.PI * 0.44, s * 0.36);
    lid(Math.PI * 0.59, Math.PI * 0.41, s * 0.08);
    eye.add(lids);
    evil.push(lids);
    // Knocked silly: round eyes with a swirl.
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 5 * s;
      const r = 0.012 + (i / 90) * 0.1;
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * r,
          Math.sin(a) * r,
          Math.sqrt(Math.max(0, 0.166 ** 2 - r * r)) + 0.002,
        ),
      );
    }
    const daze = new THREE.Group();
    daze.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.165, 20, 14),
        new THREE.MeshStandardMaterial({ color: '#f6e6cf', roughness: 0.3, envMap: env }),
      ),
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.009, 5),
        new THREE.MeshBasicMaterial({ color: '#3a1410' }),
      ),
    );
    daze.position.z = 0.03;
    daze.visible = false;
    dizzy.push(daze);
    eye.add(daze);
    head.add(eye);
    // Eyebrows: thick, golden, down in the middle.
    const core = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const o = i * 0.022;
      const b = new THREE.Mesh(
        lock(
          [
            [s * (0.09 + o * 0.6), 0.19 + o * 0.8, 0.89 - o * 0.3],
            [s * (0.24 + o * 0.5), 0.295 + o * 0.9, 0.85 - o * 0.4],
            [s * (0.4 + o * 0.5), 0.385 + o * 0.7, 0.72 - o * 0.2],
            [s * (0.51 + o * 0.6), 0.375 + o, 0.6],
          ],
          0.042,
          0.04,
          core,
        ),
        m.hair,
      );
      head.add(b);
    }
  }

  // The hair: one cast of a golden wave, combed from one side right over to the other.
  const hair = new THREE.Group();
  const fill = egg([0, 0.36, -0.17], [0.85, 0.86, 0.9]);
  const wave = egg([-0.02, 0.98, 0.5], [0.66, 0.2, 0.46]);
  const under: Sdf = (x, y, z) =>
    smin(
      smax(fill(x, y, z), 0.24 + 0.75 * (z + 0.1) + Math.max(0, z - 0.2) * 0.35 - y, 0.05),
      wave(x, y, z),
      0.12,
    );
  hair.add(new THREE.Mesh(skinOf(under, [-1, -0.6, -1.2], [1, 1.35, 1.1], 0.06), m.hair));
  const core = new THREE.Vector3(0, 0.35, -0.1);
  const mix = (a: P3[], b: P3[], t: number, j: number): P3[] =>
    a.map(
      (p, i) =>
        [0, 1, 2].map(
          (k) =>
            p[k] +
            (b[i][k] - p[k]) * t +
            (k === 1 ? j * Math.sin((i / (a.length - 1)) * Math.PI) : 0),
        ) as P3,
    );
  const front: P3[] = [
    [0.6, 0.62, 0.4],
    [0.62, 0.92, 0.82],
    [0.16, 1.14, 1.14],
    [-0.42, 1.08, 1.04],
    [-0.86, 0.84, 0.54],
    [-0.97, 0.52, -0.12],
    [-0.8, 0.26, -0.72],
  ];
  const back: P3[] = [
    [0.62, 0.62, -0.7],
    [0.46, 0.98, -0.78],
    [0.1, 1.12, -0.82],
    [-0.32, 1.02, -0.86],
    [-0.62, 0.72, -0.9],
    [-0.62, 0.36, -1.0],
    [-0.4, 0.02, -1.1],
  ];
  // Seeded by hand, so he looks the same every time.
  const odd = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5;
  const T = 19;
  for (let i = 0; i < T; i++) {
    const t = i / (T - 1);
    const wide = 0.085 + 0.03 * odd(i, 1);
    hair.add(
      new THREE.Mesh(
        lock(
          mix(front, back, t, 0.19 * Math.sin(Math.PI * t) + 0.09 * odd(i, 2)),
          wide,
          0.075 + 0.025 * odd(i, 3),
          core,
          0.15,
        ),
        m.hair,
      ),
    );
  }
  // The lip of the wave, curling under in front.
  for (let i = 0; i < 5; i++) {
    const o = i * 0.055;
    const w = 0.03 * odd(i, 4);
    hair.add(
      new THREE.Mesh(
        lock(
          [
            [0.6, 0.64 + o * 0.6, 0.36 + o * 0.3],
            [0.52, 0.8 + o * 0.7, 0.88 + o * 0.5],
            [-0.02, 0.92 + o + w, 1.1 + o * 0.4],
            [-0.55, 0.86 + o + w, 0.9 + o * 0.6],
            [-0.88, 0.68 + o, 0.4 + o * 0.6],
            [-0.97, 0.4 + o * 1.2, -0.2 - w],
            [-0.82, 0.16 + o, -0.75],
          ],
          0.085 + w,
          0.075,
          core,
          0.12,
        ),
        m.hair,
      ),
    );
  }
  // Down the back of the head.
  for (let i = 0; i < 13; i++) {
    const a = (i / 12) * 2 - 1;
    const j = 0.04 * odd(i, 9);
    hair.add(
      new THREE.Mesh(
        lock(
          [
            [a * 0.45, 1.0 - 0.16 * a * a, -0.25],
            [a * 0.72, 0.98 - 0.26 * a * a + j, -0.6],
            [a * 0.8, 0.62 - 0.1 * a * a, -0.94 + 0.2 * a * a + j],
            [a * 0.62, 0.2, -1.05 + 0.12 * a * a],
            [a * 0.4, -0.2 + j, -1.02],
            [a * 0.3, -0.42 + 2 * j, -1.06],
          ],
          0.095,
          0.07,
          core,
        ),
        m.hair,
      ),
    );
  }
  // Swept back over the ears, to a tail behind.
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const j = 0.05 * odd(i, 5 + s);
      hair.add(
        new THREE.Mesh(
          lock(
            [
              [s * 0.66, 0.7 - 0.66 * u, 0.42 - 0.16 * u],
              [s * (0.85 + j), 0.66 - 0.6 * u, 0.1 - 0.1 * u],
              [s * (0.9 + j), 0.52 - 0.66 * u + j, -0.42],
              [s * 0.64, 0.38 - 0.72 * u, -0.9],
              [s * 0.12, 0.26 - 0.78 * u, -1.1 - 0.16 * u + j],
            ],
            0.075 + 0.02 * odd(i, 7),
            0.066,
            core,
          ),
          m.hair,
        ),
      );
    }
  fuse(hair);
  head.add(hair);
  // What is really under it: one curl.
  const curl = new THREE.Mesh(
    lock(
      [
        [0, 1.05, -0.05],
        [0.02, 1.3, -0.02],
        [0.14, 1.42, 0.08],
        [0.24, 1.32, 0.16],
        [0.16, 1.24, 0.2],
      ],
      0.022,
      0.022,
      core,
    ),
    m.hair,
  );
  curl.visible = false;
  head.add(curl);
  return {
    head,
    hair,
    silly(on: boolean) {
      curl.visible = on;
      hair.visible = !on;
      for (const e of evil) e.visible = !on;
      for (const e of dizzy) e.visible = on;
    },
  };
}

/** The jacket, its shirt and its tie, over the chest (its origin on the hips). */
export function tantrumSuit(m: TantrumMats) {
  const g = new THREE.Group();
  const bulk: [Sdf, number][] = [
    [egg([0, 0.17, 0.05], [0.262, 0.25, 0.235]), 0],
    [egg([0, 0.4, 0], [0.265, 0.18, 0.18]), 0.12],
    [rod([0, 0.505, -0.015], [0.275, 0.485, -0.01], 0.085, 0.1), 0.08],
    [egg([0, -0.08, 0.015], [0.262, 0.24, 0.225]), 0.12],
  ];
  const body: Sdf = (x0, y, z) => {
    const x = Math.abs(x0);
    let d = bulk[0][0](x, y, z);
    for (let i = 1; i < bulk.length; i++) d = smin(d, bulk[i][0](x, y, z), bulk[i][1]);
    return d;
  };
  /** Half the opening, at a height. */
  const open = (y: number) => (y > 0.1 ? 0.012 + (y - 0.1) * 0.27 : 0.012 + (0.1 - y) ** 1.6 * 1.3);
  const jacket: Sdf = (x, y, z) => {
    const a = Math.abs(x);
    let d = body(x, y, z);
    d = smax(d, -0.19 - y, 0.02);
    // Folds pulling at the one button.
    d +=
      0.0035 *
      Math.sin(a * 60 + (y - 0.1) * 40) *
      Math.exp(-(((y - 0.1) / 0.09) ** 2)) *
      (z > 0 ? 1 : 0);
    const slot = z > 0 ? Math.max(a - open(y), -(body(x, y, z) + 0.035)) : 1;
    return smax(d, -slot, 0.012);
  };
  const lapel: Sdf = (x, y, z) => {
    const a = Math.abs(x);
    const w = open(y);
    const notch = y > 0.42 && y < 0.445 ? 0.05 : 0;
    const wide = 0.03 + Math.max(0, Math.min(0.4, y - 0.1)) * 0.27 - notch;
    const band = Math.max(w + 0.002 - a, a - w - wide, 0.115 - y, -z);
    return smax(Math.abs(body(x, y, z) - 0.004) - 0.009, band, 0.008);
  };
  const cut: P3 = [-0.42, -0.24, -0.28];
  const far: P3 = [0.42, 0.66, 0.34];
  const mesh = (f: Sdf, mat: THREE.Material, h: number) => {
    const o = new THREE.Mesh(skinOf(f, cut, far, h), mat);
    g.add(o);
    return o;
  };
  mesh(jacket, m.suit, 0.0125);
  mesh(lapel, m.lapel, 0.0105);
  mesh((x, y, z) => Math.max(body(x, y, z) + 0.022, -0.03 - y), m.shirt, 0.03);
  const collar = (s: number) => {
    const c = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.128,
        0.142,
        0.075,
        28,
        1,
        true,
        s > 0 ? 0.12 : Math.PI,
        Math.PI - 0.12,
      ),
      m.shirt,
    );
    (c.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    c.position.set(0, 0.592, 0.012);
    c.rotation.x = 0.16;
    g.add(c);
  };
  collar(1);
  collar(-1);
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.015, 16, 12), m.gold);
  const front = (y: number) => {
    let z = 0.4;
    for (let i = 0; i < 40; i++) z -= Math.max(0.0005, body(0, y, z)) * 0.8;
    return z;
  };
  button.position.set(0.03, 0.098, front(0.1) - 0.001);
  const pin = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 8, 24), m.gold);
  pin.position.set(0.17, 0.42, 0.158);
  pin.rotation.y = 0.75;
  g.add(button, pin);
  const knot = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.024, 0.065, 4), m.tie);
  knot.scale.z = 0.6;
  knot.rotation.set(-0.25, Math.PI / 4, 0, 'XYZ');
  knot.position.set(0, 0.566, 0.158);
  g.add(knot);

  // The tie: all the way down past his knees, nearly.
  const [L, W] = [36, 4];
  const TOP = 0.55;
  const LONG = 1.02;
  const tie = new THREE.PlaneGeometry(1, 1, W, L);
  const rest: { y: number; z: number; w: number }[] = [];
  let hang = 0;
  for (let i = 0; i <= L; i++) {
    const s = i / L;
    const y = TOP - s * LONG;
    const w = s > 0.94 ? 0.075 * (1 - (s - 0.94) / 0.06) : 0.027 + 0.048 * Math.min(1, s / 0.85);
    const z =
      y > 0.16
        ? Math.max(front(y) + 0.013, 0.15 - (0.55 - y) * 0.1)
        : Math.max(front(0.16) + 0.013 - (0.16 - y) * 0.12, 0);
    hang = z;
    rest.push({ y, z: hang, w });
  }
  const strip = new THREE.Mesh(tie, m.tie);
  strip.frustumCulled = false;
  g.add(strip);
  const pos = tie.attributes.position as THREE.BufferAttribute;
  const lay = (side: number, out: number) => {
    rest.forEach((r, i) => {
      const s = Math.max(0, i / L - 0.33) / 0.67;
      const a = side * s;
      for (let j = 0; j <= W; j++) {
        const u = (j / W) * 2 - 1;
        pos.setXYZ(
          i * (W + 1) + j,
          u * r.w * Math.cos(a) + Math.sin(a) * s * 0.55,
          r.y + Math.abs(a) * s * 0.12 + u * r.w * Math.sin(a) + out * s * s * 0.15,
          r.z - u * u * 0.012 + out * s * s * 0.5 + 0.012 * Math.sin(s * 9 + side * 4) * s,
        );
      }
    });
    pos.needsUpdate = true;
    tie.computeVertexNormals();
  };
  lay(0, 0);
  g.remove(strip);
  fuse(g);
  g.add(strip);
  return { group: g, lay };
}

/** An arm in a suit: soft cloth, a shirt cuff, a gold link. `upper` runs from the shoulder to the
 * elbow, `lower` from the wrist up to it. */
export function sleeve(m: TantrumMats, l0: number, l1: number) {
  const line = (len: number, at: [number, number][]) => {
    const c = new THREE.SplineCurve(at.map(([r, y]) => new THREE.Vector2(r, (y - 0.5) * len)));
    return new THREE.Mesh(new THREE.LatheGeometry(c.getPoints(14), 14), m.suit);
  };
  const upper = new THREE.Group();
  upper.add(
    line(l0, [
      [0.094, -0.06],
      [0.092, 0.25],
      [0.076, 0.7],
      [0.07, 1.02],
    ]),
  );
  const lower = new THREE.Group();
  lower.add(
    line(l1, [
      [0.0, 0.17],
      [0.066, 0.165],
      [0.07, 0.2],
      [0.066, 0.5],
      [0.07, 1.02],
    ]),
  );
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.071, 14, 10), m.suit);
  // A very small fist.
  const end = new THREE.Group();
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.052, 0.06, 14), m.shirt);
  const link = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), m.gold);
  link.position.set(0.05, 0, 0);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), m.skin);
  palm.scale.set(0.85, 1, 1.05);
  palm.position.y = -0.068;
  end.add(cuff, link, palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0135, 0.036, 3, 8), m.skin);
    f.position.set(0.03, -0.075 - 0.012 * Math.sin((i / 3) * Math.PI), 0.034 - i * 0.022);
    f.rotation.z = 0.25;
    end.add(f);
  }
  fuse(end);
  return { parts: [upper, joint, lower, end] as const };
}

/** A bare leg out of little shorts: a thin shin, a big knee, a sock held up by a garter. */
export function bareLeg(m: TantrumMats, l0: number, l1: number) {
  const pale = new THREE.MeshStandardMaterial({ color: '#edb996', roughness: 0.6 });
  const line = (len: number, at: [number, number][], mat: THREE.Material) =>
    new THREE.Mesh(
      new THREE.LatheGeometry(
        new THREE.SplineCurve(at.map(([r, y]) => new THREE.Vector2(r, (y - 0.5) * len))).getPoints(
          16,
        ),
        14,
      ),
      mat,
    );
  const upper = new THREE.Group();
  upper.add(
    line(
      l0,
      [
        [0.06, 0.2],
        [0.056, 0.6],
        [0.05, 1],
      ],
      pale,
    ),
    line(
      l0,
      [
        [0.12, -0.12],
        [0.138, 0.1],
        [0.152, 0.42],
        [0.146, 0.435],
        [0.05, 0.42],
      ],
      m.suit,
    ),
  );
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.073, 24, 16), pale);
  const lower = new THREE.Group();
  lower.add(
    line(
      l1,
      [
        [0.036, 0],
        [0.04, 0.2],
        [0.062, 0.6],
        [0.05, 0.85],
        [0.05, 1],
      ],
      pale,
    ),
    line(
      l1,
      [
        [0.047, 0],
        [0.05, 0.2],
        [0.062, 0.4],
        [0.068, 0.52],
        [0.072, 0.53],
        [0.07, 0.56],
        [0.058, 0.56],
      ],
      m.shirt,
    ),
  );
  const garter = new THREE.Mesh(new THREE.TorusGeometry(0.0675, 0.009, 8, 28), m.tie);
  garter.rotation.x = Math.PI / 2;
  garter.position.y = (0.5 - 0.5) * l1;
  lower.add(garter);
  // A few lonely hairs.
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.0022, 0.035, 5), m.shoe);
    h.position.set(Math.cos(a) * 0.066, (0.14 + (i % 3) * 0.07) * l1, Math.sin(a) * 0.066);
    h.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
    lower.add(h);
  }
  const end = new THREE.Group();
  const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.2, 8, 20), m.shoe);
  shoe.rotation.x = Math.PI / 2;
  shoe.scale.set(1.12, 1, 0.82);
  shoe.position.set(0, -0.014, 0.085);
  end.add(shoe);
  for (const g of [upper, lower]) fuse(g);
  return { parts: [upper, joint, lower, end] as const };
}
