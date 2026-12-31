/**
 * A star of old paint on the flank of a bike, laid over whatever is there (docs/specs/drive-bike-racers.md).
 */

import * as THREE from 'three';
import { clamp, ease, mix, noise } from '@/components/mothership/tailor';

const S = 512;
let tex: THREE.DataTexture | null = null;
const inside = (x: number, y: number) => {
  const f = (Math.PI * 2) / 5;
  let a = Math.atan2(x, y);
  a = Math.abs(a - Math.round(a / f) * f);
  const r = Math.hypot(x, y);
  const [px, py] = [Math.sin(a) * r, Math.cos(a) * r],
    [cx, cy] = [Math.sin(f / 2) * 0.42, Math.cos(f / 2) * 0.42],
    [dx, dy] = [cx, cy - 1];
  return (px * dy - (py - 1) * dx) / Math.hypot(dx, dy);
};
function paint() {
  if (tex) return tex;
  const d = new Uint8Array(S * S * 4);
  const [red, old, cream] = ['#a32a1c', '#b8523c', '#d9ccaa'].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const x = (i / (S - 1)) * 2 - 1,
        y = (j / (S - 1)) * 2 - 1;
      const deep = inside(x * 1.03, y * 1.03) + 0.006 * noise(x * 14, y * 14, 3);
      const big = noise(x * 3, y * 3, 1),
        mid = noise(x * 9, y * 9, 7),
        small = noise(x * 34, y * 34, 9);
      const rub = 0.42 * big + 0.5 * mid + 0.4 * small;
      const left = 1 - ease(rub, 0.42, 0.56);
      c.copy(red)
        .lerp(old, clamp(0.35 + 0.5 * big))
        .lerp(cream, 1 - ease(deep, 0.05, 0.058));
      d.set(
        [
          ...c
            .clone()
            .convertLinearToSRGB()
            .toArray()
            .map((k) => clamp(k) * 255),
          255 * ease(deep, 0, 0.012) * left * mix(0.85, 0.98, ease(mid, -0.4, 0.4)),
        ],
        (j * S + i) * 4,
      );
    }
  tex = new THREE.DataTexture(d, S, S);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
/** `side` 1 is its left (+x). z, y: the middle; r: how far the points reach. */
export function flankStar(
  bike: THREE.Object3D,
  side: 1 | -1,
  z0: number,
  y0: number,
  r: number,
  env: THREE.Texture | null,
  /** How many steps it is laid down in, each way. */
  n: number,
) {
  bike.updateMatrixWorld(true);
  const inv = bike.matrixWorld.clone().invert(),
    m = new THREE.Matrix4(),
    v = new THREE.Vector3();
  const far = new Float32Array(n * n).fill(-Infinity);
  const net = (k: number) => ((k / r + 1) / 2) * (n - 1);
  bike.traverse((o) => {
    if (
      !(o instanceof THREE.Mesh) ||
      o instanceof THREE.SkinnedMesh ||
      (o.material as THREE.Material).transparent
    )
      return;
    const p = o.geometry.getAttribute('position'),
      ix = o.geometry.index;
    m.multiplyMatrices(inv, o.matrixWorld);
    const q = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      q.set([net(-(v.z - z0) * side), net(v.y - y0), v.x * side], i * 3);
    }
    const N = ix ? ix.count : p.count;
    for (let t = 0; t < N; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => 3 * (ix ? ix.getX(t + k) : t + k));
      const [ax, ay, bx, by, cx, cy] = [q[a], q[a + 1], q[b], q[b + 1], q[c], q[c + 1]];
      if (Math.max(q[a + 2], q[b + 2], q[c + 2]) < 0.02) continue;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      const y1 = Math.min(n - 1, Math.max(ay, by, cy)),
        x1 = Math.min(n - 1, Math.max(ax, bx, cx));
      for (let j = Math.max(0, Math.ceil(Math.min(ay, by, cy))); j <= y1; j++)
        for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); i <= x1; i++) {
          const kb = ((i - ax) * (cy - ay) - (cx - ax) * (j - ay)) / area,
            kc = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / area;
          if (kb < -1e-6 || kc < -1e-6 || kb + kc > 1 + 1e-6) continue;
          const h = q[a + 2] + (q[b + 2] - q[a + 2]) * kb + (q[c + 2] - q[a + 2]) * kc;
          if (h > far[j * n + i]) far[j * n + i] = h;
        }
    }
  });
  const at: number[] = [],
    uv: number[] = [],
    id: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1,
        w = (j / (n - 1)) * 2 - 1;
      const h = far[j * n + i];
      at.push(Number.isFinite(h) ? (h + 0.004) * side : 0, y0 + w * r, z0 - u * r * side);
      uv.push(u / 2 + 0.5, w / 2 + 0.5);
    }
  const flat = (...k: number[]) => {
    const z = k.map((i) => far[i]);
    if (Math.max(...z) - Math.min(...z) < 0.05) id.push(...k);
  };
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      flat(a, a + 1, a + n);
      flat(a + 1, a + n + 1, a + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(id);
  g.computeVertexNormals();
  const o = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      map: paint(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      roughness: 0.6,
      metalness: 0.1,
      envMap: env,
      side: THREE.DoubleSide,
    }),
  );
  o.receiveShadow = true;
  bike.add(o);
}
