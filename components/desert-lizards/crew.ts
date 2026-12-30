/**
 * The lizard men of the desert (docs/specs/drive-desert-lizards.md). Asked 2026-12-26: "you have to be
 * ambushed by lizards", "lizard men from the desert. Some of them have this cool like desert warrior
 * clothes around them", and "their chief". Neither pirates nor rebels: no leather, no jackets.
 */

import * as THREE from 'three';
import { smooth } from '@/components/dali/solids';
import { forge, horn, moved, type Piece, RIM } from '@/components/ride/forge';
import { COPPER } from '@/components/space/copper';
import { BONE_TONES, DESERT_LIZARDS, type DesertLizard } from '@/lib/art/desert-lizards';
import { carry, type Net } from '@/lib/art/hanging-cloth';
import { ATTITUDES } from '@/lib/art/lizard-manner';
import { LizardBones, type Pull, type Stance, skinned } from './body';
import { clothMaterial, clothShade, type Dye } from './cloth';
import { frill, kilt, RIBS, rib, scarf, thrown, wound } from './garments';
import { Hung } from './hung';
import { PAINT, pauldron, STEEL, type Weapon, weapon } from './scrap';

export interface DesertLizardView {
  group: THREE.Group;
  /** Next to a lizard of size 1: he runs that much faster for the same steps. */
  size: number;
  /**
   * `t` is the time in seconds; `walk` 0 standing to 1 running (PACE
   * times his size, m/s), and on; `strike` 0 to 1 through one blow, or
   * null; `down` 0 to 1 as it falls; `point` a way to show with the free arm (radians from straight
   * ahead, + to its left), or null; `reel` how a hit throws him (LizardBones.reel).
   */
  update(
    t: number,
    walk?: number,
    strike?: number | null,
    down?: number,
    point?: number | null,
    reel?: readonly [number, number],
  ): void;
  dispose(): void;
}

const { burgundy, wine, ochre, sand, brown, linen } = BONE_TONES;

const STANCE: Record<DesertLizard, Omit<Stance, 'own'> & { weapon: Weapon }> = {
  bare: { kind: 'sneak', size: 1.2, low: 0.13, lean: 0.22, weapon: 'hook' },
  scarf: { kind: 'sneak', size: 1.22, low: 0.09, lean: 0.14, weapon: 'cleaver' },
  cape: { kind: 'sneak', size: 1.24, low: 0.08, lean: 0.1, weapon: 'spear', staff: true },
  shawl: { kind: 'drifter', size: 1.26, low: 0.08, lean: 0.1, weapon: 'cleaver' },
  chief: { kind: 'drifter', size: 1.52, low: 0.02, lean: 0.05, weapon: 'mast', staff: true },
};

type Sewn = { geo: THREE.BufferGeometry; pull: Pull };

/** The cloth each one wears, in the space it stands in at rest. */
function dress(who: DesertLizard, b: LizardBones, fine: boolean): Sewn[] {
  const k = fine ? 1 : 0.6;
  const cells = (u: number, v: number): [number, number] => [Math.round(u * k), Math.round(v * k)];
  b.root.updateMatrixWorld(true);
  const out: Sewn[] = [];
  const on = (
    bone: keyof LizardBones['at'],
    geos: THREE.BufferGeometry[],
    pull: Pull = () => [[bone, 1]],
  ) => {
    const to = b.at[bone].matrixWorld;
    for (const geo of geos) {
      const net = geo.userData.net as Net | undefined;
      if (net) net.at = Array.from(carry(Float32Array.from(net.at), to.elements));
      out.push({ geo: geo.applyMatrix4(to), pull });
    }
  };
  /** A cape lies on the chest, and over an arm it goes along with it. */
  const cape: Pull = (p) => {
    const y = b.at.chest.worldToLocal(p.clone()).y;
    const arm =
      0.55 * smooth(0.2, 0.34, Math.abs(p.x)) * smooth(0.56, 0.34, y) * smooth(-0.2, 0.05, y);
    return [
      ['chest', 1 - arm],
      [p.x > 0 ? 'armL' : 'armR', arm],
    ];
  };
  /** A kilt hangs from the hips and is pushed out by the thighs. */
  const skirt: Pull = (p) => {
    const low = smooth(0.95, 0.55, p.y) * 0.8;
    const left = smooth(-0.1, 0.1, p.x);
    return [
      ['hips', 1 - low],
      ['thighL', low * left],
      ['thighR', low * (1 - left)],
    ];
  };
  const limbs = (names: ('foreL' | 'foreR' | 'shinL' | 'shinR')[], dye: Dye) => {
    names.forEach((n, i) => {
      const leg = n.startsWith('shin');
      const thick = b.s.kind === 'sneak' ? 0.84 : 1;
      const [r0, r1] = leg ? [0.074, 0.096] : [0.049, 0.064];
      on(
        n,
        wound(
          leg ? -0.17 : -0.12,
          leg ? 0.13 : 0.1,
          r0 * thick,
          r1 * thick,
          cells(22, 1),
          { ...dye, seed: i + 3 },
          i % 2 === 0,
        ),
      );
    });
  };
  if (who === 'scarf') {
    const dye: Dye = { base: burgundy, band: sand, seed: 4 };
    on('chest', scarf(cells(20, 26), dye, 1.25));
    limbs(['foreL', 'foreR', 'shinL'], { base: linen, band: burgundy });
    on(
      'hips',
      kilt(
        0.42,
        cells(26, 14),
        { base: brown, band: ochre, torn: 0.34, fringe: true, seed: 6 },
        { base: burgundy, band: sand, seed: 2 },
      ),
      skirt,
    );
  }
  if (who === 'cape') {
    // Over his left shoulder only: his spear arm is free.
    on(
      'chest',
      [
        thrown(
          {
            line: [
              [0.105, 0.69],
              [0.17, 0.645],
              [0.3, 0.585],
              [0.385, 0.46],
              [0.41, 0.24],
              [0.44, -0.12],
            ],
            from: -0.85,
            to: 3.75,
            short: (a) =>
              0.5 * smooth(0.5, -0.8, a) + 0.42 * smooth(3.0, 3.7, a) + 0.08 * Math.sin(a * 3),
            folds: 8,
            behind: 0.12,
          },
          cells(110, 44),
          { base: ochre, band: wine, torn: 0.2, fringe: true, seed: 3 },
        ),
      ],
      cape,
    );
    limbs(['foreR', 'shinL', 'shinR'], { base: linen, band: wine });
    on(
      'hips',
      kilt(
        0.62,
        cells(28, 22),
        { base: wine, band: ochre, torn: 0.26, fringe: true, seed: 8 },
        { base: linen, band: ochre, seed: 5 },
      ),
      skirt,
    );
  }
  if (who === 'shawl') {
    on(
      'chest',
      [
        // Corners ahead and behind, both arms out from under it.
        thrown(
          {
            line: [
              [0.125, 0.7],
              [0.19, 0.655],
              [0.32, 0.6],
              [0.41, 0.48],
              [0.435, 0.3],
              [0.45, 0.02],
            ],
            from: -Math.PI,
            to: Math.PI,
            deep: 0.8,
            short: (a) => 0.2 * Math.sin(a) ** 2 + 0.05 * Math.sin(a * 5),
            folds: 9,
            behind: 0.16,
          },
          cells(130, 40),
          { base: burgundy, band: sand, torn: 0.16, fringe: true, seed: 12 },
        ),
        ...scarf(cells(18, 24), { base: linen, band: brown, seed: 9 }, 0.8),
      ],
      cape,
    );
    limbs(['foreL', 'foreR', 'shinL', 'shinR'], { base: brown, band: sand });
    on(
      'hips',
      kilt(
        0.56,
        cells(28, 20),
        { base: brown, band: burgundy, torn: 0.24, fringe: true, seed: 15 },
        { base: ochre, band: wine, seed: 6 },
      ),
      skirt,
    );
  }
  if (who === 'chief') {
    // A cloak of undyed cloth down to the sand, open in front, slit for his tail.
    for (const [i, [from, to]] of (
      [
        [0.62, 3.2],
        [-3.2, -0.62],
      ] as const
    ).entries())
      on(
        'chest',
        [
          thrown(
            {
              line: [
                [0.13, 0.7],
                [0.2, 0.665],
                [0.33, 0.605],
                [0.45, 0.47],
                [0.53, 0.2],
                [0.55, -0.3],
                [0.58, -0.84],
              ],
              from,
              to,
              deep: 0.95,
              vent: 0.4,
              short: (a) => 0.3 * smooth(1.3, 0.62, Math.abs(a)),
              folds: 8,
              behind: 0.3,
              loose: 0.6,
              inward: 0.5,
            },
            cells(74, 74),
            {
              base: linen,
              band: burgundy,
              torn: 0.1,
              fringe: true,
              seed: 21 + i,
              bands: (v) =>
                (v > 0.8 && v < 0.9) || (v > 0.92 && v < 0.935) || (v > 0.76 && v < 0.775) ? 1 : 0,
            },
          ),
        ],
        cape,
      );
    on('neck', [
      frill(cells(120, 30), {
        base: burgundy,
        band: ochre,
        seed: 30,
        bands: (v) => ((v > 0.42 && v < 0.52) || (v > 0.72 && v < 0.77) || v > 0.94 ? 1 : 0),
      }),
    ]);
    limbs(['foreL', 'foreR', 'shinL', 'shinR'], { base: linen, band: burgundy });
    on(
      'hips',
      kilt(
        0.74,
        cells(30, 26),
        { base: wine, band: ochre, torn: 0.16, fringe: true, seed: 24 },
        { base: ochre, band: wine, seed: 25 },
      ),
      skirt,
    );
  }
  return out;
}

/** The chief's collar: plates from every ship that fell here, hung in two rows on a cord. */
function collar(): Piece[] {
  const out: Piece[] = [];
  for (const [row, n] of [
    [0, 9],
    [1, 7],
  ])
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n - 0.5) * (row ? 1.5 : 2.1);
      const y = 0.5 - row * 0.1 - 0.05 * Math.cos(a * 1.4);
      const r = 0.262 + row * 0.022;
      const high = 0.1 + 0.035 * ((i * 7 + row * 3) % 3) - 0.03 * Math.abs(a);
      const at: [number, number, number] = [
        Math.sin(a) * r * 1.05,
        y - high / 2,
        Math.cos(a) * r * 0.88,
      ];
      out.push(
        {
          geo: moved(
            new THREE.CylinderGeometry(0.034, 0.026, 0.012, 6),
            at,
            [Math.PI / 2, 0, -a],
            [1, 1, high / 0.06],
          ),
          colour: [STEEL, COPPER.iron, PAINT, COPPER.burnt][(i + row * 2) % 4],
        },
        {
          geo: moved(
            new THREE.TorusGeometry(0.009, 0.003, 5, 10),
            [at[0], y + 0.012, at[2]],
            [0, a, 0],
          ),
          colour: RIM,
        },
      );
    }
  return out;
}

/** Scrap tied on, and what it holds. */
function arm(who: DesertLizard, b: LizardBones) {
  const { metal, glow } = weapon(STANCE[who].weapon);
  const big = who === 'scarf' || who === 'shawl' ? 1.3 : 1;
  b.at.handR.add(new THREE.Mesh(forge(metal, 21).scale(1, big, big), b.mats.suit));
  for (const g of glow.map((e) => e.scale(1, big, big)))
    b.at.handR.add(new THREE.Mesh(g, b.mats.glow));
  const plate = (n: 'armL' | 'armR', s: number, seed: number) => {
    const m = new THREE.Mesh(forge(pauldron(s, 0.115, seed), 23 + seed), b.mats.suit);
    // The bone's middle is halfway down the arm; the plate sits on the shoulder.
    m.position.y = -0.15;
    m.rotation.x = Math.PI;
    b.at[n].add(m);
  };
  if (who === 'scarf') plate('armL', 1, 2);
  if (who === 'cape') plate('armR', -1, 4);
  if (who === 'chief') {
    const ribs = Array.from({ length: RIBS }, (_, k) => ({
      geo: horn(
        [0, 0.35, 0.7, 1.04].map((s) => rib(k, s).toArray() as [number, number, number]),
        0.019,
        0.004,
      ),
      colour: k % 2 ? COPPER.burnt : COPPER.sand,
    }));
    b.at.neck.add(new THREE.Mesh(forge(ribs, 27), b.mats.suit));
    b.at.chest.add(new THREE.Mesh(forge(collar(), 28), b.mats.suit));
  }
}

/** One lizard of the desert: feet at y 0, facing +z, about 2.3 m tall (the chief about 3). */
export function buildDesertLizard(
  who: DesertLizard,
  env: THREE.Texture | null,
  fine = true,
): DesertLizardView {
  const stance = STANCE[who];
  const bones = new LizardBones({ ...stance, own: ATTITUDES[who] }, env);
  arm(who, bones);
  const wind = { value: 0 };
  const cloth = dress(who, bones, fine);
  const hung = cloth.length ? new Hung(bones, cloth, fine) : null;
  const mat = hung && clothMaterial(env, wind, hung.net);
  const shade = hung && clothShade(hung.net);
  const { meshes, skeleton } = skinned(bones, cloth, mat);
  for (const m of meshes) if (shade && m.material === mat) m.customDepthMaterial = shade;
  const group = new THREE.Group();
  group.userData.lizard = who;
  bones.root.add(...meshes);
  bones.root.scale.setScalar(stance.size);
  group.add(bones.root);
  // Nobody moves in step with the next one.
  const own = DESERT_LIZARDS.indexOf(who) * 1.7;
  bones.loose(own * 3);
  hung?.settle();
  let was: number | null = null;
  return {
    group,
    size: stance.size,
    update(t, walk = 0, strike = null, down = 0, point = null, reel = [0, 0]) {
      const dt = was === null ? 0 : Math.min(0.1, Math.max(0, t - was));
      was = t;
      wind.value = t + own;
      bones.reel = reel;
      bones.pose(dt, walk, strike, down, point);
      hung?.step(dt);
    },
    dispose() {
      group.removeFromParent();
      skeleton.dispose();
      bones.root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      mat?.dispose();
      shade?.dispose();
      hung?.dispose();
      bones.dispose();
    },
  };
}
