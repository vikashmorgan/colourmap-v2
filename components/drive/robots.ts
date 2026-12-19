/**
 * The Garage robots as meshes (lib/art/robots.ts holds the choices).
 *
 * Every robot is a rig of nested groups (hips → spine → neck → head, shoulder → elbow → hand,
 * hip → knee → foot), so the same robot can stand in the Garage now and walk later: update()
 * poses the joints from walkPose. The look is weathered machinery: riveted plates, rusted or
 * chrome metal, copper hoses at the neck, goggle eyes, and a frayed cloth scarf, poncho or hood.
 */

import * as THREE from 'three';

import {
  type RobotEyes,
  type RobotFinish,
  type RobotSpec,
  robotProportions,
  walkPose,
} from '@/lib/art/robots';

export interface RobotJoints {
  hips: THREE.Group;
  spine: THREE.Group;
  neck: THREE.Group;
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

export interface RobotView {
  group: THREE.Group;
  joints: RobotJoints;
  /** The wheel of a one-wheeled robot, null otherwise. */
  wheel: THREE.Group | null;
  /** The finish of its plates (head, chest, limbs), shared by every plate mesh. */
  plate: THREE.MeshPhysicalMaterial;
  /** Poses the rig: walk 0 stands (a slow breath and head turn), 1 walks (or rolls, or glides). */
  update(t: number, walk: number): void;
  dispose(): void;
}

/* ── Textures (made once, canvas only in a real browser) ───────────── */

const canDraw = () =>
  typeof document !== 'undefined' &&
  !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Tileable value noise: a lattice of `period` cells that wraps, smoothly interpolated. */
function noiseField(period: number, rnd: () => number) {
  const lat = new Float32Array(period * period);
  for (let i = 0; i < lat.length; i++) lat[i] = rnd();
  return (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const at = (a: number, b: number) =>
      lat[(((b % period) + period) % period) * period + (((a % period) + period) % period)];
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
    const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
    return top + (bot - top) * sy;
  };
}

/** Fractal noise over a size×size tile, 0..1, wrapping at the edges. */
export function fbm(size: number, base: number, octaves: number, seed: number, stretchY = 1) {
  const rnd = seeded(seed);
  const layers = Array.from({ length: octaves }, (_, o) => noiseField(base << o, rnd));
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      let amp = 0.5;
      let norm = 0;
      for (let o = 0; o < octaves; o++) {
        const f = (base << o) / size;
        v += layers[o](x * f, (y * f) / stretchY) * amp;
        norm += amp;
        amp *= 0.5;
      }
      out[y * size + x] = v / norm;
    }
  }
  return out;
}

type Rgb3 = [number, number, number];
const hexRgb = (h: string): Rgb3 => {
  const n = Number.parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: Rgb3, b: Rgb3, t: number): Rgb3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (e0: number, e1: number, v: number) => {
  const t = clamp01((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

const N = 512;

/** Rust colour at a pixel: umber in the pits, burnt orange, a pale bloom on the high spots. */
function rustAt(a: number, pit: number, streak: number): Rgb3 {
  const umber: Rgb3 = [52, 24, 12];
  const brown: Rgb3 = [112, 52, 22];
  const orange: Rgb3 = [168, 84, 34];
  const bloom: Rgb3 = [196, 130, 70];
  let c =
    a < 0.45 ? mix(umber, brown, smooth(0.25, 0.45, a)) : mix(brown, orange, smooth(0.45, 0.65, a));
  c = mix(c, bloom, smooth(0.68, 0.85, a) * 0.6);
  c = mix(c, umber, smooth(0.68, 0.86, pit) * 0.6);
  return mix(c, umber, smooth(0.55, 0.75, streak) * 0.4);
}

interface Layers {
  rust: Float32Array;
  pit: Float32Array;
  streak: Float32Array;
  chip: Float32Array;
}
let layers: Layers | null = null;
function noiseLayers(): Layers {
  if (!layers)
    layers = {
      rust: fbm(N, 4, 6, 7),
      pit: fbm(N, 64, 2, 11),
      streak: fbm(N, 16, 3, 13, 8),
      chip: fbm(N, 6, 6, 17),
    };
  return layers;
}

function paintTexture(fill: (i: number) => [number, number, number, number], srgb = true) {
  if (!canDraw()) return null;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const [r, gg, b, a] = fill(i);
    img.data[i * 4] = r;
    img.data[i * 4 + 1] = gg;
    img.data[i * 4 + 2] = b;
    img.data[i * 4 + 3] = a;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function rustTexture() {
  const L = noiseLayers();
  return paintTexture((i) => [...rustAt(L.rust[i], L.pit[i], L.streak[i]), 255]);
}

/** Old paint over rust: chipped with crisp edges, a dark rust rim round each chip, grime. */
function paintedRustTexture(paint: string) {
  const L = noiseLayers();
  const p = hexRgb(paint);
  const grime: Rgb3 = [70, 40, 20];
  return paintTexture((i) => {
    const chip = L.chip[i] + (L.pit[i] - 0.5) * 0.12;
    const under = rustAt(L.rust[i], L.pit[i], L.streak[i]);
    if (chip > 0.6) return [...under, 255];
    let c = mix(
      p,
      grime,
      smooth(0.4, 0.75, L.rust[i]) * 0.35 + smooth(0.5, 0.8, L.streak[i]) * 0.25,
    );
    c = mix(c, [40, 20, 10], smooth(0.54, 0.6, chip) * 0.7);
    return [...c, 255];
  });
}

/** Old chrome: warm silver, a brown haze, fine dark pitting. */
function tarnishTexture() {
  const L = noiseLayers();
  const silver: Rgb3 = [222, 200, 160];
  const haze: Rgb3 = [150, 108, 64];
  return paintTexture((i) => {
    let c = mix(silver, haze, smooth(0.45, 0.8, L.rust[i]) * 0.55);
    c = mix(c, [70, 46, 26], smooth(0.7, 0.85, L.pit[i]) * 0.6);
    return [...c, 255];
  });
}

/** Roughness: rough in rust and pits, smoother on paint. Linear. */
function roughTexture(painted: boolean) {
  const L = noiseLayers();
  return paintTexture((i) => {
    const onPaint = painted && L.chip[i] <= 0.6;
    const v = onPaint ? 120 + L.rust[i] * 60 : 170 + L.pit[i] * 85;
    return [v, v, v, 255];
  }, false);
}

/** Woven cloth: threads, sun-faded patches, stains, a frayed hem and a few holes (alpha). */
function clothTexture(colour: string) {
  const L = noiseLayers();
  const base = hexRgb(colour);
  const faded = mix(base, [226, 190, 130], 0.4);
  const stain = mix(base, [40, 18, 8], 0.6);
  const fray = fbm(N, 64, 2, 29);
  return paintTexture((i) => {
    const x = i % N;
    const y = Math.floor(i / N);
    let c = mix(base, faded, smooth(0.5, 0.8, L.rust[i]) * 0.7);
    c = mix(c, stain, smooth(0.6, 0.8, L.streak[i]) * 0.5);
    const weave = (x % 4 < 2 !== y % 4 < 2 ? 0.92 : 1.04) * (y % 2 ? 0.95 : 1);
    c = [c[0] * weave, c[1] * weave, c[2] * weave];
    // The hem: the last rows are torn to threads, deeper in places.
    const tear = N - y < 10 + fray[i] * 40;
    const hole = L.chip[i] > 0.74;
    return [...c, tear || hole ? 0 : 255];
  });
}

function canvasTexture(
  size: number,
  draw: (g: CanvasRenderingContext2D, rnd: () => number) => void,
  seed: number,
): THREE.Texture | null {
  if (!canDraw()) return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  draw(g, seeded(seed));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const texCache = new Map<string, THREE.Texture | null>();
function cached(key: string, make: () => THREE.Texture | null) {
  if (!texCache.has(key)) texCache.set(key, make());
  return texCache.get(key) ?? null;
}

/* ── Materials ─────────────────────────────────────────────────────── */

interface Mats {
  plate: THREE.MeshPhysicalMaterial;
  frame: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  hose: THREE.MeshStandardMaterial;
  rivet: THREE.MeshStandardMaterial;
  cloth: THREE.MeshStandardMaterial;
  all: THREE.Material[];
}

function plateMaterial(spec: RobotSpec, env: THREE.Texture | null): THREE.MeshPhysicalMaterial {
  const f: RobotFinish = spec.finish;
  const m = new THREE.MeshPhysicalMaterial({ envMap: env });
  const painted = f === 'paintedRust';
  const rough = cached(`rough${painted}`, () => roughTexture(painted));
  if (f === 'chrome') {
    // Warm chrome: it mirrors the gold of the Garage rather than going cold.
    m.color.set('#ecd6ac');
    m.metalness = 1;
    m.roughness = 0.14;
    m.envMapIntensity = 1.5;
    m.clearcoat = 0.4;
  } else if (f === 'oldChrome') {
    m.map = cached('tarnish', tarnishTexture);
    m.color.set(m.map ? '#ffffff' : '#d9c39a');
    m.metalness = 0.95;
    m.roughness = 0.3;
    m.envMapIntensity = 1.2;
  } else if (f === 'paintedRust') {
    const paint = spec.paint ?? '#c4a060';
    m.map = cached(`paint${paint}`, () => paintedRustTexture(paint));
    m.color.set(m.map ? '#ffffff' : paint);
    m.metalness = 0.35;
    m.roughness = 0.7;
    m.roughnessMap = rough;
    m.bumpMap = rough;
    m.bumpScale = 1;
    m.envMapIntensity = 0.6;
  } else {
    m.map = cached('rust', rustTexture);
    m.color.set(m.map ? '#ffffff' : '#8a4a26');
    m.metalness = 0.45;
    m.roughness = 0.85;
    m.roughnessMap = rough;
    m.bumpMap = rough;
    m.bumpScale = 2;
    m.envMapIntensity = 0.5;
  }
  return m;
}

function makeMats(spec: RobotSpec, env: THREE.Texture | null): Mats {
  const plate = plateMaterial(spec, env);
  const shiny = spec.finish === 'chrome' || spec.finish === 'oldChrome';
  const frame = new THREE.MeshStandardMaterial({
    color: shiny ? 0x8a6a44 : 0x4a2c1a,
    metalness: 0.85,
    roughness: shiny ? 0.3 : 0.55,
    envMap: env,
    map: shiny ? null : cached('rust', rustTexture),
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x24140c,
    metalness: 0.7,
    roughness: 0.5,
    envMap: env,
  });
  const copper = new THREE.MeshStandardMaterial({
    color: 0xb8683a,
    metalness: 1,
    roughness: 0.32,
    envMap: env,
  });
  const hose = new THREE.MeshStandardMaterial({ color: 0x3a1e12, roughness: 0.75, metalness: 0.1 });
  const rivet = new THREE.MeshStandardMaterial({
    color: shiny ? 0xd8b880 : 0x5a3018,
    metalness: 0.9,
    roughness: shiny ? 0.2 : 0.6,
    envMap: env,
  });
  const clothMap = cached(`cloth${spec.clothColour}`, () => clothTexture(spec.clothColour));
  const cloth = new THREE.MeshStandardMaterial({
    color: clothMap ? 0xffffff : spec.clothColour,
    map: clothMap,
    roughness: 0.95,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  return {
    plate,
    frame,
    dark,
    copper,
    hose,
    rivet,
    cloth,
    all: [plate, frame, dark, copper, hose, rivet, cloth],
  };
}

/* ── Small parts ───────────────────────────────────────────────────── */

const RIVET = new THREE.SphereGeometry(1, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2);

/** A ring of rivets on a circle of radius r around the local z axis, heads facing +z. */
function rivetRing(r: number, n: number, size: number, mat: THREE.Material, z = 0) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const m = new THREE.Mesh(RIVET, mat);
    m.scale.setScalar(size);
    m.rotation.x = Math.PI / 2;
    m.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
    g.add(m);
  }
  return g;
}

/** Rivets along a line from a to b, heads facing along normal. */
function rivetLine(
  a: THREE.Vector3,
  b: THREE.Vector3,
  n: number,
  size: number,
  normal: THREE.Vector3,
  mat: THREE.Material,
) {
  const g = new THREE.Group();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(RIVET, mat);
    m.scale.setScalar(size);
    m.quaternion.copy(q);
    m.position.lerpVectors(a, b, n === 1 ? 0.5 : i / (n - 1));
    g.add(m);
  }
  return g;
}

/** A plate with softened edges (a bevelled extruded rectangle), centred, facing +z. */
function plate(w: number, h: number, d: number, mat: THREE.Material, bevel = 0.012) {
  const s = new THREE.Shape();
  const r = Math.min(w, h) * 0.18;
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -d / 2);
  // Map the texture by position so rust doesn't stretch across the bevels.
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 2 + 0.5, pos.getY(i) * 2 + 0.5);
  return new THREE.Mesh(geo, mat);
}

function cyl(rt: number, rb: number, h: number, mat: THREE.Material, seg = 20, open = false) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat);
}

function ball(r: number, mat: THREE.Material) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
}

/** A hose bending from a to b through a sag point, as on the neck. */
function hose(points: THREE.Vector3[], r: number, mat: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 8, false), mat);
}

/** A ribbed piston: a sleeve with rings and a shiny rod coming out. */
function piston(len: number, r: number, mats: Mats) {
  const g = new THREE.Group();
  const sleeve = cyl(r, r, len * 0.55, mats.dark, 12);
  sleeve.position.y = -len * 0.275;
  g.add(sleeve);
  const rod = cyl(r * 0.5, r * 0.5, len * 0.5, mats.copper, 10);
  rod.position.y = -len * 0.75;
  g.add(rod);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, r * 0.25, 6, 14), mats.frame);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -len * (0.08 + i * 0.16);
    g.add(ring);
  }
  return g;
}

/* ── Eyes ──────────────────────────────────────────────────────────── */

function fireIrisTexture() {
  return cached('fireIris', () =>
    canvasTexture(
      256,
      (g, rnd) => {
        const grad = g.createRadialGradient(128, 128, 4, 128, 128, 128);
        grad.addColorStop(0, '#fff2b0');
        grad.addColorStop(0.18, '#ffc040');
        grad.addColorStop(0.45, '#ff6a14');
        grad.addColorStop(0.8, '#a81808');
        grad.addColorStop(1, '#3a0804');
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
        // Flicker of flame tongues around the core.
        for (let i = 0; i < 40; i++) {
          const a = rnd() * Math.PI * 2;
          const r0 = 20 + rnd() * 30;
          const r1 = r0 + 30 + rnd() * 50;
          g.strokeStyle = `rgba(255,${120 + Math.floor(rnd() * 100)},30,${0.15 + rnd() * 0.25})`;
          g.lineWidth = 2 + rnd() * 5;
          g.beginPath();
          g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
          g.lineTo(128 + Math.cos(a + 0.2) * r1, 128 + Math.sin(a + 0.2) * r1);
          g.stroke();
        }
      },
      5,
    ),
  );
}

interface EyeParts {
  group: THREE.Group;
  glow: THREE.Material[];
}

/**
 * One goggle eye facing +z: a deep riveted rim, a lens, and what lies behind it.
 * fire: a burning iris under a dark red glass; blackGlass: a black mirror; chrome: a polished
 * steel ball; glass: clear glass over a brass aperture you can see into.
 */
function goggle(kind: RobotEyes, r: number, mats: Mats, env: THREE.Texture | null): EyeParts {
  const g = new THREE.Group();
  const glow: THREE.Material[] = [];
  const depth = r * 0.9;
  // The barrel and two rims.
  const barrel = cyl(r * 1.08, r * 1.15, depth, mats.frame, 28, true);
  barrel.rotation.x = Math.PI / 2;
  g.add(barrel);
  const rimMat = kind === 'chrome' ? mats.copper : mats.plate;
  const front = new THREE.Mesh(new THREE.TorusGeometry(r * 1.1, r * 0.17, 10, 32), rimMat);
  front.position.z = depth / 2;
  g.add(front);
  const back = new THREE.Mesh(new THREE.TorusGeometry(r * 1.18, r * 0.13, 8, 32), mats.copper);
  back.position.z = -depth / 2 + r * 0.1;
  g.add(back);
  g.add(rivetRing(r * 1.12, 8, r * 0.07, mats.rivet, depth / 2 + r * 0.12));

  const lensGeo = new THREE.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2.6);
  lensGeo.rotateX(Math.PI / 2);
  const lensZ = depth / 2 - r * 0.62;

  if (kind === 'fire') {
    const iris = new THREE.MeshBasicMaterial({ map: fireIrisTexture(), color: 0xffffff });
    if (!iris.map) iris.color.set('#ff6a14');
    glow.push(iris);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 32), iris);
    disc.position.z = lensZ + r * 0.05;
    g.add(disc);
    const lens = new THREE.Mesh(
      lensGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xff4020,
        metalness: 0,
        roughness: 0.05,
        clearcoat: 1,
        transparent: true,
        opacity: 0.35,
        envMap: env,
        envMapIntensity: 1.4,
        depthWrite: false,
      }),
    );
    lens.position.z = lensZ;
    g.add(lens);
    const light = new THREE.PointLight(0xff7a2a, 0.08, 0.4, 2);
    light.position.z = depth / 2 + r * 0.5;
    g.add(light);
  } else if (kind === 'blackGlass') {
    const lens = new THREE.Mesh(
      lensGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x0c0604,
        metalness: 0.2,
        roughness: 0.02,
        clearcoat: 1,
        clearcoatRoughness: 0,
        envMap: env,
        envMapIntensity: 2,
      }),
    );
    lens.position.z = lensZ;
    g.add(lens);
  } else if (kind === 'chrome') {
    const lens = new THREE.Mesh(
      lensGeo,
      new THREE.MeshStandardMaterial({
        color: 0xf0dcb4,
        metalness: 1,
        roughness: 0.05,
        envMap: env,
        envMapIntensity: 1.8,
      }),
    );
    lens.position.z = lensZ;
    g.add(lens);
    // A tiny dark pupil slit, so the steel ball still looks at you.
    const pupil = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.16, 16),
      new THREE.MeshBasicMaterial({ color: 0x1a0c06 }),
    );
    pupil.position.z = lensZ + r * 0.59;
    g.add(pupil);
  } else {
    // Clear glass: a brass aperture (iris blades) and an ember-warm filament behind it.
    const blades = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.9, r * 0.26, r * 0.03), mats.frame);
      b.rotation.z = (i / 7) * Math.PI * 2;
      b.position.set(Math.cos(b.rotation.z) * r * 0.42, Math.sin(b.rotation.z) * r * 0.42, 0);
      b.rotation.z += 1.1;
      blades.add(b);
    }
    blades.position.z = lensZ - r * 0.05;
    g.add(blades);
    const filament = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    glow.push(filament);
    const core = ball(r * 0.2, filament);
    core.position.z = lensZ;
    g.add(core);
    const backing = new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 32), mats.copper);
    backing.position.z = lensZ - r * 0.12;
    g.add(backing);
    const lens = new THREE.Mesh(
      lensGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xf4e4c4,
        metalness: 0,
        roughness: 0.02,
        clearcoat: 1,
        transparent: true,
        opacity: 0.18,
        envMap: env,
        envMapIntensity: 1.8,
        depthWrite: false,
      }),
    );
    lens.position.z = lensZ;
    g.add(lens);
  }
  return { group: g, glow };
}

/* ── Heads ─────────────────────────────────────────────────────────── */

/** Builds the head on the head joint (origin at the neck top), facing +z. Returns glow mats. */
function buildHead(
  spec: RobotSpec,
  head: THREE.Group,
  mats: Mats,
  env: THREE.Texture | null,
): THREE.Material[] {
  const glow: THREE.Material[] = [];
  const addEyes = (r: number, x: number, y: number, z: number, n: 1 | 2 = 2) => {
    const xs = n === 2 ? [-x, x] : [0];
    for (const ex of xs) {
      const e = goggle(spec.eyes, r, mats, env);
      e.group.position.set(ex, y, z);
      head.add(e.group);
      glow.push(...e.glow);
    }
  };
  const earDial = (x: number, y: number, r: number) => {
    for (const s of [-1, 1]) {
      const d = new THREE.Group();
      const disc = cyl(r, r, r * 0.5, mats.plate, 24);
      disc.rotation.z = Math.PI / 2;
      d.add(disc);
      const inner = cyl(r * 0.6, r * 0.6, r * 0.6, mats.frame, 6);
      inner.rotation.z = Math.PI / 2;
      d.add(inner);
      const ring = rivetRing(r * 0.8, 6, r * 0.08, mats.rivet, r * 0.26);
      ring.rotation.y = (s * Math.PI) / 2;
      d.add(ring);
      d.position.set(s * x, y, 0);
      head.add(d);
    }
  };

  if (spec.head === 'dome') {
    // A rounded helmet with a riveted brow band, a jaw guard and dials at the ears.
    const skull = ball(0.15, mats.plate);
    skull.scale.set(1, 0.95, 0.95);
    skull.position.y = 0.16;
    head.add(skull);
    const brow = plate(0.25, 0.045, 0.04, mats.plate);
    brow.position.set(0, 0.245, 0.11);
    brow.rotation.x = -0.25;
    head.add(brow);
    head.add(
      rivetLine(
        new THREE.Vector3(-0.1, 0.252, 0.135),
        new THREE.Vector3(0.1, 0.252, 0.135),
        6,
        0.007,
        new THREE.Vector3(0, 0.2, 1).normalize(),
        mats.rivet,
      ),
    );
    const jaw = plate(0.21, 0.075, 0.06, mats.plate);
    jaw.position.set(0, 0.075, 0.11);
    jaw.rotation.x = 0.35;
    head.add(jaw);
    // Mouth grille slots.
    for (let i = 0; i < 4; i++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.006, 0.01), mats.dark);
      slot.position.set(0, 0.058 + i * 0.012, 0.145 - i * 0.004);
      slot.rotation.x = 0.35;
      head.add(slot);
    }
    addEyes(0.056, 0.066, 0.175, 0.15);
    earDial(0.15, 0.15, 0.05);
  } else if (spec.head === 'box') {
    // A chunky boxy head: bevelled block, face plate, grille mouth.
    const block = plate(0.26, 0.22, 0.22, mats.plate, 0.02);
    block.position.y = 0.15;
    head.add(block);
    const face = plate(0.22, 0.1, 0.02, mats.frame, 0.008);
    face.position.set(0, 0.17, 0.125);
    head.add(face);
    head.add(
      rivetLine(
        new THREE.Vector3(-0.115, 0.255, 0.124),
        new THREE.Vector3(0.115, 0.255, 0.124),
        7,
        0.007,
        new THREE.Vector3(0, 0, 1),
        mats.rivet,
      ),
    );
    head.add(
      rivetLine(
        new THREE.Vector3(-0.115, 0.055, 0.124),
        new THREE.Vector3(0.115, 0.055, 0.124),
        7,
        0.007,
        new THREE.Vector3(0, 0, 1),
        mats.rivet,
      ),
    );
    for (let i = 0; i < 5; i++) {
      const bar = cyl(0.006, 0.006, 0.05, mats.copper, 8);
      bar.position.set(-0.04 + i * 0.02, 0.085, 0.128);
      head.add(bar);
    }
    addEyes(0.05, 0.06, 0.175, 0.165);
    earDial(0.14, 0.15, 0.045);
  } else if (spec.head === 'lantern') {
    // A tall lantern: a cylinder cage with a capped dome, one big eye in front.
    const body = cyl(0.12, 0.13, 0.2, mats.plate, 28);
    body.position.y = 0.14;
    head.add(body);
    const cap = ball(0.125, mats.plate);
    cap.scale.y = 0.55;
    cap.position.y = 0.24;
    head.add(cap);
    if (spec.crest === 'none') {
      const finial = cyl(0.015, 0.03, 0.05, mats.copper, 12);
      finial.position.y = 0.32;
      head.add(finial);
    }
    const ringTop = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.012, 8, 32), mats.frame);
    ringTop.rotation.x = Math.PI / 2;
    ringTop.position.y = 0.24;
    head.add(ringTop);
    const ringBot = ringTop.clone();
    ringBot.position.y = 0.045;
    ringBot.scale.setScalar(1.05);
    head.add(ringBot);
    // Cage bars down the back.
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 0.25 + (i / 8) * Math.PI * 1.5;
      const bar = cyl(0.007, 0.007, 0.2, mats.frame, 6);
      bar.position.set(Math.sin(a + Math.PI) * 0.127, 0.14, Math.cos(a + Math.PI) * 0.127);
      head.add(bar);
    }
    addEyes(0.075, 0, 0.15, 0.155, 1);
    // A small hinged visor over the eye.
    const visor = plate(0.17, 0.035, 0.03, mats.plate, 0.008);
    visor.position.set(0, 0.23, 0.12);
    visor.rotation.x = 0.5;
    head.add(visor);
  } else {
    // Stove: a tapered stovepipe head, goggles on a strap, a chin cowl.
    const pipe = cyl(0.11, 0.135, 0.28, mats.plate, 28);
    pipe.position.y = 0.17;
    head.add(pipe);
    const top = cyl(0.12, 0.112, 0.03, mats.frame, 28);
    top.position.y = 0.32;
    head.add(top);
    if (spec.crest === 'none') {
      const vent = cyl(0.04, 0.05, 0.05, mats.copper, 12);
      vent.position.set(0.03, 0.35, -0.02);
      head.add(vent);
    }
    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.128, 0.13, 0.05, 28, 1, true),
      mats.hose,
    );
    strap.position.y = 0.2;
    head.add(strap);
    addEyes(0.054, 0.064, 0.2, 0.13);
    const cowl = plate(0.24, 0.09, 0.07, mats.plate, 0.012);
    cowl.position.set(0, 0.06, 0.08);
    cowl.rotation.x = 0.2;
    head.add(cowl);
    head.add(
      rivetLine(
        new THREE.Vector3(-0.1, 0.085, 0.12),
        new THREE.Vector3(0.1, 0.085, 0.12),
        6,
        0.007,
        new THREE.Vector3(0, 0.2, 1).normalize(),
        mats.rivet,
      ),
    );
    earDial(0.13, 0.16, 0.04);
  }
  glow.push(...buildCrest(spec, head, mats, HEAD_TOP[spec.head]));
  return glow;
}

/** The height of each head's crown, where a crest sits (head-local). */
const HEAD_TOP: Record<RobotSpec['head'], number> = {
  dome: 0.29,
  box: 0.27,
  lantern: 0.3,
  stove: 0.335,
};

/** A swept fin, base along z on the crown, leaning back, tip up. */
function fin(len: number, h: number, thick: number, mats: Mats) {
  const s = new THREE.Shape();
  s.moveTo(len * 0.5, 0);
  s.quadraticCurveTo(len * 0.1, h * 0.35, -len * 0.45, h);
  s.quadraticCurveTo(-len * 0.4, h * 0.45, -len * 0.5, 0);
  s.lineTo(len * 0.5, 0);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: true,
    bevelSize: thick * 0.4,
    bevelThickness: thick * 0.4,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -thick / 2);
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getZ(i) * 3 + 0.5, pos.getY(i) * 3);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, mats.plate));
  // A copper strip along the leading edge base and rivets along the root.
  g.add(
    rivetLine(
      new THREE.Vector3(0, h * 0.08, len * 0.38),
      new THREE.Vector3(0, h * 0.08, -len * 0.38),
      5,
      0.006,
      new THREE.Vector3(1, 0, 0),
      mats.rivet,
    ),
  );
  return g;
}

/** An antenna mast with a glowing bulb; returns the bulb's material. */
function mast(
  h: number,
  lean: number,
  mats: Mats,
  bulbColour: number,
): { group: THREE.Group; glow: THREE.Material } {
  const g = new THREE.Group();
  const base = cyl(0.016, 0.022, 0.025, mats.frame, 10);
  base.position.y = 0.012;
  g.add(base);
  const rod = cyl(0.004, 0.007, h, mats.copper, 8);
  rod.position.y = h / 2 + 0.02;
  g.add(rod);
  for (let i = 1; i <= 2; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), mats.frame);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.02 + (h * i) / 3;
    g.add(ring);
  }
  const glow = new THREE.MeshBasicMaterial({ color: bulbColour });
  const bulb = ball(0.016, glow);
  bulb.position.y = h + 0.03;
  g.add(bulb);
  g.rotation.z = lean;
  return { group: g, glow };
}

function buildCrest(spec: RobotSpec, head: THREE.Group, mats: Mats, top: number) {
  const glow: THREE.Material[] = [];
  const c = spec.crest;
  const at = (o: THREE.Object3D, x: number, z: number, y = top) => {
    o.position.set(x, y, z);
    head.add(o);
  };
  if (c === 'horns') {
    for (const s of [-1, 1]) {
      const horn = plate(0.07, 0.05, 0.02, mats.plate, 0.006);
      horn.rotation.set(-0.3, 0, s * -0.5);
      at(horn, s * 0.08, 0.02, top + 0.01);
    }
  } else if (c === 'antenna') {
    const m = mast(0.17, -0.25, mats, 0xffa040);
    at(m.group, 0.07, -0.04, top - 0.01);
    glow.push(m.glow);
  } else if (c === 'twinAntennas') {
    for (const s of [-1, 1]) {
      const m = mast(0.13, s * -0.4, mats, s > 0 ? 0xff7a2a : 0xffc860);
      at(m.group, s * 0.06, -0.02, top - 0.015);
      glow.push(m.glow);
    }
  } else if (c === 'coil') {
    // A spring antenna: a copper helix with a ball on top.
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * Math.PI * 14;
      const r = 0.018 * (1 - (i / 120) * 0.4);
      pts.push(new THREE.Vector3(Math.cos(a) * r, (i / 120) * 0.15, Math.sin(a) * r));
    }
    const coil = new THREE.Group();
    coil.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.0035, 6),
        mats.copper,
      ),
    );
    const cap = cyl(0.022, 0.026, 0.02, mats.frame, 12);
    coil.add(cap);
    const g = new THREE.MeshBasicMaterial({ color: 0xff8a30 });
    glow.push(g);
    const tip = ball(0.02, g);
    tip.position.y = 0.17;
    coil.add(tip);
    at(coil, 0, -0.01);
  } else if (c === 'dish') {
    // A small radar dish on a stalk, tipped forward.
    const d = new THREE.Group();
    const stalk = cyl(0.008, 0.012, 0.1, mats.frame, 8);
    stalk.position.y = 0.05;
    d.add(stalk);
    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 24, 8, 0, Math.PI * 2, 0, Math.PI * 0.32),
      mats.plate,
    );
    bowl.material.side = THREE.DoubleSide;
    bowl.rotation.x = Math.PI;
    bowl.position.y = 0.13;
    const dish = new THREE.Group();
    dish.add(bowl);
    const feed = cyl(0.003, 0.003, 0.05, mats.copper, 6);
    feed.position.y = 0.1;
    dish.add(feed);
    const g = new THREE.MeshBasicMaterial({ color: 0xffb050 });
    glow.push(g);
    const lamp = ball(0.008, g);
    lamp.position.y = 0.075;
    dish.add(lamp);
    dish.rotation.x = 0.5;
    dish.position.y = 0;
    d.add(dish);
    at(d, 0.03, -0.03, top - 0.01);
  } else if (c === 'fin') {
    at(fin(0.28, 0.17, 0.016, mats), 0, -0.04, top - 0.025);
  } else if (c === 'tripleFin') {
    at(fin(0.24, 0.15, 0.014, mats), 0, -0.04, top - 0.025);
    for (const s of [-1, 1]) {
      const f = fin(0.17, 0.1, 0.012, mats);
      f.rotation.z = s * -0.55;
      at(f, s * 0.075, -0.02, top - 0.035);
    }
  } else if (c === 'comb') {
    // A crest of overlapping plates, small at the brow, tall at the back.
    for (let i = 0; i < 5; i++) {
      const h = 0.04 + i * 0.012;
      const p = plate(0.016, h, 0.05, mats.plate, 0.004);
      p.rotation.x = -0.45;
      at(p, 0, 0.07 - i * 0.04, top - 0.01 + h * 0.4 - i * 0.004);
    }
  }
  return glow;
}

/* ── Cloth ─────────────────────────────────────────────────────────── */

/** Folds a flat cloth sheet: ripples across, a soft droop, noise so no two folds match. */
function rumple(geo: THREE.BufferGeometry, amp: number, seed: number) {
  const rnd = seeded(seed);
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n =
      Math.sin(x * 38 + ph[0]) * 0.5 +
      Math.sin(x * 71 + y * 13 + ph[1]) * 0.3 +
      Math.sin(y * 27 + ph[2]) * 0.2;
    p.setZ(i, z + n * amp);
  }
  geo.computeVertexNormals();
}

/**
 * A wound band of cloth: a flat strip following a loose spiral round the neck (radius r, rising
 * `rise` over `turns`), its width up and down, thickness outwards, lumpy where it bunches.
 */
function scarfBand(
  r: number,
  width: number,
  thick: number,
  turns: number,
  rise: number,
  mat: THREE.Material,
  seed: number,
) {
  const rnd = seeded(seed);
  const ph = rnd() * 6;
  const segs = Math.ceil(64 * turns);
  const ring = 12;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = u * turns * Math.PI * 2 + ph;
    const bunch = 1 + 0.25 * Math.sin(a * 3 + ph) + 0.12 * Math.sin(a * 7);
    const rr = r * (1 + 0.08 * Math.sin(a * 2 + ph));
    const cx = Math.cos(a) * rr;
    const cz = Math.sin(a) * rr;
    const cy = u * rise + 0.012 * Math.sin(a * 4);
    const tilt = 0.25 * Math.sin(a * 2 + ph * 2);
    for (let j = 0; j <= ring; j++) {
      const b = (j / ring) * Math.PI * 2;
      const out = Math.cos(b) * thick * bunch;
      const up = Math.sin(b) * (width / 2) * (0.9 + 0.2 * bunch);
      const rad = rr + out + up * tilt;
      pos.push(Math.cos(a) * (rad - rr) + cx, cy + up, Math.sin(a) * (rad - rr) + cz);
      uv.push(u * turns * 3, 0.35 + (j / ring) * 0.3);
    }
  }
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < ring; j++) {
      const k = i * (ring + 1) + j;
      idx.push(k, k + ring + 1, k + 1, k + 1, k + ring + 1, k + ring + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  return m;
}

/** A hanging tail of cloth, top edge at the origin, hanging down -y and curving out along +z. */
function clothTail(w: number, len: number, curl: number, mat: THREE.Material, seed: number) {
  const geo = new THREE.PlaneGeometry(w, len, 16, 24);
  geo.translate(0, -len / 2, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = -p.getY(i) / len;
    p.setZ(i, curl * y * y);
    // Narrow slightly towards the end, as a scarf hangs.
    p.setX(i, p.getX(i) * (1 - 0.15 * y));
  }
  rumple(geo, w * 0.08, seed);
  return new THREE.Mesh(geo, mat);
}

/**
 * A cape over the shoulders: a sloping yoke from the neck out to the shoulders, then cloth hanging
 * straight down in folds to a frayed hem. Built as one surface of revolution, so it drapes as one.
 */
function cape(
  neckR: number,
  shoulderR: number,
  drop: number,
  len: number,
  open: number,
  mat: THREE.Material,
  seed: number,
) {
  const rnd = seeded(seed);
  const ph = rnd() * 6;
  const pts: THREE.Vector2[] = [];
  // Profile from the neck (top) down: out over the shoulder, then down.
  const yoke = 8;
  for (let i = 0; i <= yoke; i++) {
    const t = i / yoke;
    const a = t * Math.PI * 0.5;
    pts.push(
      new THREE.Vector2(neckR + (shoulderR - neckR) * Math.sin(a), -drop * (1 - Math.cos(a))),
    );
  }
  const hang = 14;
  for (let i = 1; i <= hang; i++) {
    const t = i / hang;
    pts.push(new THREE.Vector2(shoulderR * (1 + 0.18 * t), -drop - len * t));
  }
  // Lathe angle 0 faces +z; an open cape leaves a gap of `open` radians at the front.
  const geo = new THREE.LatheGeometry(pts, 64, open / 2, Math.PI * 2 - open);
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  const total = drop + len;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const y = p.getY(i);
    const a = Math.atan2(z, x);
    const down = clamp01((-y - drop * 0.6) / len);
    const fold = 1 + down * (0.1 * Math.sin(a * 9 + ph) + 0.05 * Math.sin(a * 17 + ph * 3));
    // Flatter front to back, as cloth over a chest and back.
    p.setX(i, x * fold);
    p.setZ(i, z * fold * 0.82);
    uv.setXY(i, (a / Math.PI) * 2, 1 - (-y / total) * 0.97);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function buildCloth(
  spec: RobotSpec,
  joints: RobotJoints,
  mats: Mats,
  neckR: number,
  sh: number,
  chestZ: number,
) {
  const c = spec.cloth;
  if (c === 'none') return;
  const neckY = joints.neck.position.y;
  if (c === 'scarf' || c === 'longScarf') {
    const band = scarfBand(neckR * 1.45, neckR * 1.5, neckR * 0.5, 2.2, neckR * 1.1, mats.cloth, 3);
    band.position.y = -neckR * 0.2;
    joints.neck.add(band);
    // One end down the chest, one thrown back over the shoulder.
    const len = c === 'longScarf' ? 0.7 : 0.34;
    const front = clothTail(neckR * 1.7, len, 0.06, mats.cloth, 5);
    front.position.set(-neckR * 0.8, neckY - neckR * 0.2, chestZ);
    front.rotation.set(0.12, 0.2, 0.1);
    joints.spine.add(front);
    const back = clothTail(neckR * 1.8, len * 1.2, -0.12, mats.cloth, 8);
    back.position.set(sh * 0.45, neckY + neckR * 0.2, -chestZ * 1.25);
    back.rotation.set(-0.15, -0.3, -0.12);
    joints.spine.add(back);
    return;
  }
  // Poncho or cloak: a cape over the shoulders and pauldrons, with a wound collar.
  const long = c === 'hood';
  const shoulderR = sh * 1.2;
  const cloak = cape(
    neckR * 1.3,
    shoulderR,
    sh * 0.4,
    long ? sh * 2.9 : sh * 1.1,
    long ? 1.3 : 0,
    mats.cloth,
    13,
  );
  cloak.position.y = neckY + neckR * 0.4;
  joints.spine.add(cloak);
  const collar = scarfBand(
    neckR * 1.3,
    neckR * 0.9,
    neckR * 0.35,
    1.3,
    neckR * 0.4,
    mats.cloth,
    17,
  );
  collar.position.y = -neckR * 0.1;
  joints.neck.add(collar);
  if (c === 'hood') {
    // A hood: a shell over the top and back of the head, open at the face, its rim folded back.
    const geo = new THREE.SphereGeometry(
      0.185,
      40,
      24,
      Math.PI / 2 + 1.05,
      Math.PI * 2 - 2.1,
      0,
      Math.PI * 0.78,
    );
    rumple(geo, 0.005, 21);
    const hood = new THREE.Mesh(geo, mats.cloth);
    hood.position.set(0, 0.16, -0.02);
    hood.scale.set(1, 1.05, 1.05);
    joints.head.add(hood);
  }
}

/* ── The rig ───────────────────────────────────────────────────────── */

function limb(
  len: number,
  r: number,
  mats: Mats,
  withPiston: boolean,
  armour: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const bone = cyl(r * 0.7, r * 0.6, len, mats.frame, 12);
  bone.position.y = -len / 2;
  g.add(bone);
  if (armour) {
    const shell = cyl(r * 1.15, r * 0.95, len * 0.6, mats.plate, 16);
    shell.position.y = -len * 0.38;
    g.add(shell);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.17, r * 0.15, 6, 16), mats.frame);
    band.rotation.x = Math.PI / 2;
    band.position.y = -len * 0.08;
    g.add(band);
    const rr = rivetRing(r * 1.17, 6, r * 0.12, mats.rivet);
    rr.rotation.x = Math.PI / 2;
    rr.position.y = -len * 0.62;
    g.add(rr);
  }
  if (withPiston) {
    const p = piston(len * 0.85, r * 0.3, mats);
    p.position.set(r * 0.9, -len * 0.05, r * 0.4);
    g.add(p);
  }
  return g;
}

function hand(r: number, mats: Mats) {
  const g = new THREE.Group();
  const palm = plate(r * 2.2, r * 2, r * 1.2, mats.plate, r * 0.2);
  palm.position.y = -r;
  g.add(palm);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Group();
    const a = cyl(r * 0.3, r * 0.26, r * 1.3, mats.frame, 8);
    a.position.y = -r * 0.65;
    f.add(a);
    const tip = cyl(r * 0.26, r * 0.18, r * 1.1, mats.dark, 8);
    tip.position.y = -r * 1.7;
    tip.rotation.x = 0.4;
    f.add(tip);
    f.position.set((i - 1) * r * 0.7, -r * 2, r * 0.2);
    f.rotation.x = 0.35;
    g.add(f);
  }
  const thumb = cyl(r * 0.3, r * 0.22, r * 1.4, mats.frame, 8);
  thumb.position.set(r * 1.1, -r * 1.4, r * 0.5);
  thumb.rotation.set(0.4, 0, 0.6);
  g.add(thumb);
  return g;
}

function foot(r: number, mats: Mats) {
  const g = new THREE.Group();
  const sole = plate(r * 3, r * 0.8, r * 4.4, mats.dark, r * 0.15);
  sole.position.set(0, -r * 0.4, r * 0.9);
  g.add(sole);
  const top = plate(r * 2.6, r * 3, r * 0.9, mats.plate, r * 0.2);
  top.rotation.x = -Math.PI / 2 + 0.5;
  top.position.set(0, r * 0.25, r * 1.1);
  g.add(top);
  const ankle = ball(r * 0.9, mats.frame);
  ankle.position.y = r * 0.5;
  g.add(ankle);
  return g;
}

export function buildRobot(spec: RobotSpec, env: THREE.Texture | null = null): RobotView {
  const P = robotProportions(spec.build);
  const mats = makeMats(spec, env);
  const group = new THREE.Group();
  group.name = `robot-${spec.id}`;
  const r = P.limb;

  // Heights: legs take ~46%, torso ~30%, neck+head the rest.
  const legLen = P.height * 0.46;
  const thigh = legLen * 0.5;
  const shin = legLen * 0.5;
  const torsoH = P.height * 0.3;
  const armLen = P.height * 0.36;

  const hips = new THREE.Group();
  hips.position.y = legLen + r * 0.6;
  group.add(hips);
  const pelvis = plate(P.torso * 1.4, r * 2.2, P.torso * 1.0, mats.plate, r * 0.25);
  hips.add(pelvis);

  const spine = new THREE.Group();
  spine.position.y = r * 0.8;
  hips.add(spine);
  // Waist: a ribbed column of rings, then the chest barrel and a riveted chest plate.
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(P.torso * 0.48, r * 0.35, 8, 24),
      i % 2 ? mats.copper : mats.dark,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = i * r * 0.6;
    spine.add(ring);
  }
  const waist = cyl(P.torso * 0.45, P.torso * 0.45, r * 1.8, mats.dark, 16);
  waist.position.y = r * 0.6;
  spine.add(waist);
  const chestY = r * 1.6 + torsoH * 0.45;
  const chest = cyl(P.torso * 0.92, P.torso * 0.66, torsoH * 0.9, mats.plate, 28);
  chest.scale.z = 0.78;
  chest.position.y = chestY;
  spine.add(chest);
  const chestPlate = plate(P.torso * 1.3, torsoH * 0.55, r * 0.5, mats.plate, r * 0.2);
  chestPlate.position.set(0, chestY + torsoH * 0.12, P.torso * 0.72);
  chestPlate.rotation.x = -0.12;
  spine.add(chestPlate);
  spine.add(
    rivetLine(
      new THREE.Vector3(-P.torso * 0.58, chestY + torsoH * 0.36, P.torso * 0.76),
      new THREE.Vector3(P.torso * 0.58, chestY + torsoH * 0.36, P.torso * 0.76),
      8,
      r * 0.12,
      new THREE.Vector3(0, 0.1, 1).normalize(),
      mats.rivet,
    ),
  );
  spine.add(
    rivetLine(
      new THREE.Vector3(-P.torso * 0.58, chestY - torsoH * 0.12, P.torso * 0.82),
      new THREE.Vector3(P.torso * 0.58, chestY - torsoH * 0.12, P.torso * 0.82),
      8,
      r * 0.12,
      new THREE.Vector3(0, 0.1, 1).normalize(),
      mats.rivet,
    ),
  );
  // A round hatch on the chest with a small glowing gauge.
  const hatch = cyl(torsoH * 0.13, torsoH * 0.13, r * 0.3, mats.frame, 20);
  hatch.rotation.x = Math.PI / 2;
  hatch.position.set(P.torso * 0.32, chestY + torsoH * 0.05, P.torso * 0.83);
  spine.add(hatch);
  const gaugeMat = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  const gauge = new THREE.Mesh(new THREE.CircleGeometry(torsoH * 0.08, 20), gaugeMat);
  gauge.position.set(P.torso * 0.32, chestY + torsoH * 0.05, P.torso * 0.83 + r * 0.16);
  spine.add(gauge);
  // A backpack boiler.
  const pack = cyl(P.torso * 0.42, P.torso * 0.42, torsoH * 0.7, mats.plate, 20);
  pack.position.set(0, chestY + torsoH * 0.05, -P.torso * 0.75);
  spine.add(pack);
  for (const s of [-1, 1]) {
    const stack = cyl(r * 0.4, r * 0.5, torsoH * 0.5, mats.copper, 10);
    stack.position.set(s * P.torso * 0.28, chestY + torsoH * 0.5, -P.torso * 0.85);
    spine.add(stack);
  }

  const neck = new THREE.Group();
  const shoulderY = chestY + torsoH * 0.42;
  neck.position.y = shoulderY + r * 0.4;
  spine.add(neck);
  const neckR = P.torso * 0.28;
  const neckCol = cyl(neckR * 0.7, neckR * 0.8, 0.1, mats.dark, 12);
  neckCol.position.y = 0.05;
  neck.add(neckCol);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(neckR * 0.75, neckR * 0.12, 6, 16),
      mats.frame,
    );
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.02 + i * 0.03;
    neck.add(coil);
  }
  // Hoses from the chest up into the head, both sides.
  for (const s of [-1, 1]) {
    neck.add(
      hose(
        [
          new THREE.Vector3(s * neckR * 1.4, -0.03, neckR * 0.6),
          new THREE.Vector3(s * neckR * 1.9, 0.05, neckR * 0.9),
          new THREE.Vector3(s * neckR * 1.2, 0.12, neckR * 0.8),
        ],
        neckR * 0.13,
        s > 0 ? mats.copper : mats.hose,
      ),
    );
  }
  const head = new THREE.Group();
  head.position.y = 0.1;
  head.scale.setScalar(1.25 * P.head * (P.height / 1.7) ** 0.4);
  neck.add(head);
  const glow = buildHead(spec, head, mats, env);
  glow.push(gaugeMat);
  const glowExtra: THREE.Material[] = [];

  // Arms: one pair at the shoulders, and for four-armed robots a smaller pair below.
  const arm = (side: 1 | -1, y: number, k: number, pad: boolean) => {
    const sh = new THREE.Group();
    const el = new THREE.Group();
    const rr = r * k;
    const len = armLen * k;
    sh.position.set(side * (P.shoulder - (1 - k) * P.torso * 0.25), y, pad ? 0 : P.torso * 0.45);
    spine.add(sh);
    sh.add(ball(rr * 1.15, mats.frame));
    if (pad) {
      // A pauldron: two stacked shell plates over the shoulder ball, riveted at the rim.
      for (let i = 0; i < 2; i++) {
        const shell = new THREE.Mesh(
          new THREE.SphereGeometry(
            rr * (1.75 - i * 0.3),
            24,
            10,
            0,
            Math.PI * 2,
            0,
            Math.PI * 0.42,
          ),
          mats.plate,
        );
        shell.material.side = THREE.DoubleSide;
        shell.position.y = -rr * 0.1 + i * rr * 0.35;
        shell.rotation.z = side * -0.35;
        shell.scale.set(1.1, 0.75, 1);
        sh.add(shell);
      }
      const padRivets = rivetRing(rr * 1.5, 7, rr * 0.11, mats.rivet);
      padRivets.rotation.set(-Math.PI / 2, side * 0.35, 0);
      padRivets.position.y = rr * 0.6;
      sh.add(padRivets);
    } else {
      // A collar ring where the lower arm leaves the barrel.
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(rr * 1.3, rr * 0.3, 8, 18),
        mats.copper,
      );
      collar.rotation.y = Math.PI / 2;
      sh.add(collar);
    }
    const upper = limb(len * 0.48, rr, mats, false, true);
    upper.rotation.z = side * (pad ? 0.12 : 0.6);
    sh.add(upper);
    const splay = pad ? 0.12 : 0.6;
    el.position.set(side * Math.sin(splay) * len * 0.48, -Math.cos(splay) * len * 0.48, 0);
    sh.add(el);
    el.add(ball(rr * 1.05, mats.frame));
    const fore = limb(len * 0.44, rr * 0.95, mats, true, true);
    el.add(fore);
    const h = hand(rr * 0.8, mats);
    h.position.y = -len * 0.44;
    el.add(h);
    return { sh, el };
  };
  const upperL = arm(1, shoulderY, 1, true);
  const upperR = arm(-1, shoulderY, 1, true);
  const shoulderL = upperL.sh;
  const shoulderR = upperR.sh;
  const elbowL = upperL.el;
  const elbowR = upperR.el;
  const lowerArms =
    spec.arms === 4
      ? [arm(1, chestY - torsoH * 0.2, 0.78, false), arm(-1, chestY - torsoH * 0.2, 0.78, false)]
      : [];

  // Legs, or a wheel in a fork, or a hover reactor.
  const hipL = new THREE.Group();
  const hipR = new THREE.Group();
  const kneeL = new THREE.Group();
  const kneeR = new THREE.Group();
  let wheel: THREE.Group | null = null;
  let flame: THREE.Mesh | null = null;
  if (spec.locomotion === 'legs') {
    for (const [s, hp, kn] of [
      [1, hipL, kneeL],
      [-1, hipR, kneeR],
    ] as const) {
      hp.position.set(s * P.torso * 0.5, 0, 0);
      hips.add(hp);
      hp.add(ball(r * 1.3, mats.frame));
      hp.add(limb(thigh, r * 1.2, mats, true, true));
      kn.position.y = -thigh;
      hp.add(kn);
      const cap = ball(r * 1.3, mats.plate);
      cap.scale.z = 0.7;
      cap.position.z = r * 0.6;
      kn.add(cap);
      kn.add(ball(r * 1.1, mats.frame));
      kn.add(limb(shin - r * 0.5, r * 1.15, mats, false, true));
      const f = foot(r * 0.95, mats);
      f.position.y = -shin + r * 0.5;
      kn.add(f);
    }
  } else if (spec.locomotion === 'wheel') {
    // One big wheel in a fork under the hips: tyre, riveted rim, spokes, hub.
    const wr = legLen * 0.46;
    const axleY = wr - hips.position.y;
    const fork = new THREE.Group();
    hips.add(fork);
    for (const s of [-1, 1]) {
      const strut = plate(r * 1.4, -axleY, r * 0.9, mats.plate, r * 0.2);
      strut.position.set(s * (r * 2.4), axleY / 2, 0);
      fork.add(strut);
      const p = piston(-axleY * 0.8, r * 0.35, mats);
      p.position.set(s * r * 2.4, -r, -r * 1.1);
      fork.add(p);
      const cap = cyl(r * 0.9, r * 0.9, r * 0.5, mats.copper, 16);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(s * r * 3.2, axleY, 0);
      fork.add(cap);
    }
    const mudguard = new THREE.Mesh(
      new THREE.CylinderGeometry(
        wr * 1.12,
        wr * 1.12,
        r * 3.6,
        24,
        1,
        true,
        Math.PI / 2 - 1.1,
        2.2,
      ),
      mats.plate,
    );
    mudguard.material.side = THREE.DoubleSide;
    // Laid on its side, the arc over the top of the wheel.
    mudguard.rotation.z = Math.PI / 2;
    mudguard.position.y = axleY;
    fork.add(mudguard);
    wheel = new THREE.Group();
    wheel.position.y = axleY;
    fork.add(wheel);
    const tyre = new THREE.Mesh(
      new THREE.TorusGeometry(wr * 0.86, wr * 0.15, 14, 40),
      new THREE.MeshStandardMaterial({ color: 0x2a160c, roughness: 0.95 }),
    );
    tyre.rotation.y = Math.PI / 2;
    wheel.add(tyre);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(wr * 0.7, wr * 0.05, 8, 40), mats.plate);
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);
    for (let i = 0; i < 8; i++) {
      const spoke = cyl(r * 0.2, r * 0.2, wr * 1.4, mats.copper, 6);
      spoke.rotation.x = (i / 8) * Math.PI;
      wheel.add(spoke);
    }
    const hub = cyl(r * 1.2, r * 1.2, r * 3, mats.frame, 16);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);
    const hr = rivetRing(r * 0.9, 6, r * 0.15, mats.rivet, r * 1.5);
    hr.rotation.y = Math.PI / 2;
    wheel.add(hr);
  } else {
    // Hover: a reactor pod under the hips, a ribbed nozzle, and fire pointing at the ground.
    const pod = new THREE.Group();
    hips.add(pod);
    const bell = cyl(P.torso * 0.75, P.torso * 0.4, legLen * 0.28, mats.plate, 24);
    bell.position.y = -legLen * 0.15;
    pod.add(bell);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(P.torso * (0.72 - i * 0.1), r * 0.3, 8, 24),
        i % 2 ? mats.copper : mats.frame,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -legLen * (0.06 + i * 0.08);
      pod.add(ring);
    }
    const nozzle = cyl(P.torso * 0.3, P.torso * 0.42, legLen * 0.12, mats.dark, 20, true);
    nozzle.material.side = THREE.DoubleSide;
    nozzle.position.y = -legLen * 0.33;
    pod.add(nozzle);
    const core = new THREE.MeshBasicMaterial({ color: 0xffc060 });
    glowExtra.push(core);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(P.torso * 0.32, 20), core);
    disc.rotation.x = Math.PI / 2;
    disc.position.y = -legLen * 0.3;
    pod.add(disc);
    const fireMat = new THREE.MeshBasicMaterial({
      color: 0xff7a2a,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    glowExtra.push(fireMat);
    flame = new THREE.Mesh(
      new THREE.ConeGeometry(P.torso * 0.42, legLen * 0.24, 20, 1, true),
      fireMat,
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -legLen * 0.5;
    pod.add(flame);
    // Small fins round the pod, as on a drone.
    for (let i = 0; i < 4; i++) {
      const f = plate(r * 0.4, legLen * 0.2, P.torso * 0.35, mats.plate, r * 0.1);
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      f.position.set(Math.cos(a) * P.torso * 0.7, -legLen * 0.22, Math.sin(a) * P.torso * 0.7);
      f.rotation.y = -a;
      pod.add(f);
    }
    const light = new THREE.PointLight(0xff8a3a, 0.6, 1.2, 2);
    light.position.y = -legLen * 0.6;
    pod.add(light);
    hips.position.y = legLen * 0.75;
  }

  const joints: RobotJoints = {
    hips,
    spine,
    neck,
    head,
    shoulderL,
    shoulderR,
    elbowL,
    elbowR,
    hipL,
    hipR,
    kneeL,
    kneeR,
  };
  buildCloth(spec, joints, mats, neckR, P.shoulder, P.torso * 0.92);
  glow.push(...glowExtra);

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const hipsY = hips.position.y;
  const flicker = glow.filter((m): m is THREE.MeshBasicMaterial => 'color' in m);
  const base = flicker.map((m) => m.color.clone());

  return {
    group,
    joints,
    wheel,
    plate: mats.plate,
    update(t: number, walk: number) {
      const pose = walkPose(t * 5, walk);
      hipL.rotation.x = -pose.hipL;
      hipR.rotation.x = -pose.hipR;
      kneeL.rotation.x = pose.kneeL;
      kneeR.rotation.x = pose.kneeR;
      shoulderL.rotation.x = pose.shoulderL;
      shoulderR.rotation.x = pose.shoulderR;
      elbowL.rotation.x = pose.elbow;
      elbowR.rotation.x = pose.elbow;
      // The lower pair swings against the upper.
      lowerArms.forEach((a, i) => {
        a.sh.rotation.x = -(i === 0 ? pose.shoulderL : pose.shoulderR) * 0.8;
        a.el.rotation.x = pose.elbow - 0.9;
      });
      const breath = (1 - walk) * 0.004 * Math.sin(t * 1.6);
      if (spec.locomotion === 'legs') {
        hips.position.y = hipsY + pose.bob + breath;
        spine.rotation.z = pose.sway;
      } else if (spec.locomotion === 'wheel') {
        // Rolls: the wheel turns with the pace, the body leans into it.
        if (wheel) wheel.rotation.x = t * 6 * walk;
        hips.rotation.x = 0.12 * walk;
        hips.position.y = hipsY + breath;
      } else {
        // Hovers: a slow float, a little lean when moving, the fire flickering.
        hips.position.y = hipsY + 0.03 * Math.sin(t * 2.2) + breath;
        hips.rotation.x = 0.1 * walk;
        spine.rotation.z = pose.sway * 0.5;
        if (flame) flame.scale.set(1, 0.85 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7), 1);
      }
      head.rotation.y = (1 - walk) * 0.35 * Math.sin(t * 0.4);
      // Eyes and gauges breathe like embers.
      const k = 0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
      flicker.forEach((m, i) => {
        m.color.copy(base[i]).multiplyScalar(k);
      });
    },
    dispose() {
      group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && mesh.geometry !== RIVET) mesh.geometry.dispose();
      });
      for (const m of [...mats.all, ...glow]) m.dispose();
    },
  };
}
