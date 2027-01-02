import { describe, expect, it } from 'vitest';
import { THEMES } from './sky-lab';
import {
  bend,
  bodies,
  bodyOf,
  constellation,
  gesture,
  ink,
  inkAt,
  LIMBS,
  lava,
  lot,
  MOST_INK,
  SIGNS,
  SWEEP,
  signOf,
  sweep,
  TILES,
  type TileBench,
  tile,
  type V3,
} from './sky-lab-shapes';

const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const row = (b: TileBench, way: number, theme = 1, turn = 0, t = 0) =>
  Array.from({ length: TILES }, (_, i) => tile(b, way, i, theme, turn, t)).filter((x) => x.size[0]);

describe('the signs of the themes', () => {
  it('are one folded inkblot each, not too many drops', () => {
    expect(SIGNS).toHaveLength(THEMES.length);
    for (const [i, s] of SIGNS.entries()) {
      expect(s.length).toBeLessThanOrEqual(MOST_INK);
      const sign = signOf(i);
      for (const [x, y, r] of sign)
        expect(sign.some((d) => d[0] === -x && d[1] === y && d[2] === r) || x === 0).toBe(true);
    }
  });
  it('know what is inside them', () => {
    const sign = signOf(0);
    expect(inkAt(sign, sign[0][0], sign[0][1])).toBeGreaterThan(1);
    expect(inkAt(sign, 3, 3)).toBeLessThan(1);
  });
  it('draw lots that stay the same', () => {
    expect(lot(7)).toBe(lot(7));
    expect(lot(7)).not.toBe(lot(8));
  });
});

describe('cards, boxes and windows', () => {
  it('fit over their bench in all nine ideas, for every theme', () => {
    for (const b of ['cards', 'boxes', 'building'] as const)
      for (const way of [0, 1, 2])
        for (const theme of THEMES.keys())
          for (const x of row(b, way, theme, 1.3, 7)) {
            expect([...x.at, ...x.size, x.turn, x.roll, x.hue].every(Number.isFinite)).toBe(true);
            expect(Math.abs(x.at[0]), `${b} ${way}`).toBeLessThan(1.7);
            expect(Math.abs(x.at[1]), `${b} ${way}`).toBeLessThan(1.5);
            expect(x.lit).toBeGreaterThanOrEqual(0);
            expect(x.lit).toBeLessThanOrEqual(1);
          }
  });
  it('have a card for every theme, the chosen one in front', () => {
    for (const way of [0, 1]) {
      const cards = row('cards', way, 4).filter((c) => c.ink >= 0);
      expect(new Set(cards.map((c) => c.ink)).size).toBe(8);
      const front = cards.reduce((a, c) => (c.at[2] > a.at[2] ? c : a));
      expect(front.ink).toBe(4);
    }
  });
  it('bring the next card to the front with one step', () => {
    const front = row('cards', 0, 4, 1).reduce((a, c) => (c.at[2] > a.at[2] ? c : a));
    expect(front.ink).toBe(5);
  });
  it('wind a month up with the same weekday over itself', () => {
    const days = row('cards', 2);
    expect(days).toHaveLength(35);
    expect(days[7].at[0]).toBeCloseTo(days[0].at[0]);
    expect(days[7].at[1]).toBeLessThan(days[0].at[1]);
  });
  it('light the sign of the theme in the boxes and the windows', () => {
    const lit = (b: TileBench, theme: number) => row(b, 0, theme).map((x) => x.lit > 0.5);
    for (const b of ['boxes', 'building'] as const) {
      expect(lit(b, 1)).not.toEqual(lit(b, 7));
      expect(lit(b, 1).some(Boolean)).toBe(true);
      expect(lit(b, 1).every(Boolean)).toBe(false);
    }
  });
  it('build the fuller towers higher', () => {
    const towers = row('building', 2);
    const full = towers.filter((x) => x.lit > 0.9).map((x) => x.size[1]);
    const empty = towers.filter((x) => x.lit < 0.1).map((x) => x.size[1]);
    expect(Math.min(...full)).toBeGreaterThan(Math.max(...empty));
  });
});

describe('the constellation', () => {
  it('joins every star of a theme, each once', () => {
    for (const theme of THEMES.keys()) {
      const { at, lines } = constellation(theme);
      expect(lines).toHaveLength(at.length - 1);
      const met = new Set([0]);
      for (const [a, b] of lines) {
        expect(met.has(a) && !met.has(b)).toBe(true);
        met.add(b);
      }
      expect(met.size).toBe(at.length);
    }
  });
});

describe('the bodies of heat', () => {
  it('have ten limbs, whatever they dance, and stay on the floor', () => {
    for (const theme of THEMES.keys())
      for (let t = 0; t < 6; t += 0.37) {
        const limbs = bodyOf(gesture(theme, t), 1);
        expect(limbs).toHaveLength(10);
        for (const l of limbs) {
          expect([...l.a, ...l.b].every(Number.isFinite)).toBe(true);
          expect(Math.min(l.a[1], l.b[1])).toBeGreaterThan(-0.15);
        }
      }
  });
  it('are wax with clear arms, legs, hands and feet, which never stands still', () => {
    for (const theme of THEMES.keys())
      for (let t = 0; t < 6; t += 0.5) {
        const body = bodyOf(gesture(theme, t), 1);
        const wax = lava(body, t);
        expect(wax).toHaveLength(LIMBS);
        // Every limb is where the move puts it, longer than it is thick.
        body.forEach((l, i) => {
          expect([wax[i].a, wax[i].b]).toEqual([l.a, l.b]);
          if (i > 1) expect(far(wax[i].a, wax[i].b)).toBeGreaterThan(wax[i].r * 1.5);
        });
        // Two hands and two feet, at the ends of them.
        expect(wax.slice(10).map((l) => l.a)).toEqual([3, 7, 5, 9].map((i) => body[i].b));
      }
    const still = bodyOf(gesture(7, 1), 1);
    expect(lava(still, 1).map((l) => l.r)).not.toEqual(lava(still, 2).map((l) => l.r));
  });
  it('dance each theme in its own way', () => {
    const all = [...THEMES.keys()].map((i) => JSON.stringify(gesture(i, 1)));
    expect(new Set(all).size).toBe(THEMES.length);
  });
  it('keep an arm as long as it is', () => {
    const k = bend([0, 0, 0], [0.3, 0, 0], 0.29, 0.28, [0, 1, 0]);
    expect(far([0, 0, 0], k)).toBeCloseTo(0.29);
    expect(far(k, [0.3, 0, 0])).toBeCloseTo(0.28);
    expect(k[1]).toBeGreaterThan(0);
  });
  it('are one, three in step, or two whose hands meet', () => {
    expect([0, 1, 2].map((w) => bodies(w, 3, 1, 1, null).length / LIMBS)).toEqual([1, 3, 2]);
    for (const theme of THEMES.keys()) {
      const two = bodies(2, theme, 1, 1, null);
      const hands = [two.slice(0, LIMBS), two.slice(LIMBS)].map((b) => b.flatMap((l) => [l.b]));
      const least = Math.min(...hands[0].flatMap((a) => hands[1].map((b) => far(a, b))));
      expect(least, THEMES[theme].name).toBeLessThan(0.16);
    }
  });
  it('reach for your hand', () => {
    const hand: V3 = [0.5, 0.3, 0.35];
    const least = (h: V3 | null) =>
      Math.min(...bodies(0, 7, 1, 1, h).map((l) => Math.hypot(l.b[0] - 0.5, l.b[1] - 0.3)));
    expect(least(hand)).toBeLessThan(least(null));
  });
});

describe('the ink', () => {
  it('is the same on both halves, and fuller and warmer from idea to idea', () => {
    const sums = [0, 1, 2].map((way) => {
      const drops = ink(way, 1, 2, 0, null);
      for (const d of drops)
        expect(
          drops.some((o) => Math.abs(o.a[0] + d.a[0]) < 1e-9 && Math.abs(o.a[1] - d.a[1]) < 1e-9),
        ).toBe(true);
      return [drops.reduce((n, d) => n + d.r, 0), drops.reduce((n, d) => n + d.warm, 0)];
    });
    for (const k of [0, 1]) {
      expect(sums[1][k]).toBeGreaterThan(sums[0][k]);
      expect(sums[2][k]).toBeGreaterThan(sums[1][k]);
    }
  });
  it('leans to your hand', () => {
    const hand: V3 = [0.9, 0.9, 0.35];
    const sum = (h: V3 | null) =>
      ink(1, 1, 2, 0, h).reduce((n, d) => n + Math.hypot(d.a[0] - 0.9, d.a[1] - 0.9), 0);
    expect(sum(hand)).toBeLessThan(sum(null));
  });
});

describe('the hand that works it', () => {
  it('pushes one step with each sweep, never back, and ends where it began', () => {
    let was = 0;
    for (let t = 0; t < SWEEP * 3; t += 0.05) {
      const { hand, steps } = sweep(t);
      expect(steps).toBeGreaterThanOrEqual(was);
      expect(Math.abs(hand)).toBeLessThanOrEqual(1);
      was = steps;
    }
    expect(sweep(0).hand).toBe(1);
    expect(sweep(SWEEP * 2).steps).toBeCloseTo(2);
    expect(sweep(SWEEP * 0.5).hand).toBeCloseTo(-1);
  });
});
