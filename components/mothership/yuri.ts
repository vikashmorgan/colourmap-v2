/**
 * Yuri, the bad guy of Mars, a robot oligarch (docs/specs/drive-yuri.md). Asked 2026-12-29: "Big fur jacket and
 * gold chain. Gold teeth." An invented man with an invented name, and plainly a machine.
 */

import * as THREE from 'three';
import { letGo } from '@/components/dali/solids';
import type { Dressed } from '@/components/mothership/cowboy';
import { ARM, reach } from '@/components/mothership/lantern-suit';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { join, mesh } from '@/components/pirates/paint';
import { type Shop, shop, type Tone, turned } from '@/components/robots/kit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Polished steel, with gold wherever others have brass. */
export const YURI_TONE: Tone = {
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

/** How far each finger is bent at its root, first to last, as `frameHand` bends them. */
const BENT = {
  open: [0, 1, 2, 3].map((i) => 0.245 * (1 + i * 0.05)),
  fist: [0.14, 0.644, 0.644, 0.644],
};

/** Gold on his fingers: broad bands, and one with a black stone on each hand. */
export function goldRings(b: Pick<Fitted, 'arms'>, p: Shop, hand: keyof typeof BENT = 'open') {
  const gold = p.worn('#e0a23a', false, 0.18);
  b.arms.forEach(({ tip }, i) => {
    const side = i ? -1 : 1;
    for (const o of tip.children.filter((c) => c.userData.part === 'rings')) {
      letGo(o);
      o.removeFromParent();
    }
    const g = new THREE.Group();
    // His first, second and last finger, half way down the first bone.
    for (const finger of [0, 1, 3]) {
      const z = 0.0335 - finger * 0.0222;
      const bend = BENT[hand][finger];
      const band = new THREE.Group();
      band.position.set(-side * 0.0175 * Math.sin(bend), -0.12 - 0.0175 * Math.cos(bend), z * 1.03);
      band.rotation.set(-z * 1.4, 0, -side * bend);
      g.add(band);
      const hoop = mesh(new THREE.TorusGeometry(0.0125, 0.0042, p.n(10), p.n(26)), gold, band);
      hoop.rotation.x = Math.PI / 2;
      hoop.scale.z = 1.35;
      if (finger !== 1) continue;
      const seat = mesh(new THREE.CylinderGeometry(0.0105, 0.0085, 0.007, p.n(20)), gold, band);
      seat.rotation.z = -side * (Math.PI / 2);
      seat.position.x = side * 0.0165;
      const stone = mesh(new THREE.SphereGeometry(0.0082, p.n(18), p.n(12)), p.black(), band);
      stone.position.x = side * 0.0195;
      stone.scale.x = 0.6;
    }
    join(g);
    g.userData.part = 'rings';
    tip.add(g);
  });
}

export const YURI: RobotChoice = {
  head: {
    skull: 'bell',
    face: 'glass',
    ears: 'pebble',
    jaw: 'gold',
    neck: 'bellows',
    // No aerial.
    covered: true,
    tone: YURI_TONE,
  },
  army: { kind: 'sable' },
  body: 'shield',
  cut: 'army',
  cloth: 'leather',
  hands: 'two paints',
  discs: false,
  extra: (b) => {
    goldChain(b);
    goldRings(b, b.site.p);
    // The coat is big, so his head is too.
    b.head.scale.setScalar(1.14);
    return () => {};
  },
};

/* ── How he stands ─────────────────────────────────────────── */

/** Asked 2026-12-29: a bat "that he carries on his shoulder, but not always, sometimes, or arms crossed like
 * strong man". */
export type Stance = 'easy' | 'crossed' | 'bat';

/** His bat: old dark wood along +z, 0 in the middle of his fist, with gold at both ends of the grip. */
function bat(p: Shop) {
  const g = new THREE.Group();
  const wood: [number, number][] = [
    [0, -0.085],
    [0.017, -0.085],
    [0.0155, 0.08],
    [0.0175, 0.18],
    [0.026, 0.34],
    [0.036, 0.52],
    [0.0385, 0.64],
    [0.037, 0.72],
    [0.03, 0.745],
    [0.016, 0.757],
    [0, 0.76],
  ];
  turned({ p }, g, wood, p.pad('#38241a'), 36);
  const gold = p.worn('#e0a23a', false, 0.18);
  const knob: [number, number][] = [
    [0, -0.112],
    [0.022, -0.11],
    [0.0285, -0.1],
    [0.0275, -0.088],
    [0.017, -0.08],
  ];
  turned({ p }, g, knob, gold, 32);
  for (const [r, z] of [
    [0.0395, 0.565],
    [0.041, 0.6],
  ]) {
    const band: [number, number][] = [
      [r - 0.004, z - 0.009],
      [r, z - 0.007],
      [r, z + 0.007],
      [r - 0.004, z + 0.009],
    ];
    turned({ p }, g, band, gold, 36);
  }
  join(g);
  g.userData.part = 'bat';
  return g;
}

/** From the wrist to the middle of the closed hand (m). */
const FIST = 0.12;
const ELBOW = [V(0.8, -1, 0.1), V(-0.8, -1, 0.1)];

/** Lets him take a stance. Call `update` after the body's own pose, with the seconds and the stance. */
export function yuriStands(b: Dressed, env: THREE.Texture | null, fine = true) {
  const p = shop(env, fine, true);
  const club = bat(p);
  b.chest.add(club);
  // Fists for good: he never opens them for anybody.
  b.close?.();
  goldRings(b, p, 'fist');
  /** Puts a fist somewhere in the chest's space, bent at the elbow, its thumb side to `front`. */
  const hand = (i: 0 | 1, fist: THREE.Vector3, front: THREE.Vector3, pole = ELBOW[i]) => {
    const arm = b.arms[i];
    const back = arm.group.position.clone().sub(fist).normalize();
    for (let k = 0; k < 4; k++) {
      reach(arm, ARM, fist.clone().addScaledVector(back, FIST), pole, front);
      back.set(0, 1, 0).applyQuaternion(arm.low.quaternion).applyQuaternion(arm.group.quaternion);
    }
    arm.tip.rotation.set(0, 0, 0);
  };
  return {
    update(t: number, stance: Stance) {
      const breath = 0.006 * Math.sin(t * 1.3);
      club.visible = stance === 'bat';
      if (stance === 'crossed') {
        hand(0, V(-0.17, 0.225 + breath, 0.35), V(0, 1, 0.2));
        hand(1, V(0.15, 0.32 + breath, 0.43), V(0, 1, 0.2));
        b.chest.rotation.x -= 0.05;
        b.head.rotation.x += 0.05;
      } else if (stance === 'bat') {
        const fist = V(-0.3, 0.3 + breath, 0.3);
        const way = V(-0.26, 0.77, 0).sub(fist).normalize();
        hand(1, fist, way.clone());
        club.position.copy(fist);
        club.quaternion.setFromUnitVectors(V(0, 0, 1), way);
        b.head.rotation.z += 0.06;
      }
    },
    dispose() {
      letGo(club);
      club.removeFromParent();
    },
  };
}
