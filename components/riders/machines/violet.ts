/**
 * The alien guitarist's machine (docs/specs/drive-bike-racers.md, "The six"): the long pointed Wanderer
 * without its rolls, in the violet of his hair, with a few thin fins and warm yellow dots of light.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { join } from '@/components/pirates/paint';
import { type BikeView, V } from '@/components/ride/bike-kit';
import { wanderer } from '@/components/ride/bikes/wanderer';
import type { BikeCoat } from '@/lib/art/bikes';

const DOT = '#ffc647';
/** From the root of a fin to its tip. */
const WEB = ['#5a3c8c', '#a05aa0', '#e08a8a'].map((c) => new THREE.Color(c));
const webAt = (u: number) =>
  u < 0.5 ? WEB[0].clone().lerp(WEB[1], u * 2) : WEB[1].clone().lerp(WEB[2], u * 2 - 1);

type Along = (t: number) => THREE.Vector3;
const between =
  (a: THREE.Vector3, b: THREE.Vector3): Along =>
  (t) =>
    a.clone().lerp(b, t);

export function violet(env: THREE.Texture | null, fine: boolean, coat: BikeCoat): BikeView {
  const v = wanderer(env, fine, coat, false);
  const own = new THREE.Group();
  const bone = new THREE.MeshStandardMaterial({ color: '#5a3c8c', roughness: 0.5, envMap: env });
  const skin = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    side: THREE.DoubleSide,
    envMap: env,
    emissive: '#5a2c50',
    emissiveIntensity: 0.25,
  });
  const lit = new THREE.MeshBasicMaterial({
    color: new THREE.Color(DOT).multiplyScalar(1.9),
  });
  const ball = new THREE.SphereGeometry(1, fine ? 14 : 8, fine ? 10 : 6);
  const glows = new THREE.Group();
  const dot = (p: THREE.Vector3, r: number, shines: boolean) => {
    const o = new THREE.Mesh(ball.clone(), lit);
    o.position.copy(p);
    o.scale.setScalar(r);
    own.add(o);
    if (!shines) return;
    const s = glowSprite(DOT, r * 9, 0.45);
    s.position.copy(p);
    glows.add(s);
  };

  /** `n` thin bones that bow out from foot to tip, a web between each two, a light on every tip. */
  const fin = (foot: Along, tip: Along, bow: THREE.Vector3, n: number, r: number) => {
    const bones = Array.from({ length: n }, (_, i) => {
      const [a, c] = [foot(i / (n - 1)), tip(i / (n - 1))];
      dot(c, 0.014, fine || i % 2 === 0);
      return new THREE.QuadraticBezierCurve3(a, a.clone().add(c).multiplyScalar(0.5).add(bow), c);
    });
    const [rows, across, round] = fine ? [22, 10, 10] : [10, 5, 5];
    for (const b of bones) {
      const tube = new THREE.TubeGeometry(b, rows, 1, round);
      const at = tube.attributes.position;
      const q = V(0, 0, 0);
      for (let i = 0; i <= rows; i++) {
        const u = i / rows;
        const mid = b.getPointAt(u);
        const thick = r * (0.08 + 0.92 * (1 - u) ** 0.9);
        for (let j = 0; j <= round; j++) {
          const k = i * (round + 1) + j;
          q.fromBufferAttribute(at, k).sub(mid).multiplyScalar(thick).add(mid);
          at.setXYZ(k, q.x, q.y, q.z);
        }
      }
      own.add(new THREE.Mesh(tube, bone));
    }
    for (let i = 0; i < n - 1; i++) {
      const [at, colour, index]: number[][] = [[], [], []];
      for (let j = 0; j <= across; j++)
        for (let k = 0; k <= rows; k++) {
          const x = j / across;
          // Its edge hangs in between two tips.
          const u = (k / rows) * (1 - 0.2 * Math.sin(Math.PI * x) ** 0.7);
          const p = bones[i].getPoint(u).lerp(bones[i + 1].getPoint(u), x);
          at.push(...p);
          const pleat = 0.8 + 0.2 * Math.cos(x * Math.PI * 6);
          colour.push(...webAt(u).multiplyScalar(pleat));
          if (j === across || k === rows) continue;
          const o = j * (rows + 1) + k;
          index.push(o, o + 1, o + rows + 1, o + 1, o + rows + 2, o + rows + 1);
        }
      const web = new THREE.BufferGeometry();
      web.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      web.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
      web.setIndex(index);
      web.computeVertexNormals();
      own.add(new THREE.Mesh(web, skin));
    }
  };
  const arch = (t: number) => Math.sin(Math.PI * (0.25 + 0.6 * t));
  for (const x of [1, -1]) {
    // Raised at the tail, flat and low beside the nose, and behind the footboards.
    fin(
      between(V(x * 0.13, 0.98, -1.68), V(x * 0.03, 1.1, -2.14)),
      (t) => V(x * (0.42 - 0.04 * t), 1.02 + 0.5 * arch(t), -2.2 - 0.6 * t),
      V(-x * 0.02, 0.09, 0.06),
      6,
      0.011,
    );
    fin(
      between(V(x * 0.33, 0.6, 1.95), V(x * 0.37, 0.66, 1.2)),
      (t) => V(x * (0.44 + 0.4 * arch(t)), 0.56 - 0.05 * t, 1.5 - 0.72 * t),
      V(x * 0.04, 0.05, 0.05),
      5,
      0.009,
    );
    fin(
      between(V(x * 0.22, 0.4, -0.7), V(x * 0.24, 0.52, -1.25)),
      (t) => V(x * (0.5 + 0.22 * arch(t)), 0.42 + 0.1 * t, -1.25 - 0.62 * t),
      V(x * 0.04, 0.05, 0.05),
      5,
      0.009,
    );
  }

  // Rows of dots laid on the bodywork itself, found by a ray from the side.
  v.group.updateMatrixWorld(true);
  const solid: THREE.Mesh[] = [];
  v.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial)) return;
    if (!o.material.transparent) solid.push(o);
  });
  const ray = new THREE.Raycaster();
  const lay = (from: THREE.Vector3, way: THREE.Vector3, r: number) => {
    ray.set(from, way.normalize());
    const hit = ray.intersectObjects(solid, false)[0];
    if (hit) dot(hit.point, r, fine);
  };
  for (const x of [1, -1]) {
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      lay(V(x * 1.2, 1.35 + 0.18 * t, 2.2 - 1.55 * t), V(-x, -0.95, 0), 0.012 + 0.008 * t);
    }
    for (let i = 0; i < 4; i++)
      lay(V(x * 1.2, 1 + 0.05 * i, -1.2 - 0.19 * i), V(-x, 0, 0), 0.017 - 0.002 * i);
  }
  v.group.add(join(own), glows);
  return v;
}
