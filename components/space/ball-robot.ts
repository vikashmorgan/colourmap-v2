/**
 * A ball robot as meshes (lib/art/ball-robots.ts holds the kinds and how they move).
 *
 * Kept light on purpose: one painted skin on one sphere carries the plates, seams, rivets and wear,
 * and every limb is a single ribbed tube whose points are moved each frame, so legs and arms bend
 * like hoses with no joints to model.
 */

import * as THREE from 'three';

import {
  type BallRobotSpec,
  ballPose,
  legAngles,
  limbPoint,
  type P3,
  WORN_COPPER,
} from '@/lib/art/ball-robots';

import { fbm } from '../drive/robots';
import { AMBER } from './amber';

export interface BallRobotView {
  group: THREE.Group;
  /** The ball and all that rides on it. */
  body: THREE.Group;
  /** Poses it: walk 0 stands, 1 walks. */
  update(t: number, walk: number): void;
  dispose(): void;
}

/* ── The painted skin ──────────────────────────────────────────────── */

const canDraw = () =>
  typeof document !== 'undefined' &&
  !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

const W = 1024;
const H = 512;

/** Bands of plates from the bottom to the top (degrees of latitude) and how many go round. */
const BANDS = [
  { to: -66, n: 1 },
  { to: -36, n: 8 },
  { to: -9, n: 12 },
  { to: 9, n: 6 },
  { to: 38, n: 10 },
  { to: 66, n: 8 },
  { to: 90, n: 1 },
];

const smooth = (a: number, b: number, v: number) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

interface Skin {
  map: THREE.Texture;
  /** Green: roughness, blue: metalness. */
  surface: THREE.Texture;
  bump: THREE.Texture;
}

let noise: { cloud: Float32Array; fine: Float32Array; streak: Float32Array } | null = null;

/**
 * The ball's skin: plates in the robot's tones with dark seams, rivets along them, bright bare
 * metal rubbed out at the plate edges, soot run down from the seams, and rust in the low places.
 */
function paintSkin(s: BallRobotSpec): Skin | null {
  if (!canDraw()) return null;
  noise ??= { cloud: fbm(512, 4, 6, 7), fine: fbm(512, 64, 2, 11), streak: fbm(512, 32, 3, 13, 8) };
  const N = noise;
  const layer = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    return g ? { c, g, img: g.createImageData(W, H) } : null;
  };
  const [a, b, c] = [layer(), layer(), layer()];
  if (!a || !b || !c) return null;

  let seed = s.seed;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const rgb = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  };
  const tones = s.tones.map((k) => rgb(WORN_COPPER[k]));
  const rust = rgb(WORN_COPPER.rust);
  const umber = rgb(WORN_COPPER.umber);
  const cream = rgb(WORN_COPPER.cream);
  // Each plate's tone, a small change of brightness, and how matt it is.
  const plates = BANDS.map((band, i) =>
    Array.from({ length: band.n }, () => {
      const q = rnd();
      const tone = i === 3 ? 2 : q < 0.62 ? 0 : q < 0.84 ? 1 : 2;
      return { tone: tones[tone], shade: 0.88 + rnd() * 0.2, matt: rnd() };
    }),
  );
  const shift = BANDS.map(() => rnd());

  for (let y = 0; y < H; y++) {
    const lat = 90 - ((y + 0.5) / H) * 180;
    const bi = BANDS.findIndex((q) => lat <= q.to);
    const band = BANDS[bi];
    const from = bi ? BANDS[bi - 1].to : -90;
    const round = Math.cos((lat * Math.PI) / 180);
    const dLat = Math.min(bi ? lat - from : 99, bi < BANDS.length - 1 ? band.to - lat : 99);
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const ni = (y % 512) * 512 + (x % 512);
      const cell = (((x + 0.5) / W + shift[bi]) * band.n) % band.n;
      const plate = plates[bi][Math.floor(cell) % band.n];
      const across = 360 / band.n;
      const inCell = cell % 1;
      const dLon = band.n > 1 ? Math.min(inCell, 1 - inCell) * across * round : 99;
      // Degrees to the nearest seam.
      const d = Math.min(dLat, dLon);
      const cloud = N.cloud[ni];
      const fine = N.fine[ni];
      const seam = 1 - smooth(0.35, 0.75, d);
      // Rubbed edges, ragged where the noise eats into them.
      const edge = (1 - smooth(0.8, 1.6 + cloud * 2.4, d)) * (1 - seam) * smooth(0.35, 0.6, fine);
      // Rivets, evenly along the top and bottom of each plate.
      let rivet = 0;
      if (band.n > 1) {
        const step = across / Math.max(2, Math.round((across * round) / 7));
        const u = ((inCell * across + step / 2) % step) - step / 2;
        const off = Math.hypot(u * round, dLat - 2.4);
        rivet = dLon > 1.4 ? 1 - smooth(0.42, 0.62, off) : 0;
      }
      const below = band.to - lat;
      const soot = smooth(0.42, 0.66, N.streak[ni]) * (1 - smooth(1, 17, below)) * 0.7;
      const rusty = smooth(0.56, 0.74, cloud) * (0.45 + 0.4 * smooth(20, -50, lat));

      const base = (0.86 + cloud * 0.28) * plate.shade;
      for (let k = 0; k < 3; k++) {
        let v = plate.tone[k] * base;
        v += (rust[k] - v) * rusty;
        v += (umber[k] - v) * soot;
        v += (cream[k] * 1.08 - v) * Math.max(edge * 0.75, rivet * 0.45);
        v += (umber[k] * 0.5 - v) * seam;
        a.img.data[i * 4 + k] = v;
      }
      a.img.data[i * 4 + 3] = 255;
      const dull = 0.24 + plate.matt * 0.16 + (fine - 0.5) * 0.16 + rusty * 0.4 + soot * 0.35;
      const rough = Math.max(0.16, Math.min(0.95, dull - edge * 0.1 + seam * 0.5));
      b.img.data.set([0, rough * 255, (1 - rusty * 0.5 - seam * 0.6) * 255, 255], i * 4);
      const high = 150 + rivet * 80 - seam * 130 + (fine - 0.5) * 14 - rusty * 14;
      c.img.data.set([high, high, high, 255], i * 4);
    }
  }
  const finish = (l: NonNullable<ReturnType<typeof layer>>, srgb: boolean) => {
    l.g.putImageData(l.img, 0, 0);
    const t = new THREE.CanvasTexture(l.c);
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: finish(a, true), surface: finish(b, false), bump: finish(c, false) };
}

/* ── Parts ─────────────────────────────────────────────────────────── */

const v3 = (p: P3) => new THREE.Vector3(...p);
/** The point on a ball of radius r at longitude lon (0 the front) and latitude lat. */
const onBall = (lon: number, lat: number, r: number): P3 => [
  Math.sin(lon) * Math.cos(lat) * r,
  Math.sin(lat) * r,
  Math.cos(lon) * Math.cos(lat) * r,
];

const SIDES = 14;
const PER_RIB = 6;

/** A ribbed hose: a tube whose thickness swells at each rib, bent along any curve by bend(). */
class Hose {
  readonly mesh: THREE.Mesh;
  private readonly rings: number;
  private readonly radius: Float32Array;

  constructor(r0: number, r1: number, ribs: number, mat: THREE.Material) {
    this.rings = ribs * PER_RIB + 1;
    this.radius = new Float32Array(this.rings);
    const colour = new Float32Array(this.rings * SIDES * 3);
    const dark = new THREE.Color(WORN_COPPER.umber).multiplyScalar(0.5);
    const crest = new THREE.Color(WORN_COPPER.copper);
    const bright = new THREE.Color(WORN_COPPER.gold);
    const col = new THREE.Color();
    for (let i = 0; i < this.rings; i++) {
      const k = i / (this.rings - 1);
      const swell = Math.sqrt(Math.abs(Math.sin((i / PER_RIB) * Math.PI)));
      this.radius[i] = (r0 + (r1 - r0) * k) * (0.78 + 0.22 * swell);
      // Every fifth rib is a gold band; the grooves hold the dirt.
      const rib = Math.floor(i / PER_RIB);
      col.copy(dark).lerp(rib % 5 === 2 ? bright : crest, swell ** 2);
      for (let j = 0; j < SIDES; j++) col.toArray(colour, (i * SIDES + j) * 3);
    }
    const index: number[] = [];
    for (let i = 0; i < this.rings - 1; i++)
      for (let j = 0; j < SIDES; j++) {
        const a = i * SIDES + j;
        const b = i * SIDES + ((j + 1) % SIDES);
        index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    const geo = new THREE.BufferGeometry();
    const n = this.rings * SIDES * 3;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    geo.setIndex(index);
    this.mesh = new THREE.Mesh(geo, mat);
    // Its points move every frame, so its first bounds would hide it wrongly.
    this.mesh.frustumCulled = false;
  }

  bend(a: P3, b: P3, c: P3, d: P3) {
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const nor = this.mesh.geometry.attributes.normal as THREE.BufferAttribute;
    const at = Array.from({ length: this.rings }, (_, i) =>
      v3(limbPoint(a, b, c, d, i / (this.rings - 1))),
    );
    const side = new THREE.Vector3();
    const up = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let i = 0; i < this.rings; i++) {
      dir.subVectors(at[Math.min(i + 1, this.rings - 1)], at[Math.max(i - 1, 0)]).normalize();
      // Carry the frame along the curve so the tube never twists.
      if (i === 0) side.set(0, 0, 1);
      side.addScaledVector(dir, -side.dot(dir)).normalize();
      up.crossVectors(dir, side);
      const slope =
        (this.radius[Math.min(i + 1, this.rings - 1)] - this.radius[Math.max(i - 1, 0)]) /
        Math.max(1e-6, at[Math.min(i + 1, this.rings - 1)].distanceTo(at[Math.max(i - 1, 0)]));
      for (let j = 0; j < SIDES; j++) {
        const q = (j / SIDES) * Math.PI * 2;
        n.copy(side).multiplyScalar(Math.cos(q)).addScaledVector(up, Math.sin(q));
        const k = i * SIDES + j;
        const r = this.radius[i];
        pos.setXYZ(k, at[i].x + n.x * r, at[i].y + n.y * r, at[i].z + n.z * r);
        n.addScaledVector(dir, -slope).normalize();
        nor.setXYZ(k, n.x, n.y, n.z);
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  }
}

interface Mats {
  skin: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  hose: THREE.MeshStandardMaterial;
  /** Amber light coloured point by point: deep in the middle, yellow at the rim. */
  glow: THREE.MeshBasicMaterial;
  halo: THREE.MeshBasicMaterial;
  lit: THREE.MeshBasicMaterial;
}

function turned(profile: [number, number][], mat: THREE.Material, seg = 28) {
  return new THREE.Mesh(
    new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      seg,
    ),
    mat,
  );
}

const ring = (r: number, thick: number, mat: THREE.Material) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, thick, 10, 32), mat);
  m.rotation.x = Math.PI / 2;
  return m;
};

/** A turned metal collar where a limb meets the ball, its open end along +y. */
function collar(r: number, m: Mats) {
  const g = new THREE.Group();
  g.add(
    turned(
      [
        [r * 1.75, -r * 0.7],
        [r * 1.75, r * 0.05],
        [r * 1.6, r * 0.2],
        [r * 1.3, r * 0.3],
        [r * 1.22, r * 0.75],
        [r * 0.9, r * 0.8],
      ],
      m.gold,
    ),
  );
  const band = ring(r * 1.72, r * 0.13, m.copper);
  band.position.y = -r * 0.05;
  g.add(band);
  return g;
}

/** His amber, deep in the middle and yellower toward the edge (k 0 to 1). */
const DEEP = new THREE.Color(AMBER.deep);
const BODY = new THREE.Color(AMBER.body);
const EDGE = new THREE.Color(AMBER.edge);
function amberTint(k: number, out: THREE.Color) {
  if (k < 0.55) out.copy(DEEP).lerp(BODY, k / 0.55);
  else out.copy(BODY).lerp(EDGE, (k - 0.55) / 0.45);
  out.multiplyScalar(1.35);
}

/**
 * An eye laid into the ball: a pill of the given half-width and half-height (radians on the ball)
 * with a dark socket, matte amber glass and a thick turned rim that follows the ball's curve.
 */
function eye(R: number, lon: number, lat: number, w: number, h: number, rim: number, m: Mats) {
  const g = new THREE.Group();
  const straight = w - h;
  const edge = (q: number, grow: number): [number, number] => {
    const c = Math.cos(q);
    return [Math.sign(c) * straight * Math.min(1, Math.abs(c) * 4) + c * grow, Math.sin(q) * grow];
  };
  const patch = (
    grow: number,
    r: number,
    bulge: number,
    mat: THREE.Material,
    tint: (k: number, out: THREE.Color) => void = (_, out) => out.set('#ffffff'),
  ) => {
    const rings = 8;
    const seg = 48;
    const pos: number[] = [];
    const colour: number[] = [];
    const col = new THREE.Color();
    const index: number[] = [];
    for (let i = 0; i <= rings; i++)
      for (let j = 0; j < seg; j++) {
        const [x, y] = edge((j / seg) * Math.PI * 2, grow);
        const k = i / rings;
        const lift = r + bulge * (1 - k * k);
        pos.push(...onBall(lon + x * k, lat + y * k, lift));
        tint(k, col);
        colour.push(col.r, col.g, col.b);
      }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * seg + j;
        const b = i * seg + ((j + 1) % seg);
        index.push(a, a + seg, b, b, a + seg, b + seg);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat));
  };
  const frame = (grow: number, r: number, thick: number, mat: THREE.Material) => {
    const pts = Array.from({ length: 64 }, (_, j) => {
      const [x, y] = edge((j / 64) * Math.PI * 2, grow);
      return v3(onBall(lon + x, lat + y, r));
    });
    const curve = new THREE.CatmullRomCurve3(pts, true);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, thick, 10, true), mat));
  };
  patch(h * 1.12, R * 1.006, 0, m.dark);
  patch(h * 0.84, R * 1.012, h * R * 0.28, m.glow, amberTint);
  // A soft spill of the same light on the plates round the eye.
  patch(h * 1.12 + 0.2, R * 1.03, 0, m.halo, (k, out) => {
    out.set(AMBER.body).multiplyScalar(0.3 * (1 - k) ** 2);
  });
  frame(h * 1.12, R * 1.01, rim, m.gold);
  frame(h * 0.9, R * 1.012, rim * 0.45, m.dark);
  return g;
}

/** A hand on the end of an arm, reaching along +y. */
function hand(s: BallRobotSpec, m: Mats) {
  const g = new THREE.Group();
  const r = s.armR * s.ball;
  const cuff = turned(
    [
      [r * 0.95, -r * 0.7],
      [r * 1.35, -r * 0.55],
      [r * 1.45, r * 0.3],
      [r * 1.15, r * 0.6],
      [0, r * 0.65],
    ],
    m.gold,
  );
  g.add(cuff, ring(r * 1.42, r * 0.14, m.copper));
  if (s.hand === 'claw') {
    // Three curved fingers closing over the palm.
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Group();
      f.rotation.y = (i / 3) * Math.PI * 2;
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(0, r * 0.4, r * 0.9),
        new THREE.Vector3(0, r * 1.5, r * 2.5),
        new THREE.Vector3(0, r * 3, r * 2.3),
        new THREE.Vector3(0, r * 3.9, r * 0.75),
      );
      const tube = new THREE.TubeGeometry(curve, 18, r * 0.42, 10, false);
      // Taper it to a point.
      const p = tube.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = Math.floor(k / 11) / 18;
        const c = curve.getPointAt(u);
        const thin = 1 - 0.75 * u;
        p.setXYZ(
          k,
          c.x + (p.getX(k) - c.x) * thin,
          c.y + (p.getY(k) - c.y) * thin,
          c.z + (p.getZ(k) - c.z) * thin,
        );
      }
      f.add(new THREE.Mesh(tube, m.copper));
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 14, 10), m.gold);
      knuckle.position.set(0, r * 0.45, r * 0.95);
      f.add(knuckle);
      g.add(f);
    }
  } else if (s.hand === 'fist') {
    const fist = new THREE.Mesh(new THREE.SphereGeometry(r * 2, 36, 24), m.skin);
    fist.position.y = r * 2.1;
    const belt = ring(r * 2, r * 0.2, m.gold);
    belt.position.y = r * 2.1;
    g.add(fist, belt);
  } else if (s.hand === 'cannon') {
    const barrel = turned(
      [
        [r * 1.2, r * 0.4],
        [r * 1.7, r * 0.9],
        [r * 1.7, r * 2.2],
        [r * 1.35, r * 2.5],
        [r * 1.35, r * 3.6],
        [r * 1.75, r * 3.9],
        [r * 1.75, r * 4.4],
        [r * 1.25, r * 4.4],
        [r * 1.15, r * 3.5],
      ],
      m.gold,
    );
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(r * 1.2, 28), m.lit);
    mouth.rotation.x = -Math.PI / 2;
    mouth.position.y = r * 3.9;
    const band = ring(r * 1.72, r * 0.16, m.copper);
    band.position.y = r * 1.5;
    g.add(barrel, mouth, band);
  } else {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(r * 1.5, 24, 16), m.lit);
    lamp.position.y = r * 1.7;
    const cage = ring(r * 1.55, r * 0.16, m.copper);
    cage.position.y = r * 1.7;
    g.add(lamp, cage);
  }
  return g;
}

/** A foot: a low dome on a dark sole, with an ankle ring. */
function foot(r: number, m: Mats) {
  const g = new THREE.Group();
  g.add(
    turned(
      [
        [0, 0],
        [r * 2.1, 0],
        [r * 2.15, r * 0.3],
      ],
      m.dark,
    ),
    turned(
      [
        [r * 2.15, r * 0.28],
        [r * 2.1, r * 0.55],
        [r * 1.75, r * 1.05],
        [r * 1.25, r * 1.4],
        [r * 1.2, r * 1.7],
        [r * 0.9, r * 1.75],
      ],
      m.gold,
    ),
  );
  const ankle = ring(r * 1.22, r * 0.18, m.copper);
  ankle.position.y = r * 1.45;
  g.add(ankle);
  return g;
}

/* ── The robot ─────────────────────────────────────────────────────── */

const UP = new THREE.Vector3(0, 1, 0);

export function buildBallRobot(s: BallRobotSpec, env: THREE.Texture | null = null): BallRobotView {
  const R = s.ball;
  const skin = paintSkin(s);
  const metal = (color: string, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMap: env });
  const m: Mats = {
    skin: new THREE.MeshStandardMaterial({
      color: skin ? '#ffffff' : WORN_COPPER[s.tones[0]],
      map: skin?.map ?? null,
      roughnessMap: skin?.surface ?? null,
      metalnessMap: skin?.surface ?? null,
      bumpMap: skin?.bump ?? null,
      bumpScale: 3,
      roughness: skin ? 1 : 0.35,
      metalness: 1,
      envMap: env,
    }),
    gold: metal(WORN_COPPER.gold, 0.3),
    copper: metal(WORN_COPPER.copper, 0.36),
    dark: metal('#1c100a', 0.6),
    hose: new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.95,
      roughness: 0.38,
      envMap: env,
    }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    halo: new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    lit: new THREE.MeshBasicMaterial({ color: AMBER.edge }),
  };

  const group = new THREE.Group();
  group.name = `ball-robot-${s.id}`;
  const body = new THREE.Group();
  group.add(body);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), m.skin);
  body.add(ball);
  // Two hoops stand proud of the ball either side of its belt.
  for (const lat of [-9, 9]) {
    const q = (lat * Math.PI) / 180;
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(R * Math.cos(q) * 1.003, R * 0.022, 8, 80),
      m.gold,
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = R * Math.sin(q);
    body.add(hoop);
  }
  // A cap on the crown.
  const cap = turned(
    [
      [R * 0.3, 0],
      [R * 0.29, R * 0.05],
      [R * 0.2, R * 0.09],
      [0, R * 0.1],
    ],
    m.copper,
  );
  cap.position.y = R * 0.955;
  body.add(cap);

  if (s.eye === 'visor') body.add(eye(R, 0, 0.42, 0.56, 0.17, R * 0.045, m));
  else if (s.eye === 'round') body.add(eye(R, 0, 0.36, 0.34, 0.34, R * 0.06, m));
  else
    for (const side of [1, -1])
      body.add(
        s.eye === 'twin'
          ? eye(R, side * 0.33, 0.4, 0.23, 0.23, R * 0.05, m)
          : eye(R, side * 0.3, 0.42, 0.2, 0.075, R * 0.035, m),
      );

  const mount = (root: P3, r: number) => {
    const c = collar(r, m);
    c.position.copy(v3(root)).multiplyScalar(0.99);
    c.quaternion.setFromUnitVectors(UP, v3(root).normalize());
    body.add(c);
  };

  const lr = s.legR * R;
  const legs = legAngles(s.legs).map((a) => {
    const root = onBall(a, -0.62, R);
    mount(root, lr);
    const hose = new Hose(lr, lr * 0.82, Math.round(9 + s.stand * 3), m.hose);
    const f = foot(lr * 0.82, m);
    group.add(hose.mesh, f);
    return { root: v3(root), hose, foot: f, out: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)) };
  });

  const ar = s.armR * R;
  const arms = [1, -1].map((side) => {
    const root = onBall((side * Math.PI) / 2, 0.36, R);
    mount(root, ar);
    const hose = new Hose(ar, ar * 0.85, Math.round(8 + s.reach * 5), m.hose);
    const h = hand(s, m);
    body.add(hose.mesh, h);
    return { root, side, hose, hand: h };
  });

  const from = new THREE.Vector3();
  const lean = new THREE.Vector3();
  const update = (t: number, walk: number) => {
    const p = ballPose(s, t, walk);
    body.position.y = p.y;
    body.rotation.set(p.pitch, 0, p.roll);
    body.updateMatrix();
    legs.forEach((l, i) => {
      const [x, y, z] = p.feet[i];
      l.foot.position.set(x, y, z);
      from.copy(l.root).applyMatrix4(body.matrix);
      lean.copy(l.root).normalize().applyQuaternion(body.quaternion);
      const top = y + lr * 1.3;
      const bow = s.bow * R;
      // Out of the ball, bowed at the knee, and straight down into the foot.
      l.hose.bend(
        from.toArray(),
        [from.x + l.out.x * bow, from.y + lean.y * bow * 0.1, from.z + l.out.z * bow],
        [x + l.out.x * bow * 0.6, top + (from.y - top) * 0.55, z + l.out.z * bow * 0.6],
        [x, top, z],
      );
    });
    arms.forEach((a, i) => {
      const end = p.hands[i];
      const [x, y, z] = end;
      const elbow: P3 = [a.root[0] + a.side * R * 0.85, a.root[1] - R * 0.1, a.root[2]];
      const below: P3 = [x + a.side * R * 0.3, y - R * 0.6, z];
      a.hose.bend(a.root, elbow, below, end);
      a.hand.position.set(x, y, z);
      a.hand.quaternion.setFromUnitVectors(UP, lean.subVectors(v3(end), v3(below)).normalize());
    });
  };
  update(0, 0);

  return {
    group,
    body,
    update,
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      for (const mat of Object.values(m)) mat.dispose();
      if (skin) for (const t of Object.values(skin)) t.dispose();
    },
  };
}
