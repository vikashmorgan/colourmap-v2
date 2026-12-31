/**
 * An alien in the clothes of the Rebels and the bikers (docs/specs/drive-blue-aliens.md): the same
 * bones as their robots, and in place of the plates a chest, arms and a head of flesh.
 */

import * as THREE from 'three';
import { smooth, V } from '@/components/dali/solids';
import { ARM, type HungLimb } from '@/components/mothership/lantern-suit';
import type { Tone } from '@/components/robots/kit';
import { alienSkin, Clay, F, ink } from './flesh';
import { type AlienName, alienArm, alienColours, alienHead, type SkinName } from './looks';
import type { Shades } from './shades';

/** What a robot of this colour would be painted with. */
export const alienTone = (who: AlienName, other?: SkinName): Tone => {
  const { skin, deep, pale, iris } = alienColours(who, other);
  return {
    plate: skin,
    second: deep,
    dark: deep,
    trim: pale,
    pad: deep,
    light: iris,
    painted: true,
  };
};

/** Half the width of the chest at each height from the waist, a little inside what is worn over it. */
const CHEST: [number, number][] = [
  [0.145, 0],
  [0.143, 0.09],
  [0.16, 0.2],
  [0.196, 0.32],
  [0.206, 0.42],
  [0.186, 0.5],
  [0.115, 0.565],
  [0.066, 0.6],
];

export interface AlienWear {
  shades?: Shades;
  /** Another skin than its own. */
  skin?: SkinName;
  /** In a suit from the neck to the gloves: only its head shows. */
  suited?: boolean;
  /** Its shoulders show: they run into the arms. */
  bare?: boolean;
}

/** Puts the flesh of an alien on bare bones; gives back where the right hand holds something. */
export function alienFlesh(
  b: { chest: THREE.Object3D; head: THREE.Object3D; arms: readonly HungLimb[] },
  who: AlienName,
  env: THREE.Texture | null,
  fine: boolean,
  { shades, skin: other, suited, bare }: AlienWear = {},
): THREE.Object3D {
  const k = fine ? 0.4 : 0.3;
  const skin = alienSkin(env);
  const put = (g: THREE.BufferGeometry, on: THREE.Object3D) => {
    const m = new THREE.Mesh(g, skin);
    m.userData.part = 'alien';
    on.add(m);
  };
  const { skin: own, deep, pale } = alienColours(who, other);
  const [A, B, P] = [ink(own), ink(deep), ink(pale)];

  const fist = new THREE.Group();
  put(alienHead(who, k, shades, other).scale(1.4, 1.4, 1.4), b.head);
  if (suited) return fist;
  const chest = new Clay(k);
  const line = new THREE.SplineCurve(CHEST.map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.LatheGeometry(line.getPoints(chest.n(40, 14)), chest.n(56, 26));
  body.scale(1, 1, 0.74);
  const p = body.attributes.position;
  chest.add(body, F.skin, (i) =>
    A.clone()
      .lerp(B, 0.6 * smooth(0, -0.12, p.getZ(i)))
      .lerp(P, 0.35 * smooth(0.04, 0.14, p.getZ(i)) * smooth(0.12, 0.03, Math.abs(p.getX(i)))),
  );
  if (bare)
    for (const s of [1, -1])
      chest.limb(
        new THREE.CatmullRomCurve3([
          V(s * 0.03, 0.55, -0.01),
          V(s * 0.12, 0.532, -0.005),
          V(s * 0.215, 0.492, 0),
        ]),
        [0.05, 0.068],
        [own, own],
        { long: 10, round: 18 },
      );
  put(chest.done(), b.chest);

  ([1, -1] as const).forEach((side, i) => {
    const arm = b.arms[i];
    const up = new Clay(k);
    up.limb(new THREE.LineCurve3(V(0, 0.03, 0), V(0, -ARM[0], 0)), [0.062, 0.05], [own, own], {
      long: 6,
      round: 16,
    });
    up.ball(V(0, 0, 0), 0.066, own);
    put(up.done(), arm.group);
    const { forearm, hand } = alienArm(who, side, ARM[1], 'easy', k, 1.05, other);
    put(forearm, arm.low);
    put(hand, arm.tip);
    if (side < 0) {
      fist.position.set(0.03, -0.142, 0);
      arm.tip.add(fist);
    }
  });
  return fist;
}
