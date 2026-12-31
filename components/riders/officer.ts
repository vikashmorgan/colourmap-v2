/**
 * The Comrade (docs/specs/drive-bike-racers.md): an ochre robot with one round eye, an officer's cap and a long
 * open army coat, its tails blown back by the ride.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';

const smooth = THREE.MathUtils.smoothstep;
const choice: RobotChoice = {
  cut: 'army',
  hands: 'two paints',
  discs: false,
  cloth: 'officer',
  body: 'shield',
  army: { kind: 'greatcoat' },
  head: {
    skull: 'block',
    face: 'lone',
    ears: 'dome',
    hat: 'peaked',
    tilt: 'straight',
    neck: 'bellows',
    tone: {
      plate: '#a5772c',
      second: '#4a3a2c',
      dark: '#2a1f19',
      trim: '#8a7f73',
      pad: '#2a1d16',
      light: '#ff5a12',
      painted: true,
    },
  },
};
export function officer(env: THREE.Texture | null, fine: boolean): Dressed {
  const d = rebelRobot('plain', env, choice, fine);
  d.close?.();
  d.sway(0, 0);
  // The two halves under the waist are the ones the walk shears by hand.
  const tails = d.chest.children.filter((o) => !o.matrixAutoUpdate);
  const old = d.drape?.bind(d),
    sway = d.sway.bind(d);
  let time = 0;
  const cloth = tails.flatMap((t, i) => {
    const out: { geo: THREE.BufferGeometry; was: Float32Array; s: number }[] = [];
    t.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        const geo = o.geometry.clone();
        o.geometry = geo;
        // It is bent anew each frame, so the page keeps its copy (components/space/spare.ts).
        for (const a of [geo.attributes.position, geo.attributes.normal])
          (a as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
        o.frustumCulled = false;
        out.push({ geo, was: Float32Array.from(geo.attributes.position.array), s: i ? -1 : 1 });
      }
    });
    return out;
  });
  return {
    ...d,
    sway: (t, w) => {
      time = t;
      sway(t, w);
    },
    drape: () => {
      old?.();
      for (const t of tails) t.matrix.makeRotationX(-d.chest.rotation.x - d.hips.rotation.x);
      for (const { geo, was, s } of cloth) {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const [x, y, z] = [was[i * 3], was[i * 3 + 1], was[i * 3 + 2]];
          const q = Math.max(0, -y - 0.02),
            e = smooth(q, 0, 0.4),
            w = smooth(q, 0.05, 0.6);
          const flap = 0.05 * w * Math.sin(q * 13 - time * 10 + s + z * 5);
          const f = z + 0.17; // from the slit behind (0) to the open front (0.34)
          p.setXYZ(
            i,
            x + s * (0.19 * smooth(q, 0, 0.28) + 0.3 * q + 0.62 * f * e * (0.5 + q)) + 0.4 * flap,
            y < -0.02
              ? -0.02 - 0.3 * q * (1 - e) + 0.5 * q * e + f * 0.85 * e * (0.3 + q) + 1.3 * flap
              : y,
            z * (1 - 0.45 * e) - 1.5 * q * (0.25 + 0.75 * e),
          );
        }
        p.needsUpdate = true;
        geo.computeVertexNormals();
      }
    },
  };
}
