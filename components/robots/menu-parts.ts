/**
 * What the menu on the machine is put together from (docs/specs/drive-robot-builder.md): bolted plates,
 * shelves, name tags and paint cans, photographed from the same metal and paint as the robot it is for.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bead, hang, ring, type Shop, type Site, shop, slab, type Tone, turned } from './kit';
import { drawMachine, dullPaint, type MachineSize, onceDrawn, workshopLight } from './machine';

/** One pixel (m). */
const M = 0.001;

interface Desk {
  site: Site;
  p: Shop;
  t: Tone;
  /** A place in the picture, from its middle (pixels). */
  at(x: number, y: number, z?: number): THREE.Vector3;
}
/** A plate with cut corners, `w` by `h`, its middle at x, y. */
function plate(
  { site, at }: Desk,
  [w, h]: [number, number],
  corner: number,
  deep: number,
  m: THREE.Material,
  { bevel = 2.4, z = 0, hole = 0 } = {},
) {
  const line = (k: THREE.Path, a: number, b: number, c: number) => {
    const pts: [number, number][] = [
      [-a + c, b],
      [a - c, b],
      [a, b - c],
      [a, -b + c],
      [a - c, -b],
      [-a + c, -b],
      [-a, -b + c],
      [-a, b - c],
    ];
    pts.forEach(([x, y], i) => {
      const q = at(x, y);
      if (i) k.lineTo(q.x, q.y);
      else k.moveTo(q.x, q.y);
    });
    k.closePath();
  };
  const shape = new THREE.Shape();
  line(shape, w / 2 - bevel, h / 2 - bevel, corner);
  if (hole) {
    const inside = new THREE.Path();
    line(inside, w / 2 - bevel - hole, h / 2 - bevel - hole, corner - hole * 0.4);
    shape.holes.push(inside);
  }
  const o = slab(site, site.g, shape, deep * M, m, bevel * M);
  o.position.z = z * M;
  return o;
}
function screw({ site, p, t, at }: Desk, x: number, y: number, z: number, r = 3.2) {
  const o = hang(site.g, at(x, y, z));
  bar(site, o, r * M, 0, 2 * M, p.worn(t.trim), 20);
  const slot = mesh(new THREE.BoxGeometry(r * 1.5 * M, 0.8 * M, 0.6 * M), p.worn('#1a110b'), o);
  slot.position.z = 1.9 * M;
  slot.rotation.z = x * 1.7 + y;
}
const CREAM = '#c2b394';
const DARK = '#2c211a';

type Piece = { w: number; h: number; make(d: Desk): void };
/** A plate of the top row; `seed` moves it through the paint, so that no two are chipped alike. */
const areaPlate = (seed: number, on = false): Piece => ({
  w: 92,
  h: 72,
  make(d) {
    const { p, t } = d;
    if (on) plate(d, [90, 70], 13, 1, p.glow('#ff9a2e', 1.5), { bevel: 0.8 });
    const skin = p.worn(on ? CREAM : t.plate, on || t.painted);
    const o = plate(d, [84, 64], 11, 7, skin, { z: 4 });
    o.geometry.translate(seed * 0.31, seed * 0.17, 0);
    o.position.x = -seed * 0.31;
    o.position.y = -seed * 0.17;
    for (const x of [-33, 33]) for (const y of [-23, 23]) screw(d, x, y, 13);
  },
});
/** A plate for words of any length: its corners stay, its middle is stretched. */
const wordPlate = (color: (t: Tone) => string, painted: (t: Tone) => boolean): Piece => ({
  w: 120,
  h: 44,
  make(d) {
    plate(d, [118, 42], 7, 6, d.p.worn(color(d.t), painted(d.t)));
    for (const x of [-51, 51]) screw(d, x, 0, 8, 2.4);
  },
});
const tag = (color: string, on: boolean): Piece => ({
  w: 120,
  h: 34,
  make(d) {
    if (on) plate(d, [119, 33], 6, 1, d.p.glow('#ff9a2e', 1.5), { bevel: 0.6 });
    plate(d, [115, 29], 5, 2.4, d.p.worn(color), { bevel: 1.2, z: 2 });
    for (const x of [-52, 52]) screw(d, x, 0, 6, 1.9);
  },
});

const PIECES = {
  area0: areaPlate(0.4),
  area1: areaPlate(1.7),
  area2: areaPlate(2.9),
  areaOn: areaPlate(4.2, true),
  title: wordPlate(
    () => CREAM,
    () => true,
  ),
  button: wordPlate(
    () => DARK,
    () => false,
  ),
  main: wordPlate(
    (t) => t.plate,
    (t) => t.painted,
  ),
  tag: tag(DARK, false),
  tagOn: tag(CREAM, true),
  /** The glass eye of an area. */
  eye: {
    w: 30,
    h: 30,
    make(d) {
      const o = hang(d.site.g, d.at(0, 0, 4));
      turned(
        d.site,
        o,
        [
          [0.0145, -0.004],
          [0.0145, 0.004],
          [0.013, 0.007],
          [0.0105, 0.005],
          [0.0105, 0],
        ],
        d.p.worn('#2b211a'),
      );
      ring(d.site, o, 0.0126, 0.0009, 0.0068, d.p.worn(d.t.trim));
      const glass = bead(d.site, o, 0.0112, new THREE.Vector3(0, 0, -0.002), d.p.black());
      glass.scale.z = 0.7;
    },
  },
  /** A shelf and the wall over it: it goes on to the side, and the next one under it. */
  shelf: {
    w: 256,
    h: 136,
    make(d) {
      plate(d, [400, 300], 1, 2, d.p.worn('#2b2019'), { z: -60 });
      for (const x of [-96, -32, 32, 96]) {
        const o = hang(d.site.g, d.at(x, -100, -48), new THREE.Vector3(0, 1, 0));
        bar(d.site, o, 2.4 * M, 0, 0.2, d.p.worn('#17100c'), 16);
      }
      const g = hang(d.site.g, d.at(0, -47, 0));
      g.rotation.x = 0.26;
      const o = mesh(new THREE.BoxGeometry(0.4, 0.034, 0.05), d.p.worn(d.t.plate, d.t.painted), g);
      o.position.set(0, -0.005, -0.025);
    },
  },
  /** A can of white paint: the page gives it its colour. */
  can: {
    w: 56,
    h: 60,
    make(d) {
      const g = hang(d.site.g, d.at(0, -25, 0), new THREE.Vector3(0, 1, 0.42));
      const white = d.p.worn('#f4efe6', false, 0.6);
      white.metalness = 0;
      turned(
        d.site,
        g,
        [
          [0, 0],
          [0.021, 0],
          [0.021, 0.04],
          [0.023, 0.042],
          [0.02, 0.043],
          [0.0195, 0.037],
          [0, 0.037],
        ],
        white,
      );
    },
  },
} satisfies Record<string, Piece>;
export type MenuPiece = keyof typeof PIECES;
export const MENU_PIECES = Object.keys(PIECES) as MenuPiece[];

/** One piece in 3D, a pixel of the page to a millimetre, its middle at 0, 0, 0. */
export function buildPiece(kind: MenuPiece, p: Shop, t: Tone): THREE.Group {
  const g = new THREE.Group();
  const at = (x: number, y: number, z = 0) => new THREE.Vector3(x * M, y * M, z * M);
  (PIECES[kind] as Piece).make({ site: { p, g, t }, p, t, at });
  return g;
}

/** The pieces as pictures, in the paint of this robot: all of them, or only these `kinds`. */
export function menuPieces<K extends MenuPiece = MenuPiece>(
  tone: Tone,
  ratio = 2,
  kinds: readonly K[] = MENU_PIECES as K[],
): Record<K, string> {
  const canvas = document.createElement('canvas');
  return onceDrawn(canvas, { w: 1, h: 1, ratio }, (r, env) => {
    const p = shop(env, true, tone.chrome);
    const scene = new THREE.Scene();
    const sun = workshopLight(scene, env);
    r.shadowMap.enabled = true;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(1024);
    Object.assign(sun.shadow.camera, {
      left: -0.16,
      right: 0.16,
      top: 0.16,
      bottom: -0.16,
      far: 4,
    });
    sun.shadow.normalBias = 0.0005;
    const done = kinds.map((kind) => {
      const { w, h } = PIECES[kind];
      const g = buildPiece(kind, p, tone);
      g.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
      });
      scene.add(g);
      return { kind, w, h, g };
    });
    dullPaint(scene);
    for (const d of done) d.g.visible = false;
    return Object.fromEntries(
      done.map(({ kind, w, h, g }) => {
        g.visible = true;
        r.setSize(w, h, false);
        const cam = new THREE.OrthographicCamera(
          (-w / 2) * M,
          (w / 2) * M,
          (h / 2) * M,
          (-h / 2) * M,
          0.01,
          4,
        );
        cam.position.z = 1;
        r.render(scene, cam);
        g.visible = false;
        return [kind, canvas.toDataURL('image/webp', 0.9)];
      }),
    ) as Record<K, string>;
  });
}

/** Draws the machine on its canvas and hands over the pieces of the menu, all in one paint. */
export function drawMenu(canvas: HTMLCanvasElement, size: MachineSize, tone: Tone) {
  const ratio = Math.min(2.5, window.devicePixelRatio || 1);
  drawMachine(canvas, size, tone, ratio);
  return menuPieces(tone, ratio);
}
