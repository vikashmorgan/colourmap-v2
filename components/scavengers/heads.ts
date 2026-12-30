/**
 * Heads of the Scavengers (docs/specs/drive-scavengers.md): heads from the robot pack
 * (components/robots), each with one thing off a wreck put on it. The siren is a head of its own.
 */

import * as THREE from 'three';
import { mix } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { finish, type Recipe, type RobotHead, robotHead } from '@/components/robots/head';
import {
  bar,
  bolts,
  hang,
  pipe,
  ring,
  type Site,
  shop,
  slab,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import { leaderHead } from './leader-heads';
import { saw } from './scrap';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const worn = (plate: string, second: string, light: string | null = null): Tone => ({
  plate,
  second,
  dark: '#29201a',
  trim: '#8f6238',
  pad: '#3a281c',
  light,
  painted: true,
});

/** The paint Treads had before he rusted; two under a wolf still wear it. */
export const OLIVE = worn('#5c5a3c', '#33291c');

/** Old paints, none of them clean, and nobody's uniform. */
export const PAINT = {
  sawtooth: worn('#7a3a28', '#3f332a'),
  treads: worn('#80603e', '#4a2a1a', '#ff7a1e'),
  hubcap: worn('#9a6c2c', '#56291f'),
  siren: worn('#a89a7c', '#6a2c20'),
  magpie: worn('#4a6058', '#7a5232', '#ff7a1e'),
} satisfies Record<string, Tone>;
export type ScavengerName = keyof typeof PAINT;

type Put = (s: Site) => void;

/** A head from the pack, with something on it. */
const fitted =
  (recipe: Omit<Recipe, 'tone' | 'neck'>, put: Put) =>
  (t: Tone, env: THREE.Texture | null, fine: boolean): RobotHead => {
    const base = robotHead({ ...recipe, neck: 'bellows', tone: t }, env, fine);
    const g = new THREE.Group();
    put({ p: shop(env, fine), g, t });
    const more = finish(g);
    const group = new THREE.Group();
    group.add(base.group, more.group);
    return {
      group,
      update(time) {
        base.update(time);
        more.update(time);
      },
      dispose() {
        base.dispose();
        more.dispose();
      },
    };
  };

export const SCAVENGER_HEADS: Record<
  ScavengerName,
  (t: Tone, env: THREE.Texture | null, fine: boolean) => RobotHead
> = {
  /** Half a circular saw stands on his crown for a crest. */
  sawtooth: fitted({ skull: 'block', face: 'lone', ears: 'pebble' }, (s) => {
    const { p, t, g } = s;
    const at = hang(g, V(0, 0.092, -0.012), V(1, 0, 0));
    saw(s, at, 0.135, Math.PI);
    at.rotation.set(0, Math.PI / 2, 0);
    // Two rails hold it on.
    for (const x of [-1, 1]) {
      const rail = new THREE.Shape();
      rail.moveTo(-0.082, -0.004);
      rail.lineTo(0.082, -0.004);
      rail.lineTo(0.074, 0.03);
      rail.lineTo(-0.074, 0.03);
      const o = hang(at, V(0, 0, x * 0.0085 - 0.003));
      slab(s, o, rail, 0.006, p.worn(t.dark), 0.001);
      for (const z of [-0.055, 0, 0.055])
        bar(s, hang(at, V(z, 0.014, x * 0.012), V(0, 0, x)), 0.007, 0, 0.007, p.worn(t.trim), 6);
    }
  }),

  /** An engine with the tread of a tyre for a crest; the tyre itself is round his neck. */
  treads: (t, env, fine) => leaderHead('engine', t, env, fine),

  /** A hubcap for a face, wired on, with one hole to look out of. */
  hubcap: fitted({ skull: 'bell', face: 'lone', ears: 'gears' }, (s) => {
    const { p, t, g } = s;
    const at = hang(g, V(0, 0.012, 0.082), V(0, 0.02, 1));
    const steel = p.worn('#a99c8c', false, 0.28);
    turned(
      s,
      at,
      [
        [0.034, 0.052],
        [0.04, 0.056],
        [0.052, 0.05],
        [0.066, 0.03],
        [0.09, 0.026],
        [0.104, 0.034],
        [0.118, 0.03],
        [0.126, 0.012],
        [0.122, 0.006],
        [0.1, 0.018],
        [0.05, 0.024],
        [0.034, 0.044],
      ],
      steel,
      80,
    );
    // Ribs, like any wheel's.
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2;
      const [c, n] = [Math.cos(a), Math.sin(a)];
      pipe(
        s,
        at,
        [V(c * 0.068, n * 0.068, 0.029), V(c * 0.088, n * 0.088, 0.026)],
        0.0052,
        p.worn(t.dark),
      );
    }
    const eye = mesh(
      new THREE.SphereGeometry(0.045, p.n(36), p.n(18), 0, Math.PI * 2, 0, 0.9),
      p.black(),
      at,
    );
    eye.rotation.x = Math.PI / 2;
    eye.position.z = 0.008;
    // The wire that keeps it there.
    for (const [y, turn] of [
      [0.06, 0.05],
      [-0.055, -0.08],
    ])
      ring(s, hang(g, V(0, y + 0.012, -0.004), V(0, 1, turn)), 0.108, 0.0032, 0, p.worn(t.trim));
  }),

  /** No face at all: an air raid siren that screams when he sees you. */
  siren(t, env, fine) {
    const g = new THREE.Group();
    const s: Site = { p: shop(env, fine), g, t };
    const { p } = s;
    const at = hang(g, V(0, 0.03, -0.02), V(0, 0.06, 1));
    const paint = p.worn(t.plate, true);
    const line: [number, number][] = [
      [0, -0.12],
      [0.05, -0.118],
      [0.066, -0.1],
      [0.066, -0.04],
    ];
    const flare = (k: number) => 0.05 + 0.115 * k ** 2.6;
    for (let i = 0; i <= 16; i++) line.push([flare(i / 16), mix(-0.03, 0.13, i / 16)]);
    line.push([0.172, 0.134], [0.172, 0.142], [0.162, 0.141]);
    turned(s, at, line, paint, 72);
    // Its red throat.
    const throat: [number, number][] = [];
    for (let i = 0; i <= 16; i++)
      throat.push([flare(1 - i / 16) - 0.005, mix(0.139, -0.02, i / 16)]);
    turned(s, at, throat, p.worn(t.second, true), 72);
    ring(s, at, 0.168, 0.0065, 0.139, p.worn(t.trim));
    const core = turned(
      s,
      at,
      [
        [0.047, -0.01],
        [0.044, 0.02],
        [0.03, 0.06],
        [0.01, 0.082],
        [0, 0.084],
      ],
      p.worn(t.trim),
      40,
    );
    core.scale.set(0.8, 0.8, 1);
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
      const [c, n] = [Math.cos(a), Math.sin(a)];
      pipe(
        s,
        at,
        [V(c * 0.02, n * 0.02, 0.05), V(c * 0.092, n * 0.092, 0.093)],
        0.0045,
        p.worn(t.dark),
      );
    }
    bolts(s, at, 8, 0.052, -0.118, 0.006, p.worn(t.trim));
    for (const z of [-0.09, -0.07, -0.05]) ring(s, at, 0.067, 0.005, z, p.worn(t.dark));
    // The foot it stood on, on some roof.
    const f = new THREE.Shape();
    f.moveTo(-0.05, -0.1);
    f.lineTo(0.05, -0.1);
    f.lineTo(0.034, 0);
    f.lineTo(-0.034, 0);
    slab(s, hang(g, V(0, 0, -0.105)), f, 0.06, p.worn(t.second, true), 0.003);
    NECKS.bellows(s, g);
    return finish(g);
  },

  /** The bars of a lorry's grille before two lights. */
  magpie: fitted({ skull: 'block', face: 'neonPair', ears: ['cups', 'dish'] }, (s) => {
    const { p, t, g } = s;
    const iron = p.worn('#7d7063', false, 0.4);
    const bend = (x: number, y: number) => V(x, y, 0.142 - 5.5 * x * x);
    for (let i = 0; i < 7; i++) {
      const x = mix(-0.087, 0.087, i / 6);
      // One was torn out of the way.
      const torn = i === 5 ? 0.02 : 0;
      pipe(s, g, [bend(x, 0.085), bend(x + torn, 0.02), bend(x, -0.06)], 0.0052, iron);
    }
    for (const y of [0.088, -0.063]) {
      const rim = Array.from({ length: 15 }, (_, i) => bend(mix(-0.1, 0.1, i / 14), y));
      rim.unshift(V(-0.104, y, 0.02));
      rim.push(V(0.104, y, 0.02));
      pipe(s, g, rim, 0.0085, p.worn(t.trim));
    }
  }),
};
