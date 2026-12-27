/**
 * A big clear glass bubble round a robot's head (docs/specs/drive-robot-builder.md). Asked 2026-12-27:
 * "a big glass, transparent glass bubble around his head, like a proper space guy. Cosmonaut,
 * astronaut vibes." It takes in all of the head it is given, which has no antennas in there
 * (`covered` in head.ts; asked the same day: "you don't have the antennas like going through them. Same with
 * the bubble"). In the head's own space (head.ts): the neck ends at -0.216.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import { hang, ring, type Site, turned } from './kit';

/** Where it stands on the shoulders, and how wide its collar is. */
const FOOT = -0.2;
const COLLAR = 0.165;
const SMALLEST = 0.25;
export const BIGGEST = 0.34;

/** How high the middle of a bubble of radius r is, standing in the collar. */
const middle = (r: number) => FOOT + Math.sqrt(r * r - COLLAR * COLLAR);

/** The smallest bubble with everything on the head inside it, as far as one can be made. */
export function roomFor(head: THREE.Object3D): number {
  head.updateWorldMatrix(true, true);
  const into = head.matrixWorld.clone().invert();
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  let r = SMALLEST;
  head.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const at = o.geometry.attributes.position;
    m.multiplyMatrices(into, o.matrixWorld);
    for (let i = 0; i < at.count; i += 3) {
      v.fromBufferAttribute(at, i).applyMatrix4(m);
      // The neck is in the collar.
      if (v.y < -0.1) continue;
      while (r < BIGGEST && Math.hypot(v.x, v.y - middle(r), v.z) > r - 0.012) r += 0.005;
    }
  });
  return Math.min(r, BIGGEST);
}

/** Glass you see by its edge and by what shines in it. */
function glass(env: THREE.Texture | null) {
  const m = new THREE.MeshStandardMaterial({
    color: '#20160f',
    metalness: 0,
    roughness: 0.03,
    envMap: env,
    envMapIntensity: 2.4,
    transparent: true,
    depthWrite: false,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float edge = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.);
      outgoingLight += vec3(1., .82, .62) * edge * .5;
      diffuseColor.a = clamp(.035 + .5 * edge + dot(totalSpecular, vec3(.45)), 0., .92);
      #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => 'robot-bubble';
  return m;
}

/** Puts one round the head in `s.g`, on a metal collar; gives back its radius. */
export function glassBubble(s: Site): number {
  const r = roomFor(s.g);
  const y = middle(r);
  const open = Math.PI - Math.asin(COLLAR / r);
  const ball = mesh(
    new THREE.SphereGeometry(r, s.p.n(72), s.p.n(48), 0, Math.PI * 2, 0, open),
    glass(s.p.env),
    s.g,
  );
  ball.position.y = y;
  ball.renderOrder = 4;
  ball.userData.clear = true;
  const foot = hang(s.g, V(0, FOOT, 0), V(0, 1, 0));
  turned(
    s,
    foot,
    [
      [COLLAR - 0.012, -0.02],
      [COLLAR + 0.018, -0.02],
      [COLLAR + 0.024, -0.008],
      [COLLAR + 0.018, 0.014],
      [COLLAR - 0.004, 0.018],
      [COLLAR - 0.012, -0.02],
    ],
    s.p.worn(s.t.trim, false, 0.26),
    64,
  );
  ring(s, foot, COLLAR + 0.004, 0.007, 0.02, s.p.pad('#2b211b'));
  return r;
}
