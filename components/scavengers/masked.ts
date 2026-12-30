/**
 * Scavengers under a skull, a beast or a helm (docs/specs/drive-scavengers.md): each head of skulls.ts and
 * helms.ts and each skin of pelts.ts on a body, so it can be judged where it will be seen. Any of them
 * fits any body.
 */

import type * as THREE from 'three';
import { wound } from '@/components/canyon/cloth';
import type { Part } from '@/components/mothership/rebel-cast';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { type Recipe, type RobotHead, robotHead } from '@/components/robots/head';
import type { Tone } from '@/components/robots/kit';
import { kilt, type Moves, stolenArm, wield } from './body';
import { all, BLOOD, COAL, free, SACK, scavenger } from './cast';
import { OLIVE, PAINT } from './heads';
import { HELM_TONES, type HelmName, helmHead, weather } from './helms';
import { hoodOf, mantleOf, type PeltName } from './pelts';
import { SKULL_TONES, type SkullName, skullHead } from './skulls';

type Own = NonNullable<RobotChoice['own']>;
type Arm = Parameters<typeof wield>[3];
type Weapon = Exclude<Parameters<typeof wield>[2], 'bat' | 'wrench'>;

const HOLD: Record<Weapon, Arm> = {
  saw: { arm: [-0.75, 0.42, -1.15], way: [-0.25, 1, 0.35], edge: [-1, 0, 0.35], grip: 0.3 },
  maul: { arm: [-0.35, 0.42, -1.75], way: [-0.32, 1, -0.55], edge: [0, 0, 1], grip: 0.32 },
  cleaver: { arm: [-0.55, 0.7, -1.25], way: [-0.45, 1, 0.25], edge: [-1, 0, 0.3], grip: 0.11 },
  harpoon: { arm: [-0.3, 0.42, -1.3], way: [0.16, 1, 0.12], edge: [1, 0, 0], grip: 0.84 },
};

/** Cloth at the hips, a weapon, and an arm that was somebody else's. */
const armed =
  (weapon: Weapon, cloth: typeof SACK, sash: typeof SACK, arm: string, seed: number) =>
  (b: Fitted): Moves => {
    const skirt = kilt(b, cloth, 0.46);
    wound(b.hips, b.mats, [[0.06, 0.196, 0.036, 0.008]], sash, seed);
    const held = wield(b, 1, weapon, HOLD[weapon]);
    stolenArm(b, 0, arm);
    return all(skirt, held, free(b, 0, [-0.4, 0.46, -0.95]));
  };

const skull = (name: SkullName): Own => ({
  tone: SKULL_TONES[name],
  head: (env, fine) => skullHead(name, env, fine),
});

/** Any head at all, with a beast's over it. */
export function under(pelt: PeltName, head: RobotHead, env: THREE.Texture | null, fine: boolean) {
  head.group.add(hoodOf(pelt, env, fine));
  return head;
}

const beast = (pelt: PeltName, recipe: Omit<Recipe, 'tone' | 'neck'>, tone: Tone): Own => ({
  tone,
  head: (env, fine) =>
    under(
      pelt,
      robotHead({ ...recipe, neck: 'bellows', covered: true, tone }, env, fine),
      env,
      fine,
    ),
});

/** The rest of the skin goes on his shoulders. */
const skinned =
  (pelt: PeltName, wears: (b: Fitted) => Moves) =>
  (b: Fitted): Moves => {
    b.chest.add(mantleOf(pelt, b.site.p.env, b.site.p.fine));
    return wears(b);
  };

const JADE: Tone = { ...PAINT.magpie, plate: '#46584c', second: '#7a4a22', light: null };

export const MASKED: Record<SkullName | PeltName, Part> = {
  grin: scavenger(
    skull('grin'),
    { crouch: 0.3, hunch: 0.28, wide: 0.14, tilt: 0.08, late: 1.3 },
    armed('cleaver', BLOOD, COAL, '#7c3423', 21),
    { torso: 'twin', cut: 'boots', cloth: 'dark' },
  ),
  grille: scavenger(
    skull('grille'),
    { crouch: 0.22, hunch: 0.24, wide: 0.17, tilt: 0, late: 4.4 },
    armed('maul', COAL, SACK, '#a89a7c', 22),
    { torso: 'motor', cut: 'boots', cloth: 'sand' },
  ),
  furnace: scavenger(
    skull('furnace'),
    { crouch: 0.26, hunch: 0.26, wide: 0.14, tilt: -0.1, late: 7.2 },
    armed('saw', SACK, BLOOD, '#4a6058', 23),
    { torso: 'drum', cut: 'straight', cloth: 'striped' },
  ),
  cyclops: scavenger(
    skull('cyclops'),
    { crouch: 0.24, hunch: 0.22, wide: 0.15, tilt: 0.1, late: 10.1 },
    armed('harpoon', BLOOD, SACK, '#7a3a28', 24),
    { torso: 'pebble', cut: 'straight', cloth: 'dark' },
  ),
  bone: scavenger(
    skull('bone'),
    { crouch: 0.28, hunch: 0.26, wide: 0.14, tilt: 0.12, late: 13.5 },
    armed('saw', COAL, BLOOD, '#9a6c2c', 25),
    { torso: 'coin', cut: 'boots', cloth: 'dark' },
  ),
  greyWolf: scavenger(
    beast('greyWolf', { skull: 'block', face: 'slot', ears: 'pebble' }, PAINT.sawtooth),
    { crouch: 0.3, hunch: 0.26, wide: 0.15, tilt: 0.06, late: 2.2 },
    skinned('greyWolf', armed('cleaver', SACK, COAL, '#a89a7c', 26)),
    { torso: 'twin', cut: 'boots', cloth: 'dark' },
  ),
  blackWolf: scavenger(
    {
      tone: SKULL_TONES.grin,
      head: (env, fine) => under('blackWolf', skullHead('grin', env, fine), env, fine),
    },
    { crouch: 0.26, hunch: 0.26, wide: 0.16, tilt: -0.08, late: 5.3 },
    skinned('blackWolf', armed('maul', COAL, BLOOD, '#7a3a28', 27)),
    { torso: 'motor', cut: 'boots', cloth: 'dark' },
  ),
  whiteWolf: scavenger(
    beast('whiteWolf', { skull: 'bell', face: 'lone', ears: 'pebble' }, OLIVE),
    { crouch: 0.24, hunch: 0.24, wide: 0.14, tilt: 0.1, late: 8.6 },
    skinned('whiteWolf', armed('harpoon', COAL, SACK, '#9a6c2c', 28)),
    { torso: 'drum', cut: 'straight', cloth: 'striped' },
  ),
  jaguar: scavenger(
    beast('jaguar', { skull: 'bell', face: 'lone', ears: 'pebble' }, JADE),
    { crouch: 0.34, hunch: 0.28, wide: 0.16, tilt: 0.08, late: 11.4 },
    skinned('jaguar', armed('saw', BLOOD, SACK, '#a8702c', 29)),
    { torso: 'coin', cut: 'straight', cloth: 'sand' },
  ),
};

const helm = (name: HelmName): Own => ({
  tone: HELM_TONES[name],
  head: (env, fine) => helmHead(name, env, fine),
});

const worn =
  (name: HelmName, wears: (b: Fitted) => Moves) =>
  (b: Fitted): Moves => {
    const moves = wears(b);
    weather(name, b.root);
    return moves;
  };

/** The robot heads of helms.ts, on the bodies there were. */
export const HELMED: Record<HelmName, Part> = {
  letterbox: scavenger(
    helm('letterbox'),
    { crouch: 0.24, hunch: 0.24, wide: 0.17, tilt: 0, late: 4.6 },
    worn('letterbox', armed('maul', COAL, SACK, '#7c3423', 32)),
    { torso: 'twin', cut: 'boots', cloth: 'sand' },
  ),
  porthole: scavenger(
    helm('porthole'),
    { crouch: 0.22, hunch: 0.22, wide: 0.14, tilt: -0.06, late: 7.5 },
    worn('porthole', armed('harpoon', SACK, BLOOD, '#7a4a28', 33)),
    { torso: 'pebble', cut: 'straight', cloth: 'dark' },
  ),
  owl: scavenger(
    helm('owl'),
    { crouch: 0.3, hunch: 0.24, wide: 0.15, tilt: 0.14, late: 10.4 },
    worn('owl', armed('saw', COAL, BLOOD, '#4a6058', 34)),
    { torso: 'coin', cut: 'straight', cloth: 'striped' },
  ),
  muzzle: scavenger(
    helm('muzzle'),
    { crouch: 0.28, hunch: 0.26, wide: 0.16, tilt: 0.06, late: 16.2 },
    worn('muzzle', armed('saw', COAL, SACK, '#a89a7c', 36)),
    { torso: 'twin', cut: 'boots', cloth: 'dark' },
  ),
  canopy: scavenger(
    helm('canopy'),
    { crouch: 0.2, hunch: 0.2, wide: 0.13, tilt: 0.05, late: 19.1 },
    worn('canopy', armed('harpoon', SACK, BLOOD, '#8a5a24', 37)),
    { torso: 'coin', cut: 'boots', cloth: 'sand' },
  ),
  welder: scavenger(
    helm('welder'),
    { crouch: 0.24, hunch: 0.26, wide: 0.17, tilt: -0.05, late: 22.0 },
    worn('welder', armed('maul', BLOOD, COAL, '#a86a24', 38)),
    { torso: 'motor', cut: 'boots', cloth: 'dark' },
  ),
};
