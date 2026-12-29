/**
 * Arkady Zlatov, the oligarch of Mars (docs/specs/drive-oligarch.md). Asked 2026-12-29: "Big fur jacket and
 * gold chain. Gold teeth." An invented man with an invented name, and plainly a machine.
 */

import * as THREE from 'three';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { join, mesh } from '@/components/pirates/paint';
import type { Tone } from '@/components/robots/kit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Polished steel, with gold wherever others have brass. */
export const ZLATOV_TONE: Tone = {
  plate: '#b4aea4',
  second: '#2a2422',
  dark: '#1c1716',
  trim: '#e0a23a',
  pad: '#1c1210',
  light: null,
  painted: false,
  chrome: true,
};

/** The front of his bare chest at (x, y): his coat is not asked. */
function chestAt(chest: THREE.Object3D) {
  chest.updateWorldMatrix(true, true);
  const skin: THREE.Mesh[] = [];
  chest.traverse((o) => {
    if (o instanceof THREE.Mesh && !String(o.userData.part ?? '').startsWith('army')) skin.push(o);
  });
  const ray = new THREE.Raycaster();
  const ahead = V(0, 0, -1).transformDirection(chest.matrixWorld);
  return (x: number, y: number) => {
    ray.set(chest.localToWorld(V(x, y, 1)), ahead);
    const [hit] = ray.intersectObjects(skin, false);
    return hit ? chest.worldToLocal(hit.point.clone()).z : 0.1;
  };
}

/** A chain of flat, heavy links, from under the collar down to `low` and up again. */
export function goldChain(b: Fitted, low = 0.32) {
  const { p } = b.site;
  const gold = p.worn('#e0a23a', false, 0.18);
  const z = chestAt(b.chest);
  const g = new THREE.Group();
  const way = Array.from({ length: 25 }, (_, i) => {
    const k = i / 12 - 1;
    const x = k * 0.175;
    const y = low + (0.57 - low) * Math.abs(k) ** 1.9;
    return V(x, y, z(x, y) + 0.017);
  });
  // It hangs over hollows; it does not go into them.
  for (let pass = 0; pass < 3; pass++)
    for (let i = 1; i < way.length - 1; i++)
      way[i].z = Math.max(way[i].z, (way[i - 1].z + way[i + 1].z) / 2);
  const curve = new THREE.CatmullRomCurve3(way);
  const n = Math.round(curve.getLength() / 0.0305);
  for (let i = 0; i <= n; i++) {
    const link = mesh(new THREE.TorusGeometry(0.019, 0.0074, p.n(12), p.n(26)), gold, g);
    link.scale.set(1.25, 1, 1);
    link.position.copy(curve.getPointAt(i / n));
    // Along the chain, and lying on him, every second one turned a little out.
    const x = curve.getTangentAt(i / n);
    const out = V(link.position.x * 0.8, 0, 0.2).normalize();
    out.addScaledVector(x, -out.dot(x)).normalize();
    link.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(x, out.clone().cross(x), out),
    );
    link.rotateX(i % 2 ? 0.75 : -0.35);
  }
  b.chest.add(join(g));
}

/** Gold on his fingers: broad bands, and one with a black stone on each hand. */
export function goldRings(b: Fitted) {
  const { p } = b.site;
  const gold = p.worn('#e0a23a', false, 0.18);
  b.arms.forEach(({ tip }, i) => {
    const side = i ? -1 : 1;
    const g = new THREE.Group();
    // His first, second and last finger, half way down the first bone.
    for (const [k, z] of [0.0335, 0.0113, -0.0331].entries()) {
      const band = new THREE.Group();
      band.position.set(-side * 0.003, -0.137, z * 1.03);
      band.rotation.set(-z * 1.4, 0, -side * 0.25);
      g.add(band);
      const hoop = mesh(new THREE.TorusGeometry(0.0125, 0.0042, p.n(10), p.n(26)), gold, band);
      hoop.rotation.x = Math.PI / 2;
      hoop.scale.z = 1.35;
      if (k !== 1) continue;
      const seat = mesh(new THREE.CylinderGeometry(0.0105, 0.0085, 0.007, p.n(20)), gold, band);
      seat.rotation.z = -side * (Math.PI / 2);
      seat.position.x = side * 0.0165;
      const stone = mesh(new THREE.SphereGeometry(0.0082, p.n(18), p.n(12)), p.black(), band);
      stone.position.x = side * 0.0195;
      stone.scale.x = 0.6;
    }
    tip.add(join(g));
  });
}

export const ZLATOV: RobotChoice = {
  head: {
    skull: 'bell',
    face: 'glass',
    ears: 'pebble',
    jaw: 'gold',
    neck: 'bellows',
    // No aerial.
    covered: true,
    tone: ZLATOV_TONE,
  },
  army: { kind: 'sable' },
  body: 'shield',
  cut: 'army',
  cloth: 'leather',
  hands: 'two paints',
  discs: false,
  extra: (b) => {
    goldChain(b);
    goldRings(b);
    // The coat is big, so his head is too.
    b.head.scale.setScalar(1.14);
    return () => {};
  },
};
