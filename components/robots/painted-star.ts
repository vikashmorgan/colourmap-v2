/**
 * A big red star painted on a robot's chest or on the back of what it wears (docs/specs/drive-army-coats.md).
 * Asked 2026-12-29: "a painted star on the torso or on the back of the jackets of some of the communist
 * workers. That looks a bit faded, like old paint", "big and centered". Paint has no thickness: it lies on
 * every fold and edge of what it was painted on, and has gone where that was rubbed.
 */

import * as THREE from 'three';
import { clamp, ease, mix, noise } from '@/components/mothership/tailor';

export type StarPlace = 'chest' | 'back';
/** Its middle over the waist, and how far its points reach (m). */
const AT = { chest: { y: 0.365, r: 0.17 }, back: { y: 0.322, r: 0.262 } } as const;
/** Clear of the cloth by so much (m), and a step deeper than this is a gap no brush paints over. */
const OFF = 0.0022;
const STEP = 0.035;

const SIDE = 256;
let paint: THREE.DataTexture | null = null;
/** How far inside a star with its points at 1 a place is; under 0 it is outside. */
function inside(x: number, y: number) {
  const fifth = (Math.PI * 2) / 5;
  let a = Math.atan2(x, y);
  a = Math.abs(a - Math.round(a / fifth) * fifth);
  const r = Math.hypot(x, y);
  // One edge of it runs from a point (0, 1) to the corner between two points.
  const [px, py] = [Math.sin(a) * r, Math.cos(a) * r];
  const [cx, cy] = [Math.sin(fifth / 2) * 0.42, Math.cos(fifth / 2) * 0.42];
  const [dx, dy] = [cx, cy - 1];
  return (-(px * dy - (py - 1) * dx) / Math.hypot(dx, dy)) * -1;
}

/** Old red paint through a stencil: sun-bleached, thin in streaks, chipped most along its edge. */
function starTexture() {
  if (paint) return paint;
  const data = new Uint8Array(SIDE * SIDE * 4);
  const [fresh, bleached, dirt] = ['#8f2018', '#a84634', '#43211a'].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  for (let j = 0; j < SIDE; j++)
    for (let i = 0; i < SIDE; i++) {
      const [x, y] = [(i / (SIDE - 1)) * 2 - 1, (j / (SIDE - 1)) * 2 - 1];
      const rough = 0.012 * noise(x * 14, y * 14, 3) + 0.008 * noise(x * 40, y * 40, 5);
      const deep = inside(x * 1.03, y * 1.03) + rough;
      const big = noise(x * 3.2, y * 3.2, 1);
      const mid = noise(x * 9, y * 9, 7);
      const small = noise(x * 34, y * 34, 9);
      const streak = noise(x * 26, y * 2.2, 11);
      // Bare where all of these meet, sooner near the edge.
      // The five points keep theirs, or it would look crooked from afar.
      const tip = ease(Math.hypot(x, y), 0.36, 0.62);
      const rub =
        (0.5 * big + 0.55 * mid + 0.42 * small) * mix(1, 0.6, tip) +
        0.3 * (1 - ease(deep, 0, 0.16)) * (1 - tip);
      const left = 1 - ease(rub, 0.3, 0.5);
      const thin = mix(0.66, 0.95, ease(streak + 0.6 * mid, -0.5, 0.6));
      c.copy(fresh).lerp(bleached, clamp(0.55 + 0.55 * big + 0.4 * streak));
      c.lerp(dirt, 0.4 * ease(small - 0.4 * big, 0.2, 0.8));
      data.set(
        [
          ...c
            .convertLinearToSRGB()
            .toArray()
            .map((k) => clamp(k) * 255),
          255 * ease(deep, 0, 0.018) * left * thin,
        ],
        (j * SIDE + i) * 4,
      );
    }
  paint = new THREE.DataTexture(data, SIDE, SIDE);
  paint.magFilter = THREE.LinearFilter;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  paint.generateMipmaps = true;
  paint.anisotropy = 4;
  paint.colorSpace = THREE.SRGBColorSpace;
  paint.needsUpdate = true;
  return paint;
}

/**
 * How far what is on the chest stands out at each place of a square net, seen from in front or behind:
 * every triangle is laid on the net, and the furthest out stays.
 */
function pressed(
  chest: THREE.Object3D,
  but: THREE.Object3D[],
  way: 1 | -1,
  { y: mid, r }: { y: number; r: number },
  n: number,
  fur = false,
) {
  chest.updateWorldMatrix(true, true);
  const into = chest.matrixWorld.clone().invert();
  const far = new Float32Array(n * n).fill(Number.NEGATIVE_INFINITY);
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  // From metres to places on the net; from behind, left is right.
  const net = (k: number) => ((k / r + 1) / 2) * (n - 1);
  const lay = (mesh: THREE.Mesh) => {
    const at = mesh.geometry.getAttribute('position');
    const { index } = mesh.geometry;
    m.multiplyMatrices(into, mesh.matrixWorld);
    const q = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(m);
      q.set([net(v.x * way), net(v.y - mid), v.z * way], i * 3);
    }
    const many = index ? index.count : at.count;
    for (let t = 0; t < many; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => 3 * (index ? index.getX(t + k) : t + k));
      const [ax, ay, bx, by, cx, cy] = [q[a], q[a + 1], q[b], q[b + 1], q[c], q[c + 1]];
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      const [x0, x1] = [Math.max(0, Math.ceil(Math.min(ax, bx, cx))), Math.max(ax, bx, cx)];
      const [y0, y1] = [Math.max(0, Math.ceil(Math.min(ay, by, cy))), Math.max(ay, by, cy)];
      for (let j = y0; j <= Math.min(n - 1, y1); j++)
        for (let i = x0; i <= Math.min(n - 1, x1); i++) {
          const kb = ((i - ax) * (cy - ay) - (cx - ax) * (j - ay)) / area;
          const kc = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / area;
          if (kb < -1e-6 || kc < -1e-6 || kb + kc > 1 + 1e-6) continue;
          const z = q[a + 2] + (q[b + 2] - q[a + 2]) * kb + (q[c + 2] - q[a + 2]) * kc;
          if (z > far[j * n + i]) far[j * n + i] = z;
        }
    }
  };
  const seek = (o: THREE.Object3D) => {
    if (but.includes(o)) return;
    if (o instanceof THREE.Mesh && (o.userData.part === 'army fur') === fur) lay(o);
    o.children.forEach(seek);
  };
  seek(chest);
  return far;
}

/** How high the fur stands over the cloth where the star goes, or 0: on fur it lies on the hair. */
function pile(cloth: Float32Array, hair: Float32Array): number {
  const high = [...hair].map((z, i) => z - cloth[i]).filter((d) => Number.isFinite(d) && d > 0);
  if (high.length < hair.length / 3) return 0;
  return 0.8 * high.sort((a, b) => a - b)[Math.floor(high.length / 2)];
}

/** Paints it on whatever is on the chest now, but for `but`: its arms and its head. */
export function paintStar(
  chest: THREE.Object3D,
  but: THREE.Object3D[],
  place: StarPlace,
  env: THREE.Texture | null,
  fine = true,
): THREE.Mesh | null {
  const way = place === 'chest' ? 1 : -1;
  const n = fine ? 110 : 56;
  const { r, y: mid } = AT[place];
  const far = pressed(chest, but, way, AT[place], n);
  const lift = OFF + pile(far, pressed(chest, but, way, AT[place], n, true));
  const [at, uv, index]: number[][] = [[], [], []];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [u, w] = [i / (n - 1), j / (n - 1)];
      const z = far[j * n + i];
      at.push(
        (u * 2 - 1) * r * way,
        mid + (w * 2 - 1) * r,
        Number.isFinite(z) ? (z + lift) * way : 0,
      );
      uv.push(u, w);
    }
  const flat = (...k: number[]) => {
    // Nothing is painted outside its lines.
    const on = (i: number) =>
      inside(((i % n) / (n - 1)) * 2 - 1, (Math.floor(i / n) / (n - 1)) * 2 - 1) > -0.05;
    if (!k.some(on)) return;
    const z = k.map((i) => far[i]);
    if (Math.max(...z) - Math.min(...z) < STEP) index.push(...k);
  };
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      flat(a, a + 1, a + n);
      flat(a + 1, a + n + 1, a + n);
    }
  if (!index.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const star = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      map: starTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      roughness: 0.85,
      metalness: 0,
      envMap: env,
      envMapIntensity: 0.6,
    }),
  );
  star.receiveShadow = true;
  star.userData.part = 'painted star';
  chest.add(star);
  return star;
}

/** Clear of a coat that is drawn in big cells (m). */
const CLEAR = 0.012;

/** For a body that is drawn as one shape (components/town/statue.ts): every painted star on it as a thing
 * of its own, cut out where its paint has gone, in cells this wide (m). */
export function solidStars(body: THREE.Object3D, cell: number) {
  body.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.part !== 'painted star') return;
    const { position: at, uv } = o.geometry.attributes;
    const { data } = starTexture().image as { data: Uint8Array };
    const colour = new Float32Array(at.count * 3);
    const there: boolean[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < at.count; i++) {
      const [x, y] = [uv.getX(i), uv.getY(i)].map((k) => Math.round(k * (SIDE - 1)));
      const [r, g, b, a] = data.subarray((y * SIDE + x) * 4, (y * SIDE + x) * 4 + 4);
      c.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace).toArray(colour, i * 3);
      there.push(a > 90);
      at.setZ(i, at.getZ(i) + CLEAR * Math.sign(at.getZ(i)));
    }
    const from = (o.geometry.index as THREE.BufferAttribute).array;
    const index: number[] = [];
    for (let i = 0; i < from.length; i += 3) {
      const three = [from[i], from[i + 1], from[i + 2]];
      if (three.every((k) => there[k])) index.push(...three);
    }
    o.geometry.setIndex(index);
    o.geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    o.material = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0 });
    o.userData.cell = cell;
  });
}
