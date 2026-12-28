/**
 * The machine a robot holds in its hands (docs/specs/drive-robot-builder.md): a menu, or a map, is its
 * screen. Asked 2026-12-27: "a feeling of having … an object that you show". It is made like the robots, in
 * the paint of the one that holds it, for any width and height; what is on the screen is the page's own.
 *
 *   const at = layoutOf({ w: 390, h: 480, head: 92, foot: 28 }); // where the screen is, in pixels
 *   drawMachine(canvas, { w: 390, h: 480, head: 92, foot: 28 }, tone); // once, and when these change
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh } from '@/components/pirates/paint';
import { EARS } from './ears';
import { bar, bead, hang, pipe, ring, type Shop, type Site, shop, slab, type Tone } from './kit';

/** The size of the whole machine, and how high the strips over and under its screen are (pixels). */
export interface MachineSize {
  w: number;
  h: number;
  head: number;
  foot: number;
  /** How far its body stays from the sides of its picture, where its ears stick out; 34 shows all of them. */
  side?: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Over the body: room for the aerial. */
const OVER = 34;
/** Its frame round the screen. */
const FRAME = 16;

/** Where a page puts things on it (pixels from the top left of its picture). */
export function layoutOf({ w, h, head, foot, side = 14 }: MachineSize): {
  screen: Rect & { r: number };
  /** For a title, or a row of buttons. */
  head: Rect;
  /** For one button. */
  foot: Rect;
} {
  const x = side + FRAME;
  const top = OVER + head;
  const low = h - foot;
  return {
    screen: { x, y: top, w: w - 2 * x, h: low - top, r: 16 },
    head: { x: side + 8, y: OVER + 16, w: w - 2 * (side + 8), h: head - 28 },
    foot: { x: side + 44, y: low + 10, w: w - 2 * (side + 44), h: foot - 18 },
  };
}

/** One pixel (m). */
const M = 0.001;

/** The machine in 3D, a pixel of its picture to a millimetre, its middle at 0, 0, 0. */
export function buildMachine(
  size: MachineSize,
  p: Shop,
  t: Tone,
  /** Whole, with a lit screen and without thumbs, to be held by a robot in a scene. */
  whole = false,
): THREE.Group {
  const { w, h, side: margin = 14 } = size;
  const { screen: s } = layoutOf(size);
  const g = new THREE.Group();
  const site: Site = { p, g, t };
  const X = (x: number) => (x - w / 2) * M;
  const Y = (y: number) => (h / 2 - y) * M;
  const at = (x: number, y: number, z = 0) => new THREE.Vector3(X(x), Y(y), z * M);
  const [paint, iron, trim] = [p.worn(t.plate, t.painted), p.worn(t.dark), p.worn(t.trim)];
  const [second, rubber] = [p.worn(t.second, t.painted), p.pad('#2a1d15')];

  /** A box with round corners, as an outline or as a hole in one. */
  const box = <P extends THREE.Path>(path: P, r: Rect, q: number): P => {
    const [a, b, c, d] = [X(r.x), Y(r.y + r.h), X(r.x + r.w), Y(r.y)];
    const k = q * M;
    path.moveTo(a + k, b);
    path.absarc(c - k, b + k, k, -Math.PI / 2, 0, false);
    path.absarc(c - k, d - k, k, 0, Math.PI / 2, false);
    path.absarc(a + k, d - k, k, Math.PI / 2, Math.PI, false);
    path.absarc(a + k, b + k, k, Math.PI, Math.PI * 1.5, false);
    return path;
  };
  const grown = (r: Rect, k: number): Rect => ({
    x: r.x - k,
    y: r.y - k,
    w: r.w + 2 * k,
    h: r.h + 2 * k,
  });
  const cut = (shape: THREE.Shape, z: number, deep: number, m: THREE.Material, bevel: number) => {
    const o = slab(site, g, shape, deep * M, m, bevel * M);
    o.position.z = z * M;
    return o;
  };
  const screw = (x: number, y: number, z: number, r = 4) => {
    const o = hang(g, at(x, y, z));
    bar(site, o, r * M, 0, 2.4 * M, trim, 20);
    const slot = mesh(new THREE.BoxGeometry(r * 1.5 * M, 0.9 * M, 0.6 * M), iron, o);
    slot.position.z = 2.3 * M;
    slot.rotation.z = x * 1.7 + y;
  };
  /** A hose with rings. */
  const hose = (line: THREE.Vector3[], r: number) => {
    pipe(site, g, line, r * M, rubber);
    const curve = new THREE.CatmullRomCurve3(line);
    const n = Math.round(curve.getLength() / (r * 1.25 * M));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      ring(
        site,
        hang(g, curve.getPointAt(u), curve.getTangentAt(u)),
        r * M,
        r * 0.3 * M,
        0,
        rubber,
      );
    }
  };

  const [left, right, top, low] = [margin, w - margin, OVER, h - 6];
  const seam = s.y - 11;

  // The lower body, a frame round the screen.
  const body = box(
    new THREE.Shape(),
    { x: left + 6, y: seam - 20, w: right - left - 12, h: low - seam + 20 },
    30,
  );
  body.holes.push(box(new THREE.Path(), s, s.r));
  cut(body, 0, 24, paint, 5);
  const rim = box(new THREE.Shape(), grown(s, 7), s.r + 6);
  rim.holes.push(box(new THREE.Path(), grown(s, -1), s.r));
  cut(rim, 28, 4, iron, 1.6);
  for (let y = s.y + 34; y < s.y + s.h - 20; y += 64)
    for (const x of [left + 10, right - 10]) screw(x, y, 28, 3.2);

  // The upper part stands out over it: shoulders, and a dip between them.
  const mid = w / 2;
  const cowl = (inset: number) => {
    const [a, b, y0, y1] = [left + inset, right - inset, top + inset, seam - inset];
    const c = new THREE.Shape();
    const to = (x: number, y: number): [number, number] => [X(x), Y(y)];
    c.moveTo(...to(a + 8, y1));
    c.lineTo(...to(a, y1 - 8));
    c.lineTo(...to(a, y0 + 40));
    c.bezierCurveTo(...to(a + 2, y0 + 14), ...to(a + 34, y0 + 3), ...to(mid - 74, y0));
    c.lineTo(...to(mid - 58, y0 + 9));
    c.lineTo(...to(mid + 58, y0 + 9));
    c.lineTo(...to(mid + 74, y0));
    c.bezierCurveTo(...to(b - 34, y0 + 3), ...to(b - 2, y0 + 14), ...to(b, y0 + 40));
    c.lineTo(...to(b, y1 - 8));
    c.lineTo(...to(b - 8, y1));
    c.closePath();
    return c;
  };
  cut(cowl(3), 6, 40, paint, 8);
  // The trough its buttons lie in.
  const { head } = layoutOf(size);
  const trough = box(new THREE.Shape(), grown(head, 2), 10);
  trough.holes.push(box(new THREE.Path(), grown(head, -1), 8));
  cut(trough, 55, 2, iron, 1.4);
  cut(box(new THREE.Shape(), head, 8), 53, 2, p.worn('#241a14'), 0.4);
  // A brass hinge under it, from side to side.
  const pin = hang(g, at(left + 26, seam + 1, 32), new THREE.Vector3(1, 0, 0));
  bar(site, pin, 5 * M, 0, (right - left - 52) * M, trim, 20);
  for (let x = left + 40; x < right - 30; x += 46) {
    const knuckle = hang(g, at(x, seam + 1, 32), new THREE.Vector3(1, 0, 0));
    bar(site, knuckle, 7 * M, 0, 18 * M, iron, 20);
  }

  // Its ears and its aerial, and a hose down each side.
  const ear = Math.min(84, size.head * 0.9);
  for (const side of [-1, 1]) {
    const x = side < 0 ? left - 1 : right + 1;
    const o = hang(g, at(x, (top + seam) / 2 + 10, 20));
    EARS.speaker({ ...site, g: o }, o, side);
    const high = new THREE.Box3().setFromObject(o);
    o.scale.setScalar((ear * M) / (high.max.y - high.min.y));
    hose(
      [
        at(x + side * 1, seam - 6, -2),
        at(x + side * 7, seam + (low - seam) * 0.25, -4),
        at(x + side * 7, seam + (low - seam) * 0.7, -4),
        at(x - side * 2, low - 14, -4),
      ],
      6,
    );
  }
  const tip = at(left + 34, 8, 4);
  pipe(site, g, [at(left + 42, top + 16, 6), at(left + 37, top - 4, 5), tip], 1.7 * M, trim);
  bar(
    site,
    hang(g, at(left + 41, top + 12, 6), new THREE.Vector3(-0.15, 1, 0)),
    5 * M,
    0,
    10 * M,
    iron,
  );
  bead(site, g, 4.4 * M, tip, t.light ? p.glow(t.light, 1.6) : trim);

  if (whole) {
    cut(box(new THREE.Shape(), grown(s, 2), s.r), 10, 2, p.glow(t.light ?? '#e8a06a', 0.5), 0.4);
    cut(
      box(
        new THREE.Shape(),
        { x: left + 6, y: seam - 20, w: right - left - 12, h: low - seam + 20 },
        30,
      ),
      -12,
      8,
      iron,
      3,
    );
    return g;
  }
  // The thumbs of the robot that holds it.
  for (const side of [-1, 1]) {
    const from = side < 0 ? left - 16 : right + 16;
    const joints = [
      at(from, low - 2, 6),
      at(from - side * 10, low - 30, 34),
      at(from - side * 25, low - 52, 41),
      at(from - side * 38, low - 62, 38),
    ];
    joints.slice(1).forEach((b, i) => {
      const a = joints[i];
      const L = a.distanceTo(b);
      const o = hang(g, a, b.clone().sub(a));
      const r = (14 - i * 1.7) * M;
      bar(site, o, r, L * 0.1, L * 0.94, i === 1 ? second : paint, 28);
      bead(site, g, r * 0.86, b, iron);
    });
    bead(site, g, 10.6 * M, joints[3], rubber);
  }
  return g;
}

/** Flat paint under a room of lamps looks washed out, so it hardly mirrors anything. */
export function dullPaint(o: THREE.Object3D) {
  const done = new Set<THREE.Material>();
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    for (const k of [m.material].flat()) {
      if (done.has(k) || !(k instanceof THREE.MeshStandardMaterial)) continue;
      done.add(k);
      const glassy = k instanceof THREE.MeshPhysicalMaterial && k.clearcoat > 0;
      k.envMapIntensity *= k.metalness < 0.3 && !glassy ? 0.22 : 0.7;
    }
  });
}

/** The light of the workshop, for pictures of parts: a warm lamp from the upper left, and little else. */
export function workshopLight(scene: THREE.Scene, env: THREE.Texture) {
  scene.environment = env;
  scene.environmentIntensity = 0.32;
  const sun = new THREE.DirectionalLight('#ffcf9a', 3.1);
  sun.position.set(-0.8, 0.9, 1.5);
  scene.add(sun, sun.target);
  return sun;
}

/** Draws with a renderer of its own, which is gone afterwards: `ratio` pixels of the canvas to one of the page. */
export function onceDrawn<T>(
  canvas: HTMLCanvasElement,
  { w, h, ratio }: { w: number; h: number; ratio: number },
  draw: (r: THREE.WebGLRenderer, env: THREE.Texture) => T,
): T {
  const r = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  r.setPixelRatio(ratio);
  r.setSize(w, h, false);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const pmrem = new THREE.PMREMGenerator(r);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  try {
    return draw(r, env);
  } finally {
    env.dispose();
    pmrem.dispose();
    r.dispose();
    r.forceContextLoss();
  }
}

/** Draws the machine on a page's own 2D canvas, its screen left open. */
export function drawMachine(to: HTMLCanvasElement, size: MachineSize, tone: Tone, ratio = 2) {
  const { w, h } = size;
  const own = document.createElement('canvas');
  onceDrawn(own, { w, h, ratio }, (r, env) => {
    const scene = new THREE.Scene();
    const sun = workshopLight(scene, env);
    const half = (Math.max(w, h) / 2) * M * 1.1;
    r.shadowMap.enabled = true;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(2048);
    Object.assign(sun.shadow.camera, {
      left: -half,
      right: half,
      top: half,
      bottom: -half,
      far: 4,
    });
    sun.shadow.normalBias = 0.0008;
    const machine = buildMachine(size, shop(env, true, tone.chrome), tone);
    dullPaint(machine);
    machine.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
    });
    scene.add(machine);
    const cam = new THREE.PerspectiveCamera(14, w / h, 0.1, 20);
    cam.position.z = ((h / 2) * M) / Math.tan(THREE.MathUtils.degToRad(7)) + 0.02;
    r.render(scene, cam);
    to.width = own.width;
    to.height = own.height;
    to.getContext('2d')?.drawImage(own, 0, 0);
  });
}
