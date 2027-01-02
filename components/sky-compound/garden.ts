/**
 * The big dome (docs/specs/drive-sky-compound.md, "The big dome"): the whole visual language of Sky Maps
 * round you, eight families of shapes that never stand quite still, under a sky of their colours. What
 * you touch lights up and sends a ring of light through its family.
 */

import * as THREE from 'three';
import { BIG, DOMES, FLAT, familyAt, GARDEN } from '@/lib/art/sky-compound';
import type { V3 } from '@/lib/art/sky-lab-shapes';
import { type Bubble, bubble, FAMILIES, MANY, WORDS } from '@/lib/art/sky-language';
import { type Dials, PLAIN } from './dials';
import { SHEET, type Shine, Shining } from './look';
import { lettersCome, nearest, write } from './plates';

/** How many small lights hang under a roof. */
export const ROOF = 150;

/** Small lights under the roof, in the order of a sunflower, a slow wave running outward through them. */
export function roofLights(nr: number, t: number, warmth = 0.5): Shine[] {
  const d = DOMES[nr];
  const many = nr === BIG ? ROOF : 80;
  return Array.from({ length: many }, (_, i) => {
    const a = i * 2.39996 + t * 0.006;
    const k = Math.sqrt((i + 6) / (many + 6));
    const r = (0.36 + 0.52 * k) * d.r;
    const size = 0.14 + 0.16 * (((i * 7919) % 97) / 97);
    const wave = 0.5 + 0.5 * Math.sin(t * 0.45 - k * 9);
    return {
      at: [
        d.x + Math.sin(a) * r,
        Math.sqrt(1 - (r / d.r) ** 2) * d.r * FLAT - 0.35,
        d.z + Math.cos(a) * r,
      ],
      yaw: a + Math.PI,
      lean: -0.5,
      w: size,
      h: size,
      round: 1,
      // The big dome has all the colours, the others the neighbours of their own.
      u:
        nr === BIG
          ? (d.out - a) / (Math.PI * 2) + (warmth - 0.5) * 0.9
          : nr / 6 + 0.12 * Math.sin(a),
      lit: 0.66 + 0.34 * wave,
      seen: 0.16 + 0.84 * wave * wave,
    };
  });
}

/** From as it is made (the middle of the dial) to all tiles or all bubbles. */
export const rounder = (own: number, dial: number) =>
  dial < 0.5 ? own * dial * 2 : own + (1 - own) * (dial - 0.5) * 2;

/** How many families round the ring from one to another. */
export function apart(a: number, b: number): number {
  const off = Math.abs(a - b) % FAMILIES.length;
  return Math.min(off, FAMILIES.length - off);
}

/** All the words of the dome on one sheet, each in the shape it is shown on. */
function wordSheet(): THREE.CanvasTexture {
  const { cols, rows, w, h } = SHEET;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [cols * w, rows * h];
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  const c = canvas.getContext('2d');
  const shapes = FAMILIES.flatMap((_, f) =>
    Array.from({ length: MANY }, (_, i) => bubble(f, i, 0)),
  );
  const draw = () => {
    c?.clearRect(0, 0, canvas.width, canvas.height);
    WORDS.forEach((text, i) => {
      const on = shapes.find((b) => b.word === i);
      if (!c || !on) return;
      write(c, (i % cols) * w, Math.floor(i / cols) * h, { ...on, yaw: 0, seen: 1, text });
    });
    map.needsUpdate = true;
  };
  draw();
  void lettersCome().then(draw);
  return map;
}

export class Garden {
  readonly group: THREE.Group;
  dials: Dials = { ...PLAIN };
  /** What you chose, by its place in all of them. */
  readonly chosen = new Set<number>();
  private words = wordSheet();
  private shining = new Shining(FAMILIES.length * MANY + ROOF, this.words, true, 0.4);
  private now: Shine[] = [];
  private warm = new Float32Array(FAMILIES.length * MANY);
  private ring: { family: number; at: V3; from: number } | null = null;

  constructor() {
    this.group = this.shining.group;
    this.group.visible = false;
  }

  /** `t` in seconds; `hand` is what your finger points along, if it rests there; `front` is the family
   * before you (the others wait in half light), or null when you walk about. */
  update(t: number, dt: number, hand: THREE.Ray | null, front: number | null = null) {
    const { round, warmth, glow } = this.dials;
    this.shining.glow = 0.2 + glow * 1.3;
    const held = hand ? this.on(hand) : -1;
    const ring = this.ring && t - this.ring.from < 4 ? this.ring : null;
    const all: Shine[] = [];
    FAMILIES.forEach((_, family) => {
      const { at, yaw } = familyAt(family);
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      const off = front === null ? 0 : apart(family, front);
      const here = 1 - 0.8 * Math.max(0, Math.min(1, (off - 0.4) * 2));
      for (let i = 0; i < MANY; i++) {
        const nr = family * MANY + i;
        const b = bubble(family, i, t);
        const star = this.chosen.has(nr);
        const want = nr === held ? 1 : star ? 0.55 : 0;
        this.warm[nr] += (want - this.warm[nr]) * Math.min(1, dt * (want ? 8 : 1.2));
        let up = this.warm[nr];
        if (ring?.family === family) {
          const age = t - ring.from;
          const far = Math.hypot(b.at[0] - ring.at[0], b.at[1] - ring.at[1]);
          up += Math.exp(-(((far - age * 1.5) / 0.3) ** 2)) * Math.exp(-age * 0.7);
        }
        const big = GARDEN.big * (1 + 0.14 * up);
        const [x, y, z] = [
          b.at[0] * GARDEN.big,
          b.at[1] * GARDEN.big,
          b.at[2] * GARDEN.big + 0.2 * up,
        ];
        all.push({
          ...this.dressed(b, round, warmth),
          at: [at[0] + x * c + z * s, GARDEN.y + y, at[1] - x * s + z * c],
          yaw: yaw + b.turn,
          roll: b.roll,
          w: b.w * big,
          h: b.h * big,
          lit: Math.min(1.16, b.lit + 0.4 * up),
          seen: b.w ? here : 0,
          star,
          cell: b.word,
        });
      }
    });
    all.push(...roofLights(BIG, t, warmth));
    this.now = all;
    this.shining.draw(all);
  }

  private dressed(b: Bubble, round: number, warmth: number) {
    // Round is round in both ways: a tile on its way to a bubble evens out its sides.
    const r = rounder(b.round, round);
    return { round: r, u: b.u + (warmth - 0.5) * 0.9 };
  }

  private on(ray: THREE.Ray): number {
    const i = nearest(this.now.slice(0, FAMILIES.length * MANY), ray);
    return i;
  }
  /** You touch it: it is chosen, or not any more, and its family feels it. */
  tap(ray: THREE.Ray, t: number): boolean {
    const i = this.on(ray);
    if (i < 0) return false;
    if (!this.chosen.delete(i)) this.chosen.add(i);
    const family = Math.floor(i / MANY);
    this.ring = { family, at: bubble(family, i % MANY, t).at, from: t };
    return true;
  }

  dispose() {
    this.words.dispose();
  }
}
