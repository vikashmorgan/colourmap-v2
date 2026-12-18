/**
 * Vatoctopus (docs/specs/drive-arena.md, Delta Heroes; asked 2026-12-18: "do one called
 * Vatoctopus"): an octopus man. A big domed mantle for a head with gold eyes and bar pupils, a
 * short body on a skirt of curling tentacles he glides on, and two long tentacle arms with
 * suckers along their undersides.
 */

import * as THREE from 'three';

import {
  animate,
  biped,
  type DeltaView,
  disposeAll,
  noise,
  paint,
  sphere,
  tube,
} from './delta-rig';

function skinTexture() {
  return paint(256, (x, y) => {
    // Purple-grey with darker blotches and paler freckles.
    const blot = noise(Math.floor(x * 24), Math.floor(y * 24));
    const fr = noise(Math.floor(x * 140), Math.floor(y * 140));
    const k = blot > 0.7 ? 0.72 : 1;
    const f = fr > 0.93 ? 1.35 : 1;
    return [118 * k * f, 92 * k * f, 128 * k * f];
  });
}

/** A tentacle from (0,0,0) out along +z then curling, `len` long; suckers along the underside. */
function tentacle(
  len: number,
  r: number,
  curl: number,
  skin: THREE.Material,
  sucker: THREE.Material,
) {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 6; i++) {
    const k = i / 6;
    const a = k * k * curl;
    pts.push(
      new THREE.Vector3(0, -Math.sin(a) * len * 0.25 - k * len * 0.15, Math.cos(a * 0.6) * len * k),
    );
  }
  g.add(tube(pts, r, r * 0.15, skin, 10));
  const curve = new THREE.CatmullRomCurve3(pts);
  for (let i = 1; i < 7; i++) {
    const p = curve.getPointAt(i / 8);
    const s = sphere(r * (0.42 - i * 0.04), sucker, 8);
    s.scale.y = 0.45;
    s.position.set(p.x, p.y - r * (0.9 - i * 0.1), p.z);
    g.add(s);
  }
  return g;
}

export function buildOctopus(env: THREE.Texture | null = null): DeltaView {
  const map = skinTexture();
  const skin = new THREE.MeshStandardMaterial({
    color: map ? '#ffffff' : '#76607e',
    map,
    roughness: 0.38,
    metalness: 0,
    envMap: env,
    envMapIntensity: 0.5,
  });
  const sucker = new THREE.MeshStandardMaterial({ color: '#d9b8b0', roughness: 0.6 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#e8b030',
    roughness: 0.15,
    envMap: env,
    emissive: '#ff2010',
    emissiveIntensity: 0,
  });
  const pupil = new THREE.MeshStandardMaterial({ color: '#0a0808', roughness: 0.1 });

  const H = 2.5;
  const rig = biped({
    thigh: H * 0.14,
    shin: H * 0.12,
    torso: H * 0.24,
    upperArm: H * 0.24,
    foreArm: H * 0.24,
    shoulder: H * 0.15,
    hip: H * 0.08,
    arm: H * 0.04,
    leg: H * 0.05,
    armMat: skin,
    legMat: skin,
    bareArms: true,
    bareLegs: true,
  });
  const { joints: j, group } = rig;
  group.name = 'delta-vatoctopus';

  // The skirt: eight tentacles round the hips, curling out on the sand.
  const skirt: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const t = tentacle(H * 0.42, H * 0.05, 2.4, skin, sucker);
    const holder = new THREE.Group();
    holder.rotation.y = (i / 8) * Math.PI * 2 + Math.PI / 8;
    holder.position.y = -H * 0.02;
    holder.add(t);
    j.hips.add(holder);
    skirt.push(holder);
  }
  // A short body, wider at the base where the tentacles meet.
  const body = sphere(H * 0.13, skin, 24);
  body.scale.set(1.15, 1.2, 0.95);
  body.position.y = H * 0.1;
  j.spine.add(body);

  // The mantle: a big dome swelling up and back over the eyes.
  j.head.position.y = H * 0.22;
  const mantle = sphere(H * 0.16, skin, 32);
  mantle.scale.set(1, 1.45, 1.15);
  mantle.position.set(0, H * 0.14, -H * 0.06);
  mantle.rotation.x = -0.35;
  j.head.add(mantle);
  for (const side of [1, -1]) {
    const eye = sphere(H * 0.045, eyeMat, 16);
    eye.position.set(side * H * 0.09, H * 0.05, H * 0.1);
    j.head.add(eye);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(H * 0.05, H * 0.014, H * 0.01), pupil);
    bar.position.set(side * H * 0.093, H * 0.05, H * 0.143);
    j.head.add(bar);
    // A heavy brow ridge over each eye.
    const brow = sphere(H * 0.04, skin, 12);
    brow.scale.set(1.4, 0.45, 0.8);
    brow.position.set(side * H * 0.09, H * 0.085, H * 0.1);
    j.head.add(brow);
  }
  // A small siphon at the side, as an octopus has.
  const siphon = tube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(H * 0.06, -H * 0.02, H * 0.03),
      new THREE.Vector3(H * 0.1, -H * 0.01, H * 0.06),
    ],
    H * 0.02,
    H * 0.014,
    skin,
    8,
  );
  siphon.position.set(H * 0.1, -H * 0.02, H * 0.02);
  j.head.add(siphon);

  // The arms: two long tentacles from the shoulders, hanging down from each joint.
  const armPts = (len: number, bend: number) => [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -len * 0.5, bend * len * 0.06),
    new THREE.Vector3(0, -len, 0),
  ];
  for (const [sh, el] of [
    [j.shoulderL, j.elbowL],
    [j.shoulderR, j.elbowR],
  ]) {
    sh.add(sphere(H * 0.05, skin, 14));
    sh.add(tube(armPts(H * 0.24, 1), H * 0.045, H * 0.036, skin, 10));
    el.add(tube(armPts(H * 0.24, -1), H * 0.036, H * 0.025, skin, 10));
  }
  // Curling tips at the ends: these do the grabbing.
  const tips: THREE.Group[] = [];
  for (const hand of [rig.handL, rig.handR]) {
    const t = tentacle(H * 0.22, H * 0.025, 3, skin, sucker);
    t.rotation.x = Math.PI / 2;
    hand.add(t);
    tips.push(t);
  }
  const tipMark = new THREE.Object3D();
  tipMark.name = 'tip';
  tipMark.position.set(0, -H * 0.2, 0);
  const baseMark = new THREE.Object3D();
  baseMark.name = 'tipBase';
  baseMark.position.set(0, H * 0.15, 0);
  rig.handR.add(tipMark, baseMark);

  return {
    group,
    joints: j,
    update(t, walk, strike, pose) {
      animate(rig, t, walk * 0.3, strike, pose, 3);
      // He glides: no legs to walk; the skirt ripples and he bobs.
      j.hips.position.y = rig.hipsY * 0.55 + 0.05 * Math.sin(t * 2.4) + walk * 0.04;
      // A sweep (and his introduction) throws the tentacles of his skirt about.
      const lash = pose.move === 'sweep' ? 3.2 : 1;
      skirt.forEach((s, i) => {
        s.rotation.x = 0.12 * lash * Math.sin(t * (lash > 1 ? 6 : 3) + i * 0.8) * (0.6 + walk);
        s.rotation.z = 0.06 * Math.sin(t * 2.2 + i);
      });
      tips.forEach((tp, i) => {
        tp.rotation.z = 0.4 * Math.sin(t * 2 + i * 2);
      });
      // A pull stretches the arm out to its full reach.
      const reach = pose.move === 'pull' ? 1 + (0.9 * Math.max(0, strike - 0.4)) / 0.4 : 1;
      j.elbowR.scale.y = Math.min(1.9, reach);
      // Enraged, his gold eyes burn red (asked 2026-12-18).
      eyeMat.color.set(pose.rage ? '#ff2a10' : '#e8b030');
      eyeMat.emissiveIntensity = pose.rage ? 2 + 0.5 * Math.sin(t * 8) : 0;
    },
    dispose() {
      disposeAll(group);
    },
  };
}
