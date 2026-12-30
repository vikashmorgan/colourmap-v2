/**
 * Leather fringes that always hang (docs/specs/drive-groovy-clothes.md): each strand is rooted on the
 * clothes and falls straight down from there, however the arm it is sewn on is held, and trails a
 * little behind when the arm moves. All in the shader, so nobody has to move them.
 */

import * as THREE from 'three';

/** Where a strand grows, which way it leaves the cloth, and how long it is (m). */
export interface Strand {
  root: THREE.Vector3;
  out: THREE.Vector3;
  long: number;
  /** How far it stands out from the cloth, of its length; the rest of it falls. */
  stand?: number;
  /** Half its width at the root (m). */
  wide?: number;
}

const STAND = 0.34;
const WIDE = 0.0042;

/** Strands as one shape, hanging down their own -y, for as long as nothing turns them. */
export function strands(list: Strand[], tone: string, bends: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const root: number[] = [];
  const way: number[] = [];
  const index: number[] = [];
  const base = new THREE.Color(tone);
  const c = new THREE.Color();
  list.forEach(({ root: r, out, long, stand = STAND, wide = WIDE }, s) => {
    const o = out.clone().normalize();
    // Turned half away, so that it is seen from the front as well as from the side.
    const side = new THREE.Vector3(o.z + o.x, 0, o.z - o.x).normalize();
    const own = Math.sin(s * 91.7) * 0.5 + 0.5;
    const first = pos.length / 3;
    for (let j = 0; j <= bends; j++) {
      const t = j / bends;
      const w = wide * (1 - 0.45 * t);
      c.copy(base).multiplyScalar(0.78 + 0.36 * own + 0.12 * t);
      for (const e of [-1, 1]) {
        const p = r
          .clone()
          .addScaledVector(o, long * stand * t * (1 - 0.5 * t))
          .addScaledVector(side, e * w);
        pos.push(p.x, p.y - long * t, p.z);
        nor.push(o.x, o.y, o.z);
        col.push(c.r, c.g, c.b);
        root.push(r.x + side.x * e * w, r.y, r.z + side.z * e * w);
        way.push(
          ...o
            .clone()
            .multiplyScalar(stand * (1 - 0.5 * t))
            .toArray(),
          long * t,
        );
      }
      if (j === 0) continue;
      const a = first + j * 2;
      index.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aRoot', new THREE.Float32BufferAttribute(root, 3));
  g.setAttribute('aWay', new THREE.Float32BufferAttribute(way, 4));
  g.setIndex(index);
  return g;
}

/** How fast a strand comes to rest (1/s), and how far it may trail (of its length). */
const REST = 7;
const TRAIL = 0.7;

/** How far strands trail when their root moves `v` metres a second: behind it, never further than TRAIL. */
export const trail = (v: THREE.Vector3) => v.clone().multiplyScalar(-0.28).clampLength(0, TRAIL);

/** Sews them on, and lets them hang. */
export function fringe(
  on: THREE.Object3D,
  list: Strand[],
  tone: string,
  env: THREE.Texture | null,
  fine = true,
): THREE.Mesh {
  const few = fine ? list : list.filter((_, i) => i % 2 === 0);
  const drag = { value: new THREE.Vector3() };
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: new THREE.Color().setScalar(0.8),
    roughness: 1,
    envMap: env,
    envMapIntensity: 0.6,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDrag = drag;
    s.vertexShader =
      `attribute vec3 aRoot;\nattribute vec4 aWay;\nuniform vec3 uDrag;\n${s.vertexShader}`.replace(
        '#include <begin_vertex>',
        `mat3 turnBack = inverse(mat3(modelMatrix));
      float t = aWay.w;
      vec3 fall = normalize(turnBack * normalize(vec3(0., -1., 0.) + uDrag * smoothstep(0., .16, t)));
      vec3 transformed = aRoot + fall * t + aWay.xyz * t;`,
      );
    // A strand has no back: both sides of it take the light like the cloth it hangs on.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);',
    );
  };
  m.customProgramCacheKey = () => 'fringe';
  const mesh = new THREE.Mesh(strands(few, tone, fine ? 5 : 3), m);
  mesh.userData.part = 'fringe';
  // For a still picture: how far they trail, given by hand.
  mesh.userData.drag = drag;
  mesh.castShadow = true;
  let last = 0;
  const [was, now] = [new THREE.Vector3(), new THREE.Vector3()];
  mesh.onBeforeRender = () => {
    const t = performance.now() / 1000;
    const dt = t - last;
    // Drawn twice in one moment, by a mirror or a second picture: nothing has moved.
    if (last && dt < 0.004) return;
    now.set(0, -0.2, 0).applyMatrix4(mesh.matrixWorld);
    // After a pause or a jump they simply hang.
    const v = now.clone().sub(was).divideScalar(dt);
    if (!last || dt > 0.25 || v.length() > 14) drag.value.set(0, 0, 0);
    else drag.value.lerp(trail(v), 1 - Math.exp(-REST * dt));
    was.copy(now);
    last = t;
  };
  on.add(mesh);
  return mesh;
}
