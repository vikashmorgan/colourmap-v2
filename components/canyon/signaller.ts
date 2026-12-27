/**
 * Semaphore, who starts the canyon race from the bridge (docs/specs/drive-canyon-crew.md): his whole
 * head is a signal lamp whose shutters blink, and he has a flag in each hand.
 */

import * as THREE from 'three';
import { frameHand } from '@/components/mothership/rebel-hands';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { ease, mix, noise } from '@/components/mothership/tailor';
import { finish, type RobotHead } from '@/components/robots/head';
import {
  bar,
  bolts,
  hang,
  ring,
  type Site,
  shop,
  slab,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import { blowing } from './cloth';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SEMAPHORE: Tone = {
  plate: '#cbbd9f',
  second: '#6b2f28',
  dark: '#2a211b',
  trim: '#a9743f',
  pad: '#4a3527',
  light: '#ffa63c',
  painted: true,
};

const R = 0.112;
const SLATS = 7;
/** Long and short, as on a ship at night: how open the shutters are (0..1) at second `t`. */
export function blink(t: number): number {
  const beat = 0.22;
  const word = '1110100011101110100000001010111000000000';
  const at = (((t / beat) % word.length) + word.length) % word.length;
  const i = Math.floor(at);
  const [was, is] = [word[(i + word.length - 1) % word.length], word[i]].map(Number);
  return mix(was, is, ease(at - i, 0, 0.35));
}

function head(env: THREE.Texture | null, fine: boolean): RobotHead {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t: SEMAPHORE };
  const { p, t } = s;
  const [paint, second, dark, trim] = [
    p.worn(t.plate, true),
    p.worn(t.second, true),
    p.worn(t.dark),
    p.worn(t.trim),
  ];
  const drum = hang(g, V(0, 0.045, 0.008));
  turned(
    s,
    drum,
    [
      [0, -0.128],
      [0.038, -0.124],
      [0.078, -0.105],
      [R - 0.006, -0.07],
      [R, -0.05],
      [R, 0.07],
      [R + 0.012, 0.074],
      [R + 0.014, 0.096],
      [R + 0.004, 0.104],
      [R - 0.008, 0.1],
      [R - 0.01, 0.03],
    ],
    paint,
    72,
  );
  turned(
    s,
    drum,
    [
      [R + 0.001, -0.02],
      [R + 0.0035, -0.017],
      [R + 0.0035, 0.024],
      [R + 0.001, 0.027],
    ],
    second,
    72,
  );
  bolts(s, drum, 10, R + 0.003, 0.102, 0.0045, trim);
  // The light, and rings of cut glass before it.
  bar(s, drum, R - 0.01, 0.03, 0.036, p.glow('#c4590f', 1), 56);
  bar(s, drum, 0.066, 0.034, 0.039, p.glow('#ff9a2e', 1.25), 48);
  bar(s, drum, 0.03, 0.038, 0.042, p.glow('#ffd07a', 1.7), 40);
  for (const r of [0.03, 0.05, 0.07, 0.09]) ring(s, drum, r, 0.0026, 0.044, p.glow('#ffc36a', 1.1));
  // The shutters.
  const slats = Array.from({ length: SLATS }, (_, i) => {
    const high = ((R - 0.012) * 2) / SLATS;
    const y = (i - (SLATS - 1) / 2) * high;
    const o = hang(drum, V(0, y, 0.076));
    o.userData.moving = true;
    const shape = new THREE.Shape();
    const h = high * 0.53;
    // Its two ends follow the round of the drum.
    for (const x of [1, -1])
      for (let k = 0; k <= 6; k++) {
        const up = x * mix(-h, h, k / 6);
        const half = Math.sqrt(Math.max(0, (R - 0.011) ** 2 - (y + up) ** 2));
        if (x > 0 && k === 0) shape.moveTo(half, up);
        else shape.lineTo(x * half, up);
      }
    slab(s, o, shape, 0.002, dark, 0.0008).position.z = -0.001;
    return o;
  });
  // It swings in a fork that stands on the neck.
  const fork = new THREE.Shape();
  const [wide, thick] = [R + 0.024, 0.014];
  fork.moveTo(-wide, 0.02);
  fork.lineTo(-wide, -0.05);
  fork.absarc(0, -0.05, wide, Math.PI, Math.PI * 2, false);
  fork.lineTo(wide, 0.02);
  fork.lineTo(wide - thick, 0.02);
  fork.lineTo(wide - thick, -0.05);
  fork.absarc(0, -0.05, wide - thick, Math.PI * 2, Math.PI, true);
  fork.lineTo(-wide + thick, 0.02);
  const yoke = hang(g, V(0, 0.045, -0.018));
  slab(s, yoke, fork, 0.026, second, 0.002);
  for (const x of [-1, 1]) {
    const pin = hang(g, V(x * (R - 0.004), 0.045, -0.005), V(x, 0, 0));
    bar(s, pin, 0.021, 0.018, 0.036, trim, 28);
    bar(s, pin, 0.012, 0.034, 0.042, dark, 20);
  }
  // A small chimney lets the heat out.
  const top = hang(g, V(0, 0.045 + R - 0.006, -0.02), V(0, 1, 0));
  turned(
    s,
    top,
    [
      [0.03, 0],
      [0.03, 0.022],
      [0.042, 0.026],
      [0.042, 0.034],
      [0.02, 0.046],
      [0, 0.048],
    ],
    second,
    36,
  );
  const neck = hang(g, V(0, -0.03, 0));
  neck.scale.setScalar(0.86);
  NECKS.bellows({ ...s, g: neck }, neck);
  const made = finish(g);
  return {
    ...made,
    update(time) {
      const open = blink(time);
      for (const o of slats) o.rotation.x = -1.35 * open;
    },
  };
}

/** How high each flag is held (radians out from the side): his right, his left. The race's start. */
const POSES: [right: number, left: number][] = [
  [0.5, 2.5],
  [1.55, 2.5],
  [1.55, 1.55],
  [2.6, 1.55],
  [2.6, 2.6],
  [2.6, 0.45],
];
const HOLD = 2.2;

/** What the two arms do at second `t`. */
export function pose(t: number): [right: number, left: number] {
  const at = (((t / HOLD) % POSES.length) + POSES.length) % POSES.length;
  const i = Math.floor(at);
  const k = ease(at - i, 0, 0.32);
  const [a, b] = [POSES[(i + POSES.length - 1) % POSES.length], POSES[i]];
  return [mix(a[0], b[0], k), mix(a[1], b[1], k)];
}

/** Along the pole from the fist. */
const POLE = { from: -0.12, to: 0.66 };
const FLAG = { from: 0.24, to: 0.65, wide: 0.46 };
const CHECKS = 5;

function flag(b: Fitted, i: 0 | 1) {
  const { site, mats } = b;
  const { p, t } = site;
  const side = i ? -1 : 1;
  const arm = b.arms[i];
  const fist = frameHand(arm, side, mats, b.look.metal, 0.95);
  const g = hang(fist, V(0, 0.032, 0), V(0, -0.72, 0.7));
  bar(site, g, 0.0085, POLE.from, POLE.to, p.pad('#5a3a22'), 14);
  bar(site, g, 0.0125, POLE.to - 0.004, POLE.to + 0.02, p.worn(t.trim), 16);
  const out = new THREE.Vector3();
  const [q, own, wind] = [new THREE.Quaternion(), new THREE.Quaternion(), V(0, 0, 0)];
  const plain = { base: '#7a2f27', worn: '#a9604a', deep: '#3a100e' };
  const dye = (u: number, v: number) =>
    (Math.floor(u * CHECKS - 1e-6) + Math.floor(v * 4 - 1e-6)) % 2 ? '#2f2622' : '#cdbf9f';
  const wave = blowing(
    g,
    mats,
    i ? 'chequered flag' : 'red flag',
    (u, v, time) => {
      // Hangs from the pole, blown along `out`.
      const far = u * FLAG.wide;
      const s = Math.sin(time * 5.2 - u * 7 + v * 1.4 + i * 2);
      const n = 0.05 * u ** 0.8 * s + 0.02 * u * Math.sin(time * 8.1 - u * 12);
      const at = V(0, 0, mix(FLAG.to, FLAG.from, v));
      at.addScaledVector(out, far * (1 - 0.06 * s * s));
      at.addScaledVector(V(0, 0, 1).cross(out), n);
      return at.add(V(0, 0, 0.006 * noise(v * 9 + i, 2) * ease(u, 0.9, 1)));
    },
    [40, 24],
    i ? { base: '#cdbf9f', worn: '#e6dabd', deep: '#5a4a34', dye } : plain,
  );
  return {
    wave(time: number, w: number) {
      // The canyon's wind, from his right and from behind him, and a little of the cloth's own weight.
      g.updateWorldMatrix(true, false);
      g.getWorldQuaternion(q).invert();
      b.root.getWorldQuaternion(own);
      wind
        .set(1, -0.34 + 0.06 * Math.sin(time * 0.9), 0.35)
        .applyQuaternion(own)
        .applyQuaternion(q);
      wind.z = 0;
      out.copy(wind.lengthSq() > 1e-4 ? wind.normalize() : V(1, 0, 0));
      wave(time, w);
    },
  };
}

function extra(b: Fitted) {
  const flags = [flag(b, 0), flag(b, 1)];
  return (t: number, w: number) => {
    const [right, left] = pose(t);
    [left, right].forEach((up, i) => {
      const side = i ? -1 : 1;
      const { group, low } = b.arms[i];
      group.rotation.z = mix(side * up, group.rotation.z, w);
      group.rotation.x = mix(-0.16, group.rotation.x, w);
      low.rotation.x = mix(-0.1, low.rotation.x, w);
    });
    for (const f of flags) f.wave(t, w);
  };
}

export const semaphore: RobotChoice = {
  own: { tone: SEMAPHORE, head },
  extra,
  torso: 'drum',
  hands: 'two paints',
  legs: 'thin',
  pads: 'paint',
  bare: true,
};
