/**
 * A robot from the choices of the builder (docs/specs/drive-robot-builder.md), put together from the
 * same parts the people of the Rebel town are made of (components/mothership/rebel-robot.ts), so a
 * part made for the game fits here too. It stands 1.8 m tall, looks along +z, and only breathes.
 */

import * as THREE from 'three';
import type { ArmyKind } from '@/components/mothership/army-coats';
import type { BikerKind } from '@/components/mothership/biker-jackets';
import type { Dressed } from '@/components/mothership/cowboy';
import type { GroovyKind } from '@/components/mothership/groovy';
import { ARM, HIP_JOINT, LEG, SOLE } from '@/components/mothership/lantern-suit';
import type { PonchoCloth } from '@/components/mothership/rebel-poncho';
import { type Look, type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import type { Wear } from '@/components/mothership/tailor';
import { stuffs } from '@/components/mothership/tailor';
import { join } from '@/components/pirates/paint';
import { wornOn } from '@/components/robots/army-packs';
import { glassBubble } from '@/components/robots/bubble';
import { buildCape, type Cape } from '@/components/robots/cape';
import type { Recipe } from '@/components/robots/head';
import { shop, type Tone } from '@/components/robots/kit';
import { buildMachine } from '@/components/robots/machine';
import { behind, PACKS } from '@/components/robots/packs';
import { TORSO_KINDS } from '@/components/robots/torsos';
import { Walker } from '@/components/space/walker';
import {
  DYES,
  hexOf,
  isAlien,
  isArmy,
  isBiker,
  isCape,
  isDome,
  isGroovy,
  isHat,
  isHelmet,
  isLamp,
  machineOf,
  paintsOf,
  type RobotBuild,
  takesMouth,
} from '@/lib/art/robot-build';
import { type Act, strike } from './moves';

/** How wide the chest is, how wide the hips and legs are, and how big all of it. */
const SIZE: Record<RobotBuild['build'], { chest: number; legs: number; all: number }> = {
  slim: { chest: 0.97, legs: 0.82, all: 1 },
  classic: { chest: 1, legs: 1, all: 1 },
  big: { chest: 1.14, legs: 1.04, all: 1.06 },
};

/** Thin legs are as thin as they should be. */
const legsOf = (b: RobotBuild) =>
  Math.max(b.cut === 'thin' && b.coat !== 'rider' ? 1 : 0, SIZE[b.build].legs);

const toward = (from: string, to: string, k: number) =>
  `#${new THREE.Color(from).lerp(new THREE.Color(to), k).getHexString()}`;

/** A dye as leather or cloth wears it: paler where it is rubbed, darker in its folds. */
export const wearOf = (base: string): Wear & Record<'worn' | 'deep', string> => ({
  base,
  worn: toward(base, '#d8b483', 0.45),
  deep: toward(base, '#0c0705', 0.7),
});

/** The paints as every part asks for them (components/robots/kit.ts). */
export const toneOf = (b: RobotBuild): Tone => paintsOf(b);

const PONCHO_HOLES: PonchoCloth['holes'] = [
  [0.4, 0.8, 0.026],
  [0.9, 0.9, 0.03],
];

/** A head with everything on it, only a lamp, or a helmet over all of it. */
function headOf(b: RobotBuild, tone: Tone): Pick<RobotChoice, 'head' | 'lamp'> {
  if (isAlien(b)) return {};
  const neck = 'bellows';
  if (isHelmet(b.bubble)) return { lamp: { helmet: b.bubble, neck, tone } };
  if (isLamp(b.head)) return { lamp: { lamp: b.head, neck, tone } };
  const head: Recipe = {
    skull: b.head,
    face: b.eyes,
    ears: b.ears === 'none' ? undefined : b.ears,
    short: b.size === 'short',
    jaw: b.mouth === 'none' || !takesMouth(b) ? undefined : b.mouth,
    glass: isDome(b.top) ? b.top : undefined,
    tops: b.top === 'none' || isDome(b.top) ? [] : [b.top],
    hat: isHat(b.bubble) ? b.bubble : undefined,
    tilt: b.tilt,
    covered: b.bubble === 'glass' || b.bubble === 'hood',
    neck,
    tone,
  };
  return { head };
}

/** The chest: a torso of its own, the square box, one of the bare bodies, or a plate over the dark one. */
function chestOf(chest: RobotBuild['chest']): Pick<RobotChoice, 'torso' | 'crate' | 'body'> {
  const torso = TORSO_KINDS.find((k) => k === chest);
  if (torso) return { torso };
  switch (chest) {
    case 'shield':
    case 'grille':
    case 'bands':
    case 'pistons':
      return { body: chest };
    default:
      return { crate: chest === 'crate' };
  }
}

export function choiceOf(b: RobotBuild): RobotChoice {
  const tone = toneOf(b);
  const dye = wearOf(hexOf(DYES, b.dye));
  const look: Partial<Look> = {
    jacket: dye,
    lining: b.coat === 'captain' ? wearOf(toward(dye.base, '#b98a50', 0.55)) : undefined,
    long: b.cut === 'thin' ? 0.84 : 0.72,
    glass: b.chest === 'keel',
  };
  if (b.chest === 'plates' || b.chest === 'keel') look.plate = b.chest;
  return {
    ...(isAlien(b) && {
      alien: b.kind,
      skin: b.skin,
      shades: b.shades === 'none' ? undefined : b.shades,
    }),
    ...headOf(b, tone),
    ...chestOf(b.chest),
    arms: b.arms,
    hands: b.forearms === 'paint' ? 'two paints' : true,
    bare: b.coat === 'none',
    hood: b.bubble === 'hood' && !isLamp(b.head) ? dye : undefined,
    suit: b.coat === 'rider' ? dye : undefined,
    biker: isBiker(b.coat)
      ? {
          kind: b.coat.slice('biker-'.length) as BikerKind,
          sign: b.sign === 'riders',
          rolled: b.cuffs === 'rolled',
        }
      : undefined,
    army: isArmy(b.coat)
      ? { kind: b.coat.slice('army-'.length) as ArmyKind, rolled: b.cuffs === 'rolled' }
      : undefined,
    groovy: isGroovy(b.coat) ? (b.coat.slice('groovy-'.length) as GroovyKind) : undefined,
    cloak: b.coat === 'poncho' ? { ...dye, holes: PONCHO_HOLES, whole: true } : undefined,
    star: b.star === 'none' ? undefined : b.star,
    noPack: b.back !== 'none',
    ...(b.cut === 'thin' ? { legs: 'thin' as const } : { cut: b.cut }),
    pads: b.pads === 'none' ? undefined : b.pads,
    // "I just delete the 2 pads on the side of the shoulder plates" (2026-12-27).
    discs: false,
    cloth: b.cloth,
    seed: 1.7,
    look,
  };
}

export interface BuiltRobot {
  group: THREE.Group;
  /** How much taller it stands on its own legs than the others (m). */
  rise: number;
  /** Second `t`: stands at ease or walks on the spot. `spin` is how far it was turned since (radians). */
  update(t: number, move?: { walk?: boolean; spin?: number; act?: Act | null }): void;
  /** The machine he takes in his hand to look at (components/robots/machine.ts), or puts away. */
  take(on: boolean): THREE.Object3D;
  dispose(): void;
}

/** How fast it walks (m/s). */
const PACE = 1.25;

/** Stands easy: soft knees, arms clear of the body, a slow breath. */
function stand(d: Dressed, t: number) {
  const knee = 0.1;
  const { long = LEG } = d;
  const breath = Math.sin(t * 1.6);
  d.hips.position.y = SOLE + (long[0] + long[1]) * Math.cos(knee / 2) - HIP_JOINT[1];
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

/** Its body with all it carries but a cape, which is put on once it stands. `fine` off on a phone. */
export function bodyOf(b: RobotBuild, env: THREE.Texture | null, fine = true): Dressed {
  const kind = b.coat === 'captain' ? 'lone' : 'plain';
  const d = rebelRobot(kind, env, choiceOf(b), fine);
  const site = { p: shop(env, fine, b.finish === 'chrome'), t: toneOf(b) };
  if (b.back !== 'none' && !isCape(b.back)) {
    const pack = new THREE.Group();
    pack.position.z = behind(d.chest);
    const worn = wornOn(d.chest, [d.head, ...d.arms.map((arm) => arm.group)]);
    PACKS[b.back]({ ...site, g: pack }, b.bubble !== 'glass', worn);
    d.chest.add(join(pack));
  }
  if (b.bubble === 'glass') glassBubble({ ...site, g: d.head });
  const { chest, all } = SIZE[b.build];
  const legs = legsOf(b);
  // Wider or thinner, never taller: each part undoes what the one it hangs on did to it.
  d.hips.scale.set(legs, 1, legs);
  d.chest.scale.set(chest / legs, 1, chest / legs);
  d.head.scale.set(1 / chest, 1, 1 / chest);
  d.root.scale.setScalar(all);
  return d;
}

/** `fine` off on a phone: fewer triangles. */
export function buildRobot(b: RobotBuild, env: THREE.Texture | null, fine = true): BuiltRobot {
  const d = bodyOf(b, env, fine);
  const { long = LEG } = d;
  const { all } = SIZE[b.build];
  const legs = legsOf(b);
  let cape: Cape | null = null;
  const group = new THREE.Group();
  group.add(d.root);
  group.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.clear) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  stand(d, 0);
  if (isCape(b.back)) {
    const site = { p: shop(env, fine, b.finish === 'chrome'), t: toneOf(b) };
    cape = buildCape(b.back, site, d, wearOf(hexOf(DYES, b.capeDye)), stuffs(env).weave);
    cape.mesh.castShadow = true;
    cape.mesh.receiveShadow = true;
  }
  const feet = new Walker(
    { leg: (long[0] + long[1]) * all, wide: HIP_JOINT[0] * legs * all },
    { floor: () => 0 },
    { late: 1.3 },
  );
  let [last, speed, gone] = [0, 0, 0];
  let small: THREE.Object3D | null = null;
  return {
    group,
    rise: (long[0] + long[1] - LEG[0] - LEG[1]) * all,
    update(t, { walk = false, spin = 0, act = null } = {}) {
      const dt = THREE.MathUtils.clamp(t - last, 0, 0.1);
      last = t;
      speed += ((walk ? PACE : 0) - speed) * (1 - Math.exp(-dt * 4));
      if (!walk && speed < 0.05) speed = 0;
      gone += speed * dt;
      // It really walks, on a level road of its own; only the pose of it is brought back here.
      const home = group.parent;
      group.parent = null;
      group.position.z = gone;
      feet.go(group, dt);
      const { arms } = feet.carry(d, t);
      arms.forEach(({ swing, out, elbow }, i) => {
        d.arms[i].group.rotation.set(swing, 0, out);
        d.arms[i].low.rotation.x = elbow;
      });
      feet.plant({ hips: d.hips, legs: d.legs, bones: long, sole: SOLE });
      strike(d, act);
      group.position.z = 0;
      group.parent = home;
      d.sway(t, feet.steps.pace);
      cape?.go(dt, { wind: 2.6 + speed * 1.4, spin });
    },
    take(on) {
      if (!small) {
        const tone = machineOf(b);
        small = join(
          buildMachine(
            { w: 300, h: 340, head: 90, foot: 30 },
            shop(env, false, tone.chrome),
            tone,
            true,
          ),
        );
        small.scale.setScalar(0.7);
        // In his right fist, its screen to his face.
        small.position.set(0.05, -0.13, 0.07);
        small.rotation.set(-1.25, Math.PI, 0);
        d.arms[1].low.add(small);
        small.position.y -= ARM[1];
      }
      small.visible = on;
      return small;
    },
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
