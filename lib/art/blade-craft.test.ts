import { describe, expect, it } from 'vitest';
import {
  BLOCK,
  blockWindow,
  COMBOS,
  comboOf,
  isRed,
  PHRASES,
  type Press,
  phraseOf,
  recovery,
} from './blade-craft';
import { MOVES } from './blade-moves';

describe('the perfect block', () => {
  it('is generous once, and gets harder the more you only tap', () => {
    expect(blockWindow(0)).toBe(BLOCK.window);
    expect(blockWindow(1)).toBeLessThan(blockWindow(0));
    expect(blockWindow(20)).toBe(BLOCK.least);
  });
});

describe('balance', () => {
  it('comes back slower the more hurt they are, but always comes back', () => {
    expect(recovery(1)).toBe(1);
    expect(recovery(0.4)).toBeLessThan(recovery(0.8));
    expect(recovery(-1)).toBeGreaterThan(0);
  });
});

describe('what each boss says with its blade', () => {
  it('has three parts, each with phrases that take turns', () => {
    for (const kind of ['regent', 'hask', 'rival'] as const) {
      for (const phase of [1, 2, 3]) {
        const all = PHRASES[kind]?.[phase - 1] ?? [];
        expect(all.length).toBeGreaterThan(1);
        expect(phraseOf(kind, phase, 0)).toBe(all[0]);
        expect(phraseOf(kind, phase, 1)).toBe(all[1]);
        expect(phraseOf(kind, phase, all.length)).toBe(all[0]);
        for (const beat of all.flat()) expect(MOVES[beat.move], beat.move).toBeDefined();
      }
      // It changes halfway: a red blow by the last part at the latest, for each of them.
      expect(PHRASES[kind]?.flat(2).some((b) => isRed(b.move))).toBe(true);
    }
    expect(phraseOf('guard', 1, 0)).toBeNull();
  });
});

describe('combos', () => {
  it('go off on their last press and on no other', () => {
    for (const c of COMBOS) {
      const last = c.keys[c.keys.length - 1];
      const before = c.keys.slice(0, -1).join('');
      expect(comboOf(before, last)).toBe(c);
      for (const k of ['S', 'J', 'G', 'F'] as Press[])
        expect(comboOf(before.slice(0, -1), k)).toBeNull();
    }
  });

  it('are told apart by what you press', () => {
    const said = COMBOS.map((c) => c.keys.join(''));
    // None hides inside the beginning of another.
    for (const a of said) expect(said.filter((b) => b.startsWith(a))).toEqual([a]);
  });
});
