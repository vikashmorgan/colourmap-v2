import { describe, expect, it } from 'vitest';
import {
  BLOCK,
  blockWindow,
  COMBOS,
  comboOf,
  isRed,
  lurch,
  PHRASES,
  type Press,
  phraseOf,
  recovery,
  SPECIALS,
  specialOf,
} from './blade-craft';
import { isKick, MOVES, type MoveId } from './blade-moves';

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

describe('staggering like a drunk', () => {
  it('goes both ways, forward and back, turns about, and never far', () => {
    let [x, z] = [0, 0];
    const seen: ReturnType<typeof lurch>[] = [];
    let far = 0;
    for (let t = 0; t < 4; t += 1 / 60) {
      const s = lurch(t, 3);
      seen.push(s);
      x += s.right / 60;
      z += s.ahead / 60;
      far = Math.max(far, Math.hypot(x, z));
    }
    for (const k of ['right', 'ahead', 'turn'] as const) {
      expect(Math.max(...seen.map((s) => s[k]))).toBeGreaterThan(0.5);
      expect(Math.min(...seen.map((s) => s[k]))).toBeLessThan(-0.5);
    }
    expect(far).toBeGreaterThan(0.6);
    expect(far).toBeLessThan(4);
  });

  it('is another way for each of them', () => {
    expect(lurch(1, 1)).not.toEqual(lurch(1, 2));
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

describe('the special button', () => {
  const near = { why: 'weak' as const, gap: 2.4, kickable: true, behind: true };

  it('never does the same twice running, and gets round to all of them', () => {
    const seen = new Set<string>();
    let last: MoveId | null = null;
    for (let i = 0; i < 20; i++) {
      const next = specialOf({ ...near, gap: i % 3 ? 2.4 : 4 }, i, last);
      expect(next).not.toBe(last);
      seen.add(next);
      last = next;
    }
    expect(seen.size).toBe(SPECIALS.length);
  });

  it('answers a stopped blow with a foot, unless there is nobody to kick', () => {
    for (let i = 0; i < 5; i++) {
      expect(isKick(specialOf({ ...near, why: 'blocked' }, i, 'kick'))).toBe(true);
      expect(isKick(specialOf({ ...near, why: 'blocked', kickable: false }, i, null))).toBe(false);
    }
  });

  it('flies from afar, and walks through nobody who stands at the edge', () => {
    expect(specialOf({ ...near, gap: 7 }, 2, 'quiet')).toBe('flykick');
    for (let i = 0; i < 5; i++)
      expect(specialOf({ ...near, behind: false }, i, null)).not.toBe('quiet');
  });
});
