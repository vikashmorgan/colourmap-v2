/**
 * A robot from the choices of the builder (docs/specs/drive-robot-builder.md), put together from the
 * same parts the people of the Rebel town are made of (components/mothership/rebel-robot.ts), so a
 * part made for the game fits here too. It stands 1.8 m tall, looks along +z, and only breathes.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { HIP_JOINT, LEG, SOLE } from '@/components/mothership/lantern-suit';
import type { PonchoCloth } from '@/components/mothership/rebel-poncho';
import { type Look, type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import type { Wear } from '@/components/mothership/tailor';
import { join } from '@/components/pirates/paint';
import { glassBubble } from '@/components/robots/bubble';
import { shop, type Tone } from '@/components/robots/kit';
import { behind, PACKS } from '@/components/robots/packs';
import { DYES, hexOf, LIGHTS, type RobotBuild, TRIMS } from '@/lib/art/robot-build';

/** How wide the chest is, how wide the hips and legs are, and how big all of it. */
const SIZE: Record<RobotBuild['build'], { chest: number; legs: number; all: number }> = {
  slim: { chest: 0.97, legs: 0.82, all: 1 },
  classic: { chest: 1, legs: 1, all: 1 },
  big: { chest: 1.14, legs: 1.04, all: 1.06 },
};

const toward = (from: string, to: string, k: number) =>
  `#${new THREE.Color(from).lerp(new THREE.Color(to), k).getHexString()}`;

/** A dye as leather or cloth wears it: paler where it is rubbed, darker in its folds. */
export const wearOf = (base: string): Wear & Record<'worn' | 'deep', string> => ({
  base,
  worn: toward(base, '#d8b483', 0.45),
  deep: toward(base, '#0c0705', 0.7),
});

/** The paints as every part asks for them. */
export function toneOf(b: RobotBuild): Tone {
  return {
    plate: b.main,
    second: b.second,
    dark: '#33271f',
    trim: hexOf(TRIMS, b.trim),
    pad: '#5a3a26',
    light: hexOf(LIGHTS, b.light),
    painted: b.finish === 'old',
  };
}

const PONCHO_HOLES: PonchoCloth['holes'] = [
  [0.4, 0.8, 0.026],
  [0.9, 0.9, 0.03],
];

export function choiceOf(b: RobotBuild): RobotChoice {
  const tone = toneOf(b);
  const dye = wearOf(hexOf(DYES, b.dye));
  const look: Partial<Look> = {
    jacket: dye,
    lining: b.coat === 'captain' ? wearOf(toward(dye.base, '#b98a50', 0.55)) : undefined,
    long: 0.72,
    glass: b.chest === 'keel',
  };
  if (b.chest === 'plates' || b.chest === 'keel') look.plate = b.chest;
  return {
    head: {
      skull: b.head,
      face: b.eyes,
      ears: b.ears === 'none' ? undefined : b.ears,
      jaw: b.mouth === 'none' ? undefined : b.mouth,
      tops: b.top === 'none' ? [] : [b.top],
      neck: 'bellows',
      tone,
    },
    crate: b.chest === 'crate',
    body: b.chest === 'crate' || b.chest === 'plates' || b.chest === 'keel' ? undefined : b.chest,
    arms: b.arms,
    fore:
      b.forearms === 'paint'
        ? { metal: tone.plate, second: tone.second, painted: tone.painted }
        : { metal: tone.trim, second: toward(tone.trim, '#2a1c14', 0.5), painted: false },
    hands: true,
    bare: b.coat === 'none',
    cloak: b.coat === 'poncho' ? { ...dye, holes: PONCHO_HOLES } : undefined,
    noPack: b.back !== 'none',
    cut: b.cut,
    cloth: b.cloth,
    seed: 1.7,
    look,
  };
}

export interface BuiltRobot {
  group: THREE.Group;
  /** Breathes at second `t`, and turns what turns. */
  update(t: number): void;
  dispose(): void;
}

/** Stands easy: soft knees, arms clear of the body, a slow breath. */
function stand(d: Dressed, t: number) {
  const knee = 0.1;
  const breath = Math.sin(t * 1.6);
  d.hips.position.y =
    SOLE + LEG[0] * Math.cos(knee / 2) + LEG[1] * Math.cos(knee / 2) - HIP_JOINT[1];
  d.legs.forEach((leg, i) => {
    const s = i ? -1 : 1;
    leg.group.rotation.set(-knee / 2, 0, s * 0.045);
    leg.low.rotation.x = knee;
    leg.tip.rotation.set(-knee / 2, s * 0.16, -s * 0.045);
  });
  d.chest.rotation.set(0.012 * breath, 0.02 * Math.sin(t * 0.5), 0);
  d.head.rotation.set(0.02 * Math.sin(t * 0.7), 0.1 * Math.sin(t * 0.37), 0);
  d.arms.forEach((arm, i) => {
    arm.group.rotation.set(0.04 + 0.012 * breath, 0, (i ? -1 : 1) * 0.09);
    arm.low.rotation.set(-0.26 - 0.02 * breath, 0, 0);
  });
  d.sway(t, 0);
}

/** `fine` off on a phone: fewer triangles. */
export function buildRobot(b: RobotBuild, env: THREE.Texture | null, fine = true): BuiltRobot {
  const kind = b.coat === 'captain' ? 'lone' : 'plain';
  const d = rebelRobot(kind, env, choiceOf(b), fine);
  const site = { p: shop(env, fine), t: toneOf(b) };
  if (b.back !== 'none') {
    const pack = new THREE.Group();
    pack.position.z = behind(d.chest);
    PACKS[b.back]({ ...site, g: pack }, b.bubble === 'none');
    d.chest.add(join(pack));
  }
  if (b.bubble === 'glass') glassBubble({ ...site, g: d.head });
  const { chest, legs, all } = SIZE[b.build];
  // Wider or thinner, never taller: each part undoes what the one it hangs on did to it.
  d.hips.scale.set(legs, 1, legs);
  d.chest.scale.set(chest / legs, 1, chest / legs);
  d.head.scale.set(1 / chest, 1, 1 / chest);
  const group = new THREE.Group();
  d.root.scale.setScalar(all);
  group.add(d.root);
  group.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.clear) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  stand(d, 0);
  return {
    group,
    update: (t) => stand(d, t),
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
        if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
      });
    },
  };
}
