/**
 * What stands on the shelves of the menu (docs/specs/drive-robot-builder.md): the part itself, for every
 * choice there is. Their pictures are kept in public/robot-builder/parts, made by `photograph` too;
 * only your own robot is photographed while you look, because nobody else knows it.
 */

import * as THREE from 'three';
import { join } from '@/components/pirates/paint';
import { hang, lens, ring, shop, turned } from '@/components/robots/kit';
import { dullPaint, onceDrawn, workshopLight } from '@/components/robots/machine';
import { PACKS } from '@/components/robots/packs';
import {
  ALIEN_STARTS,
  DEFAULT_BUILD,
  hexOf,
  isCape,
  LIGHTS,
  type RobotBuild,
  STARTS,
  TRIMS,
  turnedInto,
} from '@/lib/art/robot-build';
import { bodyOf, buildRobot, toneOf } from './body';

/** A picture on a shelf, in pixels of the page. */
export const PICTURE = { w: 128, h: 108 };

/** Something to photograph: `base` is the height it is cut off at, by the shelf it stands behind (m). */
export interface Subject {
  what: THREE.Object3D;
  /** How high and how wide the picture is at least (m), so that what is small looks small. */
  high: number;
  base?: number;
  /** How far it is turned (radians). */
  turn: number;
}

const alone = (o: THREE.Object3D) => {
  o.removeFromParent();
  o.position.set(0, 0, 0);
  return o;
};

/** The head of a robot, on its neck, with what it wears. */
export function headOf(b: RobotBuild, env: THREE.Texture | null, fine = true): Subject {
  const { head } = bodyOf({ ...b, coat: 'none', back: 'none' }, env, fine);
  return { what: alone(head), high: 0.3, turn: -0.3 };
}

/** The whole robot, or what of it is over `base`. */
function robot(b: RobotBuild, env: THREE.Texture | null, fine: boolean, base?: number): Subject {
  const r = buildRobot(b, env, fine);
  // A cape falls into place first.
  const steps = isCape(b.back) ? 90 : 1;
  for (let i = 0; i < steps; i++) r.update(i / 60);
  return { what: r.group, high: base === undefined ? 1.8 : 1.06, base, turn: -0.35 };
}

/** The part that a choice stands for; null when there is nothing to put on the shelf. */
export function subjectOf(
  key: keyof RobotBuild | 'start',
  id: string,
  env: THREE.Texture | null,
  fine = true,
): Subject | null {
  if (key === 'start') {
    const start = [...STARTS, ...ALIEN_STARTS].find((s) => s.id === id);
    return start ? headOf({ ...start.build, place: 'plain' }, env, fine) : null;
  }
  const b = { ...DEFAULT_BUILD, [key]: id } as RobotBuild;
  const site = { p: shop(env, fine, b.finish === 'chrome'), t: toneOf(b) };
  switch (key) {
    case 'kind':
      return headOf(turnedInto(b, b.kind), env, fine);
    case 'shades':
      return headOf({ ...turnedInto(b, 'goblin'), shades: b.shades }, env, fine);
    case 'head':
    case 'size':
    case 'eyes':
    case 'ears':
    case 'mouth':
    case 'top':
    case 'bubble':
      return headOf(b, env, fine);
    case 'tilt':
      return headOf({ ...b, bubble: 'flat' }, env, fine);
    case 'chest':
    case 'finish': {
      const d = bodyOf(b, env, fine);
      d.head.removeFromParent();
      for (const arm of d.arms) arm.group.removeFromParent();
      return { what: alone(d.chest), high: 0.6, turn: -0.4 };
    }
    case 'arms':
    case 'forearms': {
      const [arm] = bodyOf(b, env, fine).arms;
      arm.low.rotation.x = -0.3;
      return key === 'arms'
        ? { what: alone(arm.group), high: 0.7, turn: 0.5 }
        : { what: alone(arm.low), high: 0.42, turn: 0.5 };
    }
    case 'build':
      return robot(b, env, fine);
    case 'coat':
      return robot({ ...b, arms: 'pistons' }, env, fine, 0.92);
    case 'cuffs':
      return robot({ ...b, coat: 'biker-road' }, env, fine, 0.92);
    case 'sign':
      return { ...robot({ ...b, coat: 'biker-road' }, env, fine, 0.92), turn: Math.PI - 0.3 };
    case 'star':
      return id === 'back'
        ? { ...robot({ ...b, coat: 'army-padded' }, env, fine, 0.92), turn: Math.PI - 0.3 }
        : robot(b, env, fine, 0.92);
    case 'cut':
    case 'cloth':
    case 'pads': {
      const ribbed = id === 'tobacco' || id === 'plum';
      const cut =
        key === 'cloth' ? (ribbed ? 'flared' : 'boots') : key === 'pads' ? 'straight' : b.cut;
      const d = bodyOf({ ...b, cut, pads: key === 'pads' ? b.pads : 'none' }, env, fine);
      d.chest.removeFromParent();
      return { what: d.root, high: 1.0, turn: -0.35 };
    }
    case 'back': {
      if (id === 'none') return null;
      if (isCape(b.back)) return { ...robot(b, env, fine, 0.62), high: 1.3, turn: Math.PI - 0.4 };
      const g = new THREE.Group();
      PACKS[id as keyof typeof PACKS]({ ...site, g }, true);
      return { what: join(g), high: 0.5, turn: Math.PI - 0.35 };
    }
    case 'trim': {
      // A ring of the metal, as it is round every eye and neck.
      const g = new THREE.Group();
      const metal = site.p.worn(hexOf(TRIMS, b.trim));
      const o = hang(g, new THREE.Vector3());
      turned(
        site,
        o,
        [
          [0.05, -0.02],
          [0.08, -0.02],
          [0.08, 0.012],
          [0.072, 0.02],
          [0.05, 0.02],
          [0.05, -0.02],
        ],
        metal,
      );
      ring(site, o, 0.065, 0.006, 0.02, metal);
      return { what: g, high: 0.2, turn: -0.5 };
    }
    case 'light': {
      const g = new THREE.Group();
      const light = hexOf(LIGHTS, b.light);
      const s = { ...site, g };
      const o = lens(s, g, new THREE.Vector3(), 0.06);
      if (light) ring(s, o, 0.054, 0.006, 0.02, site.p.glow(light, 1.7));
      return { what: g, high: 0.21, turn: -0.35 };
    }
    default:
      return null;
  }
}

/** Where the camera has to be for it: the box of the picture, its foot on the shelf (m). */
export function frameOf(s: Subject) {
  s.what.rotation.y = s.turn;
  s.what.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(s.what, true);
  const base = s.base ?? box.min.y;
  const wide = (box.max.x - box.min.x) * 1.04;
  // A little air over it; what is wide decides how big it is then.
  const high = Math.max(s.high, (box.max.y - base) * 1.05, (wide * PICTURE.h) / PICTURE.w);
  return { x: (box.min.x + box.max.x) / 2, base, high, wide: (high * PICTURE.w) / PICTURE.h, box };
}

/** Pictures of any number of subjects, `ratio` pixels of the picture to one of the page. */
export function photograph(
  subjects: ((env: THREE.Texture) => Subject)[],
  { ratio = 2, type = 'image/webp' } = {},
): string[] {
  const canvas = document.createElement('canvas');
  return onceDrawn(canvas, { ...PICTURE, ratio }, (r, env) =>
    subjects.map((make) => {
      const scene = new THREE.Scene();
      workshopLight(scene, env);
      const s = make(env);
      dullPaint(s.what);
      scene.add(s.what);
      const { x, base, high, wide } = frameOf(s);
      const cam = new THREE.OrthographicCamera(-wide / 2, wide / 2, high, 0, 0.1, 20);
      cam.position.set(x, base, 8);
      r.render(scene, cam);
      return canvas.toDataURL(type, 0.86);
    }),
  );
}
