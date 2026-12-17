/**
 * Neon for the cars (docs/specs/garage.md, "Neon"). 2026-12-17: "then improve the cars with
 * neons". Any car body gets two things in one neon colour:
 *
 * - an underglow: a soft pool of light on the road beneath it, wider than the car;
 * - a neon outline: a thin bright rim traced round every painted panel (a shell pushed a hair
 *   out along the surface, drawn from behind, so only its edge shows round the silhouette).
 *
 * Off keeps the cars exactly as they were.
 */

import * as THREE from 'three';

import { NEONS, type NeonId } from '@/lib/art/drive-design';

const RIM_VERTEX = /* glsl */ `
uniform float uWidth;
void main() {
  vec3 p = position + normalize(normal) * uWidth;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const RIM_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
void main() {
  gl_FragColor = vec4(uColour, 1.0);
}
`;

/** The neon's colour, bright enough to bloom. */
export function neonColour(id: Exclude<NeonId, 'off'>): THREE.Color {
  const n = NEONS.find((x) => x.id === id);
  return new THREE.Color(n?.hex ?? '#ffb347').multiplyScalar(1.8);
}

/** The rim shell's material: the panel pushed out by `width` (its own units), back faces only. */
export function rimShellMaterial(colour: THREE.Color, width: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColour: { value: colour.clone() }, uWidth: { value: width } },
    vertexShader: RIM_VERTEX,
    fragmentShader: RIM_FRAGMENT,
    side: THREE.BackSide,
    toneMapped: false,
  });
}

let poolTex: THREE.DataTexture | null = null;
/** A soft rounded-rectangle pool of light, bright in the middle, made once. */
function poolTexture(): THREE.DataTexture {
  if (poolTex) return poolTex;
  const N = 64;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = Math.abs((x + 0.5) / N - 0.5) * 2;
      const v = Math.abs((y + 0.5) / N - 0.5) * 2;
      // A squircle falloff: flat across the middle, soft at the edges.
      const d = Math.min(1, (u ** 4 + v ** 4) ** 0.25);
      const a = (1 - d) ** 1.6;
      const i = (y * N + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(a * 255);
    }
  poolTex = new THREE.DataTexture(data, N, N);
  poolTex.needsUpdate = true;
  return poolTex;
}

/** Whether a mesh is a painted panel (the hull's own finish: physical, not glass). */
function isPanel(o: THREE.Object3D): o is THREE.Mesh {
  if (!(o instanceof THREE.Mesh)) return false;
  const m = o.material;
  return (
    m instanceof THREE.MeshPhysicalMaterial && !m.transparent && o.geometry.hasAttribute('normal')
  );
}

/**
 * Light a car's group with neon. Returns the parts added, so a test can see them; they are
 * disposed with the vehicle (they are ordinary children of its group).
 */
export function addNeon(
  group: THREE.Group,
  id: NeonId,
): { pool: THREE.Mesh | null; rims: THREE.Mesh[] } {
  if (id === 'off') return { pool: null, rims: [] };
  const colour = neonColour(id);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());

  // The rims: one shell per painted panel, a constant ~3 cm out whatever the panel's scale.
  const rims: THREE.Mesh[] = [];
  const panels: THREE.Mesh[] = [];
  group.traverse((o) => {
    if (isPanel(o)) panels.push(o);
  });
  const scale = new THREE.Vector3();
  for (const p of panels) {
    p.getWorldScale(scale);
    const s = Math.max(1e-3, (Math.abs(scale.x) + Math.abs(scale.y) + Math.abs(scale.z)) / 3);
    const rim = new THREE.Mesh(p.geometry, rimShellMaterial(colour, 0.028 / s));
    rim.userData.neonRim = true;
    rim.renderOrder = 3;
    p.add(rim);
    rims.push(rim);
  }

  // The underglow, on the road (the car's group stands on it at y = 0).
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(size.x * 1.7 + 0.6, size.z * 1.25 + 0.6),
    new THREE.MeshBasicMaterial({
      color: colour.clone().multiplyScalar(0.6),
      map: poolTexture(),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(centre.x - group.position.x, 0.03, centre.z - group.position.z);
  pool.userData.neonPool = true;
  group.add(pool);
  return { pool, rims };
}
