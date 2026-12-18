/**
 * Jim Bittar, the big owl (docs/specs/drive-arena.md, Delta Heroes; asked 2026-12-18: "one called
 * Jim Bittar as a big owl", "make the owl drink huge beers and throw beer on the people"): a tall
 * barred brown-and-cream owl with ear tufts, a pale face disc, huge amber eyes, a hooked beak, big
 * feathered wings for arms, dark talons, and a huge foaming beer stein in his left wing.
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
} from './delta-rig';

function plumage() {
  return paint(256, (x, y) => {
    // Brown with cream bars across, broken up so they read as feathers.
    const n = noise(Math.floor(x * 40), Math.floor(y * 12));
    const bar = Math.sin(y * Math.PI * 22 + n * 2.5) > 0.35;
    const k = 0.85 + 0.15 * noise(Math.floor(x * 120), Math.floor(y * 120));
    return bar ? [222 * k, 200 * k, 160 * k] : [108 * k, 74 * k, 44 * k];
  });
}

/** A feather: a long flat leaf with a rounded end, lying in xy, pointing −y. */
function feather(w: number, len: number, mat: THREE.Material) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.quadraticCurveTo(-w * 0.6, -len * 0.7, 0, -len);
  s.quadraticCurveTo(w * 0.6, -len * 0.7, w / 2, 0);
  s.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: w * 0.08, bevelEnabled: false });
  geo.translate(0, 0, -w * 0.04);
  return new THREE.Mesh(geo, mat);
}

/** A wing panel on a bone: a row of feathers fanned down from it. */
function wingRow(len: number, count: number, fl: number, mat: THREE.Material, fan: number) {
  const g = new THREE.Group();
  const w0 = (len / count) * 2.2;
  for (let i = 0; i < count; i++) {
    const k = i / Math.max(1, count - 1);
    const f = feather(w0, fl * (0.8 + 0.4 * k), mat);
    // Flat to the front, fanned out and down from the bone.
    f.position.set(Math.sign(fan) * w0 * 0.3, -len * k, -0.01 * i);
    f.rotation.set(0, 0, fan * (0.6 + 2.2 * k));
    g.add(f);
  }
  return g;
}

/** The huge beer stein: a tall glass of amber beer, a white head of foam, a handle. */
function stein(size: number, env: THREE.Texture | null) {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({
    color: '#f0a020',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
    envMap: env,
    envMapIntensity: 1.2,
    emissive: '#5a2a00',
    emissiveIntensity: 0.25,
  });
  const foamMat = new THREE.MeshStandardMaterial({ color: '#f6efe0', roughness: 0.95 });
  const beer = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.3, size * 0.27, size, 20), glass);
  g.add(beer);
  const foam = sphere(size * 0.32, foamMat, 16);
  foam.scale.y = 0.45;
  foam.position.y = size * 0.52;
  g.add(foam);
  // Foam running over the rim.
  for (let i = 0; i < 4; i++) {
    const drip = sphere(size * 0.07, foamMat, 8);
    const a = i * 1.7;
    drip.position.set(Math.cos(a) * size * 0.3, size * (0.4 - i * 0.04), Math.sin(a) * size * 0.3);
    drip.scale.y = 1.6;
    g.add(drip);
  }
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(size * 0.2, size * 0.045, 8, 16, Math.PI),
    glass,
  );
  handle.rotation.z = -Math.PI / 2;
  handle.position.x = size * 0.3;
  g.add(handle);
  return g;
}

export function buildOwl(env: THREE.Texture | null = null): DeltaView {
  const map = plumage();
  const feathers = new THREE.MeshStandardMaterial({
    color: map ? '#ffffff' : '#6c4a2c',
    map,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const cream = new THREE.MeshStandardMaterial({ color: '#e6d6b4', roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.4, envMap: env });
  const beak = new THREE.MeshStandardMaterial({ color: '#4a4030', roughness: 0.35, envMap: env });
  const iris = new THREE.MeshStandardMaterial({
    color: '#f0a020',
    roughness: 0.1,
    envMap: env,
    emissive: '#ff2010',
    emissiveIntensity: 0,
  });
  const pupil = new THREE.MeshStandardMaterial({ color: '#070505', roughness: 0.05, envMap: env });

  const H = 2.6;
  const rig = biped({
    thigh: H * 0.11,
    shin: H * 0.1,
    torso: H * 0.42,
    upperArm: H * 0.22,
    foreArm: H * 0.2,
    shoulder: H * 0.2,
    hip: H * 0.1,
    arm: H * 0.035,
    leg: H * 0.05,
    armMat: feathers,
    legMat: cream,
    bareArms: true,
    bareLegs: true,
  });
  const { joints: j, group } = rig;
  group.name = 'delta-jim';

  // Short feathered legs and big dark talons.
  for (const [hp, kn] of [
    [j.hipL, j.kneeL],
    [j.hipR, j.kneeR],
  ]) {
    hp.add(segment(H * 0.07, H * 0.05, H * 0.12, cream));
    kn.add(segment(H * 0.035, H * 0.03, H * 0.1, beak));
    for (let i = -1; i <= 1; i++) {
      const t = cone(H * 0.014, H * 0.08, dark, 6);
      t.position.set(i * H * 0.03, -H * 0.11, H * 0.03);
      t.rotation.set(Math.PI / 2 + 0.4, i * 0.4, 0);
      kn.add(t);
    }
    const back = cone(H * 0.014, H * 0.06, dark, 6);
    back.position.set(0, -H * 0.1, -H * 0.03);
    back.rotation.x = -Math.PI / 2 - 0.4;
    kn.add(back);
  }

  // The body: a big egg of barred feathers, paler down the front.
  const body = sphere(H * 0.2, feathers, 32);
  body.scale.set(1, 1.3, 0.9);
  body.position.y = H * 0.2;
  j.spine.add(body);
  const front = sphere(H * 0.17, cream, 24);
  front.scale.set(0.9, 1.15, 0.5);
  front.position.set(0, H * 0.16, H * 0.1);
  j.spine.add(front);
  // A tail of feathers behind.
  for (let i = -2; i <= 2; i++) {
    const f = feather(H * 0.06, H * 0.2, feathers);
    f.position.set(i * H * 0.035, H * 0.02, -H * 0.14);
    f.rotation.set(0.5, 0, i * 0.12);
    j.spine.add(f);
  }

  // The head: round, a pale face disc, huge eyes, a hooked beak, ear tufts.
  j.head.position.y = H * 0.4;
  const head = sphere(H * 0.15, feathers, 28);
  head.scale.set(1.1, 0.95, 0.95);
  head.position.y = H * 0.08;
  j.head.add(head);
  const disc = sphere(H * 0.13, cream, 24);
  disc.scale.set(1.25, 1, 0.35);
  disc.position.set(0, H * 0.08, H * 0.1);
  j.head.add(disc);
  for (const side of [1, -1]) {
    const eye = sphere(H * 0.05, iris, 18);
    eye.position.set(side * H * 0.065, H * 0.1, H * 0.135);
    j.head.add(eye);
    const p = sphere(H * 0.028, pupil, 12);
    p.position.set(side * H * 0.067, H * 0.1, H * 0.177);
    j.head.add(p);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(H * 0.052, H * 0.008, 6, 20), dark);
    ring.position.set(side * H * 0.065, H * 0.1, H * 0.14);
    j.head.add(ring);
    const tuft = cone(H * 0.035, H * 0.12, feathers, 6);
    tuft.position.set(side * H * 0.11, H * 0.2, -H * 0.01);
    tuft.rotation.z = -side * 0.45;
    j.head.add(tuft);
  }
  const bk = cone(H * 0.025, H * 0.08, beak, 8);
  bk.position.set(0, H * 0.04, H * 0.17);
  bk.rotation.x = Math.PI * 0.62;
  j.head.add(bk);

  // Wings for arms: a feathered bone in two parts, feathers fanned down from each.
  for (const [sh, el, side] of [
    [j.shoulderL, j.elbowL, 1],
    [j.shoulderR, j.elbowR, -1],
  ] as const) {
    sh.add(sphere(H * 0.05, feathers, 14));
    sh.add(segment(H * 0.04, H * 0.03, H * 0.22, feathers));
    const w1 = wingRow(H * 0.22, 6, H * 0.22, feathers, side * 0.25);
    w1.position.x = -side * H * 0.01;
    sh.add(w1);
    el.add(segment(H * 0.03, H * 0.022, H * 0.2, feathers));
    const w2 = wingRow(H * 0.2, 6, H * 0.3, feathers, side * 0.3);
    el.add(w2);
  }
  // The stein in his left wing; the beer is thrown from it. Talons out on the right for strikes.
  const mug = stein(H * 0.2, env);
  mug.position.set(0, -H * 0.04, H * 0.06);
  mug.rotation.x = -Math.PI / 2;
  rig.handL.add(mug);
  const tipMark = new THREE.Object3D();
  tipMark.name = 'tip';
  tipMark.position.y = -H * 0.28;
  const baseMark = new THREE.Object3D();
  baseMark.name = 'tipBase';
  baseMark.position.y = -H * 0.05;
  rig.handR.add(tipMark, baseMark);

  return {
    group,
    joints: j,
    update(t, walk, strike, pose) {
      animate(rig, t, walk, strike, pose, 4.5);
      // An owl's head turns and tilts; he hops a little lifting his feet.
      j.head.rotation.y += 0.35 * Math.sin(t * 0.7) * (1 - walk);
      j.head.rotation.z = 0.12 * Math.sin(t * 0.9);
      // A swoop lifts him off the sand, wings spread.
      group.position.y = pose.rush ? 0.9 : pose.rearing ? 0.15 : 0;
      // Holding the stein upright when he is not drinking from it.
      if (pose.move !== 'beer') mug.rotation.x = -Math.PI / 2 + 0.6;
      else mug.rotation.x = -Math.PI / 2 + 0.6 - 1.4 * Math.min(1, strike / 0.4);
      iris.emissiveIntensity = pose.rage ? 1.2 + 0.4 * Math.sin(t * 8) : 0;
    },
    dispose() {
      disposeAll(group);
    },
  };
}
