/**
 * Level armour for the arena's transforming enemies (docs/specs/drive-arena.md, Levels): what a
 * robot or a lizardman puts on as it rises.
 *
 * - Level 2: layered **shoulder plates** on both shoulders and **bracers** on the forearms.
 * - Level 3: bigger plates with a brass trim and spikes, a **breastplate** with a back plate, a
 *   **helmet** (a crest for robots, horns for lizardmen) and a **fire-forged weapon** that glows.
 *
 * The pieces are sized from the body they go on: each joint's own meshes are measured in the
 * joint's frame, so one set of rules fits a robot, a wiry lizard and a heavy one.
 */

import * as THREE from 'three';

import type { Level } from '@/lib/art/levels';

export interface ArmourJoints {
  spine: THREE.Group;
  head: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
}

export interface ArmourStyle {
  /** Helmet top: a robot's crest or a lizardman's horns. */
  helm: 'crest' | 'horns';
  /** The plate: dark iron for lizardmen, blued steel for robots. */
  plate: string;
  /** Trim and rivets at level 3. */
  trim: string;
  env?: THREE.Texture | null;
}

/** The box of a group's own meshes (not its child joints), in the group's frame. */
export function ownBox(g: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  for (const c of g.children) {
    const m = c as THREE.Mesh;
    if (!m.isMesh || !m.geometry) continue;
    m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox;
    if (!b) continue;
    m.updateMatrix();
    box.union(b.clone().applyMatrix4(m.matrix));
  }
  return box;
}

function mats(style: ArmourStyle, level: Level) {
  const plate = new THREE.MeshStandardMaterial({
    color: style.plate,
    metalness: 0.6,
    roughness: 0.42,
    envMap: style.env ?? null,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: level === 3 ? style.trim : style.plate,
    metalness: 1,
    roughness: 0.3,
    envMap: style.env ?? null,
  });
  const strap = new THREE.MeshStandardMaterial({ color: '#3a2416', roughness: 0.85 });
  return { plate, trim, strap };
}

type Mats = ReturnType<typeof mats>;

/** Layered domes over a shoulder, the outer edge tipped down; spikes at level 3. */
function pauldron(r: number, side: 1 | -1, level: Level, m: Mats) {
  const g = new THREE.Group();
  const layers = level === 3 ? 3 : 2;
  for (let i = 0; i < layers; i++) {
    const k = 1 - i * 0.16;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(r * k, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
      m.plate,
    );
    dome.position.y = -i * r * 0.26;
    dome.scale.set(1, 0.75, 1);
    g.add(dome);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(r * k * Math.sin(Math.PI * 0.42), r * 0.05, 6, 32),
      m.trim,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = dome.position.y + r * k * Math.cos(Math.PI * 0.42) * 0.75;
    g.add(rim);
  }
  if (level === 3)
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(r * 0.11, r * 0.55, 8), m.trim);
      spike.position.set((i - 1) * r * 0.3, r * 0.82, 0);
      spike.rotation.z = -side * 0.25 + (i - 1) * 0.15;
      g.add(spike);
    }
  g.rotation.z = side * 0.3;
  g.name = 'armour';
  return g;
}

/** A band of plate round the forearm with a strap. */
function bracer(r: number, len: number, m: Mats) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.88, len, 16, 1, true), m.plate);
  shell.material.side = THREE.DoubleSide;
  g.add(shell);
  for (const y of [len * 0.42, -len * 0.42]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, r * 0.08, 6, 20), m.trim);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
  }
  g.name = 'armour';
  return g;
}

/** A breastplate: a curved shell over the front of the chest, a back plate and a rivet row. */
function cuirass(box: THREE.Box3, level: Level, m: Mats) {
  const g = new THREE.Group();
  const size = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const r = Math.max(size.x, size.z) * 0.44;
  const h = size.y * 0.42;
  const front = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r * 0.86, h, 28, 1, true, -1.15, 2.3),
    m.plate,
  );
  front.material.side = THREE.DoubleSide;
  front.scale.z = Math.max(0.8, size.z / size.x);
  g.add(front);
  const back = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r * 0.9, h * 0.9, 20, 1, true, Math.PI - 0.9, 1.8),
    m.plate,
  );
  back.scale.z = front.scale.z;
  g.add(back);
  // A ridge down the middle, and rivets along the top edge.
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(r * 0.08, h * 0.95, r * 0.08), m.trim);
  ridge.position.z = r * front.scale.z;
  g.add(ridge);
  for (let i = 0; i < 7; i++) {
    const a = -1 + (i / 6) * 2;
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(r * 0.04, 8, 6), m.trim);
    rivet.position.set(Math.sin(a) * r * 1.01, h * 0.42, Math.cos(a) * r * 1.01 * front.scale.z);
    g.add(rivet);
  }
  if (level === 3) {
    const sun = new THREE.Mesh(new THREE.TorusGeometry(r * 0.22, r * 0.035, 6, 24), m.trim);
    sun.position.set(0, h * 0.08, r * front.scale.z + r * 0.03);
    g.add(sun);
  }
  g.position.set(c.x, c.y + size.y * 0.12, c.z);
  g.name = 'armour';
  return g;
}

/** A helmet over the top and back of the head: a dome, a brow band and a crest or horns. */
function helmet(box: THREE.Box3, style: ArmourStyle, m: Mats) {
  const g = new THREE.Group();
  const size = box.getSize(new THREE.Vector3());
  const r = Math.max(size.x, Math.min(size.z, size.x * 1.3)) * 0.58;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    m.plate,
  );
  dome.material.side = THREE.DoubleSide;
  g.add(dome);
  const brow = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.07, 6, 32), m.trim);
  brow.rotation.x = Math.PI / 2;
  g.add(brow);
  if (style.helm === 'crest') {
    const crest = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.9, r * 0.9, r * 0.12, 24, 1, false, -Math.PI / 2, Math.PI),
      m.trim,
    );
    crest.rotation.z = Math.PI / 2;
    crest.position.y = r * 0.55;
    g.add(crest);
  } else {
    for (const side of [1, -1] as const) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(r * 0.16, r * 1.1, 10), m.trim);
      horn.position.set(side * r * 0.75, r * 0.45, -r * 0.1);
      horn.rotation.set(-0.5, 0, -side * 0.7);
      g.add(horn);
    }
  }
  // Over the crown and toward the back, so a long snout stays out in front.
  g.position.set(
    (box.min.x + box.max.x) / 2,
    box.max.y - r * 0.55,
    box.min.z + Math.min(size.z, r * 2) * 0.5,
  );
  g.name = 'armour';
  return g;
}

/** Fire-forged: the weapon's metal turns dark with a glowing edge. */
function forge(weapon: THREE.Object3D) {
  weapon.traverse((o) => {
    const mesh = o as THREE.Mesh;
    const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
    if (!mesh.isMesh || !mat || !('metalness' in mat) || mat.metalness < 0.8) return;
    const hot = mat.clone();
    hot.color.set('#4a4044');
    hot.emissive = new THREE.Color('#ff5a14');
    hot.emissiveIntensity = 0.22;
    mesh.material = hot;
  });
}

/**
 * Puts a level's armour on a body. Level 1 wears none. `weapon` is the weapon held in the right
 * hand, if any, to fire-forge at level 3. Returns the pieces added.
 */
export function dressForLevel(
  joints: ArmourJoints,
  level: Level,
  style: ArmourStyle,
  weapon?: THREE.Object3D | null,
): THREE.Object3D[] {
  if (level < 2) return [];
  const m = mats(style, level);
  const added: THREE.Object3D[] = [];
  const put = (parent: THREE.Object3D, piece: THREE.Object3D) => {
    parent.add(piece);
    added.push(piece);
  };
  for (const [sh, el, side] of [
    [joints.shoulderL, joints.elbowL, 1],
    [joints.shoulderR, joints.elbowR, -1],
  ] as const) {
    const arm = ownBox(sh);
    const fore = ownBox(el);
    const armW = arm.isEmpty() ? 0.1 : arm.getSize(new THREE.Vector3()).x;
    const r = armW * (level === 3 ? 1.05 : 0.9);
    const p = pauldron(r, side, level, m);
    p.position.set(side * armW * 0.1, armW * 0.2, 0);
    put(sh, p);
    if (!fore.isEmpty()) {
      const fs = fore.getSize(new THREE.Vector3());
      const b = bracer(Math.max(fs.x, fs.z) * 0.62, fs.y * 0.45, m);
      b.position.y = fore.min.y + fs.y * 0.45;
      put(el, b);
    }
  }
  if (level === 3) {
    const chest = ownBox(joints.spine);
    if (!chest.isEmpty()) put(joints.spine, cuirass(chest, level, m));
    const head = ownBox(joints.head);
    if (!head.isEmpty()) put(joints.head, helmet(head, style, m));
    if (weapon) forge(weapon);
  }
  for (const a of added)
    a.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
  return added;
}

/**
 * Rusty's reward for two fights won in a row (asked 2026-12-18: "a red crest like the Spartans,
 * very gladiator style"): a bronze helmet dome with a tall red horsehair crest running from the
 * brow over the top and down the back. Sized from the head it goes on.
 */
export function gladiatorHelm(head: THREE.Object3D, env: THREE.Texture | null = null) {
  const box = ownBox(head);
  const size = box.isEmpty() ? new THREE.Vector3(0.4, 0.4, 0.4) : box.getSize(new THREE.Vector3());
  const r = Math.max(size.x, size.z) * 0.56;
  const g = new THREE.Group();
  g.name = 'crest';
  const bronze = new THREE.MeshStandardMaterial({
    color: '#b8863e',
    metalness: 1,
    roughness: 0.32,
    envMap: env,
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    bronze,
  );
  dome.material.side = THREE.DoubleSide;
  g.add(dome);
  const brow = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.08, 6, 32), bronze);
  brow.rotation.x = Math.PI / 2;
  g.add(brow);
  // The holder: a bronze ridge along the top, front to back.
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.07, 6, 24, Math.PI), bronze);
  ridge.rotation.y = Math.PI / 2;
  g.add(ridge);
  // The crest: a fan of red bristles standing out of the ridge, tallest over the crown and
  // sweeping back, with a tail that hangs down behind.
  const reds = ['#c0201a', '#a8180f', '#d8301f'].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }),
  );
  const n = 34;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const a = -1.2 + k * 2.75; // from the brow (front, +z) over the top to the back
    const len = r * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.15)));
    const bristle = new THREE.Mesh(
      new THREE.BoxGeometry(r * 0.16, len, r * (0.16 + 0.06 * Math.sin(i * 1.7))),
      reds[i % 3],
    );
    const lean = 0.25 * k;
    bristle.position.set(0, Math.cos(a) * (r + len / 2), Math.sin(a) * (r + len / 2) * -1);
    bristle.rotation.x = a + lean;
    g.add(bristle);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(r * 0.2, r * 1.3, r * 0.18), reds[1]);
  tail.position.set(0, -r * 0.2, -r * 1.25);
  tail.rotation.x = -0.25;
  g.add(tail);
  // Over the crown of the head.
  const c = box.isEmpty() ? new THREE.Vector3(0, 0.2, 0) : box.getCenter(new THREE.Vector3());
  g.position.set(c.x, (box.isEmpty() ? 0.3 : box.max.y) - r * 0.5, c.z);
  return g;
}
