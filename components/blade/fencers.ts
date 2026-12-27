/**
 * Who can hold a light blade besides Lantern, Eclipse and the lizard men (docs/specs/drive-blade.md,
 * "Who fights"): your robot, the people of the Rebel town, the pirates with one line of light for
 * eyes, Captain Hask and the Regent. Each is the very robot he is elsewhere in the game.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { REBEL_CAST, YELLOW_ROBOTS } from '@/components/mothership/rebel-cast';
import type { HeadKind } from '@/components/mothership/rebel-heads';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import type { RobotKind } from '@/components/mothership/rebels';
import { yourBody, yourBuild, yourCape } from '@/components/mothership/your-robot';
import { captainBody } from '@/components/pirates/captain';
import { BRASS, buildHead } from '@/components/pirates/heads';
import { join, paints } from '@/components/pirates/paint';
import { NEON_FOLK } from '@/components/town/neon-folk';
import type { FighterId } from '@/lib/art/blade-fighters';
import type { Fencer, Loose } from './rig';

const headOf = (kind: RobotKind) => kind.replace('robot-', '') as HeadKind;
const RED = '#ff3a14';
const WARM = '#ff8a3a';

const robot = (
  kind: HeadKind,
  choice: RobotChoice,
  env: THREE.Texture | null,
  fine: boolean,
  glow = WARM,
): Fencer => {
  const recipe = choice.head;
  const tone = recipe && typeof recipe.tone !== 'string' ? recipe.tone : null;
  return {
    body: rebelRobot(kind, env, choice, fine),
    paint: { plate: tone?.plate ?? '#8a6a48', dark: tone?.dark ?? '#241b16', glow },
  };
};

/** The four pirates with high collars and one bar of light, `n` says which. */
export function neonPirate(n: number, env: THREE.Texture | null, fine = true, glow = RED): Fencer {
  const { pirate } = NEON_FOLK;
  const { kind, choice } = pirate[n % pirate.length];
  return robot(headOf(kind as RobotKind), choice as RobotChoice, env, fine, glow);
}

/** How far his skirts reach below where they swing, the hairs too (m). */
const FUR = 0.88;
/** Leans what hangs from a pivot so that it falls straight, swings, and makes room for a knee. */
function fall(skirt: THREE.Object3D, thigh: number, l: Loose) {
  const { down, drag } = l;
  const low = Math.max(0.4, -down.y);
  const clamp = THREE.MathUtils.clamp;
  const x = clamp(down.x / low - drag.x, -0.8, 0.8);
  const z = clamp(down.z / low + drag.y + 0.55 * Math.max(-0.35, thigh), -0.9, 1.1);
  const at = skirt.position;
  // Deep in the knees it gathers on the floor instead of going through it.
  const long = clamp((l.room + at.y - 0.02) / FUR, 0.6, 1);
  skirt.matrixAutoUpdate = false;
  skirt.matrix.set(1, -x, 0, at.x, 0, long, 0, at.y, 0, -z, 1, at.z, 0, 0, 0, 1);
  skirt.matrixWorldNeedsUpdate = true;
}

/** "The golden head, la tête en brosse, and the fur" (2026-12-27). */
export function hask(env: THREE.Texture | null, fine = true): Fencer {
  const { body, skirts, flap } = captainBody(env, fine);
  body.root.scale.setScalar(1.06);
  return {
    body,
    paint: { plate: BRASS.plate, dark: '#1d1612', glow: RED },
    hang(l) {
      skirts.forEach((s, i) => {
        fall(s, l.thighs[i], l);
      });
      flap.rotation.x = -Math.max(0, ...l.thighs) * 0.8;
    },
  };
}

const GOLD = {
  plate: '#a9743f',
  second: '#4c1f1c',
  dark: '#2a1c14',
  trim: '#c08d52',
  pad: '#3a1a16',
  light: RED,
  painted: true,
};
/** The Regent: the other golden head with one eye, over a long dark red coat with a high collar. */
export function regent(env: THREE.Texture | null, fine = true): Fencer {
  const f = robot(
    'lone',
    {
      head: { skull: 'helm', face: 'neonBar', neck: 'bellows', tone: GOLD },
      body: 'bands',
      coat: {
        kind: 'officer',
        leather: { base: '#571d1c', worn: '#a35c48', deep: '#1e0909' },
        lining: { base: '#8d6231', worn: '#cd9f63', deep: '#3a240f' },
      },
      long: 0.84,
      legs: 'thin',
      pads: 'paint',
    },
    env,
    fine,
    RED,
  );
  const { head } = f.body;
  head.clear();
  const own = buildHead('regent', paints(env, fine), BRASS);
  own.scale.setScalar(1.06);
  head.add(join(own));
  return f;
}

/** The robot you chose; null for Lantern, whom the fight has always had. */
export function yourFencer(id: FighterId, env: THREE.Texture | null, fine = true): Fencer | null {
  switch (id) {
    case 'lantern':
      return null;
    case 'mine': {
      const made = yourBuild();
      const body: Dressed = yourBody(env, fine, made);
      return {
        body,
        paint: { plate: made.main, dark: '#33271f', glow: WARM },
        cape: () => yourCape(body, env, fine, made),
      };
    }
    case 'iron':
      return neonPirate(0, env, fine, WARM);
    default: {
      const { kind, choice } = id === 'coat' ? YELLOW_ROBOTS.coat : REBEL_CAST[id];
      return robot(headOf(kind), choice, env, fine);
    }
  }
}
