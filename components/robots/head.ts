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
import { stuffs } from '@/components/mothership/tailor';
import { join, mesh } from '@/components/pirates/paint';
import { type DomeKind, putDome } from './domes';
import { EARS, type EarKind } from './ears';
import { FACES, type FaceKind } from './faces';
import { COVERS_EARS, type HatKind, putHat, TILTS, type TiltKind } from './hats';
import { HELMETS, type HelmetKind } from './helmets';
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
  /** A hat on it, in place of its dome and whatever stands on top. */
  hat?: HatKind;
  /** How the hat is worn; straight when it is left out. */
  tilt?: TiltKind;
  /** Inside something, like the glass bubble: no aerial anywhere on it. */
  covered?: boolean;
  tone: ToneKind | Tone;
}

/** A head that is only a lamp: no eyes, no ears, nothing else on it. */
export interface LampRecipe {
  lamp: LampKind;
  neck?: NeckKind;
  tone: ToneKind | Tone;
}

/** A helmet over the whole head: none of it shows. */
export interface HelmetRecipe {
  helmet: HelmetKind;
  neck?: NeckKind;
  tone: ToneKind | Tone;
}
/** Any head there is. */
export type AnyHead = Recipe | LampRecipe | HelmetRecipe;

export interface RobotHead {
  group: THREE.Group;
  /** Turns the wheels to second `t`. */
  update(t: number): void;
  dispose(): void;
}

const colours = (tone: ToneKind | Tone): Tone => (typeof tone === 'string' ? TONES[tone] : tone);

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

/** An ear under a hat, `room` metres below its brim: one that stands up is laid back, a big one is smaller. */
function underBrim(ear: THREE.Group, kind: EarKind, side: number, room: number) {
  if (kind === 'wings' || kind === 'exhaust') ear.rotateZ(-side * 1.55);
  const high = new THREE.Box3().setFromObject(ear, true).max.y - ear.getWorldPosition(V(0, 0, 0)).y;
  ear.scale.multiplyScalar(THREE.MathUtils.clamp(room / high, 0.6, 1));
}

export function robotHead(
  r: AnyHead,
  env: THREE.Texture | null,
  fine = true,
  p: Shop = shop(env, fine, colours(r.tone).chrome),
): RobotHead {
  const g = new THREE.Group();
  const t = colours(r.tone);
  if ('lamp' in r) {
    if (r.neck) NECKS[r.neck]({ p, g, t }, g);
    putLamp({ p, g, t }, r.lamp, V(0, -0.108, -0.012), 1.18);
    return finish(g);
  }
  if ('helmet' in r) {
    if (r.neck) NECKS[r.neck]({ p, g, t }, g);
    HELMETS[r.helmet]({ p, g, t });
    return finish(g);
  }
  const lean = TILTS[(r.hat && r.tilt) || 'straight'];
  const full = r.glass || r.hat ? cropped(SKULLS[r.skull], lean) : SKULLS[r.skull];
  const k = r.short ? shorten(full) : full;
  // A short head sits lower, so that it stands on the same neck.
  const top = hang(g, V(0, r.short ? Math.min(under(full), -0.1) - under(k) : 0, 0));
  const s: Site = { p, g: top, t, covered: r.covered || !!r.hat };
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
  for (const top of r.glass || r.hat ? [] : (r.tops ?? [])) TOPS[top](s, k);
  if (r.glass && !r.hat) putDome(s, k, r.glass);
  const [y, z] = k.ear;
  [r.ears].flat().length &&
    [-1, 1].forEach((side, i) => {
      const kind = Array.isArray(r.ears) ? r.ears[i] : r.ears;
      // The flaps of the fur hat hang where the ears are.
      if (!kind || (r.hat && COVERS_EARS.includes(r.hat))) return;
      const x = beside(k.whole, side, y, z) - 0.001;
      const ear = putEar(s, kind, side, V(side * x, y, z), r.earSize ?? 1);
      if (r.hat) {
        // On the side where the hat hangs lower there is less room.
        const low = Math.min(0, Math.sin(lean.side) * side) * 0.1;
        underBrim(ear, kind, side, (k.high ?? 0) - y + low);
      }
    });
  const head = finish(g);
  // After the rest is joined: a hat's leather is laid by its own metres.
  if (r.hat) putHat(g, k, r.hat, stuffs(env), fine, lean).position.add(top.position);
  return head;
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
