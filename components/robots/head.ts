/**
 * A robot's head put together from parts (docs/specs/drive-robot-heads.md). Asked 2026-12-26: "work on
 * different elements that then you can combine for different robots to do cool shit."
 *
 *   const head = robotHead({ skull: 'boiler', face: 'lone', ears: 'speaker', tone: 'pirate' }, env);
 *   body.add(head.group); // metres; the skull's middle at 0, 0, 0, facing +z
 *   head.update(t); // turns what turns
 */

import * as THREE from 'three';
import { letGo, V } from '@/components/dali/solids';
import { join, mesh } from '@/components/pirates/paint';
import { type DomeKind, putDome } from './domes';
import { EARS, type EarKind } from './ears';
import { FACES, type FaceKind } from './faces';
import { JAW_WINS, JAWS, type JawKind } from './jaws';
import { beside, hang, type Shop, type Site, shop, type Tone } from './kit';
import { type LampKind, putLamp } from './lamps';
import { NECKS, type NeckKind } from './necks';
import { cropped, SKULLS, type SkullKind, shorten, skullSkin, under, type Window } from './skulls';
import { TONES, type ToneKind } from './tones';
import { TOPS, type TopKind } from './tops';

export interface Recipe {
  skull: SkullKind;
  face: FaceKind;
  /** The same on both sides, or [on its right, on its left]; null leaves a side bare. */
  ears?: EarKind | [EarKind | null, EarKind | null];
  /** How big they are; 1 is about as high as the face. */
  earSize?: number;
  jaw?: JawKind;
  /** Without the part under the eyes: a smaller head. Works on every skull; it has no mouth then. */
  short?: boolean;
  /** A glass dome where its top was, empty or with somebody in it. Works on every skull; no tops then. */
  glass?: DomeKind;
  neck?: NeckKind;
  tops?: TopKind[];
  tone: ToneKind | Tone;
}

/** A head that is only a lamp: no eyes, no ears, nothing else on it. */
export interface LampRecipe {
  lamp: LampKind;
  neck?: NeckKind;
  tone: ToneKind | Tone;
}

export interface RobotHead {
  group: THREE.Group;
  /** Turns the wheels to second `t`. */
  update(t: number): void;
  dispose(): void;
}

/** An ear on a skull, looking out from it. */
export function putEar(s: Site, kind: EarKind, side: number, at: THREE.Vector3, size = 1) {
  const o = new THREE.Group();
  o.position.copy(at);
  o.rotation.y = (side * Math.PI) / 2;
  o.scale.setScalar(size);
  s.g.add(o);
  EARS[kind]({ ...s, g: o }, o, side);
  return o;
}

export function robotHead(
  r: Recipe | LampRecipe,
  env: THREE.Texture | null,
  fine = true,
  p: Shop = shop(env, fine),
): RobotHead {
  const g = new THREE.Group();
  const t = typeof r.tone === 'string' ? TONES[r.tone] : r.tone;
  if ('lamp' in r) {
    if (r.neck) NECKS[r.neck]({ p, g, t }, g);
    putLamp({ p, g, t }, r.lamp, V(0, -0.108, -0.012), 1.18);
    return finish(g);
  }
  const full = r.glass ? cropped(SKULLS[r.skull]) : SKULLS[r.skull];
  const k = r.short ? shorten(full) : full;
  // A short head sits lower, so that it stands on the same neck.
  const top = hang(g, V(0, r.short ? Math.min(under(full), -0.1) - under(k) : 0, 0));
  const s: Site = { p, g: top, t };
  const jaw = r.short ? undefined : r.jaw;
  const look = { on: k.whole, y: k.eye, k: k.size };
  const face = FACES[r.face];
  const wins = [face.win?.(look), jaw && JAW_WINS[jaw]?.(k.mouth)].filter((w) => !!w) as Window[];
  const win: Window | null = wins.length ? (x, y) => Math.min(...wins.map((w) => w(x, y))) : null;
  mesh(skullSkin(s, k, win), p.skin(t.painted), top);
  k.more?.(s);
  k.below?.(s);
  face.more(s, look);
  if (jaw) JAWS[jaw](s, k.whole, k.mouth);
  if (r.neck) NECKS[r.neck]({ ...s, g }, g);
  for (const top of r.glass ? [] : (r.tops ?? [])) TOPS[top](s, k);
  if (r.glass) putDome(s, k, r.glass);
  const [y, z] = k.ear;
  [r.ears].flat().length &&
    [-1, 1].forEach((side, i) => {
      const kind = Array.isArray(r.ears) ? r.ears[i] : r.ears;
      if (!kind) return;
      const x = beside(k.whole, side, y, z) - 0.001;
      putEar(s, kind, side, V(side * x, y, z), r.earSize ?? 1);
    });
  return finish(g);
}

/** Joins what stands still, and each thing that turns, and keeps hold of what turns. */
export function finish(g: THREE.Group): RobotHead {
  const wheels: THREE.Group[] = [];
  g.traverse((o) => {
    if (o.userData.spin !== undefined) wheels.push(o as THREE.Group);
  });
  for (const w of wheels) join(w);
  join(g);
  const from = wheels.map((w) => w.rotation.z);
  return {
    group: g,
    update(time) {
      wheels.forEach((w, i) => {
        w.rotation.z = from[i] + w.userData.spin * time;
      });
    },
    dispose: () => letGo(g),
  };
}

/** One part on its own, for a picture of it. */
export function lonePart(
  build: (s: Site) => void,
  tone: ToneKind,
  env: THREE.Texture | null,
  fine = true,
) {
  const g = new THREE.Group();
  build({ p: shop(env, fine), g: hang(g, V(0, 0, 0)), t: TONES[tone] });
  return finish(g);
}
