/**
 * The big ships of the space mode (docs/specs/drive-space.md, "Motherships").
 *
 * Asked 2026-12-19: "improve the mothership like with wings, more elaborate, more developed … you
 * have to design more motherships, different ones, and the main one", "The main mothership has to
 * be really big … a proper entity you have to fly around", "3 like big ships from the enemies",
 * "the mothership has a big skull painted on it in white … so we understand it's the pirate", and
 * the fire "from the Drive video game … the quality that the Drive video game has".
 *
 * Every engine here burns the Drive game's own fire shader (components/drive/vehicles.ts
 * fireMaterial): a long outer flame and a short hot core, stretched by power. Each model's prow is
 * +z, centred on its middle, built to the rules' hull sizes (lib/art/space.ts).
 */

import * as THREE from 'three';
import { fireMaterial, glowSprite, HULL_MATERIAL } from '@/components/drive/vehicles';
import { AMBER, amberField, RING_RED, ringLight } from '@/components/space/amber';
import { type Fire, fireById } from '@/lib/art/drive-design';
import { HULL_HALF, RAIDER_HALF, type Side } from '@/lib/art/space';
import { CRUISER_HALF } from '@/lib/art/space-mission';
import { TRENCH, TRENCH_GUNS } from '@/lib/art/space-trench';

/* ── Engine fire ───────────────────────────────────────────── */

export interface Plume {
  group: THREE.Group;
  /** Moves the flame: its length (Drive units, about 1 to 6) and its power (about 0.5 to 2). */
  update(t: number, len: number, power: number): void;
}

/** The Drive game's engine flame, pointing back (-z) from the origin, scaled up by s. */
export function plume(fire: Fire, s: number, seed: number): Plume {
  const group = new THREE.Group();
  const flames: { mat: THREE.ShaderMaterial; lenK: number }[] = [];
  for (const [rad, lenK, sd] of [
    [0.3, 1, seed],
    [0.16, 0.55, seed + 1.7],
  ] as const) {
    const mat = fireMaterial(fire, sd);
    mat.uniforms.uLenK.value = 2 * lenK;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, 1, 24, 6, true), mat);
    // The cone's tip is +y: turned to point back.
    cone.rotation.x = -Math.PI / 2;
    cone.renderOrder = 6;
    group.add(cone);
    flames.push({ mat, lenK });
  }
  const glow = glowSprite(new THREE.Color(...fire.stops[0]), 1.4, 0.8);
  group.add(glow);
  group.scale.setScalar(s);
  return {
    group,
    update(t, len, power) {
      for (const f of flames) {
        f.mat.uniforms.uTime.value = t;
        f.mat.uniforms.uPower.value = power;
        f.mat.uniforms.uLenK.value = len * f.lenK;
      }
      const k = 1.2 + 0.25 * len;
      glow.scale.set(k, k, 1);
    },
  };
}

/** The fires: warm red Blaze for your side (his ask), gold white-hot for the pirates. */
export const SIDE_FIRE: Record<Side, string> = { ember: 'blaze', raider: 'whiteHot' };

/* ── The pirate skull ──────────────────────────────────────── */

/** Paint white: cream, never pure white (rules/design.md), lit a little so it reads at night. */
const BONE = '#ECE3D2';

/**
 * A skull and crossbones, flat, facing +y, the skull's crown toward +z, about `size` across.
 * Its eyes and nose are holes, its teeth a row of notches.
 */
export function skullDecal(size: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: BONE,
    emissive: BONE,
    emissiveIntensity: 0.22,
    roughness: 0.7,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const skull = new THREE.Shape();
  skull.moveTo(-0.3, -0.62);
  skull.lineTo(-0.34, -0.36);
  skull.lineTo(-0.5, -0.24);
  skull.lineTo(-0.56, -0.02);
  skull.absarc(0, 0.12, 0.6, Math.PI + 0.23, -0.23, true);
  skull.lineTo(0.5, -0.24);
  skull.lineTo(0.34, -0.36);
  skull.lineTo(0.3, -0.62);
  // Teeth: notches along the jaw.
  for (let i = 0; i < 5; i++) {
    const x = 0.3 - (i + 0.5) * 0.12;
    skull.lineTo(x + 0.03, -0.62);
    skull.lineTo(x, -0.55);
    skull.lineTo(x - 0.03, -0.62);
  }
  skull.lineTo(-0.3, -0.62);
  for (const x of [-0.22, 0.22]) {
    const eye = new THREE.Path();
    eye.absellipse(x, 0.05, 0.15, 0.13, 0, Math.PI * 2, false, 0);
    skull.holes.push(eye);
  }
  const nose = new THREE.Path();
  nose.moveTo(0, -0.12);
  nose.lineTo(0.07, -0.27);
  nose.lineTo(-0.07, -0.27);
  nose.lineTo(0, -0.12);
  skull.holes.push(nose);
  const head = new THREE.Mesh(new THREE.ShapeGeometry(skull, 16), mat);
  g.add(head);
  // Crossbones behind it: two long bars with round knuckles.
  for (const a of [0.62, -0.62]) {
    const bone = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.16), mat);
    bone.add(bar);
    for (const x of [-0.95, 0.95])
      for (const y of [-0.08, 0.08]) {
        const knob = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), mat);
        knob.position.set(x, y, 0);
        bone.add(knob);
      }
    bone.rotation.z = a;
    bone.position.set(0, -0.15, -0.01);
    g.add(bone);
  }
  // Lay it flat, face up, crown toward +z.
  g.rotation.x = -Math.PI / 2;
  const holder = new THREE.Group();
  holder.add(g);
  holder.scale.setScalar(size / 2);
  holder.userData.skull = true;
  return holder;
}

/* ── Shared parts ──────────────────────────────────────────── */

/** A flat hull piece from a top-view outline ([x, z] with +z the prow), h thick, centred on y. */
function slab(plan: [number, number][], h: number, mat: THREE.Material, bevel = 1): THREE.Mesh {
  const shape = new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -h / 2, 0);
  return new THREE.Mesh(geo, mat);
}

/** Mirrors a half outline (x >= 0, prow to stern) into a whole one. */
function mirrored(half: [number, number][]): [number, number][] {
  return [
    ...half,
    ...half
      .slice()
      .reverse()
      .map(([x, z]) => [-x, z] as [number, number]),
  ];
}

const scaled = (pts: [number, number][], k: number) =>
  pts.map(([x, z]) => [x * k, z * k] as [number, number]);

interface Kit {
  hull: THREE.Material;
  dark: THREE.Material;
  rust: THREE.Material;
  lamp: THREE.Material;
  /** The pirates' neon: thin hot red-orange lines (asked 2026-12-19: "red, orange lights"). */
  neon: THREE.Material;
}

function kit(side: Side, env: THREE.Texture | null, colour: number): Kit {
  return {
    hull: new THREE.MeshStandardMaterial({
      name: HULL_MATERIAL,
      color: colour,
      metalness: side === 'ember' ? 0.85 : 0.72,
      roughness: side === 'ember' ? 0.38 : 0.55,
      envMap: env,
    }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1c1b1c, metalness: 0.6, roughness: 0.6 }),
    rust: new THREE.MeshStandardMaterial({ color: 0x5c3420, metalness: 0.3, roughness: 0.85 }),
    lamp: new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffc080').multiplyScalar(1.5),
      toneMapped: false,
    }),
    neon: new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff5a26').multiplyScalar(1.8),
      toneMapped: false,
    }),
  };
}

/** A round engine: dark bell, hot core and the Drive flame, nozzle at the origin facing -z. */
function engine(k: Kit, fire: Fire, r: number, seed: number, plumes: Plume[]): THREE.Group {
  const g = new THREE.Group();
  const bell = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.85, r, r * 1.4, 20, 1, true),
    k.dark,
  );
  bell.material = k.dark;
  bell.rotation.x = Math.PI / 2;
  bell.position.z = r * 0.7;
  g.add(bell);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 8, 24), k.hull);
  g.add(ring);
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(r * 0.8, 24),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(...fire.stops[0]).multiplyScalar(1.4),
      toneMapped: false,
    }),
  );
  core.rotation.y = Math.PI;
  core.position.z = 0.2;
  g.add(core);
  const p = plume(fire, (r * 0.85) / 0.3, seed);
  g.add(p.group);
  plumes.push(p);
  return g;
}

/** A thin mast with a red light at its tip that the scene blinks. */
function mast(k: Kit, h: number, r: number): THREE.Group {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), k.dark);
  rod.position.y = h / 2;
  g.add(rod);
  const tip = glowSprite('#ff3a20', r * 14, 0.95);
  tip.position.y = h;
  tip.userData.blink = true;
  g.add(tip);
  return g;
}

/** A row of small warm windows along one side. */
function windows(k: Kit, n: number, from: THREE.Vector3, to: THREE.Vector3, size: number) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.5, size * 1.6), k.lamp);
    w.position.lerpVectors(from, to, n === 1 ? 0.5 : i / (n - 1));
    g.add(w);
  }
  return g;
}

export interface CapitalView {
  group: THREE.Group;
  /** Turns the flames and blinks the lights. */
  update(t: number): void;
}

function view(group: THREE.Group, plumes: Plume[]): CapitalView {
  const blinks: THREE.Object3D[] = [];
  group.traverse((o) => {
    if (o.userData.blink) blinks.push(o);
  });
  return {
    group,
    update(t) {
      plumes.forEach((p, i) => {
        p.update(t, 3.2 + 0.6 * Math.sin(t * 1.3 + i), 1.1);
      });
      blinks.forEach((b, i) => {
        b.visible = Math.sin(t * 1.4 + i * 1.7) > 0.3;
      });
    },
  };
}

/* ── The pirates' main mothership ──────────────────────────── */

/**
 * The Skull dreadnought: a long dark dagger with stepped decks, great swept wings with an engine
 * at each tip, forward canards, a bridge tower aft, a stern bank of six engines, rust plates, rows
 * of warm windows and a big white skull and crossbones painted on its back.
 */
export function dreadnought(env: THREE.Texture | null, colour = 0x56555b): CapitalView {
  const H = RAIDER_HALF;
  const k = kit('raider', env, colour);
  const fire = fireById(SIDE_FIRE.raider);
  const plumes: Plume[] = [];
  const g = new THREE.Group();
  const at = (m: THREE.Object3D, x: number, y: number, z: number) => {
    m.position.set(x * H, y * H, z * H);
    g.add(m);
    return m;
  };
  // The hull and its stepped decks.
  at(
    slab(
      mirrored(
        scaled(
          [
            [0, 1],
            [0.06, 0.8],
            [0.16, 0.45],
            [0.2, 0.1],
            [0.21, -0.5],
            [0.17, -0.9],
            [0.13, -1],
          ],
          H,
        ),
      ),
      0.07 * H,
      k.hull,
      3,
    ),
    0,
    0,
    0,
  );
  at(
    slab(
      mirrored(
        scaled(
          [
            [0, 0.55],
            [0.08, 0.35],
            [0.13, 0],
            [0.13, -0.7],
            [0.1, -0.92],
          ],
          H,
        ),
      ),
      0.05 * H,
      k.hull,
      2,
    ),
    0,
    0.06,
    0,
  );
  at(
    slab(
      mirrored(
        scaled(
          [
            [0, -0.02],
            [0.04, -0.04],
          ],
          H,
        ),
      ),
      0.05 * H,
      k.dark,
      2,
    ),
    0,
    0.1,
    0,
  );
  trench(g, k, H);
  // The keel under it.
  at(
    slab(
      mirrored(
        scaled(
          [
            [0, 0.75],
            [0.05, 0.4],
            [0.07, -0.6],
            [0.04, -0.85],
          ],
          H,
        ),
      ),
      0.06 * H,
      k.dark,
      2,
    ),
    0,
    -0.06,
    0,
  );
  // Trenches and rust plates along both flanks.
  for (const sx of [-1, 1]) {
    at(
      new THREE.Mesh(new THREE.BoxGeometry(0.01 * H, 0.02 * H, 0.9 * H), k.dark),
      sx * 0.205,
      0,
      -0.25,
    );
    // A neon line down each flank and along the upper deck's edge.
    at(
      new THREE.Mesh(new THREE.BoxGeometry(0.004 * H, 0.004 * H, 0.86 * H), k.neon),
      sx * 0.212,
      0.012,
      -0.25,
    );
    at(
      new THREE.Mesh(new THREE.BoxGeometry(0.004 * H, 0.004 * H, 0.7 * H), k.neon),
      sx * 0.133,
      0.088,
      -0.35,
    );
    at(
      new THREE.Mesh(new THREE.BoxGeometry(0.01 * H, 0.012 * H, 0.6 * H), k.dark),
      sx * 0.2,
      -0.022,
      -0.3,
    );
    const plate = at(
      new THREE.Mesh(new THREE.BoxGeometry(0.06 * H, 0.004 * H, 0.18 * H), k.rust),
      sx * 0.12,
      0.037,
      sx > 0 ? 0.25 : -0.35,
    );
    plate.rotation.z = sx * 0.05;
    g.add(
      windows(
        k,
        14,
        new THREE.Vector3(sx * 0.214 * H, 0.01 * H, 0.05 * H),
        new THREE.Vector3(sx * 0.214 * H, 0.01 * H, -0.85 * H),
        0.008 * H,
      ),
    );
    g.add(
      windows(
        k,
        10,
        new THREE.Vector3(sx * 0.135 * H, 0.065 * H, -0.05 * H),
        new THREE.Vector3(sx * 0.135 * H, 0.065 * H, -0.65 * H),
        0.007 * H,
      ),
    );
  }
  // The great wings, swept back, a little drooped, an engine at each tip.
  for (const sx of [-1, 1]) {
    const wing = new THREE.Group();
    const plan: [number, number][] = [
      [0, 0.18],
      [0.56, -0.5],
      [0.64, -0.6],
      [0.64, -0.76],
      [0.02, -0.64],
    ];
    const w = slab(scaled(plan, H), 0.016 * H, k.hull, 1.5);
    wing.add(w);
    // A dark stripe along its leading edge.
    const edge = slab(
      scaled(
        [
          [0.02, 0.13],
          [0.56, -0.52],
          [0.59, -0.55],
          [0.04, 0.08],
        ],
        H,
      ),
      0.02 * H,
      k.dark,
      0.5,
    );
    wing.add(edge);
    const nacelle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03 * H, 0.036 * H, 0.36 * H, 16),
      k.hull,
    );
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(0.62 * H, 0, -0.56 * H);
    wing.add(nacelle);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03 * H, 0.08 * H, 16), k.dark);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0.62 * H, 0, -0.34 * H);
    wing.add(nose);
    const e = engine(k, fire, 0.03 * H, 2 + sx, plumes);
    e.position.set(0.62 * H, 0, -0.74 * H);
    wing.add(e);
    wing.add(mast(k, 0.05 * H, 0.002 * H));
    wing.children.at(-1)?.position.set(0.62 * H, 0.03 * H, -0.56 * H);
    // A neon line along the wing's trailing edge.
    const trail = new THREE.Mesh(new THREE.BoxGeometry(0.6 * H, 0.004 * H, 0.004 * H), k.neon);
    trail.position.set(0.33 * H, 0.01 * H, -0.65 * H);
    trail.rotation.y = 0.2;
    wing.add(trail);
    wing.scale.x = sx;
    wing.position.set(sx * 0.18 * H, -0.01 * H, 0);
    wing.rotation.z = -sx * 0.1;
    g.add(wing);
    // Canards near the prow, tilted up.
    const canard = slab(
      scaled(
        [
          [0, 0.55],
          [0.16, 0.38],
          [0.17, 0.32],
          [0, 0.4],
        ],
        H,
      ),
      0.01 * H,
      k.hull,
      1,
    );
    canard.scale.x = sx;
    canard.position.set(sx * 0.08 * H, 0.02 * H, 0);
    canard.rotation.z = sx * 0.3;
    g.add(canard);
    // Tall stern fins, raked back and out.
    const fin = slab(
      scaled(
        [
          [0, -0.5],
          [0.22, -0.82],
          [0.24, -0.94],
          [0, -0.88],
        ],
        H,
      ),
      0.012 * H,
      k.hull,
      1,
    );
    fin.scale.x = sx;
    fin.position.set(sx * 0.1 * H, 0.1 * H, 0);
    fin.rotation.z = sx * 1.0;
    g.add(fin);
  }
  // The bridge tower aft, with a lit window band and two masts.
  at(new THREE.Mesh(new THREE.BoxGeometry(0.1 * H, 0.09 * H, 0.14 * H), k.hull), 0.12, 0.17, -0.66);
  at(
    new THREE.Mesh(new THREE.BoxGeometry(0.12 * H, 0.035 * H, 0.07 * H), k.hull),
    0.12,
    0.235,
    -0.62,
  );
  at(
    new THREE.Mesh(new THREE.BoxGeometry(0.11 * H, 0.008 * H, 0.072 * H), k.lamp),
    0.12,
    0.24,
    -0.62,
  );
  for (const sx of [-1, 1]) at(mast(k, 0.12 * H, 0.002 * H), 0.12 + sx * 0.04, 0.25, -0.68);
  // The stern engine bank: six engines in two rows.
  at(new THREE.Mesh(new THREE.BoxGeometry(0.34 * H, 0.13 * H, 0.08 * H), k.dark), 0, 0, -0.98);
  for (const [x, y] of [
    [-0.11, 0.032],
    [0, 0.032],
    [0.11, 0.032],
    [-0.11, -0.032],
    [0, -0.032],
    [0.11, -0.032],
  ] as const) {
    const e = engine(k, fire, 0.03 * H, x * 10 + y * 30, plumes);
    e.position.set(x * H, y * H, -1.02 * H);
    g.add(e);
  }
  // The skull, big and white on its back (asked 2026-12-19).
  const skull = skullDecal(0.24 * H);
  skull.position.set(0, 0.09 * H + 2, 0.2 * H);
  g.add(skull);
  return view(g, plumes);
}

/**
 * The trench down the dreadnought's spine (lib/art/space-trench.ts sets its size): a floor, two
 * tall walls ribbed with buttresses, a lamp line down the floor toward the vents, wall guns on the
 * lips, and the vents glowing at the stern end. Decks either side carry a kit of small blocks,
 * pipes and lit windows, so its size reads as you fly along it.
 */
function trench(g: THREE.Group, k: Kit, H: number) {
  const z0 = TRENCH.z0 * H;
  const z1 = TRENCH.z1 * H;
  const len = z0 - z1;
  const mid = (z0 + z1) / 2;
  const w = TRENCH.half * H;
  const floorY = TRENCH.floor * H;
  const topY = TRENCH.top * H;
  const wallT = 0.032 * H;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 2, len), k.dark);
  floor.position.set(0, floorY - 1, mid);
  floor.userData.trench = 'floor';
  g.add(floor);
  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wallT, topY - floorY + 4, len), k.hull);
    wall.position.set(sx * (w + wallT / 2), (floorY + topY) / 2, mid);
    wall.userData.trench = 'wall';
    g.add(wall);
    // Buttresses down the inside of each wall, and a neon line along its lip.
    for (let z = z1 + 20; z < z0; z += 0.04 * H) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(3, topY - floorY, 6), k.dark);
      rib.position.set(sx * (w - 1.5), (floorY + topY) / 2, z);
      g.add(rib);
    }
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, len), k.neon);
    lip.position.set(sx * w, topY + 2.4, mid);
    g.add(lip);
  }
  // The lamp line down the floor, running to the vents.
  for (let z = z0 - 10; z > z1 + 30; z -= 24) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 6), k.lamp);
    lamp.position.set(0, floorY + 0.4, z);
    lamp.userData.trenchLamp = true;
    g.add(lamp);
  }
  // The vents: a hot grille across the trench's end.
  const vent = new THREE.Group();
  vent.userData.vent = true;
  for (let i = 0; i < 5; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 1.6, 2, 3), k.neon);
    bar.position.set(0, floorY + 6 + i * 6, 0);
    vent.add(bar);
  }
  vent.position.z = z1 + 8;
  g.add(vent);
  // The wall guns on the lips (where the rules put them).
  for (let i = 0; i < TRENCH_GUNS; i++) {
    const u = (i + 0.5) / TRENCH_GUNS;
    const z = z0 + (z1 - z0) * u;
    const sx = i % 2 === 0 ? 1 : -1;
    const gun = new THREE.Group();
    gun.userData.trenchGun = i;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 4, 10), k.dark);
    gun.add(base);
    for (const dx of [-1.4, 1.4]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 9, 6), k.hull);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(dx, 2.5, 4);
      gun.add(barrel);
    }
    gun.position.set(sx * w, topY + 3, z);
    g.add(gun);
  }
  greebles(g, k, H, w + wallT);
}

/** The deck kit either side of the trench: blocks, pipes and window rows (seeded, instanced). */
function greebles(g: THREE.Group, k: Kit, H: number, inner: number) {
  let s = 17;
  const r = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const N = 260;
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), k.hull, N);
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), k.lamp, N);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let n = 0;
  for (let i = 0; i < N; i++) {
    const z = (0.6 - r() * 1.5) * H;
    // The main deck narrows toward the stern: stay within it.
    const reach = (z > 0 ? 0.2 - 0.14 * (z / H) : 0.2 - 0.07 * (-z / H)) * H;
    const sx = r() < 0.5 ? -1 : 1;
    const x = sx * (inner + 4 + r() * Math.max(4, reach - inner - 8));
    const big = r() < 0.15;
    const sz = new THREE.Vector3(
      (big ? 14 : 3) + r() * (big ? 20 : 8),
      (big ? 8 : 2) + r() * (big ? 14 : 5),
      (big ? 16 : 3) + r() * (big ? 30 : 10),
    );
    const y = 0.035 * H + sz.y / 2;
    m.compose(new THREE.Vector3(x, y, z), q, sz);
    blocks.setMatrixAt(i, m);
    if (r() < 0.5) {
      m.compose(
        new THREE.Vector3(x + (sx * sz.x) / 2 + sx * 0.3, y, z),
        q,
        new THREE.Vector3(0.4, 0.8, sz.z * 0.7),
      );
      lights.setMatrixAt(n++, m);
    }
  }
  lights.count = n;
  blocks.userData.greebles = N;
  g.add(blocks, lights);
}

/* ── The pirates' escort cruiser ───────────────────────────── */

/**
 * An escort cruiser: a hammerhead prow on a long spine, two engine pods aft, a small skull on the
 * hammer and a comms dish on a mast (the scene adds its guns and control tower).
 */
export function cruiser(env: THREE.Texture | null, colour = 0x56555b): CapitalView {
  const H = CRUISER_HALF;
  const k = kit('raider', env, colour);
  const fire = fireById(SIDE_FIRE.raider);
  const plumes: Plume[] = [];
  const g = new THREE.Group();
  g.add(
    slab(
      mirrored(
        scaled(
          [
            [0.05, 1.05],
            [0.42, 0.98],
            [0.46, 0.82],
            [0.12, 0.7],
            [0.13, -0.8],
            [0.09, -1],
          ],
          H,
        ),
      ),
      0.12 * H,
      k.hull,
      1.5,
    ),
  );
  const spine = slab(
    mirrored(
      scaled(
        [
          [0, 0.6],
          [0.06, 0.4],
          [0.07, -0.8],
          [0.04, -0.9],
        ],
        H,
      ),
    ),
    0.1 * H,
    k.dark,
    1,
  );
  spine.position.y = 0.1 * H;
  g.add(spine);
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * H, 0.08 * H, 0.6 * H, 16), k.hull);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx * 0.24 * H, -0.02 * H, -0.62 * H);
    g.add(pod);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14 * H, 0.03 * H, 0.2 * H), k.dark);
    strut.position.set(sx * 0.16 * H, -0.02 * H, -0.62 * H);
    g.add(strut);
    const e = engine(k, fire, 0.07 * H, 4 + sx, plumes);
    e.position.set(sx * 0.24 * H, -0.02 * H, -0.93 * H);
    g.add(e);
    g.add(
      windows(
        k,
        6,
        new THREE.Vector3(sx * 0.135 * H, 0, 0.5 * H),
        new THREE.Vector3(sx * 0.135 * H, 0, -0.6 * H),
        0.025 * H,
      ),
    );
  }
  // The comms dish on a mast, its hot heart facing forward-up.
  const mastRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015 * H, 0.015 * H, 0.3 * H, 8),
    k.dark,
  );
  mastRod.position.set(0, 0.3 * H, -0.3 * H);
  g.add(mastRod);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.14 * H, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4),
    k.hull,
  );
  dish.position.set(0, 0.45 * H, -0.3 * H);
  dish.rotation.x = Math.PI;
  g.add(dish);
  const heart = glowSprite('#ffb050', 0.4 * H, 0.85);
  heart.position.set(0, 0.42 * H, -0.3 * H);
  heart.userData.projector = true;
  g.add(heart);
  g.add(mast(k, 0.18 * H, 0.008 * H));
  g.children.at(-1)?.position.set(0, 0.16 * H, 0.3 * H);
  const skull = skullDecal(0.5 * H);
  skull.position.set(0, 0.06 * H + 2.5, 0.84 * H);
  g.add(skull);
  return view(g, plumes);
}

/* ── Your carriers ─────────────────────────────────────────── */

export type CarrierId = 'ring' | 'orbit' | 'wing' | 'ark' | 'halo' | 'classic';

/**
 * The Wing carrier: a chrome dagger with a long flight deck and runway lights, twin outrigger hulls
 * on struts, forward-swept wings beyond them, an island tower to one side and warm red engines.
 */
function wingCarrier(env: THREE.Texture | null, colour: number): CapitalView {
  const H = HULL_HALF;
  const k = kit('ember', env, colour);
  const fire = fireById(SIDE_FIRE.ember);
  const plumes: Plume[] = [];
  const g = new THREE.Group();
  g.add(
    slab(
      mirrored(
        scaled(
          [
            [0, 1],
            [0.07, 0.75],
            [0.12, 0.3],
            [0.13, -0.8],
            [0.1, -1],
          ],
          H,
        ),
      ),
      0.1 * H,
      k.hull,
      2,
    ),
  );
  const deck = slab(
    mirrored(
      scaled(
        [
          [0.06, 0.9],
          [0.17, 0.6],
          [0.17, -0.62],
          [0.1, -0.78],
        ],
        H,
      ),
    ),
    0.02 * H,
    k.dark,
    1,
  );
  deck.position.y = 0.065 * H;
  g.add(deck);
  for (const sx of [-1, 1]) {
    g.add(
      windows(
        k,
        16,
        new THREE.Vector3(sx * 0.05 * H, 0.078 * H, 0.8 * H),
        new THREE.Vector3(sx * 0.05 * H, 0.078 * H, -0.6 * H),
        0.012 * H,
      ),
    );
    const out = slab(
      mirrored(
        scaled(
          [
            [0, 0.6],
            [0.04, 0.4],
            [0.05, -0.7],
            [0.03, -0.8],
          ],
          H,
        ),
      ),
      0.06 * H,
      k.hull,
      1.5,
    );
    out.position.set(sx * 0.34 * H, -0.02 * H, 0);
    g.add(out);
    for (const z of [0.1, -0.45]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22 * H, 0.02 * H, 0.08 * H), k.hull);
      strut.position.set(sx * 0.23 * H, -0.01 * H, z * H);
      g.add(strut);
    }
    const wing = slab(
      scaled(
        [
          [0, -0.3],
          [0.4, 0.05],
          [0.44, -0.04],
          [0.02, -0.55],
        ],
        H,
      ),
      0.014 * H,
      k.hull,
      1,
    );
    wing.scale.x = sx;
    wing.position.set(sx * 0.37 * H, -0.02 * H, 0);
    wing.rotation.z = sx * 0.12;
    g.add(wing);
    const e = engine(k, fire, 0.04 * H, 6 + sx, plumes);
    e.position.set(sx * 0.34 * H, -0.02 * H, -0.82 * H);
    g.add(e);
  }
  for (const x of [-0.07, 0, 0.07]) {
    const e = engine(k, fire, 0.045 * H, 10 + x * 10, plumes);
    e.position.set(x * H, 0, -1.02 * H);
    g.add(e);
  }
  // The island tower to starboard.
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.05 * H, 0.16 * H, 0.16 * H), k.hull);
  tower.position.set(-0.13 * H, 0.15 * H, -0.3 * H);
  g.add(tower);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07 * H, 0.012 * H, 0.17 * H), k.lamp);
  bridge.position.set(-0.13 * H, 0.2 * H, -0.3 * H);
  g.add(bridge);
  const m = mast(k, 0.1 * H, 0.004 * H);
  m.position.set(-0.13 * H, 0.23 * H, -0.32 * H);
  g.add(m);
  return view(g, plumes);
}

/**
 * The Ark: a broad round-nosed hull with a raised deck, a great ring standing round its middle and two big
 * engine pods slung under it.
 */
function arkCarrier(env: THREE.Texture | null, colour: number): CapitalView {
  const H = HULL_HALF;
  const k = kit('ember', env, colour);
  const fire = fireById(SIDE_FIRE.ember);
  const plumes: Plume[] = [];
  const g = new THREE.Group();
  g.add(
    slab(
      mirrored(
        scaled(
          [
            [0, 1],
            [0.12, 0.92],
            [0.2, 0.7],
            [0.22, 0.2],
            [0.2, -0.8],
            [0.14, -1],
          ],
          H,
        ),
      ),
      0.16 * H,
      k.hull,
      3,
    ),
  );
  const top = slab(
    mirrored(
      scaled(
        [
          [0, 0.7],
          [0.1, 0.5],
          [0.12, -0.6],
          [0.08, -0.8],
        ],
        H,
      ),
    ),
    0.08 * H,
    k.hull,
    2,
  );
  top.position.y = 0.1 * H;
  g.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32 * H, 0.03 * H, 12, 48), k.hull);
  ring.position.z = -0.1 * H;
  g.add(ring);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02 * H, 0.32 * H, 0.04 * H), k.dark);
    spoke.position.z = -0.1 * H;
    spoke.rotation.z = (i / 4) * Math.PI * 2 + Math.PI / 4;
    spoke.translateY(0.17 * H);
    g.add(spoke);
  }
  const lights = new THREE.Mesh(new THREE.TorusGeometry(0.32 * H, 0.008 * H, 6, 48), k.lamp);
  lights.position.z = -0.1 * H + 0.03 * H;
  g.add(lights);
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * H, 0.08 * H, 0.7 * H, 20), k.hull);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx * 0.22 * H, -0.14 * H, -0.45 * H);
    g.add(pod);
    const e = engine(k, fire, 0.07 * H, 12 + sx, plumes);
    e.position.set(sx * 0.22 * H, -0.14 * H, -0.82 * H);
    g.add(e);
  }
  const e = engine(k, fire, 0.09 * H, 15, plumes);
  e.position.set(0, 0, -0.95 * H);
  g.add(e);
  g.add(
    windows(
      k,
      18,
      new THREE.Vector3(0, 0.1 * H, 0.7 * H),
      new THREE.Vector3(0, 0.1 * H, -0.7 * H),
      0.012 * H,
    ),
  );
  return view(g, plumes);
}

/* ── The Rebels' emblem ─────────────────────────────────────── */

/** Where the emblem's star sits (its ring has radius about 1): up and right, clear of the ring and
 * the orbit (asked 2026-12-21: "star in the logo doesn't touch outer line"). */
export const EMBLEM_STAR: [number, number] = [1.05, 1.05];

/**
 * The Space Rebels' emblem (asked 2026-12-19: "the design for one of the factions is the symbol in
 * white of that supernova Saturn shape"; our own design, not a copy): a thin ring, a small sun in
 * its heart, a tilted orbit crossing it and a four-point star out beyond the ring. Flat, facing +y, the star
 * toward +z, about `size` across. Cream, never pure white.
 */
export function rebelEmblem(size: number): THREE.Group {
  const mat = new THREE.MeshStandardMaterial({
    color: BONE,
    emissive: BONE,
    emissiveIntensity: 0.3,
    roughness: 0.6,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), mat));
  g.add(new THREE.Mesh(new THREE.CircleGeometry(0.3, 40), mat));
  // The orbit: a thin flattened ring, tilted, running out past the circle on both sides.
  const orbit = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.27, 64), mat);
  orbit.scale.set(1, 0.3, 1);
  orbit.rotation.z = -0.45;
  g.add(orbit);
  const star = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.05 : 0.2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  const s = new THREE.Mesh(new THREE.ShapeGeometry(star), mat);
  s.position.set(EMBLEM_STAR[0], EMBLEM_STAR[1], 0);
  g.add(s);
  g.rotation.x = -Math.PI / 2;
  const holder = new THREE.Group();
  holder.add(g);
  holder.scale.setScalar(size / 2);
  holder.userData.emblem = true;
  return holder;
}

/* ── The Halo carrier ──────────────────────────────────────── */

/**
 * The Halo carrier (his last mothership picture: "a cool look for one of the motherships. Adding
 * kind of wings or something like that around it", and the red neon lights he liked): a long white
 * chrome hull, a great ring standing round its middle, swept wings with red neon edges, the Rebel
 * emblem on its back and a triangular launch mouth at the prow glowing warm orange, where your
 * ships leave and come home.
 */
function haloCarrier(env: THREE.Texture | null): CapitalView {
  const H = HULL_HALF;
  // White, not chrome: a low-metal glossy paint so it stays white in the warm dark.
  const k = {
    ...kit('ember', env, 0xd8d2c8),
    hull: new THREE.MeshStandardMaterial({
      name: HULL_MATERIAL,
      color: 0xe6e0d6,
      metalness: 0.25,
      roughness: 0.32,
      envMap: env,
    }),
  };
  const red = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff3020').multiplyScalar(1.8),
    toneMapped: false,
  });
  const fire = fireById(SIDE_FIRE.ember);
  const plumes: Plume[] = [];
  const g = new THREE.Group();
  g.add(
    slab(
      mirrored(
        scaled(
          [
            [0, 1],
            [0.1, 0.8],
            [0.16, 0.3],
            [0.17, -0.6],
            [0.12, -1],
          ],
          H,
        ),
      ),
      0.14 * H,
      k.hull,
      3,
    ),
  );
  const deck = slab(
    mirrored(
      scaled(
        [
          [0, 0.6],
          [0.08, 0.4],
          [0.1, -0.5],
          [0.06, -0.8],
        ],
        H,
      ),
    ),
    0.08 * H,
    k.hull,
    2,
  );
  deck.position.y = 0.1 * H;
  g.add(deck);
  // The great ring round its middle, with a red neon line along its face.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42 * H, 0.035 * H, 12, 64), k.hull);
  ring.position.z = -0.1 * H;
  g.add(ring);
  const ringNeon = new THREE.Mesh(new THREE.TorusGeometry(0.42 * H, 0.004 * H, 6, 96), red);
  ringNeon.position.z = -0.1 * H + 0.036 * H;
  g.add(ringNeon);
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02 * H, 0.3 * H, 0.03 * H), k.dark);
    spoke.position.set(Math.cos(a) * 0.27 * H, Math.sin(a) * 0.27 * H, -0.1 * H);
    spoke.rotation.z = a - Math.PI / 2;
    g.add(spoke);
  }
  // Swept wings with red neon on their trailing edges and an engine at each tip.
  for (const sx of [-1, 1]) {
    const wing = slab(
      scaled(
        [
          [0.15, 0.1],
          [0.75, -0.45],
          [0.78, -0.62],
          [0.15, -0.42],
        ],
        H,
      ).map(([x, z]) => [x * sx, z] as [number, number]),
      0.02 * H,
      k.hull,
      1,
    );
    g.add(wing);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.64 * H, 0.006 * H, 0.006 * H), red);
    edge.position.set(sx * 0.465 * H, 0.012 * H, -0.52 * H);
    edge.rotation.y = sx * Math.atan2(0.2, 0.63);
    g.add(edge);
    const tip = engine(k, fire, 0.035 * H, sx + 3, plumes);
    tip.position.set(sx * 0.76 * H, 0, -0.64 * H);
    g.add(tip);
  }
  // The stern: three engines.
  for (const [i, x] of [-0.07, 0, 0.07].entries()) {
    const e = engine(k, fire, 0.045 * H, i, plumes);
    e.position.set(x * H, 0, -1.02 * H);
    g.add(e);
  }
  // The launch mouth at the prow: a triangle of warm light.
  const tri = new THREE.Shape();
  tri.moveTo(-0.07 * H, -0.05 * H);
  tri.lineTo(0.07 * H, -0.05 * H);
  tri.lineTo(0, 0.07 * H);
  tri.lineTo(-0.07 * H, -0.05 * H);
  // In his amber: yellower toward the triangle's edges (asked 2026-12-21).
  const mouth = new THREE.Mesh(
    new THREE.ShapeGeometry(tri),
    amberField(0.08 * H, [0, -0.01 * H], 1.6),
  );
  // A glowing triangle hatch on the nose, pointing forward, seen from above and ahead.
  mouth.position.set(0, 0.07 * H + 4, 0.76 * H);
  mouth.rotation.set(-Math.PI / 2, 0, Math.PI);
  mouth.userData.mouth = true;
  g.add(mouth);
  const mouthGlow = glowSprite(AMBER.body, 0.4 * H, 0.5);
  mouthGlow.position.set(0, 0.07 * H + 6, 0.76 * H);
  g.add(mouthGlow);
  // Red neon running lines along the flanks.
  for (const sx of [-1, 1]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.004 * H, 0.004 * H, 1.1 * H), red);
    line.position.set(sx * 0.165 * H, 0.02 * H, -0.1 * H);
    g.add(line);
  }
  g.add(
    windows(
      k,
      12,
      new THREE.Vector3(0.11 * H, 0.12 * H, 0.35 * H),
      new THREE.Vector3(0.11 * H, 0.12 * H, -0.6 * H),
      0.01 * H,
    ),
  );
  g.add(
    windows(
      k,
      12,
      new THREE.Vector3(-0.11 * H, 0.12 * H, 0.35 * H),
      new THREE.Vector3(-0.11 * H, 0.12 * H, -0.6 * H),
      0.01 * H,
    ),
  );
  const emblem = rebelEmblem(0.16 * H);
  emblem.position.set(0, 0.15 * H + 1, 0.05 * H);
  g.add(emblem);
  const m = mast(k, 0.12 * H, 0.004 * H);
  m.position.set(0, 0.14 * H, -0.7 * H);
  g.add(m);
  return view(g, plumes);
}

/* ── The Rebels' emblem in neon ─────────────────────────────── */

/**
 * The Rebel emblem drawn in neon tubes (asked 2026-12-21, with a ringed-orbit logo: "the logo for
 * the rebels, like inside of their ships, but made of neon light"). The same marks as rebelEmblem
 * (our own design, never a copy of his picture): the ring, the small sun, the tilted orbit running
 * out past the ring and the four-point star. Upright in the x/y plane, facing +z, about `size`
 * across, with a soft glow behind it.
 */
export function neonEmblem(size: number, colour: string = AMBER.edge): THREE.Group {
  const tube = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour).multiplyScalar(1.9),
    toneMapped: false,
  });
  const g = new THREE.Group();
  const t = 0.035;
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, t, 8, 96), tube));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, t, 8, 48), tube));
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 40),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(colour).multiplyScalar(0.9),
      toneMapped: false,
    }),
  );
  g.add(sun);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.22, t / 0.3, 8, 128), tube);
  orbit.scale.set(1, 0.3, 0.3);
  const tilt = new THREE.Group();
  tilt.rotation.z = -0.45;
  tilt.add(orbit);
  g.add(tilt);
  // The four-point star: two crossed thin diamonds.
  for (const [w, h] of [
    [0.05, 0.38],
    [0.38, 0.05],
  ] as const) {
    const d = new THREE.Shape();
    d.moveTo(0, h / 2);
    d.lineTo(w / 2, 0);
    d.lineTo(0, -h / 2);
    d.lineTo(-w / 2, 0);
    d.lineTo(0, h / 2);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(d), tube);
    // Out in the dark beyond the ring, never touching it (asked 2026-12-21).
    m.position.set(EMBLEM_STAR[0], EMBLEM_STAR[1], 0.01);
    g.add(m);
  }
  const glow = glowSprite(colour, 3, 0.22);
  glow.position.z = -0.1;
  g.add(glow);
  g.scale.setScalar(size / 2);
  g.userData.emblem = true;
  g.userData.neonEmblem = true;
  return g;
}

/* ── The Ring-drive carrier ────────────────────────────────── */

/**
 * The Ring-drive carrier (asked 2026-12-21, with a picture of a long white ship of stacked decks,
 * a great sculpted swoop over and under it, and a huge glowing ring engine at its end: "the
 * mothership, one of the ways it could look like"). White decks stacked with dark lit floors
 * between them, long fingers of deck running out past the prow, the swoops top and bottom, and at
 * the stern the ring engine: a white collar round a turbine of dark slats over a hot red-orange
 * ring of light and a white-gold heart. Our own Rebel emblem glows in neon on the swoop's flanks.
 */
function ringCarrier(env: THREE.Texture | null): CapitalView {
  const H = HULL_HALF;
  const k = {
    ...kit('ember', env, 0xd8d2c8),
    // A cool white paint, faintly lit from within so the warm sun does not turn it tan.
    hull: new THREE.MeshStandardMaterial({
      name: HULL_MATERIAL,
      color: 0xeef0f4,
      metalness: 0.15,
      roughness: 0.3,
      emissive: 0x4a4e58,
      envMap: env,
    }),
    seam: new THREE.MeshStandardMaterial({ color: 0x2a2624, metalness: 0.5, roughness: 0.6 }),
  };
  const fire = fireById(SIDE_FIRE.ember);
  const plumes: Plume[] = [];
  const g = new THREE.Group();
  const deck = (w: number, zf: number, zb: number, y: number, h: number, mat: THREE.Material) => {
    const s = slab(
      mirrored(
        scaled(
          [
            [0, zf],
            [w * 0.55, zf - 0.03],
            [w, zf - 0.14],
            [w, zb + 0.06],
            [w * 0.7, zb],
          ],
          H,
        ),
      ),
      h * H,
      mat,
      1.5,
    );
    s.position.y = y * H;
    g.add(s);
    return s;
  };
  const m4 = new THREE.Matrix4();
  // The stack, as in his picture: thin white decks with dark lit floors between, symmetric top
  // and bottom, the ledges and slim fingers reaching further out past the prow the nearer they
  // run to the middle. [half width, prow, stern, height, thickness, lit floor?]
  const LAYERS: [number, number, number, number, number, boolean][] = [
    [0.13, 0.86, -0.7, 0.17, 0.03, false],
    [0.115, 0.8, -0.72, 0.14, 0.03, true],
    [0.15, 1.0, -0.74, 0.115, 0.018, false],
    [0.12, 0.7, -0.72, 0.09, 0.03, true],
    [0.09, 1.16, 0.1, 0.065, 0.018, false],
    [0.1, 0.5, -0.7, 0.045, 0.03, true],
    [0.06, 1.3, 0.45, 0.022, 0.016, false],
  ];
  for (const sy of [-1, 1]) {
    for (const [w, zf, zb, y, h, dark] of LAYERS)
      deck(w, zf, zb, sy * y, h, dark ? k.seam : k.hull);
  }
  deck(0.17, 1.04, -0.76, 0, 0.03, k.hull);
  deck(0.03, 1.38, 0.7, 0, 0.04, k.hull);
  // Rows of small lit windows along the dark floors (one instanced mesh: hundreds of windows).
  const spots: THREE.Vector3[] = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (const sy of [-1, 1]) {
    for (const sx of [-1, 1]) {
      for (const [w, zf, zb, y, , dark] of LAYERS) {
        if (!dark) continue;
        for (let z = zf - 0.06; z > zb + 0.04; z -= 0.014) {
          if (rnd() < 0.3) continue;
          spots.push(new THREE.Vector3(sx * (w * H + 2.2), sy * y * H, z * H));
        }
      }
    }
  }
  // Small blocks along the decks: vents, hatches, aerials, the busy detail of a ship this size.
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), k.hull, 90);
  for (let i = 0; i < 90; i++) {
    const [w, zf, zb, y, h] = LAYERS[[0, 2, 4][i % 3]];
    const sy = i % 2 ? 1 : -1;
    const z = zb + 0.08 + rnd() * (zf - zb - 0.2);
    const sz = 0.008 + rnd() * 0.02;
    m4.compose(
      new THREE.Vector3((rnd() * 2 - 1) * (w - 0.03) * H, sy * (y + h / 2 + sz / 2) * H, z * H),
      new THREE.Quaternion(),
      new THREE.Vector3(sz * H * (1 + rnd()), sz * H, sz * H * (1 + 2 * rnd())),
    );
    bits.setMatrixAt(i, m4);
  }
  g.add(bits);
  const lit = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.2, 0.017 * H, 0.008 * H),
    k.lamp,
    spots.length,
  );
  spots.forEach((p, i) => {
    lit.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
  });
  lit.userData.windows = spots.length;
  g.add(lit);
  // The great swoops over and under the stack: a white shell rising toward the stern and falling
  // over the ring engine.
  const swoop = (sy: number) => {
    const s = new THREE.Shape();
    const p = (z: number, y: number) => new THREE.Vector2(z * H, sy * y * H);
    const a = p(0.42, 0.185);
    s.moveTo(a.x, a.y);
    const c1 = p(0.1, 0.17);
    const c2 = p(-0.32, 0.44);
    const top = p(-0.6, 0.44);
    s.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, top.x, top.y);
    const c3 = p(-0.78, 0.44);
    const c4 = p(-0.8, 0.3);
    const end = p(-0.92, 0.26);
    s.bezierCurveTo(c3.x, c3.y, c4.x, c4.y, end.x, end.y);
    // Down to the deck behind and solid all along it, a shell grown out of the stack.
    const back = p(-0.9, 0.185);
    s.lineTo(back.x, back.y);
    const base = p(0.42, 0.182);
    s.lineTo(base.x, base.y);
    s.lineTo(a.x, a.y);
    const width = 0.14 * H;
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: width,
      bevelEnabled: true,
      bevelSize: 3,
      bevelThickness: 3,
      bevelSegments: 2,
      curveSegments: 24,
    });
    // Shape x is the length (z), y is up, its depth runs across the ship.
    geo.rotateY(-Math.PI / 2);
    geo.translate(width / 2, 0, 0);
    const mesh = new THREE.Mesh(geo, k.hull);
    mesh.userData.swoop = sy;
    g.add(mesh);
    // A dark lit band along the swoop's flank, and the neon emblem.
    for (const sx of [-1, 1]) {
      const em = neonEmblem(0.12 * H);
      em.position.set(sx * (width / 2 + 3.5), sy * 0.3 * H, -0.58 * H);
      em.rotation.y = (sx * Math.PI) / 2;
      g.add(em);
    }
  };
  swoop(1);
  swoop(-1);
  // The ring engine at the stern.
  const ez = -0.9 * H;
  const R = 0.23 * H;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035 * H, 16, 72), k.hull);
  collar.position.z = ez;
  g.add(collar);
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 0.92, R * 0.92, 0.16 * H, 48, 1, true),
    k.seam,
  );
  drum.material = new THREE.MeshStandardMaterial({
    color: 0x1e1b1a,
    metalness: 0.6,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });
  drum.rotation.x = Math.PI / 2;
  drum.position.z = ez + 0.06 * H;
  g.add(drum);
  // The turbine: dark slats round the inside of the drum.
  const slats = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.006 * H, R * 0.5, 0.12 * H),
    k.dark,
    40,
  );
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2 + 0.3);
    slats.setMatrixAt(
      i,
      m4.compose(
        new THREE.Vector3(Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, ez + 0.05 * H),
        q,
        one,
      ),
    );
  }
  g.add(slats);
  const ring = ringLight(R * 0.62, { width: 0.035 * H, glow: 1.6 });
  ring.mesh.position.z = ez - 0.02 * H;
  ring.mesh.userData.ringEngine = true;
  g.add(ring.mesh);
  const heart = new THREE.Mesh(
    new THREE.CircleGeometry(R * 0.42, 48),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(RING_RED.hot).multiplyScalar(1.3),
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  heart.position.z = ez + 0.08 * H;
  g.add(heart);
  const heartGlow = glowSprite(RING_RED.hot, R * 2.4, 0.55);
  heartGlow.position.z = ez - 0.04 * H;
  g.add(heartGlow);
  const outerGlow = glowSprite(RING_RED.body, R * 4, 0.3);
  outerGlow.position.z = ez - 0.06 * H;
  g.add(outerGlow);
  // Struts tie the stack to the collar.
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.025 * H, 0.025 * H, 0.2 * H), k.hull);
    strut.position.set(Math.cos(a) * R * 0.75, Math.sin(a) * R * 0.75, ez + 0.14 * H);
    g.add(strut);
  }
  // A soft flame out of the ring, so it moves like every other engine in the battle.
  const p = plume(fire, (0.1 * H) / 0.3, 21);
  p.group.position.z = ez - 0.03 * H;
  g.add(p.group);
  plumes.push(p);
  // Wings and fins (asked 2026-12-21: "it's a ring … more like wings and fins, to give it like
  // cool"): a great swept wing each side off the middle deck, its trailing edge lit in red-orange
  // neon, a lamp at each tip, and small canard fins forward.
  const neon = new THREE.MeshBasicMaterial({
    color: new THREE.Color(RING_RED.body).multiplyScalar(1.8),
    toneMapped: false,
  });
  for (const sx of [-1, 1]) {
    const plan: [number, number][] = [
      [0.16, 0.35],
      [0.62, -0.38],
      [0.66, -0.5],
      [0.58, -0.52],
      [0.16, -0.25],
    ];
    // Mirrored by its outline, not by a negative scale (that turns its faces inside out).
    const side = (pts: [number, number][]) => pts.map(([x, z]) => [sx * x, z] as [number, number]);
    const wing = slab(scaled(side(plan), H), 0.016 * H, k.hull, 1.5);
    wing.rotation.z = sx * 0.06;
    wing.userData.wing = sx;
    g.add(wing);
    // The neon along the trailing edge, from the hull out to the tip.
    const a = new THREE.Vector3(sx * 0.17 * H, 0, -0.26 * H);
    const b = new THREE.Vector3(sx * 0.58 * H, 0.035 * H * 0.6, -0.525 * H);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.006 * H, 0.006 * H, a.distanceTo(b)), neon);
    edge.position.copy(a).add(b).multiplyScalar(0.5);
    edge.lookAt(b.clone().add(g.position));
    g.add(edge);
    const tip = mast(k, 0.05 * H, 0.003 * H);
    tip.position.set(sx * 0.64 * H, 0.02 * H, -0.46 * H);
    g.add(tip);
    // A tall fin standing on each wing near its root.
    const fin = slab(
      scaled(
        [
          [0, 0.05],
          [0.012, -0.05],
          [0.012, -0.2],
          [0, -0.22],
          [-0.012, -0.2],
          [-0.012, -0.05],
        ],
        H,
      ),
      0.12 * H,
      k.hull,
      1,
    );
    fin.position.set(sx * 0.36 * H, 0.07 * H, -0.2 * H);
    fin.rotation.z = -sx * 0.25;
    g.add(fin);
    const canard = slab(
      scaled(
        side([
          [0.15, 0.78],
          [0.3, 0.6],
          [0.3, 0.55],
          [0.15, 0.6],
        ]),
        H,
      ),
      0.01 * H,
      k.hull,
      1,
    );
    g.add(canard);
  }
  // Masts and a bridge on the top deck.
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08 * H, 0.03 * H, 0.1 * H), k.hull);
  bridge.position.set(0, 0.19 * H, 0.55 * H);
  g.add(bridge);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.082 * H, 0.008 * H, 0.06 * H), k.lamp);
  glass.position.set(0, 0.2 * H, 0.58 * H);
  g.add(glass);
  for (const [x, z, h] of [
    [0.03, 0.5, 0.08],
    [-0.04, 0.3, 0.05],
    [0.06, 0.1, 0.06],
  ] as const) {
    const m = mast(k, h * H, 0.003 * H);
    m.position.set(x * H, 0.18 * H, z * H);
    g.add(m);
  }
  const v = view(g, plumes);
  return {
    group: g,
    update(t) {
      v.update(t);
      ring.update(t);
      heartGlow.material.opacity = 0.5 + 0.08 * Math.sin(t * 1.3);
    },
  };
}

/* ── The Orbit ship ────────────────────────────────────────── */

/** The Orbit ship's deep dark metal: hull and panels. */
export const ORBIT_METAL = { hull: 0x2b2d33, panel: 0x1c1d22 } as const;

/** The Orbit core's warm colours: from its deep ember glow to its hot gold peak. */
export const ORBIT_CORE = { warm: '#e8701c', hot: '#ffa838' } as const;

/**
 * How bright the Orbit ship's core is at time t, 0..1: a slow, deep heartbeat (asked 2026-12-21:
 * "make the core more pulsing, kind of a bit more warm"). Its window and deck lights beat with it.
 */
export const orbitPulse = (t: number) => (0.5 + 0.5 * Math.sin(t * 1.6)) ** 1.5;

/**
 * The Orbit ship: the Rebel emblem grown into a great ship (asked 2026-12-21: make that ring "a
 * really big" spaceship, "it's a ring … more like wings and fins, to give it like cool"). A huge
 * ring stands across your path, clad in panels with a band of lit windows, a glowing amber
 * sun floating free in its heart, and a tilted Saturn band of deck sweeping through it with lamps
 * round its rim. Swept wings with red-orange neon edges reach out from its sides and fins stand top
 * and bottom. After his play-test it is deep dark metal, with no cross of spokes and no engines.
 */

function orbitShip(env: THREE.Texture | null): CapitalView {
  const H = HULL_HALF;
  const k = {
    ...kit('ember', env, 0xd8d2c8),
    // Deep dark metal (his play-test, 2026-12-21: "a more deep dark metallic colour").
    hull: new THREE.MeshStandardMaterial({
      name: HULL_MATERIAL,
      color: ORBIT_METAL.hull,
      metalness: 0.9,
      roughness: 0.32,
      emissive: 0x0b0c0f,
      envMap: env,
    }),
    panel: new THREE.MeshStandardMaterial({
      name: HULL_MATERIAL,
      color: ORBIT_METAL.panel,
      metalness: 0.85,
      roughness: 0.42,
      emissive: 0x08090b,
      envMap: env,
    }),
  };
  const neon = new THREE.MeshBasicMaterial({
    color: new THREE.Color(RING_RED.body).multiplyScalar(1.8),
    toneMapped: false,
  });
  const plumes: Plume[] = [];
  const g = new THREE.Group();
  const R = 0.62 * H;
  const tube = 0.08 * H;
  // The great ring, facing forward (+z).
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 24, 120), k.hull);
  ring.userData.orbitRing = true;
  g.add(ring);
  // Panels clad round its outside, and a band of lit windows round its inner face.
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const PANELS = 64;
  const panels = new THREE.InstancedMesh(
    new THREE.BoxGeometry(((2 * Math.PI * (R + tube)) / PANELS) * 0.86, 0.02 * H, tube * 1.5),
    k.panel,
    PANELS,
  );
  for (let i = 0; i < PANELS; i++) {
    const a = (i / PANELS) * Math.PI * 2;
    q.setFromAxisAngle(zAxis, a - Math.PI / 2);
    const r = R + tube * 0.92;
    m4.compose(
      new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0),
      q,
      new THREE.Vector3(1, 1, 1),
    );
    panels.setMatrixAt(i, m4);
  }
  g.add(panels);
  const WINDOWS = 180;
  // The circles' inner lights burn the core's own warm gold (asked 2026-12-21: "make the inner
  // light of the circles … like the yellow core") and beat with it.
  const coreLamp = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ORBIT_CORE.hot),
    toneMapped: false,
  });
  coreLamp.userData.coreLamp = true;
  const lit = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.008 * H, 0.016 * H, 0.008 * H),
    coreLamp,
    WINDOWS,
  );
  for (let i = 0; i < WINDOWS; i++) {
    const a = (i / WINDOWS) * Math.PI * 2;
    const r = R - tube * 0.98;
    for (const z of [0]) {
      q.setFromAxisAngle(zAxis, a - Math.PI / 2);
      m4.compose(
        new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z),
        q,
        new THREE.Vector3(1, 1, 1),
      );
      lit.setMatrixAt(i, m4);
    }
  }
  lit.userData.windows = WINDOWS;
  g.add(lit);
  // The sun floating free in its heart (no cross of spokes: his play-test).
  const sunMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ORBIT_CORE.hot),
    toneMapped: false,
  });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.15 * H, 48, 32), sunMat);
  sun.userData.sun = true;
  g.add(sun);
  const sunGlow = glowSprite(ORBIT_CORE.warm, 0.9 * H, 0.55);
  g.add(sunGlow);
  // A wide, faint ember halo that breathes slower, warming the whole ring.
  const halo = glowSprite(AMBER.deep, 1.7 * H, 0.18);
  g.add(halo);
  const warm = new THREE.Color(ORBIT_CORE.warm);
  const hot = new THREE.Color(ORBIT_CORE.hot);
  // The Saturn band: a flat ring of deck, tilted, sweeping through the great ring.
  const band = new THREE.Group();
  band.rotation.set(Math.PI / 2 - 0.35, 0, -0.45);
  band.userData.band = true;
  const deckShape = new THREE.Shape();
  deckShape.absarc(0, 0, 1.05 * H, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.82 * H, 0, Math.PI * 2, true);
  deckShape.holes.push(hole);
  const deck = new THREE.Mesh(
    new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.025 * H,
      bevelEnabled: true,
      bevelSize: 2,
      bevelThickness: 2,
      bevelSegments: 1,
      curveSegments: 96,
    }),
    k.hull,
  );
  deck.position.z = -0.0125 * H;
  band.add(deck);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.05 * H + 2.5, 0.004 * H, 6, 160), neon);
  band.add(rim);
  const BAND_LAMPS = 72;
  const lamps = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.012 * H, 0.012 * H, 0.03 * H + 6),
    coreLamp,
    BAND_LAMPS,
  );
  for (let i = 0; i < BAND_LAMPS; i++) {
    const a = (i / BAND_LAMPS) * Math.PI * 2;
    m4.makeTranslation(Math.cos(a) * 0.86 * H, Math.sin(a) * 0.86 * H, 0);
    lamps.setMatrixAt(i, m4);
  }
  band.add(lamps);
  g.add(band);
  // Wings off the ring's sides, swept back, red-orange neon along their trailing edges.
  for (const sx of [-1, 1]) {
    const side = (pts: [number, number][]) => pts.map(([x, z]) => [sx * x, z] as [number, number]);
    const wing = slab(
      scaled(
        side([
          [0.6, 0.12],
          [1.35, -0.42],
          [1.42, -0.55],
          [1.3, -0.56],
          [0.6, -0.16],
        ]),
        H,
      ),
      0.02 * H,
      k.hull,
      2,
    );
    wing.userData.wing = sx;
    g.add(wing);
    const a = new THREE.Vector3(sx * 0.62 * H, 0, -0.16 * H);
    const b = new THREE.Vector3(sx * 1.3 * H, 0, -0.56 * H);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.007 * H, 0.007 * H, a.distanceTo(b)), neon);
    edge.position.copy(a).add(b).multiplyScalar(0.5);
    edge.lookAt(b);
    g.add(edge);
    const tip = mast(k, 0.06 * H, 0.004 * H);
    tip.position.set(sx * 1.38 * H, 0.01 * H, -0.5 * H);
    g.add(tip);
  }
  // Fins top and bottom, swept back off the ring.
  for (const sy of [-1, 1]) {
    const s = new THREE.Shape();
    const pts: [number, number][] = [
      [0.1, 0],
      [-0.3, 0.32],
      [-0.42, 0.32],
      [-0.22, 0],
    ];
    pts.forEach(([z, y], i) => {
      if (i === 0) s.moveTo(z * H, sy * y * H);
      else s.lineTo(z * H, sy * y * H);
    });
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.02 * H,
      bevelEnabled: true,
      bevelSize: 1.5,
      bevelThickness: 1.5,
      bevelSegments: 1,
    });
    geo.rotateY(-Math.PI / 2);
    geo.translate(0.01 * H, sy * (R + tube * 0.6), 0);
    const fin = new THREE.Mesh(geo, k.hull);
    fin.userData.fin = sy;
    g.add(fin);
  }
  const v = view(g, plumes);
  return {
    group: g,
    update(t) {
      v.update(t);
      band.rotation.z = -0.45 + 0.02 * Math.sin(t * 0.2);
      const p = orbitPulse(t);
      sun.scale.setScalar(1 + 0.06 * p);
      sunMat.color
        .copy(warm)
        .lerp(hot, 0.35 + 0.65 * p)
        .multiplyScalar(1 + 0.15 * p);
      sunGlow.material.opacity = 0.4 + 0.4 * p;
      halo.material.opacity = 0.12 + 0.14 * orbitPulse(t * 0.5 - 0.6);
      coreLamp.color.copy(hot).multiplyScalar(0.7 + 0.35 * p);
    },
  };
}

/** Your carrier in one of its designs ('classic' is built by props.ts mothership()). Each carries
 * the Rebel emblem. */
export function carrier(
  id: Exclude<CarrierId, 'classic'>,
  env: THREE.Texture | null,
  colour = 0x8a857e,
): CapitalView {
  if (id === 'halo') return haloCarrier(env);
  // The Ring-drive carries its emblem in neon on the swoops.
  if (id === 'ring') return ringCarrier(env);
  // The Orbit ship is the emblem itself.
  if (id === 'orbit') return orbitShip(env);
  const v = id === 'ark' ? arkCarrier(env, colour) : wingCarrier(env, colour);
  // Painted on the deck: found by a ray straight down onto the hull.
  const z = -0.45 * HULL_HALF;
  v.group.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 1000, z), new THREE.Vector3(0, -1, 0));
  const meshes: THREE.Mesh[] = [];
  v.group.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o.material instanceof THREE.ShaderMaterial)) meshes.push(o);
  });
  const hit = ray.intersectObjects(meshes, false)[0];
  const emblem = rebelEmblem(0.14 * HULL_HALF);
  emblem.position.set(0, (hit?.point.y ?? 0) + 0.5, z);
  v.group.add(emblem);
  return v;
}
