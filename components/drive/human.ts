/**
 * The Delta Heroes who are people (docs/specs/drive-arena.md, Delta Heroes):
 *
 * - Ahmed, the King of Hong Kong (asked 2026-12-18: "a man with golden chain, perfect hair slicked
 *   back, golden watch, suited up, sunglasses"): a sharp dark suit, open white collar, heavy gold
 *   chain, gold watch, slicked-back hair, gold rings; a little beer belly and Persol-style
 *   sunglasses, tortoiseshell with a keyhole bridge (asked 2026-12-18: "a bit of a beer belly,
 *   not too fat, just a little bit", "cool Persol kind of sunglasses").
 * - Tunnel Man ("sends tunnel visions and matrix style powers"): a long dark coat, narrow black
 *   shades, wrapped in green light; blonde (asked 2026-12-18: "make Tunnel Man blonde").
 * - Professeur X ("in doctor's blouse, brown hair, tall and slim"): a long white doctor's coat, a
 *   stethoscope, round glasses, swept brown hair; a scalpel in hand.
 * - Stéphane le Malicieux (asked 2026-12-18: "a wizard with a deep purple robe and a purple
 *   wizard hat, kind of flat on top, like a purple bob hat, and a long purple dress, and he has an
 *   electric guitar, and he electrifies people"): a long purple robe to the ankles, a flat-topped
 *   purple bucket hat, and an electric guitar slung across him, its strings crackling blue.
 */

import * as THREE from 'three';

import {
  animate,
  biped,
  box,
  cone,
  type DeltaView,
  disposeAll,
  segment,
  sphere,
} from './delta-rig';

export type HumanId = 'ahmed' | 'tunnel' | 'profx' | 'stephane';

interface Look {
  height: number;
  /** Build: 1 average, below 1 slimmer. */
  build: number;
  skin: string;
  hair: string;
  hairStyle: 'slick' | 'swept' | 'crop';
  coat: string;
  /** The coat: a suit jacket to the hips, or a long coat to below the knee. */
  long: boolean;
  trousers: string;
  shirt: string;
  glasses: 'shades' | 'narrow' | 'round' | 'none' | 'persol';
  /** A little belly under the coat: 0 none. */
  belly?: number;
  /** A robe to the ankles instead of a coat to the knee. */
  robe?: boolean;
  gold: boolean;
  glow: string | null;
}

const LOOKS: Record<HumanId, Look> = {
  ahmed: {
    height: 1.95,
    build: 1.05,
    skin: '#a8714c',
    hair: '#141010',
    hairStyle: 'slick',
    coat: '#23232a',
    long: false,
    trousers: '#1e1e24',
    shirt: '#efe8dc',
    glasses: 'persol',
    belly: 1,
    gold: true,
    glow: null,
  },
  tunnel: {
    height: 2.05,
    build: 0.95,
    skin: '#c89a78',
    hair: '#e6c878',
    hairStyle: 'swept',
    coat: '#121412',
    long: true,
    trousers: '#101210',
    shirt: '#1a1c1a',
    glasses: 'narrow',
    gold: false,
    glow: '#4dff7a',
  },
  profx: {
    height: 2.1,
    build: 0.82,
    skin: '#e0b896',
    hair: '#6a4426',
    hairStyle: 'swept',
    coat: '#eeeae2',
    long: true,
    trousers: '#3a3a44',
    shirt: '#9fb8d0',
    glasses: 'round',
    gold: false,
    glow: null,
  },
  stephane: {
    height: 2,
    build: 0.95,
    skin: '#d8a880',
    hair: '#4a3020',
    hairStyle: 'crop',
    coat: '#4a1f6e',
    long: true,
    robe: true,
    trousers: '#3a1858',
    shirt: '#2a1040',
    glasses: 'none',
    gold: false,
    glow: null,
  },
};

export function buildHuman(id: HumanId, env: THREE.Texture | null = null): DeltaView {
  const look = LOOKS[id];
  const H = look.height;
  const b = look.build;
  const std = (color: string, roughness = 0.7, metal = 0) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: metal,
      envMap: env,
      envMapIntensity: 0.6,
    });
  const skin = std(look.skin, 0.55);
  const coat = std(look.coat, look.coat === '#eeeae2' ? 0.85 : 0.6);
  const trousers = std(look.trousers, 0.75);
  const shirt = std(look.shirt, 0.8);
  const hair = std(look.hair, look.hairStyle === 'slick' ? 0.2 : 0.7);
  const gold = std('#e0b048', 0.25, 1);
  const black = std('#0c0c0e', 0.1, 0.3);
  const shoe = std('#140f0c', 0.3, 0.1);
  const lens = new THREE.MeshStandardMaterial({
    color: look.glasses === 'round' ? '#cfe0e8' : '#060608',
    roughness: 0.05,
    metalness: 0.5,
    envMap: env,
    envMapIntensity: 1.4,
    transparent: look.glasses === 'round',
    opacity: look.glasses === 'round' ? 0.35 : 1,
    emissive: '#ff2010',
    emissiveIntensity: 0,
  });

  const rig = biped({
    thigh: H * 0.24,
    shin: H * 0.23,
    torso: H * 0.3,
    upperArm: H * 0.17,
    foreArm: H * 0.16,
    shoulder: H * 0.12 * b,
    hip: H * 0.055 * b,
    arm: H * 0.036 * b,
    leg: H * 0.046 * b,
    armMat: coat,
    legMat: trousers,
  });
  const { joints: j, group } = rig;
  group.name = `delta-${id}`;

  // Shoes.
  for (const kn of [j.kneeL, j.kneeR]) {
    const s = box(H * 0.06 * b, H * 0.04, H * 0.14, shoe);
    s.position.set(0, -H * 0.24, H * 0.03);
    kn.add(s);
  }
  // Torso: the coat, the shirt showing at the open collar.
  const torso = segment(H * 0.105 * b, H * 0.085 * b, H * 0.3, coat, 20);
  torso.rotation.x = Math.PI;
  torso.scale.z = 0.7;
  j.spine.add(torso);
  const collar = sphere(H * 0.055, shirt, 14);
  collar.scale.set(1, 1.3, 0.4);
  collar.position.set(0, H * 0.25, H * 0.055);
  j.spine.add(collar);
  if (look.belly) {
    // A little round belly pushing the jacket out low at the front.
    const belly = sphere(H * 0.085 * b, coat, 18);
    belly.scale.set(1.05, 0.95, 0.75 * look.belly);
    belly.position.set(0, H * 0.06, H * 0.035);
    j.spine.add(belly);
  }
  // Lapels.
  for (const side of [1, -1]) {
    const lapel = box(H * 0.035, H * 0.14, H * 0.01, coat);
    lapel.position.set(side * H * 0.04, H * 0.21, H * 0.07);
    lapel.rotation.z = side * 0.35;
    j.spine.add(lapel);
  }
  if (look.long) {
    // A long coat flaring from the waist to below the knee, hung on the hips so legs move inside.
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(
        H * 0.1 * b,
        H * (look.robe ? 0.2 : 0.16) * b,
        H * (look.robe ? 0.52 : 0.42),
        20,
        1,
        true,
      ),
      new THREE.MeshStandardMaterial({
        color: look.coat,
        roughness: 0.75,
        side: THREE.DoubleSide,
        envMap: env,
        envMapIntensity: 0.4,
      }),
    );
    skirt.scale.z = 0.75;
    skirt.position.y = -H * (look.robe ? 0.25 : 0.2);
    j.hips.add(skirt);
  } else {
    // A suit jacket to the hips.
    const hem = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.1 * b, H * 0.11 * b, H * 0.08, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: look.coat, roughness: 0.6, side: THREE.DoubleSide }),
    );
    hem.scale.z = 0.72;
    hem.position.y = -H * 0.02;
    j.hips.add(hem);
  }
  // Hands.
  const fists: THREE.Mesh[] = [];
  for (const hand of [rig.handL, rig.handR]) {
    const fist = sphere(H * 0.03, skin, 12);
    fist.scale.set(0.9, 1.15, 0.8);
    fist.position.y = -H * 0.02;
    hand.add(fist);
    fists.push(fist);
  }

  // Neck and head.
  const neck = segment(H * 0.03, H * 0.032, H * 0.05, skin, 12);
  neck.rotation.x = Math.PI;
  neck.position.y = H * 0.28;
  j.spine.add(neck);
  j.head.position.y = H * 0.33;
  const head = sphere(H * 0.07, skin, 24);
  head.scale.set(0.92, 1.12, 1);
  head.position.y = H * 0.05;
  j.head.add(head);
  const nose = cone(H * 0.012, H * 0.03, skin, 8);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, H * 0.045, H * 0.062);
  j.head.add(nose);
  for (const side of [1, -1]) {
    const ear = sphere(H * 0.014, skin, 8);
    ear.scale.set(0.5, 1, 0.8);
    ear.position.set(side * H * 0.058, H * 0.05, 0);
    j.head.add(ear);
  }
  // Hair.
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(H * 0.066, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hair,
  );
  cap.scale.set(0.95, 1.15, 1.08);
  cap.position.set(0, H * 0.06, -H * 0.006);
  cap.rotation.x = -0.25;
  j.head.add(cap);
  if (look.hairStyle === 'slick') {
    // Slicked straight back: combed grooves running front to back, a little volume at the top.
    for (let i = -3; i <= 3; i++) {
      const groove = new THREE.Mesh(
        new THREE.TorusGeometry(H * 0.068, H * 0.0035, 4, 20, Math.PI * 0.8),
        hair,
      );
      groove.rotation.set(0, Math.PI / 2, Math.PI * 0.12);
      groove.position.set(i * H * 0.012, H * 0.058, -H * 0.006);
      j.head.add(groove);
    }
  } else if (look.hairStyle === 'swept') {
    // Swept to one side: a soft wave over the brow.
    const wave = sphere(H * 0.04, hair, 14);
    wave.scale.set(1.6, 0.6, 0.9);
    wave.position.set(H * 0.018, H * 0.112, H * 0.035);
    wave.rotation.z = -0.3;
    j.head.add(wave);
  }
  // Glasses.
  if (look.glasses === 'shades' || look.glasses === 'narrow') {
    const w = look.glasses === 'shades' ? H * 0.11 : H * 0.1;
    const h = look.glasses === 'shades' ? H * 0.026 : H * 0.014;
    const g = box(w, h, H * 0.01, lens);
    g.position.set(0, H * 0.065, H * 0.06);
    j.head.add(g);
  } else if (look.glasses === 'persol') {
    // Tortoiseshell frames round dark, rounded-square lenses, a keyhole bridge and a silver
    // arrow on each temple.
    const shell = std('#5a3418', 0.3, 0.1);
    const silver = std('#d8dce2', 0.15, 1);
    for (const side of [1, -1]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(H * 0.021, H * 0.0045, 6, 4), shell);
      frame.rotation.z = Math.PI / 4;
      frame.scale.set(1.15, 0.95, 1);
      frame.position.set(side * H * 0.026, H * 0.065, H * 0.063);
      j.head.add(frame);
      const glass = box(H * 0.032, H * 0.026, H * 0.004, lens);
      glass.position.set(side * H * 0.026, H * 0.065, H * 0.062);
      j.head.add(glass);
      const temple = box(H * 0.004, H * 0.005, H * 0.06, shell);
      temple.position.set(side * H * 0.054, H * 0.07, H * 0.035);
      j.head.add(temple);
      const arrow = box(H * 0.005, H * 0.003, H * 0.018, silver);
      arrow.position.set(side * H * 0.056, H * 0.07, H * 0.05);
      j.head.add(arrow);
    }
    const bridge = new THREE.Mesh(
      new THREE.TorusGeometry(H * 0.007, H * 0.0025, 6, 10, Math.PI),
      shell,
    );
    bridge.position.set(0, H * 0.068, H * 0.066);
    j.head.add(bridge);
  } else if (look.glasses === 'round') {
    for (const side of [1, -1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(H * 0.017, H * 0.0025, 6, 18), black);
      rim.position.set(side * H * 0.024, H * 0.065, H * 0.062);
      j.head.add(rim);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(H * 0.016, 16), lens);
      glass.position.set(side * H * 0.024, H * 0.065, H * 0.063);
      j.head.add(glass);
      const eye = sphere(H * 0.006, black, 8);
      eye.position.set(side * H * 0.024, H * 0.065, H * 0.058);
      j.head.add(eye);
    }
  }

  // Each one's own touches.
  let weaponTip: THREE.Object3D | null = null;
  let guitarGroup: THREE.Group | null = null;
  if (look.gold) {
    // Ahmed: a heavy gold chain, a gold watch, gold rings.
    const links = 22;
    for (let i = 0; i < links; i++) {
      const a = (i / links) * Math.PI * 1.25 - Math.PI * 0.625;
      const link = new THREE.Mesh(new THREE.TorusGeometry(H * 0.008, H * 0.0028, 6, 10), gold);
      link.position.set(
        Math.sin(a) * H * 0.07,
        H * 0.25 - Math.cos(a) * H * 0.06,
        H * 0.055 + Math.cos(a) * H * 0.02,
      );
      link.rotation.set(i % 2 ? Math.PI / 2 : 0, a, 0);
      j.spine.add(link);
    }
    const pendant = sphere(H * 0.014, gold, 10);
    pendant.position.set(0, H * 0.18, H * 0.08);
    j.spine.add(pendant);
    const watch = new THREE.Mesh(new THREE.TorusGeometry(H * 0.026, H * 0.008, 8, 18), gold);
    watch.rotation.x = Math.PI / 2;
    watch.position.y = -H * 0.14;
    j.elbowL.add(watch);
    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.014, H * 0.014, H * 0.006, 16),
      gold,
    );
    face.rotation.z = Math.PI / 2;
    face.position.set(H * 0.03, -H * 0.14, 0);
    j.elbowL.add(face);
    for (const hand of [rig.handL, rig.handR]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(H * 0.02, H * 0.005, 6, 14), gold);
      ring.position.set(0, -H * 0.03, H * 0.012);
      ring.rotation.x = Math.PI / 2;
      hand.add(ring);
    }
    // Pocket square.
    const sq = box(H * 0.025, H * 0.012, H * 0.006, gold);
    sq.position.set(H * 0.06, H * 0.2, H * 0.07);
    j.spine.add(sq);
  }
  if (id === 'profx') {
    // A stethoscope round the neck, a scalpel in hand, a pen in the coat pocket.
    const steth = new THREE.Mesh(
      new THREE.TorusGeometry(H * 0.06, H * 0.004, 6, 24, Math.PI * 1.2),
      black,
    );
    steth.position.set(0, H * 0.22, H * 0.05);
    steth.rotation.set(-0.2, 0, Math.PI * 1.4);
    j.spine.add(steth);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.012, H * 0.012, H * 0.005, 14),
      std('#b8bcc4', 0.2, 1),
    );
    disc.rotation.x = Math.PI / 2;
    disc.position.set(-H * 0.03, H * 0.15, H * 0.075);
    j.spine.add(disc);
    const steel = std('#d6dae0', 0.15, 1);
    const scalpel = new THREE.Group();
    const handle = box(H * 0.008, H * 0.06, H * 0.006, steel);
    handle.position.y = -H * 0.02;
    const blade = cone(H * 0.006, H * 0.04, steel, 4);
    blade.rotation.x = Math.PI;
    blade.position.y = -H * 0.07;
    scalpel.add(handle, blade);
    scalpel.rotation.x = Math.PI / 2;
    scalpel.position.z = H * 0.02;
    rig.handR.add(scalpel);
    weaponTip = blade;
    const pen = box(H * 0.005, H * 0.035, H * 0.005, std('#2a4a8a', 0.4));
    pen.position.set(H * 0.06, H * 0.21, H * 0.07);
    j.spine.add(pen);
  }
  let strings: THREE.MeshBasicMaterial | null = null;
  if (id === 'stephane') {
    // A flat-topped purple bucket hat with a soft brim.
    const felt = std('#5a2a82', 0.85);
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.062, H * 0.07, H * 0.06, 24),
      felt,
    );
    crown.position.y = H * 0.115;
    j.head.add(crown);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.085, H * 0.1, H * 0.018, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: '#5a2a82', roughness: 0.85, side: THREE.DoubleSide }),
    );
    brim.position.y = H * 0.082;
    j.head.add(brim);
    // Eyes (no glasses) and a sly little beard.
    for (const side of [1, -1]) {
      const eye = sphere(H * 0.007, black, 8);
      eye.position.set(side * H * 0.024, H * 0.062, H * 0.062);
      j.head.add(eye);
    }
    const beard = cone(H * 0.018, H * 0.05, hair, 8);
    beard.rotation.x = Math.PI;
    beard.position.set(0, H * 0.0, H * 0.05);
    j.head.add(beard);
    // A gold rope belt on the robe.
    const belt = new THREE.Mesh(new THREE.TorusGeometry(H * 0.09, H * 0.006, 6, 24), gold);
    belt.rotation.x = Math.PI / 2;
    belt.scale.y = 0.75;
    j.hips.add(belt);
    // The electric guitar slung across him: body at the right hip, neck up to the left shoulder.
    const guitar = new THREE.Group();
    const lacquer = std('#c81e3a', 0.25, 0.2);
    const bodyA = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.075, H * 0.075, H * 0.03, 24),
      lacquer,
    );
    bodyA.rotation.x = Math.PI / 2;
    const bodyB = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.06, H * 0.06, H * 0.03, 24),
      lacquer,
    );
    bodyB.rotation.x = Math.PI / 2;
    bodyB.position.y = H * 0.08;
    const guard = new THREE.Mesh(
      new THREE.CylinderGeometry(H * 0.05, H * 0.05, H * 0.004, 20),
      std('#f0ece2', 0.4),
    );
    guard.rotation.x = Math.PI / 2;
    guard.position.set(H * 0.015, H * 0.02, H * 0.017);
    const neckG = box(H * 0.024, H * 0.3, H * 0.016, std('#3a2416', 0.6));
    neckG.position.y = H * 0.27;
    const head = box(H * 0.032, H * 0.06, H * 0.016, black);
    head.position.y = H * 0.44;
    strings = new THREE.MeshBasicMaterial({
      color: '#9fe0ff',
      toneMapped: false,
      transparent: true,
      opacity: 0.5,
    });
    const str = box(H * 0.014, H * 0.46, H * 0.002, strings);
    str.position.set(0, H * 0.22, H * 0.02);
    for (const pick of [0, 1, 2]) {
      const p = box(H * 0.05, H * 0.008, H * 0.006, std('#d6dae0', 0.2, 1));
      p.position.set(0, H * (0.0 + pick * 0.025), H * 0.018);
      guitar.add(p);
    }
    guitar.add(bodyA, bodyB, guard, neckG, head, str);
    guitar.position.set(H * 0.05, H * 0.02, H * 0.1);
    guitar.rotation.z = 0.9;
    j.spine.add(guitar);
    guitarGroup = guitar;
  }
  let aura: THREE.PointLight | null = null;
  const glowMats: THREE.MeshBasicMaterial[] = [];
  if (look.glow) {
    // Tunnel Man: green light runs along the coat's edges and round him.
    const lineMat = new THREE.MeshBasicMaterial({
      color: look.glow,
      toneMapped: false,
      transparent: true,
      opacity: 0.85,
    });
    glowMats.push(lineMat);
    for (const side of [1, -1]) {
      const edge = box(H * 0.006, H * 0.5, H * 0.006, lineMat);
      edge.position.set(side * H * 0.02, H * 0.0, H * 0.085);
      j.hips.add(edge);
      const up = box(H * 0.006, H * 0.22, H * 0.006, lineMat);
      up.position.set(side * H * 0.04, H * 0.16, H * 0.075);
      up.rotation.z = side * 0.3;
      j.spine.add(up);
    }
    aura = new THREE.PointLight(look.glow, 3, 4, 1.8);
    aura.position.y = H * 0.6;
    group.add(aura);
  }
  // The strike trail and the wind-up glow sit at the right fist (or the scalpel).
  const tipMark = new THREE.Object3D();
  tipMark.name = 'tip';
  tipMark.position.y = weaponTip ? -H * 0.09 : -H * 0.05;
  const baseMark = new THREE.Object3D();
  baseMark.name = 'tipBase';
  baseMark.position.y = H * 0.02;
  rig.handR.add(tipMark, baseMark);

  return {
    group,
    joints: j,
    update(t, walk, strike, pose) {
      animate(rig, t, walk, strike, pose, 5.5);
      // Fists stay up like a fighter's when not doing anything else.
      if (guitarGroup) {
        // Stéphane plays: left hand up the neck, right hand strumming over the body; faster and
        // crackling when he winds up a move.
        const busy = pose.move !== null || strike > 0;
        j.shoulderL.rotation.set(-1.1, 0, 0.5);
        j.elbowL.rotation.x = -1.5;
        j.shoulderR.rotation.set(-0.5, 0, -0.2);
        j.elbowR.rotation.x = -1.3 + 0.25 * Math.sin(t * (busy ? 30 : 8));
        if (strings) strings.opacity = busy ? 0.7 + 0.3 * Math.sin(t * 40) : 0.35;
        if (strings) strings.color.set(busy ? '#d8f4ff' : '#9fe0ff');
      } else if (!pose.move && strike === 0 && !pose.rearing && !pose.rush) {
        j.shoulderL.rotation.x = -0.8 + 0.2 * Math.sin(t * 2);
        j.elbowL.rotation.x = -1.7;
      }
      if (aura) aura.intensity = 2.5 + 0.8 * Math.sin(t * 5);
      for (const m of glowMats) m.opacity = 0.65 + 0.3 * Math.sin(t * 6);
      lens.emissiveIntensity = pose.rage ? 1.2 + 0.4 * Math.sin(t * 8) : 0;
    },
    dispose() {
      disposeAll(group);
    },
  };
}
