import { describe, expect, it } from 'vitest';
import {
  BODY,
  beadwork,
  corduroy,
  PLAIN_SPOT,
  PRINTS,
  type PrintKind,
  printOf,
} from './groovy-prints';

const KINDS = Object.keys(PRINTS) as PrintKind[];

/** How much of the front and back is not the cloth's own colour. */
function covered(kind: PrintKind) {
  const count = new Map<string, number>();
  let n = 0;
  for (let x = -0.9; x < 0.9; x += 0.01)
    for (let y = -0.15; y < 0.5; y += 0.01) {
      const c = PRINTS[kind](x, y, false).map(Math.round).join();
      count.set(c, (count.get(c) ?? 0) + 1);
      n++;
    }
  return 1 - Math.max(...count.values()) / n;
}

describe('the prints', () => {
  it('are not overloaded: most of a printed shirt is plain cloth', () => {
    for (const kind of ['daisy', 'waves', 'vine'] as const)
      expect(covered(kind), kind).toBeLessThan(0.35);
    // Nearly all of the stitched one.
    expect(covered('vine')).toBeLessThan(0.05);
  });

  it.each(KINDS)('%s meets itself in the middle of the back', (kind) => {
    const half = BODY.wide / 2;
    for (let y = -0.1; y < 0.5; y += 0.013) {
      const [a, b] = [-1, 1].map((s) => PRINTS[kind](s * (half - 1e-5), y, false));
      a.forEach((v, i) => {
        expect(Math.abs(v - b[i])).toBeLessThan(16);
      });
    }
  });

  it('has a plain spot between the daisies for the collar', () => {
    expect(PRINTS.daisy(...PLAIN_SPOT, false)).toEqual(
      PRINTS.daisy(PLAIN_SPOT[0] + 0.005, PLAIN_SPOT[1], false),
    );
  });

  it('are painted once, and smaller for a phone', () => {
    const phone = printOf('waves', false, false);
    expect(printOf('waves', false, false)).toBe(phone);
    expect(printOf('waves', false, true).image.width).toBe(phone.image.width * 2);
    expect(corduroy()).toBe(corduroy());
    expect(beadwork()).toBe(beadwork());
  });
});
