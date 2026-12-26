/**
 * Krabir the Crab Man (docs/specs/drive-arena.md, Delta Heroes; asked 2026-12-18: "one that looks
 * like a crab man, call it Krabir the Crab Man"), and the crabs who come with him ("smaller crabs
 * and a bigger crab"): a huge red-shelled crab standing upright on thick
 * jointed legs, a wide spiky carapace for a body, eyes on stalks, little side legs that twitch, a
 * giant crusher claw on the right and a slimmer pincer on the left.
 */

import * as THREE from 'three';

import {
  animate,
  biped,
  cone,
  type DeltaView,
  disposeAll,
  noise,
  paint,
  segment,
  sphere,
  tube,
} from './delta-rig';

export function shellTexture(colour: string) {
  const c = new THREE.Color(colour);
  const SHELL = [c.r * 255, c.g * 255, c.b * 255];
  return paint(256, (x, y) => {
    // Deep red with darker speckles and paler worn ridges.
    const n = noise(Math.floor(x * 64), Math.floor(y * 64));
    const fine = noise(Math.floor(x * 180), Math.floor(y * 180));
    const k = 0.82 + 0.18 * fine - (n > 0.86 ? 0.35 : 0);
    return [SHELL[0] * k, SHELL[1] * k, SHELL[2] * k];
  });
}

/**
 * A claw: a swollen palm with a fixed finger above and a moving finger below that opens and
 * closes (`dactyl`). Built pointing along −y from the wrist, like a hand.
 */
export function claw(size: number, slim: number, shell: THREE.Material, tip: THREE.Material) {
  const g = new THREE.Group();
  const palm = sphere(size * 0.5, shell, 20);
  palm.scale.set(0.75 * slim, 1.25, 0.9);
  palm.position.y = -size * 0.45;
  g.add(palm);
  const finger = (upper: boolean) => {
    const f = new THREE.Group();
    f.position.set(0, -size * 0.85, upper ? size * 0.12 : -size * 0.12);
    const bend = upper ? 1 : -1;
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -size * 0.45, bend * size * 0.12),
      new THREE.Vector3(0, -size * 0.8, bend * size * 0.02),
      new THREE.Vector3(0, -size * 0.95, -bend * size * 0.12),
    ];
    f.add(tube(pts, size * 0.2 * slim, size * 0.05, shell));
    // Dark tips and a row of teeth along the inner edge.
    const t = cone(size * 0.06, size * 0.2, tip, 8);
    t.position.copy(pts[3]);
    t.rotation.x = Math.PI + bend * 0.5;
    f.add(t);
    for (let i = 1; i <= 3; i++) {
      const tooth = cone(size * 0.035, size * 0.09, tip, 6);
      tooth.position.set(0, -size * 0.2 * i, bend * size * 0.04 - bend * size * 0.12);
      tooth.rotation.x = (bend * Math.PI) / 2;
      f.add(tooth);
    }
    g.add(f);
    return f;
  };
  finger(true);
  const dactyl = finger(false);
  return { g, dactyl };
}

/**
 * Krabir himself, or (with another shell colour) one of the crabs who come with him: the scene
 * draws those smaller or bigger. `bigEyes` gives him far bigger eyes on longer stalks (asked
 * 2026-12-25: "give some of them even bigger eyes, a little bit higher as well").
 */
export function buildCrab(
  env: THREE.Texture | null = null,
  colour = '#a8341e',
  bigEyes = false,
): DeltaView & { claws: { crusher: THREE.Group; pincer: THREE.Group } } {
  const map = shellTexture(colour);
  const shell = new THREE.MeshStandardMaterial({
    color: map ? '#ffffff' : colour,
    map,
    roughness: 0.42,
    metalness: 0.05,
    envMap: env,
    envMapIntensity: 0.6,
  });
  const joint = new THREE.MeshStandardMaterial({ color: '#c88a62', roughness: 0.7 });
  const tip = new THREE.MeshStandardMaterial({ color: '#1c120e', roughness: 0.35, envMap: env });
  const eyeWhite = new THREE.MeshStandardMaterial({
    color: '#f2ece0',
    roughness: 0.2,
    envMap: env,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#0c0808',
    roughness: 0.1,
    envMap: env,
    emissive: '#ff2010',
    emissiveIntensity: 0,
  });

  const H = 2.4;
  const rig = biped({
    thigh: H * 0.2,
    shin: H * 0.2,
    torso: H * 0.34,
    upperArm: H * 0.2,
    foreArm: H * 0.18,
    shoulder: H * 0.26,
    hip: H * 0.1,
    arm: H * 0.045,
    leg: H * 0.055,
    armMat: shell,
    legMat: shell,
    bareLegs: true,
  });
  const { joints: j, group } = rig;
  group.name = 'delta-krabir';

  // Thick jointed crab legs: banded segments with pale joints and pointed feet.
  for (const [hp, kn] of [
    [j.hipL, j.kneeL],
    [j.hipR, j.kneeR],
  ]) {
    hp.add(segment(H * 0.07, H * 0.055, H * 0.2, shell));
    hp.add(sphere(H * 0.06, joint, 12));
    kn.add(sphere(H * 0.05, joint, 12));
    kn.add(segment(H * 0.055, H * 0.03, H * 0.2, shell));
    const foot = cone(H * 0.035, H * 0.12, tip, 8);
    foot.rotation.x = Math.PI;
    foot.position.set(0, -H * 0.21, H * 0.02);
    kn.add(foot);
  }

  // The carapace: wide, domed at the back, spiked round its rim, upright as a body.
  const body = sphere(H * 0.2, shell, 32);
  body.scale.set(1.55, 1.2, 0.85);
  body.position.y = H * 0.18;
  j.spine.add(body);
  const rim = 9;
  for (let i = 0; i < rim; i++) {
    const a = -Math.PI * 0.45 + (i / (rim - 1)) * Math.PI * 0.9;
    const spike = cone(H * 0.03, H * 0.09, shell, 8);
    spike.position.set(Math.sin(a) * H * 0.3, H * 0.18 + Math.cos(a) * H * 0.23, -H * 0.02);
    spike.rotation.z = -a;
    j.spine.add(spike);
  }
  // A ridge of bumps down the middle of the front, like the shell of a real crab.
  for (let i = 0; i < 5; i++) {
    const b = sphere(H * 0.025, shell, 10);
    b.position.set(((i % 2) - 0.5) * H * 0.08, H * (0.1 + i * 0.05), H * 0.16);
    j.spine.add(b);
  }

  // Little side legs that twitch: three a side, out from the carapace.
  const twitch: THREE.Group[] = [];
  for (const side of [1, -1])
    for (let i = 0; i < 3; i++) {
      const l = new THREE.Group();
      l.position.set(side * H * 0.27, H * (0.05 + i * 0.06), -H * 0.04);
      const pts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * H * 0.12, H * 0.05, 0),
        new THREE.Vector3(side * H * 0.2, -H * 0.05, 0),
        new THREE.Vector3(side * H * 0.22, -H * 0.16, 0),
      ];
      l.add(tube(pts, H * 0.018, H * 0.006, shell, 6));
      l.rotation.y = side * (0.3 + i * 0.35);
      j.spine.add(l);
      twitch.push(l);
    }

  // Eyes on stalks, and a small mouth of mandibles.
  j.head.position.y = H * 0.3;
  const stalks: THREE.Group[] = [];
  const long = H * (bigEyes ? 0.38 : 0.26);
  const eyeR = H * (bigEyes ? 0.085 : 0.036);
  for (const side of [1, -1]) {
    const s = new THREE.Group();
    s.position.set(side * H * 0.06, 0, H * 0.05);
    s.rotation.z = -side * (bigEyes ? 0.28 : 0.2);
    // Long stalks hold the eyes high above his head, for a funny look (asked 2026-12-18:
    // "longer, like antennas below his eyes, so his eyes are a bit higher up").
    const stalk = segment(H * 0.016, H * 0.012, long, joint, 8);
    stalk.rotation.x = Math.PI;
    s.add(stalk);
    const eye = sphere(eyeR, eyeWhite, bigEyes ? 22 : 14);
    eye.position.y = long + eyeR * 0.55;
    s.add(eye);
    const pupil = sphere(eyeR * 0.5, eyeMat, bigEyes ? 16 : 10);
    pupil.position.set(-side * eyeR * 0.11, long + eyeR * 0.7, eyeR * 0.78);
    s.add(pupil);
    j.head.add(s);
    stalks.push(s);
  }
  for (const side of [1, -1]) {
    const mand = cone(H * 0.02, H * 0.06, joint, 6);
    mand.position.set(side * H * 0.03, -H * 0.06, H * 0.17);
    mand.rotation.x = Math.PI * 0.6;
    j.head.add(mand);
  }

  // Arms banded at the joints, then the claws: the crusher on the right, the pincer on the left.
  j.elbowL.add(sphere(H * 0.05, joint, 12));
  j.elbowR.add(sphere(H * 0.055, joint, 12));
  const crusher = claw(H * 0.36, 1.15, shell, tip);
  rig.handR.add(crusher.g);
  const pincer = claw(H * 0.26, 0.75, shell, tip);
  rig.handL.add(pincer.g);
  // The crusher's tip, for the swing trail and the wind-up glow.
  const tipMark = new THREE.Object3D();
  tipMark.name = 'tip';
  tipMark.position.y = -H * 0.36 * 1.75;
  const baseMark = new THREE.Object3D();
  baseMark.name = 'tipBase';
  baseMark.position.y = -H * 0.36 * 0.6;
  crusher.g.add(tipMark, baseMark);

  return {
    group,
    joints: j,
    claws: { crusher: crusher.dactyl, pincer: pincer.dactyl },
    update(t, walk, strike, pose) {
      animate(rig, t, walk, strike, pose, 4.2);
      // Claws open on the wind-up and snap shut on the blow; always a little restless.
      const open = 0.15 + 0.1 * Math.sin(t * 2.3) + strike * 0.6 * (strike < 0.4 ? 1 : 0);
      crusher.dactyl.rotation.x = -open;
      pincer.dactyl.rotation.x = -(0.2 + 0.15 * Math.sin(t * 3.1 + 1));
      if (pose.move === 'rave') {
        crusher.dactyl.rotation.x = -0.5 * Math.abs(Math.sin(t * 14));
        pincer.dactyl.rotation.x = -0.5 * Math.abs(Math.cos(t * 14));
      }
      twitch.forEach((l, i) => {
        l.rotation.x = 0.25 * Math.sin(t * 9 + i * 1.7) * (0.4 + walk);
      });
      stalks.forEach((s, i) => {
        s.rotation.x = 0.15 * Math.sin(t * 1.3 + i * 2);
      });
      eyeMat.emissiveIntensity = pose.rage ? 1.6 + 0.4 * Math.sin(t * 8) : 0;
    },
    dispose() {
      disposeAll(group);
    },
  };
}
