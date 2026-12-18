/**
 * Goblins and lizardmen as meshes (lib/art/creatures.ts holds the roster).
 *
 * Built like the robots: a rig of nested joints (hips → spine → neck → head, shoulder → elbow →
 * hand with its weapon, hip → knee → ankle, and for lizardmen a tail in four links), so they can
 * walk now and fight later. The look aims at cool, not grotesque: lean athletic bodies, sharp
 * faces, glowing fire eyes, leather and bronze, warm colours.
 */

import * as THREE from 'three';

import { fbm } from '@/components/drive/robots';
import { type CreatureSpec, strikePose } from '@/lib/art/creatures';
import { walkPose } from '@/lib/art/robots';

export interface CreatureJoints {
  hips: THREE.Group;
  spine: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  handL: THREE.Group;
  handR: THREE.Group;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  /** The tail's links, root first; empty for goblins. */
  tail: THREE.Group[];
}

export interface CreatureView {
  group: THREE.Group;
  joints: CreatureJoints;
  /** walk 0 stands ready, 1 walks; strike 0..1 runs one swing of the weapon arm; cut picks which combo cut. */
  update(t: number, walk: number, strike?: number, cut?: number): void;
  dispose(): void;
}

/* ── Textures ──────────────────────────────────────────────────────── */

const canDraw = () =>
  typeof document !== 'undefined' &&
  !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

const N = 256;
type Rgb = [number, number, number];
const hex = (h: string): Rgb => {
  const n = Number.parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const shade = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

function texture(fill: (x: number, y: number, i: number) => Rgb, srgb = true) {
  if (!canDraw()) return null;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const [r, gg, b] = fill(x, y, i);
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = gg;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let noise: { a: Float32Array; b: Float32Array } | null = null;
const noiseLayers = () => {
  if (!noise) noise = { a: fbm(N, 4, 5, 3), b: fbm(N, 16, 3, 5) };
  return noise;
};

/** Goblin skin: smooth, softly mottled, a few darker freckles. */
function skinTexture(skin: string) {
  const n = noiseLayers();
  const base = hex(skin);
  return texture((_x, _y, i) => {
    const k = 0.86 + n.a[i] * 0.28 - (n.b[i] > 0.72 ? 0.12 : 0);
    return shade(base, k);
  });
}

/**
 * Scales: staggered rows of rounded scales, each lit at its crown and darker at its edge, a little
 * colour drift across the hide. Also returns a bump map of the same scales.
 */
function scaleTextures(skin: string): { map: THREE.Texture | null; bump: THREE.Texture | null } {
  const n = noiseLayers();
  const base = hex(skin);
  const S = 16;
  const cell = (x: number, y: number) => {
    const row = Math.floor(y / (S * 0.75));
    const ox = row % 2 ? S / 2 : 0;
    const cx = Math.floor((x + ox) / S) * S - ox + S / 2;
    const cy = row * S * 0.75 + S * 0.45;
    const d = Math.hypot((x - cx) / (S * 0.55), (y - cy) / (S * 0.6));
    return Math.min(1, d);
  };
  const map = texture((x, y, i) => {
    const d = cell(x, y);
    const k = (1.12 - d * d * 0.55) * (0.88 + n.a[i] * 0.24);
    return shade(base, k);
  });
  const bump = texture((x, y) => {
    const d = cell(x, y);
    const v = 255 * (1 - d * d);
    return [v, v, v];
  }, false);
  return { map, bump };
}

/** Leather: brown grain, worn paler patches, a stitched seam every so often. */
function leatherTexture(colour: string) {
  const n = noiseLayers();
  const base = hex(colour);
  const pale = mixRgb(base, [200, 160, 110], 0.35);
  return texture((x, y, i) => {
    let c = mixRgb(base, pale, Math.max(0, n.a[i] - 0.55) * 1.6);
    c = shade(c, 0.9 + n.b[i] * 0.2);
    if (y % 64 === 8 && x % 8 < 4) c = mixRgb(c, [220, 190, 140], 0.6);
    return c;
  });
}

/* ── Shapes ────────────────────────────────────────────────────────── */

function capsule(r: number, len: number, mat: THREE.Material, seg = 16) {
  return new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, seg), mat);
}

function sphere(r: number, mat: THREE.Material, seg = 24) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat);
}

function cone(r: number, h: number, mat: THREE.Material, seg = 12) {
  return new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
}

/** A limb segment hanging down from its joint: a tapered capsule with its top at the origin. */
function segment(r0: number, r1: number, len: number, mat: THREE.Material) {
  const pts: THREE.Vector2[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    // Rounded ends, a muscle swell a third of the way down.
    const end = Math.sin(Math.PI * Math.min(1, k * 6)) * (k < 0.17 ? 1 : 0);
    const swell = 1 + 0.12 * Math.sin(Math.PI * Math.min(1, k * 1.5));
    let r = (r0 + (r1 - r0) * k) * swell;
    if (k < 0.08) r *= Math.sqrt(k / 0.08) * 0.6 + 0.4;
    if (k > 0.92) r *= Math.sqrt((1 - k) / 0.08) * 0.6 + 0.4;
    pts.push(new THREE.Vector2(Math.max(0.001, r + end * 0), -len * k));
  }
  pts.reverse();
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mat);
}

/** A torso from a profile: hips, waist, chest, shoulders; flatter front to back. */
function torsoMesh(h: number, hip: number, waist: number, chest: number, mat: THREE.Material) {
  const prof: [number, number][] = [
    [0, hip * 0.6],
    [0.08, hip],
    [0.3, waist],
    [0.62, chest],
    [0.82, chest * 1.02],
    [0.95, chest * 0.75],
    [1, chest * 0.3],
  ];
  const pts = prof.map(([k, r]) => new THREE.Vector2(r, k * h));
  const curve = new THREE.SplineCurve(pts);
  const geo = new THREE.LatheGeometry(curve.getPoints(24), 28);
  geo.scale(1, 1, 0.68);
  return new THREE.Mesh(geo, mat);
}

/** A flat leaf (ears, blades, frill spines), pointing +y, lying in the xy plane. */
function leaf(w: number, h: number, thick: number, mat: THREE.Material, curve = 0.3) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.quadraticCurveTo(-w * (0.5 + curve), h * 0.5, 0, h);
  s.quadraticCurveTo(w * 0.4, h * 0.45, w / 2, 0);
  s.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: true,
    bevelSize: thick * 0.5,
    bevelThickness: thick * 0.5,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -thick / 2);
  return new THREE.Mesh(geo, mat);
}

/** A curved blade with a fuller, edge up, along +y from the guard. */
function bladeShape(len: number, w: number, hook: number) {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.4, 0);
  s.quadraticCurveTo(-w * 0.6 - hook * len, len * 0.6, -hook * len * 0.6, len);
  s.quadraticCurveTo(w * 0.7 - hook * len * 0.3, len * 0.55, w * 0.5, 0);
  s.lineTo(-w * 0.4, 0);
  return s;
}

function blade(len: number, w: number, hook: number, mat: THREE.Material) {
  const geo = new THREE.ExtrudeGeometry(bladeShape(len, w, hook), {
    depth: w * 0.08,
    bevelEnabled: true,
    bevelSize: w * 0.06,
    bevelThickness: w * 0.05,
    bevelSegments: 1,
    curveSegments: 16,
  });
  geo.translate(0, 0, -w * 0.04);
  return new THREE.Mesh(geo, mat);
}

/* ── Materials ─────────────────────────────────────────────────────── */

interface Mats {
  skin: THREE.MeshPhysicalMaterial;
  belly: THREE.MeshPhysicalMaterial;
  leather: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  eye: THREE.MeshBasicMaterial;
  fire: THREE.MeshBasicMaterial;
  all: THREE.Material[];
}

const texCache = new Map<string, THREE.Texture | null>();
function cached(key: string, make: () => THREE.Texture | null) {
  if (!texCache.has(key)) texCache.set(key, make());
  return texCache.get(key) ?? null;
}

function makeMats(spec: CreatureSpec, env: THREE.Texture | null): Mats {
  const lizard = spec.kind === 'lizard';
  const skin = new THREE.MeshPhysicalMaterial({
    color: spec.skin,
    roughness: lizard ? 0.45 : 0.62,
    metalness: 0,
    clearcoat: lizard ? 0.35 : 0,
    clearcoatRoughness: 0.4,
    sheen: lizard ? 0 : 0.4,
    sheenColor: new THREE.Color(spec.belly),
    sheenRoughness: 0.6,
    envMap: env,
  });
  if (lizard) {
    const t = scaleTextures(spec.skin);
    const map = cached(`scale${spec.skin}`, () => t.map);
    const bump = cached(`scaleBump${spec.skin}`, () => t.bump);
    if (map) {
      skin.map = map;
      skin.color.set('#ffffff');
      map.repeat.set(3, 3);
    }
    if (bump) {
      skin.bumpMap = bump;
      skin.bumpScale = 3;
      bump.repeat.set(3, 3);
    }
  } else {
    const map = cached(`skin${spec.skin}`, () => skinTexture(spec.skin));
    if (map) {
      skin.map = map;
      skin.color.set('#ffffff');
    }
  }
  const belly = new THREE.MeshPhysicalMaterial({
    color: spec.belly,
    roughness: 0.5,
    clearcoat: lizard ? 0.3 : 0,
    envMap: env,
  });
  const leatherMap = cached(`leather${spec.leather}`, () => leatherTexture(spec.leather));
  const leather = new THREE.MeshStandardMaterial({
    color: leatherMap ? '#ffffff' : spec.leather,
    map: leatherMap,
    roughness: 0.8,
    side: THREE.DoubleSide,
    envMap: env,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: spec.metal,
    metalness: 1,
    roughness: 0.28,
    envMap: env,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e100a, roughness: 0.5 });
  const bone = new THREE.MeshStandardMaterial({ color: 0xe8d4a8, roughness: 0.45 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3418, roughness: 0.7 });
  const steel = new THREE.MeshStandardMaterial({
    color: 0xe0c89a,
    metalness: 1,
    roughness: 0.18,
    envMap: env,
  });
  const eye = new THREE.MeshBasicMaterial({ color: spec.eyes });
  const fire = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  return {
    skin,
    belly,
    leather,
    metal,
    dark,
    bone,
    wood,
    steel,
    eye,
    fire,
    all: [skin, belly, leather, metal, dark, bone, wood, steel, eye, fire],
  };
}

/* ── Heads ─────────────────────────────────────────────────────────── */

/** An almond eye that glows, with a dark slit, facing +z. */
function eye(r: number, mats: Mats, slit: boolean) {
  const g = new THREE.Group();
  const ball = sphere(r, mats.eye, 16);
  ball.scale.set(1.25, 0.62, 0.55);
  g.add(ball);
  if (slit) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, r * 1.1, r * 0.2), mats.dark);
    p.position.z = r * 0.45;
    g.add(p);
  }
  return g;
}

function goblinHead(spec: CreatureSpec, head: THREE.Group, jaw: THREE.Group, r: number, m: Mats) {
  // A narrow, angular face: cranium, a tapering lower face, high cheek ridges.
  const skull = sphere(r, m.skin, 32);
  skull.scale.set(0.86, 0.95, 0.98);
  skull.position.y = r * 1.05;
  head.add(skull);
  const face = sphere(r * 0.62, m.skin, 28);
  face.scale.set(0.95, 1.15, 0.95);
  face.position.set(0, r * 0.68, r * 0.42);
  head.add(face);
  for (const s of [-1, 1]) {
    const ridge = capsule(r * 0.08, r * 0.38, m.skin);
    ridge.rotation.set(0.2, 0, Math.PI / 2 + s * 0.55);
    ridge.position.set(s * r * 0.42, r * 0.72, r * 0.72);
    head.add(ridge);
    // A dark socket and a large glowing almond eye, tilted up at the outer corner.
    const socket = sphere(r * 0.22, m.dark, 16);
    socket.scale.set(1.3, 0.62, 0.5);
    socket.rotation.z = s * 0.3;
    socket.position.set(s * r * 0.33, r * 0.98, r * 0.8);
    head.add(socket);
    const e = eye(r * 0.2, m, false);
    e.rotation.set(0, s * 0.3, s * 0.3);
    e.position.set(s * r * 0.33, r * 0.98, r * 0.85);
    head.add(e);
    // Heavy brows angled down to the nose: a keen, hunting look.
    const brow = capsule(r * 0.09, r * 0.4, m.skin);
    brow.rotation.z = Math.PI / 2 + s * -0.38;
    brow.position.set(s * r * 0.3, r * 1.15, r * 0.84);
    head.add(brow);
    // Long swept ears, with a brass ring.
    const ear = leaf(r * 0.62, r * 1.9, r * 0.06, m.skin, 0.15);
    ear.rotation.set(-0.2, s * -1.1, s * -1.15);
    ear.position.set(s * r * 0.78, r * 1.02, -r * 0.05);
    head.add(ear);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.09, r * 0.022, 6, 16), m.metal);
    ring.position.set(s * r * 1.12, r * 0.86, -r * 0.1);
    ring.rotation.y = Math.PI / 2;
    head.add(ring);
  }
  const nose = cone(r * 0.11, r * 0.62, m.skin);
  nose.rotation.x = Math.PI / 2 + 0.5;
  nose.position.set(0, r * 0.78, r * 1.08);
  head.add(nose);
  // The jaw (a joint, so it can snarl): a narrow pointed chin, two small tusks.
  jaw.position.set(0, r * 0.42, r * 0.3);
  head.add(jaw);
  const chin = sphere(r * 0.4, m.skin);
  chin.scale.set(0.95, 0.55, 1.15);
  chin.position.set(0, -r * 0.02, r * 0.35);
  jaw.add(chin);
  for (const s of [-1, 1]) {
    const tusk = cone(r * 0.045, r * 0.17, m.bone, 8);
    tusk.position.set(s * r * 0.2, r * 0.16, r * 0.72);
    tusk.rotation.z = s * -0.15;
    jaw.add(tusk);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(r * 0.42, r * 0.025, r * 0.05), m.dark);
  mouth.position.set(0, r * 0.5, r * 0.94);
  mouth.rotation.x = 0.3;
  head.add(mouth);

  if (spec.gear === 'hood') {
    // A deep hood with a point that falls back, framing the face in shadow.
    const geo = new THREE.SphereGeometry(
      r * 1.14,
      32,
      20,
      Math.PI / 2 + 0.85,
      Math.PI * 2 - 1.7,
      0,
      Math.PI * 0.7,
    );
    const hood = new THREE.Mesh(geo, m.leather);
    hood.position.set(0, r * 1.02, -r * 0.02);
    head.add(hood);
    const tip = cone(r * 0.5, r * 1.1, m.leather, 16);
    tip.rotation.x = -2.3;
    tip.position.set(0, r * 1.45, -r * 1.05);
    head.add(tip);
  } else if (spec.gear === 'goggles') {
    // Brass goggles pushed up on the brow, a leather strap round the head.
    const strap = new THREE.Mesh(new THREE.TorusGeometry(r * 0.97, r * 0.07, 8, 40), m.leather);
    strap.rotation.x = Math.PI / 2 - 0.3;
    strap.position.y = r * 1.38;
    head.add(strap);
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.2, r * 0.07, 10, 24), m.metal);
      rim.position.set(s * r * 0.3, r * 1.55, r * 0.72);
      rim.rotation.x = -0.6;
      head.add(rim);
      const lens = sphere(r * 0.18, m.eye, 16);
      lens.scale.z = 0.4;
      lens.position.copy(rim.position);
      lens.rotation.x = -0.6;
      head.add(lens);
    }
    // A short swept crest of dark hair behind.
    for (let i = 0; i < 4; i++) {
      const lock = leaf(r * 0.35, r * 0.9, r * 0.05, m.dark, 0.2);
      lock.rotation.set(-1.7 + i * 0.15, 0, (i - 1.5) * 0.25);
      lock.position.set((i - 1.5) * r * 0.18, r * 1.7, -r * 0.4);
      head.add(lock);
    }
  } else {
    // A tall swept mohawk of blades of dark hair, and glowing marks on the brow.
    for (let i = 0; i < 6; i++) {
      const lock = leaf(r * 0.3, r * (0.9 - i * 0.06), r * 0.05, m.dark, 0.3);
      lock.rotation.set(0.3 - i * 0.42, Math.PI / 2, 0);
      lock.position.set(0, r * 1.92 - i * r * 0.06, r * 0.5 - i * r * 0.28);
      head.add(lock);
    }
    for (const s of [-1, 0, 1]) {
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.05, r * 0.22), m.fire);
      mark.position.set(s * r * 0.18, r * 1.42, r * 0.93);
      mark.rotation.x = -0.4;
      head.add(mark);
    }
  }
}

function lizardHead(spec: CreatureSpec, head: THREE.Group, jaw: THREE.Group, r: number, m: Mats) {
  // A long wedge of a skull with a tapering snout; the jaw hinges open.
  const skull = sphere(r, m.skin, 32);
  skull.scale.set(0.82, 0.78, 0.95);
  skull.position.set(0, r * 0.95, 0);
  head.add(skull);
  const snout = segment(r * 0.62, r * 0.3, r * 1.55, m.skin);
  snout.rotation.x = -Math.PI / 2 + 0.06;
  snout.scale.set(1, 1, 0.72);
  snout.position.set(0, r * 1.02, r * 0.25);
  head.add(snout);
  for (const s of [-1, 1]) {
    // Brow ridges running back into horns; eyes set into the sides under them.
    const ridge = capsule(r * 0.13, r * 0.75, m.skin);
    ridge.rotation.set(Math.PI / 2 + 0.3, s * 0.2, 0);
    ridge.position.set(s * r * 0.42, r * 1.38, r * 0.35);
    head.add(ridge);
    const horn = cone(r * 0.13, r * 0.95, m.bone, 10);
    horn.rotation.set(-1.95, 0, s * -0.3);
    horn.position.set(s * r * 0.45, r * 1.5, -r * 0.5);
    head.add(horn);
    const e = eye(r * 0.2, m, true);
    e.rotation.y = s * 0.85;
    e.position.set(s * r * 0.55, r * 1.18, r * 0.5);
    head.add(e);
    const nostril = sphere(r * 0.05, m.dark, 8);
    nostril.position.set(s * r * 0.13, r * 1.17, r * 1.72);
    head.add(nostril);
  }
  jaw.position.set(0, r * 0.86, -r * 0.05);
  head.add(jaw);
  const lower = segment(r * 0.5, r * 0.24, r * 1.6, m.belly);
  lower.rotation.x = -Math.PI / 2 + 0.04;
  lower.scale.set(1, 1, 0.5);
  lower.position.set(0, 0, r * 0.2);
  jaw.add(lower);
  // A row of teeth along each side of the jaw.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const tooth = cone(r * 0.035, r * 0.12, m.bone, 6);
      tooth.position.set(s * r * (0.36 - i * 0.03), r * 0.18, r * (0.5 + i * 0.2));
      jaw.add(tooth);
    }

  if (spec.gear === 'crest') {
    // A row of spines from the brow down the back of the head.
    for (let i = 0; i < 6; i++) {
      const spine = leaf(r * 0.38, r * (0.75 - i * 0.07), r * 0.04, m.metal, 0.25);
      spine.material = m.belly;
      spine.rotation.set(-0.6 - i * 0.2, Math.PI / 2, 0);
      spine.position.set(0, r * (1.7 - i * 0.12), r * (0.55 - i * 0.3));
      head.add(spine);
    }
  } else if (spec.gear === 'helm') {
    // A bronze helm: a cap over the skull, a ridge, a nose guard down the snout, cheek plates.
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.05, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      m.metal,
    );
    cap.scale.set(0.9, 0.9, 1.12);
    cap.position.set(0, r * 1.1, -r * 0.05);
    head.add(cap);
    const ridge = leaf(r * 1.6, r * 0.45, r * 0.06, m.metal, 0.1);
    ridge.rotation.y = Math.PI / 2;
    ridge.position.set(0, r * 1.95, -r * 0.1);
    head.add(ridge);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, r * 0.12, r * 1.1), m.metal);
    guard.position.set(0, r * 1.38, r * 1.05);
    guard.rotation.x = 0.12;
    head.add(guard);
    for (const s of [-1, 1]) {
      const plate = leaf(r * 0.7, r * 0.9, r * 0.05, m.metal, 0.1);
      plate.rotation.set(Math.PI, s * 1.35, 0);
      plate.position.set(s * r * 0.86, r * 1.15, r * 0.05);
      head.add(plate);
    }
  } else {
    // A fan frill behind the head: ribs of bone with skin stretched between.
    const fan = new THREE.Group();
    const membrane = new THREE.Mesh(
      new THREE.CircleGeometry(r * 1.75, 32, Math.PI * 0.05, Math.PI * 0.9),
      m.leather,
    );
    fan.add(membrane);
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (0.05 + (i / 8) * 0.9);
      const rib = cone(r * 0.04, r * 1.95, m.bone, 6);
      rib.position.set(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97, r * 0.01);
      rib.rotation.z = a - Math.PI / 2;
      fan.add(rib);
    }
    fan.rotation.x = -0.35;
    fan.position.set(0, r * 0.95, -r * 0.6);
    head.add(fan);
  }
}

/* ── Weapons (held in a hand: the grip at the origin, the business end along +y) ── */

function weapon(kind: CreatureSpec['weapon'], s: number, m: Mats, off = false): THREE.Group {
  const g = new THREE.Group();
  const grip = (len: number, r: number) => {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m.leather);
    g.add(h);
    const pommel = sphere(r * 1.4, m.metal, 12);
    pommel.position.y = -len / 2;
    g.add(pommel);
  };
  if (kind === 'twinDaggers' || kind === 'twinBlades') {
    const big = kind === 'twinBlades';
    grip(s * (big ? 0.16 : 0.1), s * 0.018);
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(s * (big ? 0.14 : 0.09), s * 0.02, s * 0.03),
      m.metal,
    );
    guard.position.y = s * (big ? 0.08 : 0.05);
    g.add(guard);
    const b = blade(s * (big ? 0.62 : 0.3), s * (big ? 0.07 : 0.05), big ? 0.18 : 0.08, m.steel);
    b.position.y = s * (big ? 0.09 : 0.06);
    if (off) b.scale.x = -1;
    g.add(b);
  } else if (kind === 'cleaver') {
    grip(s * 0.2, s * 0.022);
    const s2 = new THREE.Shape();
    s2.moveTo(-s * 0.03, 0);
    s2.lineTo(-s * 0.05, s * 0.42);
    s2.quadraticCurveTo(s * 0.05, s * 0.5, s * 0.2, s * 0.44);
    s2.lineTo(s * 0.16, s * 0.05);
    s2.lineTo(-s * 0.03, 0);
    const hole = new THREE.Path();
    hole.absarc(s * 0.1, s * 0.36, s * 0.025, 0, Math.PI * 2, true);
    s2.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s2, {
      depth: s * 0.012,
      bevelEnabled: true,
      bevelSize: s * 0.008,
      bevelThickness: s * 0.006,
      bevelSegments: 1,
    });
    const b = new THREE.Mesh(geo, m.steel);
    b.position.y = s * 0.1;
    g.add(b);
  } else if (kind === 'staff') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(s * 0.025, s * 0.032, s * 1.7, 10),
      m.wood,
    );
    shaft.position.y = s * 0.45;
    g.add(shaft);
    // A cage of three claws round a burning orb.
    const top = s * 1.3;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const claw = cone(s * 0.014, s * 0.16, m.metal, 6);
      claw.position.set(Math.cos(a) * s * 0.045, top + s * 0.06, Math.sin(a) * s * 0.045);
      claw.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      g.add(claw);
    }
    const orb = sphere(s * 0.05, m.fire, 16);
    orb.name = 'orb';
    orb.position.y = top + s * 0.08;
    g.add(orb);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(s * 0.09, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0xff7a20,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.copy(orb.position);
    g.add(halo);
    const light = new THREE.PointLight(0xff8a30, 0.6, 2.5, 2);
    light.position.copy(orb.position);
    g.add(light);
    for (let i = 0; i < 3; i++) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(s * 0.026, s * 0.006, 6, 12), m.leather);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.y = s * (0.9 + i * 0.04);
      g.add(wrap);
    }
  } else if (kind === 'spearShield' || kind === 'glaive') {
    const glaive = kind === 'glaive';
    const len = s * (glaive ? 1.25 : 1.35);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.016, s * 0.018, len, 10), m.wood);
    shaft.position.y = len * 0.25;
    g.add(shaft);
    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(s * 0.02, s * 0.026, s * 0.07, 10),
      m.metal,
    );
    socket.position.y = len * 0.75;
    g.add(socket);
    const head = glaive
      ? blade(s * 0.42, s * 0.11, 0.2, m.steel)
      : leaf(s * 0.07, s * 0.26, s * 0.012, m.steel, 0.05);
    head.position.y = len * 0.75 + s * 0.03;
    g.add(head);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s * 0.025, s * 0.007, 6, 12), m.metal);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = len * 0.71;
    g.add(ring);
    // A red tassel under the head.
    const tassel = cone(
      s * 0.03,
      s * 0.12,
      new THREE.MeshStandardMaterial({ color: 0x9c2a1c, roughness: 0.9 }),
      10,
    );
    tassel.rotation.x = Math.PI;
    tassel.position.y = len * 0.67;
    g.add(tassel);
  }
  return g;
}

/**
 * Marks a weapon built along +y with two empty points, 'tipBase' and 'tip', a third of the way up
 * and at its far end, so a swing trail can follow the cutting part. Call before placing it.
 */
export function markTip(w: THREE.Object3D) {
  w.updateMatrixWorld(true);
  const top = new THREE.Box3().setFromObject(w).max.y;
  const tip = new THREE.Object3D();
  tip.name = 'tip';
  tip.position.y = top;
  const base = new THREE.Object3D();
  base.name = 'tipBase';
  base.position.y = top * 0.35;
  w.add(tip, base);
}

/** A round bronze shield on the forearm, facing +z: a domed face, a boss, rings, a rim. */
function shield(s: number, m: Mats) {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    pts.push(new THREE.Vector2(k * s * 0.32, Math.cos(k * Math.PI * 0.5) * s * 0.05));
  }
  const face = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), m.metal);
  face.rotation.x = Math.PI / 2;
  g.add(face);
  const back = new THREE.Mesh(new THREE.CircleGeometry(s * 0.32, 40), m.leather);
  back.rotation.y = Math.PI;
  g.add(back);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(s * 0.32, s * 0.014, 8, 48), m.metal);
  g.add(rim);
  for (const k of [0.62, 0.38]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s * 0.32 * k, s * 0.006, 6, 40), m.dark);
    ring.position.z = Math.cos(k * Math.PI * 0.5) * s * 0.05 + s * 0.002;
    g.add(ring);
  }
  const boss = sphere(s * 0.06, m.steel, 20);
  boss.scale.z = 0.6;
  boss.position.z = s * 0.05;
  g.add(boss);
  return g;
}

/* ── The rig ───────────────────────────────────────────────────────── */

export function buildCreature(spec: CreatureSpec, env: THREE.Texture | null = null): CreatureView {
  const m = makeMats(spec, env);
  const lizard = spec.kind === 'lizard';
  const H = spec.height;
  const b = spec.bulk;
  const group = new THREE.Group();
  group.name = `creature-${spec.id}`;

  // Proportions (m): goblins long-armed with big heads; lizardmen long-necked, small-headed.
  const thigh = H * (lizard ? 0.22 : 0.2);
  const shin = H * (lizard ? 0.22 : 0.2);
  const torsoH = H * (lizard ? 0.3 : 0.29);
  const chestR = H * (0.1 + 0.045 * b) * (lizard ? 1.05 : 1);
  const limbR = H * (0.03 + 0.014 * b);
  const upperArm = H * (lizard ? 0.17 : 0.19);
  const foreArm = H * (lizard ? 0.16 : 0.18);
  const headR = H * (lizard ? 0.068 : 0.092);
  const neckLen = H * (lizard ? 0.07 : 0.035);

  const hips = new THREE.Group();
  hips.position.y = thigh + shin + limbR * 1.6;
  group.add(hips);
  const spine = new THREE.Group();
  hips.add(spine);
  // Goblins lean forward, ready to spring.
  spine.rotation.x = lizard ? 0.08 : 0.2;
  spine.add(torsoMesh(torsoH, chestR * 0.82, chestR * 0.72, chestR, m.skin));
  // Lizardmen keep a plain scaled chest; goblins get a rounded one.
  if (!lizard) {
    const chest = sphere(chestR * 0.55, m.skin, 20);
    chest.scale.set(1.5, 0.8, 0.6);
    chest.position.set(0, torsoH * 0.68, chestR * 0.3);
    spine.add(chest);
  }

  // Gear on the body: a belt with a buckle, a strap across the chest, a cloth over the hips.
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(chestR * 0.8, limbR * 0.35, 8, 32),
    m.leather,
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.y = 0.7;
  belt.position.y = torsoH * 0.12;
  spine.add(belt);
  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(limbR * 1.4, limbR * 1.1, limbR * 0.3),
    m.metal,
  );
  buckle.position.set(0, torsoH * 0.12, chestR * 0.6);
  spine.add(buckle);
  const strap = new THREE.Mesh(
    new THREE.TorusGeometry(chestR * 0.98, limbR * 0.22, 6, 40),
    m.leather,
  );
  strap.rotation.set(0, 0, 0.85);
  strap.scale.z = 0.7;
  strap.position.y = torsoH * 0.55;
  spine.add(strap);
  for (const z of [1, -1]) {
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(chestR * 1.1, thigh * 0.95, 6, 8),
      m.leather,
    );
    cloth.geometry.translate(0, -thigh * 0.47, 0);
    const pos = cloth.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setZ(i, Math.sin(pos.getX(i) * 40) * 0.008 + pos.getY(i) * -0.15 * z);
    cloth.geometry.computeVertexNormals();
    cloth.position.set(0, torsoH * 0.1, z * chestR * 0.62);
    spine.add(cloth);
  }
  if (lizard) {
    // A bronze chest guard and a row of hanging plates at the belt.
    const guard = new THREE.Mesh(
      new THREE.SphereGeometry(
        chestR * 1.02,
        28,
        14,
        -Math.PI * 0.35,
        Math.PI * 0.7,
        Math.PI * 0.2,
        Math.PI * 0.3,
      ),
      m.metal,
    );
    guard.scale.set(1.05, 1.1, 0.75);
    guard.rotation.y = Math.PI / 2 + Math.PI * 0.5;
    guard.rotation.y = 0;
    guard.position.y = torsoH * 0.62;
    guard.material = m.metal;
    spine.add(guard);
    for (let i = -2; i <= 2; i++) {
      const tasset = leaf(chestR * 0.32, thigh * 0.5, limbR * 0.08, m.metal, 0);
      tasset.rotation.set(Math.PI + 0.12, 0, 0);
      tasset.position.set(
        i * chestR * 0.3,
        torsoH * 0.12,
        chestR * 0.6 - Math.abs(i) * chestR * 0.06,
      );
      tasset.rotation.y = i * 0.25;
      spine.add(tasset);
    }
  }

  const neck = new THREE.Group();
  neck.position.set(0, torsoH * 0.95, lizard ? chestR * 0.05 : chestR * 0.12);
  spine.add(neck);
  const neckMesh = segment(
    limbR * (lizard ? 1.05 : 0.75),
    limbR * (lizard ? 1.35 : 0.95),
    neckLen + headR * 0.4,
    m.skin,
  );
  neckMesh.rotation.x = Math.PI;
  neck.add(neckMesh);
  neck.rotation.x = lizard ? -0.25 : -0.3;
  const head = new THREE.Group();
  head.position.y = neckLen;
  head.rotation.x = lizard ? 0.25 : 0.1;
  neck.add(head);
  const jaw = new THREE.Group();
  if (lizard) lizardHead(spec, head, jaw, headR, m);
  else goblinHead(spec, head, jaw, headR, m);
  head.position.y -= headR * (lizard ? 0.35 : 0.25);

  // Arms.
  const shoulderY = torsoH * 0.82;
  const arm = (side: 1 | -1) => {
    const sh = new THREE.Group();
    sh.position.set(side * chestR * 0.98, shoulderY, 0);
    spine.add(sh);
    sh.add(sphere(limbR * 1.25, m.skin));
    const up = segment(limbR * 1.05, limbR * 0.8, upperArm, m.skin);
    sh.add(up);
    sh.rotation.z = side * 0.1;
    const el = new THREE.Group();
    el.position.y = -upperArm;
    sh.add(el);
    el.add(segment(limbR * 0.85, limbR * 0.65, foreArm, m.skin));
    // A bracer on each forearm, banded with metal.
    const bracer = new THREE.Mesh(
      new THREE.CylinderGeometry(limbR * 0.85, limbR * 0.98, foreArm * 0.5, 14, 1, true),
      m.leather,
    );
    bracer.position.y = -foreArm * 0.55;
    el.add(bracer);
    for (const k of [0.32, 0.78]) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(limbR * (0.9 + k * 0.1), limbR * 0.1, 6, 18),
        m.metal,
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = -foreArm * k;
      el.add(band);
    }
    const hand = new THREE.Group();
    hand.position.y = -foreArm;
    el.add(hand);
    const palm = sphere(limbR * 0.9, m.skin, 14);
    palm.scale.set(0.9, 1.2, 0.55);
    palm.position.y = -limbR * 0.6;
    hand.add(palm);
    // Fingers curled round a grip, claws out.
    for (let i = 0; i < 4; i++) {
      const f = capsule(limbR * 0.17, limbR * 0.5, m.skin, 8);
      f.position.set((i - 1.5) * limbR * 0.32 * side, -limbR * 1.25, limbR * 0.35);
      f.rotation.x = 1.9;
      hand.add(f);
      const claw = cone(limbR * 0.1, limbR * 0.3, lizard ? m.bone : m.dark, 6);
      claw.position.set((i - 1.5) * limbR * 0.32 * side, -limbR * 1.15, limbR * 0.75);
      claw.rotation.x = -0.6;
      hand.add(claw);
    }
    return { sh, el, hand };
  };
  const L = arm(1);
  const R = arm(-1);
  // A pauldron on the weapon side.
  const pauldron = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(limbR * (2.1 - i * 0.25), 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
      lizard || spec.gear === 'goggles' ? m.metal : m.leather,
    );
    p.position.y = -i * limbR * 0.45;
    p.scale.set(1, 0.7, 1);
    pauldron.add(p);
  }
  pauldron.rotation.z = 0.45;
  pauldron.position.y = limbR * 0.6;
  R.sh.add(pauldron);

  // The weapons. The grip sits in the fist, the weapon pointing forward; blades are built flat
  // with the edge along +x, so turn them a quarter about their length first: the flat stands
  // upright and the edge faces down, leading the swing (not lying flat like a tray).
  const hold = (hand: THREE.Group, w: THREE.Object3D, marked = false) => {
    if (marked) markTip(w);
    w.position.set(0, -limbR * 1.2, limbR * 0.3);
    w.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    hand.add(w);
  };
  // Weapons are drawn to the wielder's size.
  const s = H * 0.6;
  if (spec.weapon === 'twinDaggers' || spec.weapon === 'twinBlades') {
    hold(R.hand, weapon(spec.weapon, s, m), true);
    hold(L.hand, weapon(spec.weapon, s, m, true));
  } else {
    hold(R.hand, weapon(spec.weapon, s, m), true);
    if (spec.weapon === 'spearShield') {
      const sh = shield(s, m);
      sh.position.set(limbR * 1.3, -foreArm * 0.5, limbR * 0.3);
      sh.rotation.y = Math.PI / 2;
      L.el.add(sh);
    }
  }

  // Legs. Lizardmen stand on their toes (digitigrade): a third segment, the heel high.
  const leg = (side: 1 | -1) => {
    const hp = new THREE.Group();
    hp.position.set(side * chestR * 0.45, 0, 0);
    hips.add(hp);
    hp.add(segment(limbR * 1.35, limbR * 0.95, thigh, m.skin));
    const kn = new THREE.Group();
    kn.position.y = -thigh;
    hp.add(kn);
    kn.add(sphere(limbR * 0.95, m.skin));
    kn.add(segment(limbR * 1.0, limbR * 0.7, shin * (lizard ? 0.7 : 1), m.skin));
    const ankle = new THREE.Group();
    ankle.position.y = -shin * (lizard ? 0.7 : 1);
    kn.add(ankle);
    if (lizard) {
      const meta = segment(limbR * 0.7, limbR * 0.6, shin * 0.36, m.skin);
      meta.rotation.x = -0.55;
      ankle.add(meta);
      const toesAt = new THREE.Group();
      toesAt.position.set(0, -shin * 0.31, shin * 0.18);
      ankle.add(toesAt);
      for (let i = -1; i <= 1; i++) {
        const toe = capsule(limbR * 0.28, limbR * 1.4, m.skin, 8);
        toe.rotation.set(Math.PI / 2, 0, i * 0.35);
        toe.position.set(i * limbR * 0.45, -limbR * 0.1, limbR * 0.9);
        toesAt.add(toe);
        const claw = cone(limbR * 0.15, limbR * 0.5, m.bone, 6);
        claw.rotation.x = Math.PI / 2 + 0.5;
        claw.position.set(i * limbR * 0.7, -limbR * 0.2, limbR * 1.85);
        toesAt.add(claw);
      }
    } else {
      // Wrapped feet: a long leather-bound foot with bare clawed toes.
      const foot = capsule(limbR * 0.7, limbR * 2.2, m.leather, 12);
      foot.rotation.x = Math.PI / 2;
      foot.scale.set(1, 1, 0.6);
      foot.position.set(0, -limbR * 0.5, limbR * 1.1);
      ankle.add(foot);
      for (let i = -1; i <= 1; i++) {
        const toe = cone(limbR * 0.16, limbR * 0.5, m.dark, 6);
        toe.rotation.x = Math.PI / 2;
        toe.position.set(i * limbR * 0.35, -limbR * 0.6, limbR * 2.6);
        ankle.add(toe);
      }
      const wrap = new THREE.Mesh(
        new THREE.CylinderGeometry(limbR * 0.78, limbR * 0.95, shin * 0.4, 14, 1, true),
        m.leather,
      );
      wrap.position.y = -shin * 0.78;
      kn.add(wrap);
    }
    return { hp, kn };
  };
  const LL = leg(1);
  const RL = leg(-1);
  if (lizard) {
    // Lizardmen's knees bend forward of a crouch; the leg's lower part angles back.
    for (const l of [LL, RL]) {
      l.hp.rotation.x = -0.35;
      l.kn.rotation.x = 0.7;
    }
  }

  // The tail: four links, each a tapering segment, with a ridge of spines along the top.
  const tail: THREE.Group[] = [];
  if (lizard) {
    let parent: THREE.Object3D = hips;
    const links = 5;
    let r0 = chestR * 0.55;
    const linkLen = H * 0.17;
    for (let i = 0; i < links; i++) {
      const link = new THREE.Group();
      if (i === 0) link.position.set(0, torsoH * 0.05, -chestR * 0.45);
      else link.position.y = -linkLen;
      // Out behind and down, each link drooping a little more toward the ground.
      link.rotation.x = i === 0 ? 1.25 : -0.12;
      parent.add(link);
      const r1 = r0 * 0.68;
      link.add(segment(r0, r1, linkLen * 1.08, m.skin));
      const spike = cone(r0 * 0.25, r0 * 0.7, m.belly, 6);
      spike.position.set(0, -linkLen * 0.5, -r0 * 0.85);
      spike.rotation.x = -Math.PI / 2 - 0.4;
      link.add(spike);
      tail.push(link);
      parent = link;
      r0 = r1;
    }
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const hipsY = hips.position.y;
  const baseKnee = lizard ? 0.7 : 0.15;
  const baseHip = lizard ? -0.35 : -0.1;
  const tailRest = tail.map((l) => l.rotation.x);
  const eyeBase = m.eye.color.clone();

  return {
    group,
    joints: {
      hips,
      spine,
      neck,
      head,
      jaw,
      shoulderL: L.sh,
      shoulderR: R.sh,
      elbowL: L.el,
      elbowR: R.el,
      handL: L.hand,
      handR: R.hand,
      hipL: LL.hp,
      hipR: RL.hp,
      kneeL: LL.kn,
      kneeR: RL.kn,
      tail,
    },
    update(t: number, walk: number, strike = 0, cut = 0) {
      const pose = walkPose(t * (lizard ? 4.2 : 5.5), walk);
      const st = strikePose(strike, cut);
      LL.hp.rotation.x = baseHip - pose.hipL - st.crouch;
      RL.hp.rotation.x = baseHip - pose.hipR - st.crouch;
      LL.kn.rotation.x = baseKnee + pose.kneeL + st.crouch * 2;
      RL.kn.rotation.x = baseKnee + pose.kneeR + st.crouch * 2;
      hips.position.y = hipsY - (lizard ? 0.1 : 0.02) * H * 0.3 + pose.bob - st.crouch * 0.2;
      // Ready stance: weapons up and forward, elbows bent; the right arm swings the strike.
      L.sh.rotation.x = -0.45 + pose.shoulderL * 0.6;
      L.el.rotation.x = -1.0;
      R.sh.rotation.x = -0.35 + pose.shoulderR * 0.6 + st.shoulder;
      R.el.rotation.x = -0.9 + st.elbow;
      R.hand.rotation.x = st.wrist;
      spine.rotation.y = st.twist + pose.sway;
      head.rotation.y = (1 - walk) * 0.25 * Math.sin(t * 0.5);
      jaw.rotation.x = 0.08 + 0.06 * Math.max(0, Math.sin(t * 0.9)) + strike * 0.25;
      tail.forEach((l, i) => {
        l.rotation.x = tailRest[i];
        l.rotation.z = 0.12 * Math.sin(t * 1.6 - i * 0.6) * (1 + walk);
      });
      m.eye.color.copy(eyeBase).multiplyScalar(0.9 + 0.1 * Math.sin(t * 3.1));
    },
    dispose() {
      group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.geometry.dispose();
      });
      for (const mat of m.all) mat.dispose();
    },
  };
}
