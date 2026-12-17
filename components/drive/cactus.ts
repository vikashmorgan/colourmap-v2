/**
 * Cactus brawlers, built in code (spec: lib/art/cacti.ts, docs/specs/drive-arena.md). A ribbed
 * cactus body on two short legs, saguaro arms that end in wrapped fists, rows of spines down the
 * ribs, shades, a grin and a flower on top. Rigged like the robots and creatures
 * (hips → spine → head, shoulder → elbow → fist, hip → knee) so it can walk and punch.
 */

import * as THREE from 'three';

import { type CactusSpec, hookPose, punchPose } from '@/lib/art/cacti';
import { walkPose } from '@/lib/art/robots';

export interface CactusJoints {
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
}

export interface Punch {
  hand: 'left' | 'right';
  hook: boolean;
}

export interface CactusView {
  group: THREE.Group;
  joints: CactusJoints;
  /**
   * walk 0 stands in a guard, 1 walks; strike 0..1 runs one punch. A boxer: the left throws the
   * jab, the right the cross, and a hook swings round from the side with either hand.
   */
  update(t: number, walk: number, strike?: number, punch?: Punch): void;
  dispose(): void;
}

const RIBS = 12;

/** A ribbed column: a lathe whose radius ripples round the ribs, rounded at the top. */
function ribbed(radius: number, height: number, mat: THREE.Material, dome = true, bulge = 0) {
  const pts: THREE.Vector2[] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const v = i / n;
    let r = radius * (1 + bulge * Math.sin(Math.PI * v));
    let y = v * height;
    if (dome && v > 0.75) {
      // Round off the top.
      const k = (v - 0.75) / 0.25;
      r *= Math.cos((k * Math.PI) / 2) * 0.98 + 0.02;
      y = 0.75 * height + Math.sin((k * Math.PI) / 2) * (height * 0.25);
    }
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, RIBS * 4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + 0.09 * Math.cos(a * RIBS);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/** Spines along every other rib, in rows up the column. */
function spines(radius: number, height: number, rows: number, mat: THREE.Material, bulge = 0) {
  const count = (RIBS / 2) * rows;
  const geo = new THREE.ConeGeometry(radius * 0.035, radius * 0.22, 4);
  geo.rotateZ(-Math.PI / 2);
  geo.translate(radius * 0.1, 0, 0);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let i = 0;
  for (let row = 0; row < rows; row++)
    for (let rib = 0; rib < RIBS; rib += 2) {
      const v = (row + 0.6) / (rows + 0.5);
      const a = ((rib + (row % 2) * 0.5) / RIBS) * Math.PI * 2;
      const r = radius * (1 + bulge * Math.sin(Math.PI * v)) * 1.08 * (v > 0.75 ? 0.8 : 1);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
      m.compose(
        new THREE.Vector3(Math.cos(a) * r, v * height * 0.95, Math.sin(a) * r),
        q,
        new THREE.Vector3(1, 1, 1),
      );
      inst.setMatrixAt(i++, m);
    }
  return inst;
}

function flower(r: number, petal: THREE.Material, heart: THREE.Material) {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.45, 10, 8), petal);
    p.scale.set(1, 0.35, 0.55);
    const a = (i / 7) * Math.PI * 2;
    p.position.set(Math.cos(a) * r * 0.55, 0, Math.sin(a) * r * 0.55);
    p.rotation.y = -a;
    p.rotation.z = 0.4;
    g.add(p);
  }
  const c = new THREE.Mesh(new THREE.SphereGeometry(r * 0.3, 10, 8), heart);
  c.position.y = r * 0.08;
  g.add(c);
  return g;
}

function shades(
  kind: CactusSpec['shades'],
  w: number,
  lens: THREE.Material,
  frame: THREE.Material,
) {
  const g = new THREE.Group();
  if (kind === 'visor') {
    // One wrap-round mirror band.
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.62, w * 0.6, w * 0.26, 28, 1, true, -1.2, 2.4),
      lens,
    );
    band.rotation.y = Math.PI / 2 + Math.PI;
    band.position.z = -w * 0.5;
    g.add(band);
    return g;
  }
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(w * 0.2, 18, 12), lens);
    if (kind === 'aviator') l.scale.set(1.15, 0.9, 0.35);
    else l.scale.set(1, 1, 0.35);
    l.position.set(s * w * 0.24, kind === 'aviator' ? -w * 0.02 : 0, 0);
    g.add(l);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(w * 0.2, w * 0.022, 6, 20), frame);
    rim.scale.set(kind === 'aviator' ? 1.15 : 1, kind === 'aviator' ? 0.9 : 1, 1);
    rim.position.copy(l.position);
    rim.position.z = w * 0.01;
    g.add(rim);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.12, w * 0.03, w * 0.03), frame);
  bridge.position.y = w * 0.06;
  g.add(bridge);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(w * 0.03, w * 0.03, w * 0.5), frame);
    arm.position.set(s * w * 0.44, w * 0.04, -w * 0.24);
    arm.rotation.y = s * 0.25;
    g.add(arm);
  }
  return g;
}

export function buildCactus(spec: CactusSpec, env: THREE.Texture | null = null): CactusView {
  const H = spec.height;
  const barrel = spec.shape === 'barrel';
  const skin = new THREE.MeshPhysicalMaterial({
    color: spec.skin,
    roughness: 0.55,
    clearcoat: 0.35,
    clearcoatRoughness: 0.5,
    sheen: 0.4,
    sheenColor: new THREE.Color('#b8e0a0'),
  });
  const spineMat = new THREE.MeshStandardMaterial({ color: spec.spine, roughness: 0.6 });
  const wrap = new THREE.MeshStandardMaterial({ color: spec.wrap, roughness: 0.85 });
  const petal = new THREE.MeshStandardMaterial({ color: spec.flower, roughness: 0.6 });
  const heart = new THREE.MeshStandardMaterial({ color: '#f8d040', roughness: 0.5 });
  const lens = new THREE.MeshPhysicalMaterial({
    color: spec.lens,
    metalness: 0.9,
    roughness: 0.08,
    clearcoat: 1,
    envMap: env,
    envMapIntensity: 1.4,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: '#d8b060',
    metalness: 1,
    roughness: 0.3,
    envMap: env,
  });
  const mouth = new THREE.MeshStandardMaterial({ color: '#1e2a16', roughness: 0.9 });
  const tooth = new THREE.MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.4 });
  const mats = [skin, spineMat, wrap, petal, heart, lens, frame, mouth, tooth];

  const legLen = H * (barrel ? 0.2 : 0.24);
  const bodyH = H - legLen;
  const R = barrel ? H * 0.3 : H * 0.15;

  const group = new THREE.Group();
  group.name = `cactus-${spec.id}`;
  const hips = new THREE.Group();
  hips.position.y = legLen;
  group.add(hips);
  const spine = new THREE.Group();
  hips.add(spine);
  const body = ribbed(R, bodyH, skin, true, barrel ? 0.18 : 0.04);
  spine.add(body);
  spine.add(spines(R, bodyH, barrel ? 6 : 9, spineMat, barrel ? 0.18 : 0.04));

  // The "head" is the top of the body: shades, a grin and the flower.
  const head = new THREE.Group();
  head.position.y = bodyH * (barrel ? 0.62 : 0.8);
  spine.add(head);
  const faceR = R * (barrel ? 1.12 : 1.02);
  const glasses = shades(spec.shades, faceR * (barrel ? 1.3 : 1.9), lens, frame);
  glasses.position.set(0, faceR * (barrel ? 0.05 : 0), faceR * (barrel ? 0.98 : 1.02));
  head.add(glasses);
  // A cocky white grin with a dark lip under it.
  const grin = new THREE.Mesh(
    new THREE.TorusGeometry(faceR * 0.34, faceR * 0.075, 8, 20, Math.PI * 0.8),
    tooth,
  );
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(faceR * 0.34, faceR * 0.03, 6, 20, Math.PI * 0.8),
    mouth,
  );
  lip.position.set(0, -faceR * 0.06, faceR * 0.02);
  lip.rotation.z = Math.PI + Math.PI * 0.1;
  lip.position.add(new THREE.Vector3(0, -faceR * 0.28, faceR * 1.12));
  head.add(lip);
  grin.rotation.z = Math.PI + Math.PI * 0.1;
  grin.position.set(0, -faceR * 0.28, faceR * 1.12);
  head.add(grin);
  const gold = new THREE.Mesh(
    new THREE.BoxGeometry(faceR * 0.1, faceR * 0.08, faceR * 0.04),
    tooth,
  );
  gold.position.set(faceR * 0.1, -faceR * 0.55, faceR * 1.12);
  head.add(gold);
  const top = flower(R * (barrel ? 0.45 : 0.6), petal, heart);
  top.position.set(R * 0.15, bodyH - head.position.y - R * 0.02, 0);
  top.rotation.z = -0.25;
  head.add(top);

  // Saguaro arms: out from the sides, up at the elbow, wrapped fists.
  const armR = R * (barrel ? 0.32 : 0.5);
  const upperLen = H * 0.2;
  const foreLen = H * 0.2;
  const arm = (side: 1 | -1) => {
    const sh = new THREE.Group();
    sh.position.set(side * R * (barrel ? 1.1 : 0.95), bodyH * (barrel ? 0.45 : 0.55), 0);
    spine.add(sh);
    const upper = ribbed(armR, upperLen, skin, false);
    // The upper arm leaves the body sideways and droops; its end is the elbow.
    const tilt = Math.PI / 2 - 0.35;
    upper.rotation.set(0, 0, side * -tilt);
    sh.add(upper);
    sh.add(new THREE.Mesh(new THREE.SphereGeometry(armR * 1.05, 14, 10), skin));
    const el = new THREE.Group();
    el.position.set(side * Math.sin(tilt) * upperLen, Math.cos(tilt) * upperLen, 0);
    sh.add(el);
    el.add(new THREE.Mesh(new THREE.SphereGeometry(armR * 1.02, 14, 10), skin));
    // The forearm hangs down −y from the elbow, like every rig here; the guard pose lifts it.
    const fore = ribbed(armR * 0.95, foreLen, skin, false);
    fore.rotation.x = Math.PI;
    el.add(fore);
    el.add(spines(armR * 0.95, foreLen, 3, spineMat).rotateX(Math.PI));
    const fist = new THREE.Group();
    fist.position.y = -foreLen - armR * 0.6;
    el.add(fist);
    const knuckles = new THREE.Mesh(new THREE.SphereGeometry(armR * 1.35, 16, 12), skin);
    knuckles.scale.set(1, 1.1, 1.05);
    fist.add(knuckles);
    for (let i = 0; i < 3; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(armR * 1.25, armR * 0.18, 6, 20), wrap);
      band.rotation.x = Math.PI / 2;
      band.position.y = armR * (0.55 - i * 0.45);
      band.scale.setScalar(1 - Math.abs(i - 1) * 0.08);
      fist.add(band);
    }
    return { sh, el };
  };
  const L = arm(1);
  const Rt = arm(-1);

  // Two short stubby legs with flat feet.
  const legR = R * (barrel ? 0.38 : 0.45);
  const leg = (side: 1 | -1) => {
    const hp = new THREE.Group();
    hp.position.set(side * R * 0.45, 0, 0);
    hips.add(hp);
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(legR, legR * 0.9, legLen * 0.55, 14),
      skin,
    );
    thigh.position.y = -legLen * 0.27;
    hp.add(thigh);
    const kn = new THREE.Group();
    kn.position.y = -legLen * 0.55;
    hp.add(kn);
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(legR * 0.9, legR, legLen * 0.45, 14),
      skin,
    );
    shin.position.y = -legLen * 0.22;
    kn.add(shin);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(legR * 1.15, 14, 10), wrap);
    foot.scale.set(1, 0.5, 1.5);
    foot.position.set(0, -legLen * 0.42, legR * 0.4);
    kn.add(foot);
    return { hp, kn };
  };
  const LL = leg(1);
  const RL = leg(-1);

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  return {
    group,
    joints: {
      hips,
      spine,
      head,
      shoulderL: L.sh,
      shoulderR: Rt.sh,
      elbowL: L.el,
      elbowR: Rt.el,
      hipL: LL.hp,
      hipR: RL.hp,
      kneeL: LL.kn,
      kneeR: RL.kn,
    },
    update(t: number, walk: number, strike = 0, punch: Punch = { hand: 'right', hook: false }) {
      const pose = walkPose(t * (barrel ? 6.5 : 5), walk);
      const p = punch.hook ? hookPose(strike) : { ...punchPose(strike), swing: 0 };
      // The left hand's punch mirrors the right's: the body turns the other way.
      const dir = punch.hand === 'right' ? 1 : -1;
      const P = punch.hand === 'right' ? Rt : L;
      const G = punch.hand === 'right' ? L : Rt;
      LL.hp.rotation.x = -pose.hipL * 0.8;
      RL.hp.rotation.x = -pose.hipR * 0.8;
      LL.kn.rotation.x = pose.kneeL * 0.8;
      RL.kn.rotation.x = pose.kneeR * 0.8;
      // Footwork: a boxer's bounce on the toes and a little shuffle side to side, even standing.
      const still = 1 - walk;
      hips.position.y = legLen + pose.bob + still * 0.03 * Math.abs(Math.sin(t * 5));
      hips.position.x = still * 0.05 * Math.sin(t * 2.5);
      LL.hp.rotation.z = still * 0.08 * Math.sin(t * 2.5);
      RL.hp.rotation.z = still * 0.08 * Math.sin(t * 2.5);
      // Guard: both fists up in front of the face, the punching one drives out.
      G.sh.rotation.x = -0.9 + pose.shoulderL * 0.3;
      G.el.rotation.x = -1.9;
      G.sh.rotation.y = 0.5 * (G === L ? 1 : -1);
      P.sh.rotation.x = -0.9 + pose.shoulderR * 0.3 + p.shoulder;
      P.el.rotation.x = -1.9 + p.elbow;
      P.sh.rotation.y = 0.5 * (P === L ? 1 : -1) + p.swing * (P === L ? -1 : 1);
      spine.rotation.y = dir * p.twist + pose.sway;
      spine.rotation.x = p.lean;
      head.rotation.y = (1 - walk) * 0.15 * Math.sin(t * 0.7);
    },
    dispose() {
      group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.geometry.dispose();
      });
      for (const m of mats) m.dispose();
    },
  };
}
