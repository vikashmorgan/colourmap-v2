/**
 * The mission's pieces in the sky (docs/specs/drive-space.md, "Mission"): the guns and control
 * towers on the pirates' big ships, and the destroyer's core.
 * Built once; the scene shows, hides and turns them as the mission goes.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';

const RED = '#ff3a20';

function metal(env: THREE.Texture | null, color = 0x4a4a50) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.45, envMap: env });
}

/**
 * A control tower on a big pirate ship's back: a dark armoured column, a wide bridge with a band
 * of red windows, an antenna mast with a blinking red light. Shot off piece by piece (asked
 * 2026-12-19: "the towers of the control towers of the different big ships").
 */
export function controlTower(env: THREE.Texture | null): THREE.Group {
  const g = new THREE.Group();
  const hull = metal(env, 0x4a4b52);
  const dark = metal(env, 0x1c1c22);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5, 10, 8), dark);
  neck.position.y = 5;
  g.add(neck);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 8), hull);
  bridge.position.y = 12;
  g.add(bridge);
  const windows = new THREE.Mesh(
    new THREE.BoxGeometry(16.2, 0.9, 8.2),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(RED).multiplyScalar(1.6),
      toneMapped: false,
    }),
  );
  windows.position.y = 12.6;
  g.add(windows);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 9, 6), dark);
  mast.position.set(4, 18.5, 0);
  g.add(mast);
  const lamp = glowSprite(RED, 4, 0.9);
  lamp.position.set(4, 23, 0);
  lamp.userData.blink = true;
  g.add(lamp);
  return g;
}

/** A turret: an armoured dome on a ring with twin long barrels (the scene aims its head). */
export function turretGun(env: THREE.Texture | null): THREE.Group {
  const g = new THREE.Group();
  const hull = metal(env, 0x55565c);
  const dark = metal(env, 0x1c1c22);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 2, 16), dark);
  g.add(base);
  const head = new THREE.Group();
  head.userData.head = true;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.5, 16, 10), hull);
  dome.scale.set(1, 0.7, 1.2);
  head.add(dome);
  for (const x of [-1.4, 1.4]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 9, 10), dark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(x, 0.6, 6.5);
    head.add(barrel);
  }
  const eye = glowSprite('#ff3a20', 2.4, 0.9);
  eye.position.set(0, 1.6, 4.4);
  head.add(eye);
  head.position.y = 3;
  g.add(head);
  return g;
}

/** The core at the pirate mothership's stern: dim behind its armour, hot once it is open. */
export function coreGlow(): THREE.Group {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(9, 24, 16),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff7030').multiplyScalar(1.5),
      toneMapped: false,
    }),
  );
  g.add(ball);
  const halo = glowSprite('#ff7a30', 60, 0.5);
  halo.userData.halo = true;
  g.add(halo);
  return g;
}
