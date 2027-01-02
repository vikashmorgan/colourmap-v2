/**
 * Bubbles and tiles with words on them (docs/specs/drive-sky-compound.md): one set of shapes and one sheet
 * of letters for all. The cards on a wall are such tiles, and so is every model on a table.
 */

import * as THREE from 'three';
import { family, wrap } from '@/components/sky-lab/notes';
import type { V3 } from '@/lib/art/sky-lab-shapes';
import { SHEET, type Shine, Shining } from './look';

const { cols: COLS, rows: ROWS, w: W, h: H } = SHEET;
export const MOST_PLATES = 72;

export interface Shown extends Omit<Shine, 'cell'> {
  text: string;
  /** A small word under it. */
  sub?: string;
}
const LINE = 1.02;

/** As large as the words let it be, in the middle: what it is in slanted serif, the small word round. */
export function write(c: CanvasRenderingContext2D, x: number, y: number, s: Shown) {
  // What is not as high as the sheet's own shape keeps its letters round.
  const tall = Math.min(1, (s.h / s.w) * (W / H));
  const high = H * tall;
  // In a bubble the first and the last line have less room than the middle.
  const bubble = s.round > 0.5;
  const serif = family('--font-ask', 'Georgia, serif');
  c.save();
  c.translate(x, y + (H - high) / 2);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#ffffff';
  const foot = s.sub ? 48 : 0;
  let lines: string[] = [];
  let size = bubble ? 128 : 104;
  const wide = (i: number, n: number) => {
    if (!bubble) return W - 60;
    const off = (Math.abs(i - (n - 1) / 2) + 0.35) * size * LINE + foot / 2;
    return 2 * Math.sqrt(Math.max(0, (W / 2 - 22) ** 2 - off ** 2));
  };
  for (; size > 26; size -= 3) {
    c.font = `italic 600 ${size}px ${serif}`;
    const width = (t: string) => c.measureText(t).width;
    const most = bubble ? W * 0.8 : W - 60;
    lines = wrap(s.text, (t) => width(t) < most);
    if (
      lines.length * size * LINE < high - foot - (bubble ? 20 : 44) &&
      lines.every((l, i) => width(l) < wide(i, lines.length))
    )
      break;
  }
  const from = (high - foot) / 2 - ((lines.length - 1) * size * LINE) / 2;
  lines.forEach((l, i) => {
    c.fillText(l, W / 2, from + i * size * LINE);
  });
  if (s.sub) {
    c.font = `400 34px ${family('--font-groovy', 'Georgia, serif')}`;
    c.fillText(s.sub, W / 2, from + (lines.length - 0.5) * size * LINE + 26);
  }
  c.restore();
}

/** Once the letters of the page have come: what was written before they did is written again. */
export function lettersCome(): Promise<unknown> {
  const letters = [
    `italic 600 40px ${family('--font-ask', 'serif')}`,
    `40px ${family('--font-groovy', 'serif')}`,
  ];
  return Promise.all(letters.map((l) => document.fonts?.load(l))).catch(() => null);
}

export class Plates {
  readonly mesh: THREE.Group;
  /** What is where, as last drawn. */
  now: Shown[] = [];
  private to: Shown[] = [];
  private sheet = document.createElement('canvas');
  private map: THREE.CanvasTexture;
  private cells: string[] = [];
  private shining: Shining;

  constructor() {
    [this.sheet.width, this.sheet.height] = [COLS * W, ROWS * H];
    this.map = new THREE.CanvasTexture(this.sheet);
    this.map.anisotropy = 4;
    this.shining = new Shining(MOST_PLATES, this.map);
    this.mesh = this.shining.group;
    const again = () => {
      this.cells = [];
      this.set(this.to);
    };
    void lettersCome().then(again);
  }

  /** What should be where. `at once` without flying there: for something that is new. */
  set(to: Shown[], atOnce = false) {
    this.to = to.slice(0, MOST_PLATES);
    if (atOnce) this.now = this.to.map((s) => ({ ...s, at: [...s.at] }));
    const c = this.sheet.getContext('2d');
    let changed = false;
    this.to
      .filter((s) => s.text)
      .slice(0, COLS * ROWS)
      .forEach((s, i) => {
        const key = `${s.text}|${s.sub}|${(s.h / s.w).toFixed(2)}|${s.round > 0.5}`;
        if (this.cells[i] === key) return;
        this.cells[i] = key;
        changed = true;
        if (!c) return;
        const [x, y] = [(i % COLS) * W, Math.floor(i / COLS) * H];
        c.clearRect(x, y, W, H);
        write(c, x, y, s);
      });
    if (changed) this.map.needsUpdate = true;
  }

  update(dt: number) {
    const k = 1 - Math.exp(-dt * 6);
    const go = (a: number, b: number) => a + (b - a) * k;
    let cell = 0;
    this.now = this.to.map((to, i) => {
      const was = this.now[i] ?? { ...to, seen: 0 };
      // What was nowhere comes up where it belongs.
      const at = was.seen < 0.02 ? to.at : (was.at.map((v, j) => go(v, to.at[j])) as V3);
      const turn = Math.atan2(Math.sin(to.yaw - was.yaw), Math.cos(to.yaw - was.yaw));
      return {
        ...to,
        at,
        yaw: was.yaw + turn * k,
        w: go(was.w, to.w),
        h: go(was.h, to.h),
        u: go(was.u, to.u),
        lit: go(was.lit, to.lit),
        seen: go(was.seen, to.seen),
      };
    });
    this.shining.draw(
      this.now.map((s) => ({ ...s, cell: s.text && cell < COLS * ROWS ? cell++ : -1 })),
    );
  }

  /** The nearest plate on this line of sight, or -1. */
  hit(ray: THREE.Ray): number {
    return nearest(this.now, ray);
  }

  dispose() {
    this.map.dispose();
  }
}

/** Which of them your finger is on, the nearest first; -1 for none. */
export function nearest(all: readonly Omit<Shine, 'cell'>[], ray: THREE.Ray): number {
  let [best, far] = [-1, Number.POSITIVE_INFINITY];
  all.forEach((s, i) => {
    if (s.seen < 0.3) return;
    const back = new THREE.Matrix4()
      .makeRotationY(s.yaw)
      .setPosition(...s.at)
      .invert();
    const o = ray.origin.clone().applyMatrix4(back);
    const d = ray.direction.clone().transformDirection(back);
    const t = -o.z / d.z;
    if (!(t > 0) || t > far) return;
    if (Math.abs(o.x + d.x * t) > s.w / 2 || Math.abs(o.y + d.y * t) > s.h / 2) return;
    [best, far] = [i, t];
  });
  return best;
}
