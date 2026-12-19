/**
 * The mission's pieces in the sky (docs/specs/drive-space.md, "Mission"): the pirate shield, the
 * beams the escort cruisers throw to hold it up, the four turrets on the main ship and its core.
 * Built once; the scene shows, hides and turns them as the mission goes.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { SHIELD_RADIUS } from '@/lib/art/space-mission';

const AMBER = '#ffb050';

function metal(env: THREE.Texture | null, color = 0x4a4a50) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.45, envMap: env });
}

/** The shield: a faint warm bubble with a thin hex web, brightening where it is hit. */
export function shieldBubble(): THREE.Group {
  const g = new THREE.Group();
  const skin = new THREE.Mesh(
    new THREE.SphereGeometry(SHIELD_RADIUS, 48, 32),
    new THREE.MeshBasicMaterial({
      color: AMBER,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  skin.userData.skin = true;
  g.add(skin);
  const web = new THREE.Mesh(
    new THREE.IcosahedronGeometry(SHIELD_RADIUS * 1.002, 2),
    new THREE.MeshBasicMaterial({
      color: AMBER,
      wireframe: true,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  web.userData.web = true;
  g.add(web);
  return g;
}

/** A shield beam: a unit-long thin glowing rod along +z, stretched and pointed by the scene. */
export function shieldBeam(): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.2, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5),
    new THREE.MeshBasicMaterial({
      color: AMBER,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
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
