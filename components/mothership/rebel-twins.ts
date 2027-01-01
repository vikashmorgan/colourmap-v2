/**
 * The Twins who guard the gate of the Rebel town (docs/specs/drive-rebel-twins.md). Asked 2027-01-01
 * with a picture of them: two yellow robots, the same in every part but the glass of their one eye,
 * black on Dusk and copper on Dawn. Sand cloth over the head, round the neck and round the waist, one
 * straight aerial, wide trousers turned up over bare feet.
 */

import * as THREE from 'three';
import { hood, wound } from '@/components/canyon/cloth';
import { egg, type P3, skinOf } from '@/components/dali/solids';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import { buildRebel, type RebelView } from '@/components/mothership/rebels';
import { C, mesh } from '@/components/pirates/paint';
import { finish } from '@/components/robots/head';
import {
  aerial,
  bead,
  hang,
  meet,
  pipe,
  ring,
  type Site,
  shop,
  type Tone,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import type { Manner } from '@/lib/art/carriage';
import type { TwinName } from '@/lib/art/twins';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const OCHRE: Tone = {
  plate: '#b5812f',
  second: '#b5812f',
  dark: '#2a211b',
  trim: '#8a5f34',
  pad: '#4a3527',
  light: null,
  painted: true,
};
/** Half as wide, high and deep as the head is (m). */
const BALL: P3 = [0.125, 0.126, 0.12];
const CLOTH = { base: '#a98d62', worn: '#d3bb8e', deep: '#54422b' };

/** A ball of painted metal, nearly all of its front one wide round glass; a seam under it, a bolt each side. */
function ballHead(s: Site) {
  const { p, t, g } = s;
  const ball = egg([0, 0, 0], BALL);
  mesh(
    skinOf(ball, [-0.15, -0.15, -0.15], [0.15, 0.15, 0.15], p.cell(0.0068, 1.7), () => C(t.plate)),
    p.skin(true),
    g,
  );
  const dark = p.worn(t.dark);
  const eye = hang(g, V(0, 0.01, 0.062));
  eye.scale.set(1.16, 0.93, 0.78);
  const glass = new THREE.SphereGeometry(0.084, p.n(48), p.n(24), 0, Math.PI * 2, 0, 1.6);
  mesh(glass, p.black(), eye).rotation.x = Math.PI / 2;
  ring(s, eye, 0.085, 0.0045, 0.012, dark);
  const front = (x: number, y: number) =>
    meet(ball, V(x, y, 0.3), V(0, 0, -1), 0.3) ?? V(x, y, 0.06);
  const chin = Array.from({ length: 13 }, (_, i) => {
    const x = (i / 6 - 1) * 0.072;
    return front(x, -0.096 + 5.5 * x * x);
  });
  pipe(s, g, chin, 0.0032, dark);
  for (const q of [-1, 1]) bead(s, g, 0.011, front(q * 0.086, -0.066), dark);
  NECKS.bellows(s, g);
}

/** The eye of Dawn: a mirror of copper. */
const copperGlass = (env: THREE.Texture | null) =>
  new THREE.MeshPhysicalMaterial({
    color: '#c4683a',
    metalness: 0.85,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMap: env,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });

function choiceOf(who: TwinName): RobotChoice {
  return {
    own: {
      tone: OCHRE,
      head: (env, fine) => {
        const g = new THREE.Group();
        const paints = shop(env, fine);
        const copper = who === 'dawn' ? copperGlass(env) : null;
        ballHead({ p: copper ? { ...paints, black: () => copper } : paints, g, t: OCHRE });
        return finish(g);
      },
    },
    body: 'shield',
    hands: 'paint',
    bare: true,
    discs: false,
    cut: 'straight',
    cloth: 'sand',
    seed: 2.3,
    extra: (b) => {
      hood(b.head, b.mats, {
        wear: { ...CLOTH, folds: 1.2 },
        open: 1.12,
        size: [0.156, 0.158, 0.152],
        peak: 0.012,
        seed: 2.3,
        rim: CLOTH.base,
      });
      wound(
        b.chest,
        b.mats,
        [
          [0.655, 0.118, 0.034, 0.03],
          [0.605, 0.15, 0.04, 0.05],
        ],
        CLOTH,
        4,
      );
      wound(
        b.hips,
        b.mats,
        [
          [0.055, 0.178, 0.03, 0.01],
          [0.012, 0.19, 0.032, 0.012],
        ],
        CLOTH,
        9,
      );
      // Out through the top of the hood.
      aerial({ ...b.site, g: b.head }, b.head, V(0, 0.163, -0.03), V(0, 0.44, -0.03), 1.2);
      return () => {};
    },
  };
}

/** They stand alike, but never move in the same moment. */
export const TWIN_MANNERS: Record<TwinName, Partial<Manner>> = {
  dusk: { sway: 0.9, arms: 0.8, late: 4.9 },
  dawn: { sway: 0.9, arms: 0.8, late: 8.1 },
};

export const buildTwin = (who: TwinName, env: THREE.Texture | null, fine = true): RebelView =>
  buildRebel('robot-plain', env, choiceOf(who), fine);
