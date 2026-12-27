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
import { EARS, type EarKind } from './ears';
import { FACES, type FaceKind } from './faces';
import { JAWS, type JawKind } from './jaws';
import { beside, hang, type Shop, type Site, shop, type Tone } from './kit';
import { NECKS, type NeckKind } from './necks';
import { SKULLS, type SkullKind, skullSkin } from './skulls';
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
  neck?: NeckKind;
  tops?: TopKind[];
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
  r: Recipe,
  env: THREE.Texture | null,
  fine = true,
  p: Shop = shop(env, fine),
): RobotHead {
  const g = new THREE.Group();
  const t = typeof r.tone === 'string' ? TONES[r.tone] : r.tone;
  const s: Site = { p, g, t };
  const k = SKULLS[r.skull];
  const look = { on: k.whole, y: k.eye, k: k.size };
  const face = FACES[r.face];
  mesh(skullSkin(s, k, face.win?.(look) ?? null), p.skin(t.painted), g);
  k.more?.(s);
  face.more(s, look);
  if (r.jaw) JAWS[r.jaw](s, k.whole, k.mouth);
  if (r.neck) NECKS[r.neck](s, g);
  for (const top of r.tops ?? []) TOPS[top](s, k);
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
