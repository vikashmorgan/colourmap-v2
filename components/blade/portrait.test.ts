import { afterEach, describe, expect, it, vi } from 'vitest';

const made = vi.hoisted(() => ({
  opts: null as Record<string, unknown> | null,
  gone: 0,
  size: [0, 0],
  fail: false,
}));
vi.mock('@/components/blade/scene', () => ({
  DuelScene: class {
    constructor(_c: HTMLCanvasElement, opts: Record<string, unknown>) {
      made.opts = opts;
    }
    resize(w: number, h: number) {
      made.size = [w, h];
    }
    portrait() {
      if (made.fail) throw new Error('lost');
      return 'data:picture';
    }
    dispose() {
      made.gone++;
    }
  },
}));

import { STAGES } from '@/lib/art/blade-duel';
import { portraitOf } from './portrait';

afterEach(() => {
  Object.assign(made, { opts: null, gone: 0, fail: false });
});

describe('the picture of your robot', () => {
  it('is taken of that one alone, and everything is put away again', () => {
    expect(portraitOf('mine', false, 300)).toBe('data:picture');
    expect(made.opts).toMatchObject({ you: 'mine', fine: false, autoplay: false });
    // Past the last round nobody else is built.
    expect(made.opts?.stage).toBe(STAGES.length);
    expect(made.size).toEqual([300, 300]);
    expect(made.gone).toBe(1);
  });

  it('is put away too when it fails', () => {
    made.fail = true;
    expect(() => portraitOf('mine')).toThrow('lost');
    expect(made.gone).toBe(1);
  });
});
