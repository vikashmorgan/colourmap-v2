/**
 * The small houses of the jungle side (docs/specs/drive-space.md, "The jungle side"), stacked by the
 * hundred on hanging rocks and on the mine's ledges. Asked 2026-12-24: "it builds itself like
 * favelas with jungles on it, made of that material that's between the city and the rock, so that it
 * all feels like it's blending into one". Six shapes, each drawn once for a whole neighbourhood.
 */

import * as THREE from 'three';
import type { House } from '@/lib/art/jungle-city';
import { Forge } from './copper';
import { carved, STAND, Yard } from './jungle-stone';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Little lit windows and a door on the side facing +z, and a few on the others. */
function openings(c: Forge, w: number, h: number, d: number, y: number, door: boolean) {
  // From far off a wall shows one light, not its frame.
  if (c.coarse) {
    for (const a of [0, 1, 2, 3])
      c.at(0, 0, 0, (a * Math.PI) / 2, () => {
        const lit = new THREE.PlaneGeometry(2.6, 3);
        lit.translate(a % 2 ? 1.4 : -2, y + h * 0.55, (a % 2 ? w : d) / 2 + 0.15);
        c.add(lit, 'window');
      });
    return;
  }
  const pane = (x: number, up: number, z: number, wide: number, tall: number, side: boolean) => {
    c.box(side ? [0.5, tall, wide] : [wide, tall, 0.5], [x, up, z], 'window');
    c.box(side ? [1.2, 0.5, wide + 0.9] : [wide + 0.9, 0.5, 1.2], [x, up + tall, z], 'burnt');
  };
  for (const x of [-0.27, 0.27]) pane(x * w, y + h * 0.5, d / 2, 1.7, 2.5, false);
  if (door) pane(0, y, d / 2, 2.1, 4.2, false);
  pane(w / 2, y + h * 0.46, d * 0.12, 1.7, 2.4, true);
  pane(-w / 2, y + h * 0.46, -d * 0.1, 1.7, 2.4, true);
}

/** The six shapes, about 12 m wide, standing on 0 with a root of rock below. */
const SHAPES: ((y: Yard) => void)[] = [
  // A cube with a flat roof and a wall round it.
  ({ stone: s, copper: c }) => {
    s.box([12, 17, 12], [0, -7, 0], 'sand', { plate: 5 });
    s.box([13, 1.2, 13], [0, 10, 0], 'burnt');
    for (const e of [-1, 1]) {
      s.box([13, 1.6, 1], [0, 11, e * 6], 'copper');
      s.box([1, 1.6, 13], [e * 6, 11, 0], 'copper');
    }
    openings(c, 12, 10, 12, 0.5, true);
  },
  // Two cubes grown through each other, as pyrite does.
  ({ stone: s, copper: c }) => {
    s.box([11, 19, 11], [-1.5, -7, 0], 'copper', { plate: 5 });
    s.box([8, 22, 8], [4, -5, 3.4], 'sand', { plate: 4 });
    s.box([11.8, 1, 11.8], [-1.5, 12, 0], 'burnt');
    s.box([8.8, 1, 8.8], [4, 17, 3.4], 'burnt');
    c.at(-1.5, 0, 0, 0, () => openings(c, 11, 11, 11, 0.5, true));
    c.at(4, 9, 3.4, 0, () => openings(c, 8, 7, 8, 0.5, false));
  },
  // A tall one with a copper lid and a lamp.
  ({ stone: s, copper: c }) => {
    s.box([9.5, 30, 9.5], [0, -7, 0], 'sand', { taper: 0.93, plate: 5 });
    carved(s, [9.2, 2.4, 9.2], [0, 19, 0], 'copper');
    openings(c, 9, 10, 9, 0.5, true);
    openings(c, 9, 8, 9, 10, false);
    c.turned(Forge.curve(5.6, 0.7, 0, Math.PI / 2, 6), [0, 23, 0], 'copper', { seg: 14 });
    c.shaft([0.4, 0.1, 5], [0, 26.6, 0], 'copper', { seg: 5 });
  },
  // A vault: a barrel of copper over a stone room.
  ({ stone: s, copper: c }) => {
    s.box([14, 15, 11], [0, -7, 0], 'copper', { plate: 5 });
    const lid = new THREE.CylinderGeometry(5.7, 5.7, 14.6, 14, 2, false, 0, Math.PI);
    lid.rotateZ(Math.PI / 2);
    lid.rotateX(-Math.PI / 2);
    lid.translate(0, 8, 0);
    c.add(lid, 'copper');
    openings(c, 14, 8, 11, 0.5, true);
  },
  // A drum with a round window and a dome.
  ({ stone: s, copper: c }) => {
    s.shaft([7.2, 6.6, 18], [0, -7, 0], 'sand', { seg: 16, plate: 5 });
    c.hoop(6.8, 0.5, 11, 'burnt', 0, Math.PI * 2, 16);
    c.turned(Forge.curve(6.7, 0.9, 0, Math.PI / 2, 7), [0, 11, 0], 'copper', { seg: 18 });
    c.shaft([0.5, 0.1, 4.5], [0, 16.6, 0], 'sand', { seg: 5 });
    for (const a of [0, 2.1, 4.2])
      c.at(0, 0, 0, a, () => c.at(0, 5, 6.7, STAND, () => c.pane(1.9, 0.4, 12)));
  },
  // The same, its dome gold: one here and there.
  ({ stone: s, copper: c }) => {
    s.shaft([9, 8.4, 20], [0, -7, 0], 'sand', { seg: 20, plate: 5 });
    c.shaft([7.6, 7.6, 3], [0, 13, 0], 'window', { seg: 16 });
    s.round(10, () => s.box([1, 3.2, 1], [8, 13, 0], 'burnt'));
    s.shaft([8.8, 8.8, 1], [0, 16, 0], 'burnt', { seg: 20 });
    c.gilded(() => {
      c.turned(Forge.curve(8.4, 0.95, 0, Math.PI / 2, 9), [0, 17, 0], 'copper', { seg: 24 });
      c.shaft([0.7, 0.1, 7], [0, 24.6, 0], 'copper', { seg: 6 });
    });
    c.at(0, 6, 8.5, STAND, () => c.pane(2.6, 0.4, 14));
  },
];

/** Limewash, bare stone, terracotta, old green, rust: what the walls have been painted with. */
const WASH: [number, number, number][] = [
  [1.35, 1.28, 1.12],
  [1, 0.95, 0.88],
  [1.32, 0.8, 0.56],
  [0.82, 0.98, 0.72],
  [1.1, 1.0, 0.8],
  [1.02, 0.6, 0.42],
];

/** Draws a neighbourhood of houses, in a handful of drawings. */
function drawn(list: House[], coarse: boolean): THREE.Group {
  const g = new THREE.Group();
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  SHAPES.forEach((build, kind) => {
    const mine = list.filter((h) => h.kind === kind);
    if (!mine.length) return;
    const y = new Yard(coarse);
    build(y);
    const parts: THREE.Mesh[] = [];
    y.finish().group.traverse((m) => {
      if (m instanceof THREE.Mesh) parts.push(m);
    });
    for (const part of parts) {
      const m = new THREE.InstancedMesh(part.geometry, part.material, mine.length);
      m.layers.mask = part.layers.mask;
      const lit = part.userData.light === true;
      mine.forEach((h, i) => {
        o.position.set(h.x, h.y, h.z);
        o.rotation.set(0, h.turn, 0);
        o.scale.set(h.s, h.s * h.tall, h.s);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        // No two walls the same: bleached, rusted, gone green; a window here and there is dark.
        const k = h.tint;
        if (lit) c.setScalar(k < 0.22 ? 0.12 : 0.75 + 0.5 * k);
        else
          c.setRGB(...WASH[Math.floor(k * 997) % WASH.length]).multiplyScalar(
            0.8 + 0.4 * ((k * 13) % 1),
          );
        m.setColorAt(i, c);
      });
      m.computeBoundingSphere();
      g.add(m);
    }
  });
  return g;
}
/** A neighbourhood of houses round a middle: whole within `near` metres of it, plain beyond. */
export function houses(
  list: House[],
  middle: THREE.Vector3,
  near: number,
  light = false,
): THREE.LOD {
  const all = new THREE.LOD();
  all.position.copy(middle);
  for (const coarse of light ? [true] : [false, true]) {
    const g = drawn(list, coarse);
    g.position.copy(middle).negate();
    all.addLevel(g, coarse && !light ? near : 0, 0.05);
  }
  all.userData.houses = list.length;
  return all;
}
export const HOUSE_KINDS = SHAPES.length;
/** Where a lamp hangs on a house, if it has one. */
export const lampOf = (h: House) =>
  V(h.x + Math.sin(h.turn) * 8 * h.s, h.y + 6 * h.s, h.z + Math.cos(h.turn) * 8 * h.s);
