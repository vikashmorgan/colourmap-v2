/**
 * The things in the space battle's sky (docs/specs/drive-space.md, "What it is"): the night sky,
 * the asteroid field, satellites, the space station and the two motherships. Monochrome and quiet:
 * dark metal, warm sepia light from one far sun, few small lights.
 */

import * as THREE from 'three';
import { glowSprite, glowTexture, HULL_MATERIAL } from '@/components/drive/vehicles';
import { AMBER } from '@/components/space/amber';
import { HOOP_RADIUS, HULL_HALF, MINE_RADIUS, type Rock, rng, type Side } from '@/lib/art/space';

/** The sky's colour: a warm near-black, never pure black. */
export const SKY = '#0b0907';
/** Where the far sun is (a direction). */
export const SUN_DIR = new THREE.Vector3(-0.7, 0.25, 0.45).normalize();

/**
 * A dark reflection map for chrome: deep warm grey all round, one bright warm panel where the sun
 * is and a dim one opposite, so chrome reads as chrome in the dark.
 */
export function spaceEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const cols: number[] = [];
  const p = geo.attributes.position;
  const top = new THREE.Color('#7a6a5a');
  const bot = new THREE.Color('#141110');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10;
    const c = bot.clone().lerp(top, (y + 1) / 2);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  s.add(
    new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })),
  );
  for (const [c, d, k, w] of [
    ['#ffd8a8', SUN_DIR, 6, 6],
    ['#ff8a50', SUN_DIR.clone().negate().setY(0.6), 1.4, 7],
    ['#e8d8c0', new THREE.Vector3(0.2, 1, -0.3), 1.6, 9],
    ['#c8b8a0', new THREE.Vector3(0.3, -0.2, 1), 1.0, 8],
  ] as const) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, w * 0.6),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.copy(d.clone().normalize().multiplyScalar(8));
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return tex;
}

/** A thin dust of stars on a far shell, a few brighter, all warm white. */
export function starfield(n = 2600, seed = 3): THREE.Points {
  const r = rng(seed);
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1;
    const th = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const R = 5200;
    pos.set([Math.cos(th) * s * R, u * R, Math.sin(th) * s * R], i * 3);
    const b = 0.25 + r() ** 6 * 1.1;
    const warm = r();
    col.set([b, b * (0.86 + 0.1 * warm), b * (0.7 + 0.15 * warm)], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 1.6,
      sizeAttenuation: false,
      vertexColors: true,
      fog: false,
      depthWrite: false,
    }),
  );
  pts.frustumCulled = false;
  return pts;
}

/** The far sun and a broad faint warm haze round it. */
export function farSun(): THREE.Group {
  const g = new THREE.Group();
  const at = SUN_DIR.clone().multiplyScalar(4800);
  const core = glowSprite('#ffe2b8', 180, 1);
  const halo = glowSprite('#c87a40', 1500, 0.22);
  const haze = glowSprite('#6a3a1c', 4200, 0.18);
  for (const s of [haze, halo, core]) {
    s.position.copy(at);
    (s.material as THREE.SpriteMaterial).fog = false;
    g.add(s);
  }
  return g;
}

/* ── Rocks ─────────────────────────────────────────────────── */

/** Four lumpy rock shapes, radius 1, flat-shaded. */
export function rockShapes(): THREE.BufferGeometry[] {
  return [0, 1, 2, 3].map((k) => {
    const geo = new THREE.IcosahedronGeometry(1, 2);
    const r = rng(101 + k * 37);
    const p = geo.attributes.position;
    // Same corners must move together: key by rounded position.
    const moved = new Map<string, number>();
    const squash = 0.65 + r() * 0.3;
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      let f = moved.get(key);
      if (f === undefined) {
        f = 0.72 + r() * 0.5;
        moved.set(key, f);
      }
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * squash, p.getZ(i) * f);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

export interface RockField {
  group: THREE.Group;
  update(t: number): void;
  dispose(): void;
}

/** The asteroid field, one instanced mesh per shape. */
export function rockField(rocks: Rock[]): RockField {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x55504a,
    roughness: 0.95,
    metalness: 0.05,
    flatShading: true,
  });
  const shapes = rockShapes();
  const meshes = shapes.map((geo, k) => {
    const count = rocks.filter((r) => r.shape === k).length;
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
    m.count = count;
    m.frustumCulled = false;
    group.add(m);
    return m;
  });
  const o = new THREE.Object3D();
  const place = (t: number) => {
    const idx = [0, 0, 0, 0];
    for (const r of rocks) {
      o.position.set(...r.pos);
      o.rotation.set(r.spin[0] * t + r.shape, r.spin[1] * t + r.r, 0);
      o.scale.setScalar(r.r);
      o.updateMatrix();
      meshes[r.shape].setMatrixAt(idx[r.shape]++, o.matrix);
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  };
  place(0);
  let last = 0;
  return {
    group,
    update(t) {
      // The tumble is slow: twice a second is enough.
      if (t - last < 0.5) return;
      last = t;
      place(t);
    },
    dispose() {
      for (const g of shapes) g.dispose();
      for (const m of meshes) m.dispose();
      mat.dispose();
    },
  };
}

/* ── Satellites and the station ────────────────────────────── */

/** A small satellite: a box with two dark solar panels, a dish and one slow red blink. */
export function satellite(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x8a8070, metalness: 0.8, roughness: 0.4 });
  const panel = new THREE.MeshStandardMaterial({
    color: 0x1c1a20,
    metalness: 0.5,
    roughness: 0.3,
    emissive: 0x0a0806,
  });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(3, 3, 4.5), metal));
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3, 6), metal);
    arm.rotation.z = Math.PI / 2;
    arm.position.x = s * 3;
    g.add(arm);
    const p = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 4), panel);
    p.position.x = s * 9;
    g.add(p);
  }
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.3),
    metal,
  );
  dish.rotation.x = -Math.PI / 2;
  dish.position.z = 3.6;
  g.add(dish);
  const blink = glowSprite('#ff3a20', 3, 0.9);
  blink.position.y = 1.8;
  blink.userData.blink = true;
  g.add(blink);
  return g;
}

/** One wheel of the station: a ring on four spokes with a few warm windows, at depth z. */
function wheel(g: THREE.Group, metal: THREE.Material, win: THREE.Material, R: number, z: number) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 9, 12, 64), metal);
  ring.position.z = z;
  g.add(ring);
  for (let k = 0; k < 4; k++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, R - 14, 8), metal);
    const a = (k * Math.PI) / 2 + Math.PI / 2;
    sp.rotation.z = (k * Math.PI) / 2;
    sp.position.set(Math.cos(a) * (R / 2 + 7), Math.sin(a) * (R / 2 + 7), z);
    g.add(sp);
  }
  for (let k = 0; k < 18; k++) {
    if (k % 3 === 1) continue;
    const a = (k / 18) * Math.PI * 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 1), win);
    w.position.set(Math.cos(a) * (R + 9.5), Math.sin(a) * (R + 9.5), z);
    w.rotation.z = a + Math.PI / 2;
    g.add(w);
  }
}

/**
 * The space station, three ways: a Ring on four spokes round a hub; Twin rings on a longer hub;
 * a Spindle, a long hub of stacked drums with dark solar wings. A few warm windows, one red blink.
 */
export function station(kind: 'ring' | 'twin' | 'spindle' = 'ring'): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: 0x7a7268,
    metalness: 0.75,
    roughness: 0.45,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2622, metalness: 0.6, roughness: 0.6 });
  const win = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffb870').multiplyScalar(1.4),
    toneMapped: false,
  });
  const hubLength = kind === 'ring' ? 60 : kind === 'twin' ? 130 : 240;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, hubLength, 20), dark);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  g.userData.hub = hubLength;
  if (kind === 'ring') wheel(g, metal, win, 90, 0);
  if (kind === 'twin') {
    wheel(g, metal, win, 80, -45);
    wheel(g, metal, win, 80, 45);
  }
  if (kind === 'spindle') {
    for (let k = 0; k < 5; k++) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 22, 20), k % 2 ? dark : metal);
      drum.rotation.x = Math.PI / 2;
      drum.position.z = -88 + k * 44;
      g.add(drum);
      const w = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 14), win);
      w.position.set(0, 26.5, drum.position.z);
      g.add(w);
    }
    const panel = new THREE.MeshStandardMaterial({
      color: 0x1c1a20,
      metalness: 0.5,
      roughness: 0.3,
    });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(120, 1.5, 60), panel);
      p.position.set(s * 90, 0, 0);
      g.add(p);
    }
  }
  const tip = glowSprite('#ff3a20', 10, 0.9);
  tip.position.set(0, 18, hubLength / 2 - 4);
  tip.userData.blink = true;
  g.add(tip);
  return g;
}

/* ── The motherships ───────────────────────────────────────── */

/** A slab from a top-view outline ([x, z] points, prow toward +z), `h` tall, bevelled. */
function slab(plan: [number, number][], h: number, mat: THREE.Material): THREE.Mesh {
  // The shape's y is the ship's -z so that, laid flat, the prow points +z.
  const shape = new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelSize: 2,
    bevelThickness: 2,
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

/**
 * A mothership along +z (prow) at its centre, HULL_HALF long each way. Ember: a long chrome-grey
 * dagger with stacked decks, a bridge tower and a row of warm red engines. Raider: a dark split
 * prow like two claws, rust-streaked plates and orange engines.
 */
/** The motherships' hull finishes (the design space's Motherships). */
export const FINISHES: Record<'steel' | 'blackened' | 'rusted', { ember: number; raider: number }> =
  {
    steel: { ember: 0x6e6a64, raider: 0x5a5860 },
    blackened: { ember: 0x34322f, raider: 0x2a282b },
    rusted: { ember: 0x6a4a36, raider: 0x5a3626 },
  };

export function mothership(
  side: Side,
  env: THREE.Texture | null,
  finish: keyof typeof FINISHES = 'steel',
): THREE.Group {
  const g = new THREE.Group();
  const ember = side === 'ember';
  const hull = new THREE.MeshStandardMaterial({
    name: HULL_MATERIAL,
    color: FINISHES[finish][side],
    metalness: ember ? 0.85 : 0.7,
    roughness: ember ? 0.42 : 0.6,
    envMap: env,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e1c1c, metalness: 0.6, roughness: 0.6 });
  const rust = new THREE.MeshStandardMaterial({ color: 0x5c3420, metalness: 0.3, roughness: 0.85 });
  const glow = ember ? '#ff5a2a' : '#ffa040';
  const H = HULL_HALF;
  const put = (m: THREE.Mesh, y: number) => {
    m.position.y = y;
    g.add(m);
    return m;
  };
  const box = (
    w: number,
    h: number,
    l: number,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m);
    b.position.set(x, y, z);
    g.add(b);
    return b;
  };
  if (ember) {
    // Three stacked decks, each a narrower dagger.
    put(
      slab(
        mirrored([
          [4, H + 10],
          [48, -40],
          [48, -H],
        ]),
        22,
        hull,
      ),
      0,
    );
    put(
      slab(
        mirrored([
          [3, H - 40],
          [34, -50],
          [34, -H + 6],
        ]),
        14,
        hull,
      ),
      18,
    );
    put(
      slab(
        mirrored([
          [2, H - 120],
          [20, -60],
          [20, -H + 14],
        ]),
        12,
        dark,
      ),
      32,
    );
    // The bridge tower toward the stern, with a slim crossbar.
    box(14, 30, 18, hull, 0, 52, -H * 0.62);
    box(42, 5, 9, dark, 0, 68, -H * 0.62);
    // Side keels under the hull and a dark hangar slot along each flank.
    for (const s of [-1, 1]) {
      box(8, 14, H * 1.2, hull, s * 30, -16, -H * 0.3);
      box(2, 5, H * 0.6, dark, s * 47, 0, -H * 0.2);
    }
  } else {
    // A heavy dark body, then the split prow: two claws reaching forward with a gap between.
    put(
      slab(
        mirrored([
          [30, 20],
          [54, -60],
          [46, -H],
        ]),
        30,
        hull,
      ),
      0,
    );
    for (const sx of [-1, 1]) {
      const claw = slab(
        [
          [sx * 8, 20],
          [sx * 40, 20],
          [sx * 22, H + 10],
          [sx * 12, H - 10],
        ],
        20,
        hull,
      );
      claw.position.y = sx < 0 ? 2 : -3;
      g.add(claw);
    }
    put(
      slab(
        mirrored([
          [18, 0],
          [30, -80],
          [26, -H + 10],
        ]),
        14,
        dark,
      ),
      22,
    );
    box(12, 26, 16, hull, 14, 42, -H * 0.55);
    // Rust-streaked plates, a little crooked.
    const p1 = box(2, 24, 70, rust, -50, 0, -H * 0.4);
    p1.rotation.y = 0.06;
    box(60, 2, 40, rust, 6, 16, -H * 0.15);
    for (const s of [-1, 1]) {
      const fin = box(4, 50, 46, dark, s * 40, 4, -H * 0.75);
      fin.rotation.z = s * 0.6;
    }
  }
  // Small blocks along the top decks (pipes, vents, turrets), seeded.
  const r = rng(ember ? 5 : 9);
  for (let k = 0; k < 46; k++) {
    const z = -H * 0.9 + r() * H * (ember ? 1.5 : 1.2);
    const half = ember ? Math.max(6, 40 * (1 - Math.max(0, z + 40) / (H + 50))) : 34;
    const w = 3 + r() * 8;
    box(
      w,
      2 + r() * 5,
      3 + r() * 12,
      r() < 0.5 ? dark : hull,
      (r() - 0.5) * half * 1.4,
      13 + r() * 4,
      z,
    );
  }
  // The underside: an upside-down dagger, so from the side the hull reads as a long wedge, not a
  // plank.
  if (ember) {
    put(
      slab(
        mirrored([
          [3, H - 20],
          [40, -50],
          [40, -H + 4],
        ]),
        14,
        hull,
      ),
      -16,
    );
  } else {
    put(
      slab(
        mirrored([
          [22, 10],
          [44, -70],
          [36, -H + 8],
        ]),
        18,
        dark,
      ),
      -22,
    );
  }
  // Trench lines: thin dark strips along both flanks, breaking up the plates.
  for (const s of [-1, 1]) {
    for (const [y, len] of [
      [6, 1.3],
      [-6, 1.0],
      [-20, 0.8],
    ] as const) {
      const z0 = ember ? -H * 0.35 : -H * 0.45;
      const half = ember ? 46 : 52;
      box(1.4, 1.2, H * len, dark, s * (half + 1.5), y, z0 + (ember ? 10 : 0));
    }
  }
  // Turrets: low domes with twin barrels along the top deck, turned this way and that.
  const domeGeo = new THREE.SphereGeometry(5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let k = 0; k < (ember ? 6 : 5); k++) {
    const t = new THREE.Group();
    t.add(new THREE.Mesh(domeGeo, hull));
    for (const bx of [-1.6, 1.6]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 12, 6), dark);
      barrel.rotation.x = Math.PI / 2 - 0.2;
      barrel.position.set(bx, 2.6, 6);
      t.add(barrel);
    }
    const z = (ember ? H * 0.45 : H * 0.15) - k * (ember ? 55 : 60);
    const side = k % 2 ? 1 : -1;
    const deckHalf = ember ? Math.max(8, 30 * (1 - Math.max(0, z + 50) / (H + 10))) : 22;
    t.position.set(side * deckHalf * 0.7, ember ? 26 + (z < -50 ? 12 : 0) : 30, z);
    t.rotation.y = side * 0.5 + k * 0.4;
    g.add(t);
  }
  // Masts on the bridge, each with a slow red blink at its tip.
  const bridgeZ = ember ? -H * 0.62 : -H * 0.55;
  const bridgeTop = ember ? 72 : 56;
  for (const [x, h] of [
    [-6, 26],
    [5, 18],
  ] as const) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, h, 6), dark);
    mast.position.set(x + (ember ? 0 : 14), bridgeTop + h / 2, bridgeZ);
    g.add(mast);
    const tip = glowSprite('#ff3a20', 8, 0.9);
    tip.position.set(x + (ember ? 0 : 14), bridgeTop + h, bridgeZ);
    tip.userData.blink = true;
    g.add(tip);
  }
  // The engine bank on the stern: a dark block holding rows of bells with a hot glow inside.
  const rows = ember ? 2 : 1;
  const perRow = ember ? 5 : 3;
  box(ember ? 88 : 86, ember ? 34 : 26, 10, dark, 0, -2, -H - 2);
  for (let row = 0; row < rows; row++) {
    for (let k = 0; k < perRow; k++) {
      const x = (k - (perRow - 1) / 2) * (ember ? 16 : 26);
      const y = rows > 1 ? (row ? -9 : 7) : -2;
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.5, 14, 16, 1, true), dark);
      bell.rotation.x = Math.PI / 2;
      bell.position.set(x, y, -H - 12);
      g.add(bell);
      const s = glowSprite(glow, ember ? 30 : 54, 0.85);
      s.position.set(x, y, -H - 18);
      g.add(s);
    }
  }
  // A handful of small lights along the flanks (few: atmosphere over lights).
  const lamp = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffc890').multiplyScalar(1.3),
    toneMapped: false,
  });
  for (let k = 0; k < 16; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), lamp);
    const z = (r() - 0.6) * H * 1.4;
    const half = ember ? 48 * Math.min(1, (H + 10 - z) / (H + 50)) : 50;
    m.position.set((r() < 0.5 ? -1 : 1) * (half + 1), (r() - 0.5) * 16, z);
    g.add(m);
  }
  return g;
}

/* ── Jupiter and the portal ────────────────────────────────── */

/** Where Jupiter hangs in the distance (asked 2026-12-19: "Jupiter as the first planet"). */
export const JUPITER_DIR = new THREE.Vector3(0.38, 0.16, 1).normalize();
export const JUPITER_DISTANCE = 4300;
export const JUPITER_RADIUS = 760;

const JUPITER_BANDS = ['#d8c4a4', '#b08458', '#e2d2b4', '#9a6a44', '#cdb08a', '#7e5236', '#dccab0'];
const SATURN_BANDS = ['#e0d2b4', '#cdb890', '#e8dcc4', '#bfa47c', '#d8c8a8'];

/**
 * A gas giant's bands: stripes from its palette with soft turbulence, and Jupiter's Great Red Spot.
 */
function bandsTexture(bands: string[], spot: boolean): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  let g: CanvasRenderingContext2D | null = null;
  try {
    g = c.getContext('2d');
  } catch {
    g = null;
  }
  if (!g) return null;
  const r = rng(29);
  let y = 0;
  while (y < 256) {
    const h = 6 + r() * 22;
    g.fillStyle = bands[Math.floor(r() * bands.length)];
    g.fillRect(0, y, 512, h + 1);
    y += h;
  }
  // Soft streaks along the bands.
  g.globalAlpha = 0.18;
  for (let k = 0; k < 220; k++) {
    g.fillStyle = r() < 0.5 ? '#f0e2c8' : '#6a4028';
    g.fillRect(r() * 512, r() * 256, 20 + r() * 120, 1 + r() * 3);
  }
  if (spot) {
    g.globalAlpha = 0.85;
    g.fillStyle = '#a8502c';
    g.beginPath();
    g.ellipse(330, 168, 26, 12, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * The planet in the distance: Jupiter (asked 2026-12-19: "Jupiter as the first planet"), Saturn
 * with its rings, or none. Lit only by the far sun, so its night side stays dark, with a thin warm
 * haze round its edge.
 */
export function planet(kind: 'jupiter' | 'saturn' | 'none' = 'jupiter'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'none') return g;
  const saturn = kind === 'saturn';
  const R = saturn ? JUPITER_RADIUS * 0.8 : JUPITER_RADIUS;
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(R, 64, 32),
    new THREE.MeshStandardMaterial({
      color: 0xb8aa9a,
      map: bandsTexture(saturn ? SATURN_BANDS : JUPITER_BANDS, !saturn),
      roughness: 1,
      metalness: 0,
      envMapIntensity: 0,
      fog: false,
    }),
  );
  body.rotation.z = 0.05;
  g.add(body);
  if (saturn) {
    // The rings: a few thin bands of pale dust, tilted.
    const rings = new THREE.Group();
    const r = rng(41);
    for (let k = 0; k < 7; k++) {
      const inner = R * (1.3 + k * 0.13);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(inner, inner + R * (0.06 + r() * 0.06), 96),
        new THREE.MeshStandardMaterial({
          color: k % 2 ? 0xcab896 : 0xa89070,
          transparent: true,
          opacity: 0.35 + r() * 0.4,
          side: THREE.DoubleSide,
          roughness: 1,
          envMapIntensity: 0,
          fog: false,
          depthWrite: false,
        }),
      );
      rings.add(ring);
    }
    rings.rotation.x = -Math.PI / 2 + 0.42;
    rings.rotation.y = 0.25;
    g.add(rings);
  }
  const haze = glowSprite('#c89060', R * 2.6, 0.12);
  (haze.material as THREE.SpriteMaterial).fog = false;
  g.add(haze);
  g.position.copy(JUPITER_DIR).multiplyScalar(JUPITER_DISTANCE);
  return g;
}

/**
 * The portal (asked 2026-12-19: "a few portals with a few like mechanic stuff around them, with a
 * few cool like … satellite-ish vibes around it"): a big ring of dark metal held by four clamps
 * with pistons, a slow warm swirl inside, and small satellites circling it.
 */
export function portal(kind: 'ring' | 'hex' | 'twin' = 'ring'): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: 0x6a645c,
    metalness: 0.85,
    roughness: 0.4,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24201e, metalness: 0.6, roughness: 0.6 });
  const R = 70;
  // The Hexagon is the same ring with six straight sides.
  const sides = kind === 'hex' ? 6 : 72;
  const frame = new THREE.Mesh(new THREE.TorusGeometry(R, 6, 12, sides), metal);
  if (kind === 'hex') frame.rotation.z = Math.PI / 6;
  g.add(frame);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(R - 8, 1.6, 6, sides), dark));
  if (kind === 'twin') {
    // A second, thinner ring crossed through the first, turning on its own.
    const second = new THREE.Mesh(new THREE.TorusGeometry(R + 14, 3, 8, 72), metal);
    second.userData.spin = true;
    g.add(second);
  }
  // Four clamps round the ring, each with a piston reaching out and a small lamp.
  const lamp = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffb070').multiplyScalar(1.4),
    toneMapped: false,
  });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const clamp = new THREE.Group();
    clamp.add(new THREE.Mesh(new THREE.BoxGeometry(16, 22, 18), dark));
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 26, 10), metal);
    piston.position.y = 22;
    clamp.add(piston);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), metal);
    cap.position.y = 36;
    clamp.add(cap);
    const l = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), lamp);
    l.position.set(0, 4, 9.5);
    clamp.add(l);
    clamp.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
    clamp.rotation.z = a - Math.PI / 2;
    g.add(clamp);
  }
  // The swirl inside: a faint warm disc that turns slowly.
  const swirl = new THREE.Mesh(
    new THREE.CircleGeometry(R - 9, 48),
    new THREE.MeshBasicMaterial({
      map: glowTexture(),
      color: new THREE.Color('#ff8a4a').multiplyScalar(0.9),
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  swirl.userData.swirl = true;
  g.add(swirl);
  // Small satellites circling the ring.
  for (let k = 0; k < 3; k++) {
    const s = satellite();
    s.scale.setScalar(0.6);
    s.userData.orbit = { a: (k / 3) * Math.PI * 2, r: R + 34 + k * 10, speed: 0.12 + k * 0.05 };
    g.add(s);
  }
  return g;
}

/** Turns the portal's swirl and moves its satellites round it. */
export function turnPortal(g: THREE.Group, t: number) {
  for (const c of g.children) {
    if (c.userData.swirl) c.rotation.z = t * 0.3;
    if (c.userData.spin) c.rotation.y = t * 0.25;
    const o = c.userData.orbit as { a: number; r: number; speed: number } | undefined;
    if (o) {
      const a = o.a + t * o.speed;
      c.position.set(Math.cos(a) * o.r, Math.sin(a) * o.r, Math.sin(a * 2) * 10);
      c.rotation.y = a;
    }
  }
}

/* ── Hoops and mines ───────────────────────────────────────── */

/** Light segments round a boost ring, and the funnel rings that lead through it. */
export const HOOP_SEGMENTS = 12;
export const HOOP_FUNNEL = 3;

/**
 * A boost ring of the chain above the field (asked 2026-12-21: "boost rings better design for
 * impulse feeling"): a dark metal ring ringed with amber light segments that chase round it, two
 * thin inner rings turning against each other, and a funnel of smaller rings behind its face that
 * narrows the way you fly, pulsing forward like a drive. A glow ring (userData.glow) flares when you
 * fly through. Animate it with spinHoop.
 */
export function hoop(r = HOOP_RADIUS): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: 0x3a3430,
    metalness: 0.9,
    roughness: 0.3,
  });
  g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 1.1, 10, 64), metal));
  const amber = (k = 1.6) =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBER.body).multiplyScalar(k),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
  const arc = (Math.PI * 2) / HOOP_SEGMENTS;
  for (let k = 0; k < HOOP_SEGMENTS; k++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(r, 0.42, 6, 10, arc * 0.62), amber());
    seg.rotation.z = k * arc;
    seg.position.z = 1.0;
    seg.userData.segment = k;
    g.add(seg);
  }
  for (const [rr, dir] of [
    [0.8, 1],
    [0.66, -1],
  ] as const) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r * rr, 0.12, 4, 64, Math.PI * 1.6),
      amber(1.2),
    );
    ring.userData.spin = dir;
    g.add(ring);
  }
  for (let k = 0; k < HOOP_FUNNEL; k++) {
    const u = (k + 1) / (HOOP_FUNNEL + 1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * (1 - u * 0.45), 0.16, 4, 64), amber(1));
    ring.position.z = u * r * 1.4;
    ring.userData.funnel = k;
    g.add(ring);
  }
  const glow = new THREE.Mesh(
    new THREE.TorusGeometry(r, 2.6, 8, 64),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff9a50').multiplyScalar(1.1),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  glow.userData.glow = true;
  g.add(glow);
  return g;
}

/**
 * A boost ring's motion at time t; `lit` is seconds since you last flew through it. The light
 * chases round, the inner rings turn, the funnel pulses forward, and all of it flares on a pass.
 */
export function spinHoop(g: THREE.Object3D, t: number, lit: number) {
  const flare = Math.exp(-lit * 1.5);
  for (const c of g.children) {
    const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
    if (c.userData.glow) m.opacity = flare * 0.9;
    else if (c.userData.segment !== undefined) {
      const phase = (((t * 1.6 - c.userData.segment / HOOP_SEGMENTS) % 1) + 1) % 1;
      m.opacity = Math.min(1, 0.25 + 0.75 * Math.exp(-phase * 5) + flare);
    } else if (c.userData.spin !== undefined) {
      c.rotation.z = t * 0.6 * c.userData.spin * (1 + flare * 4);
    } else if (c.userData.funnel !== undefined) {
      const phase = (((t * 1.2 - c.userData.funnel / HOOP_FUNNEL) % 1) + 1) % 1;
      m.opacity = Math.min(1, 0.15 + 0.6 * (1 - phase) ** 2 + flare);
    }
  }
}

/** A mine: a dark ball with short spikes all round and one red blink (userData.blink). */
export function mine(): THREE.Group {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3430, metalness: 0.7, roughness: 0.5 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(MINE_RADIUS, 14, 10), dark));
  const spike = new THREE.ConeGeometry(0.35, 1.4, 6);
  for (const d of [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ] as const) {
    const m = new THREE.Mesh(spike, dark);
    const dir = new THREE.Vector3(...d);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    m.position.copy(dir.multiplyScalar(MINE_RADIUS + 0.5));
    g.add(m);
  }
  const blink = glowSprite('#ff3020', 5, 0.95);
  blink.userData.blink = true;
  g.add(blink);
  return g;
}
