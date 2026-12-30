import { describe, expect, it } from 'vitest';
import { newWrestle, stepWrestle, type Wrestle, wrestleHint } from './arm-wrestle';

const DT = 1 / 30;
function play(hold: (w: Wrestle) => boolean, losses = 0, most = 90) {
  const w = newWrestle(losses);
  const seen: string[] = [];
  while (!w.over && w.t < most) seen.push(...stepWrestle(w, hold(w), DT));
  return { w, seen };
}
/** Pushes when he tires, and otherwise only as much as keeps the hands up. */
const wise = (w: Wrestle) =>
  w.mood === 'tires' ? true : w.mood === 'pushes' ? w.at < -0.35 : w.breath > 0.75;

describe('arm wrestling', () => {
  it('is won in a good fight by whoever pushes while he is tired', () => {
    const { w, seen } = play(wise);
    expect(w.over).toBe('won');
    expect(w.t).toBeGreaterThan(5);
    expect(w.t).toBeLessThan(35);
    expect(seen).toContain('tires');
    expect(seen.at(-1)).toBe('won');
  });

  it('is won too by whoever only knows to push when he is tired', () => {
    const { w } = play((g) => g.mood === 'tires');
    expect(w.over).toBe('won');
    expect(w.t).toBeLessThan(45);
  });

  it('is lost by whoever does nothing', () => {
    const { w } = play(() => false);
    expect(w.over).toBe('lost');
    expect(w.at).toBe(-1);
  });

  it('costs breath: hold on for ever and you are spent', () => {
    const { seen } = play(() => true);
    expect(seen).toContain('spent');
  });

  it('is won by anybody after a few times, however they play', () => {
    expect(play(() => true, 3).w.over).toBe('won');
  });

  it('does nothing once it is over', () => {
    const { w } = play(() => false);
    const { t } = w;
    expect(stepWrestle(w, true, DT)).toEqual([]);
    expect(w.t).toBe(t);
    expect(wrestleHint(w, true)).toBe('');
  });

  it('says what helps', () => {
    const w = newWrestle();
    expect(wrestleHint(w, true)).toMatch(/button/);
    expect(wrestleHint(w, false)).toMatch(/space/);
    w.mood = 'tires';
    expect(wrestleHint(w, true)).toMatch(/Push/);
    w.breath = 0.1;
    expect(wrestleHint(w, true)).toBe('');
    w.mood = 'pushes';
    expect(wrestleHint(w, true)).toMatch(/save/);
    w.spent = true;
    expect(wrestleHint(w, true)).toMatch(/Breathe/);
    expect(wrestleHint({ ...newWrestle(), t: 9 }, true)).toBe('');
  });
});
