import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CoverStatus, Mark } from '@/components/cover/scene';
import LongSecond, { layOut, partNote } from './LongSecond';

afterEach(cleanup);
type Second = NonNullable<CoverStatus['second']>;
const marks: Mark[] = [
  { part: 'head', x: 0.5, y: 0.35, chance: 0.4, picked: 0 },
  { part: 'heart', x: 0.5, y: 0.45, chance: 0.72, picked: 1 },
  { part: 'arm', x: 0.52, y: 0.42, chance: 0.3, picked: 0 },
  { part: 'legs', x: 0.5, y: 0.6, chance: 0, picked: 0 },
];
const second = (o: Partial<Second> = {}): Second => ({
  mode: 'choose',
  marks,
  kind: 'mask',
  life: 0.6,
  of: 2,
  at: 0,
  left: 2,
  picks: [{ robot: 1, part: 'heart', chance: 0.72, hit: true }],
  now: 0,
  word: null,
  ...o,
});
function show(o: Partial<Second> = {}) {
  const on = { onPick: vi.fn(), onOther: vi.fn(), onBack: vi.fn(), onGo: vi.fn() };
  render(<LongSecond second={second(o)} size={{ w: 900, h: 500 }} {...on} />);
  return on;
}

describe('the long second', () => {
  it('says who it is and the chance for each part', () => {
    const on = show();
    expect(screen.getByText('The Mask')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Heart, 72 percent' }));
    expect(on.onPick).toHaveBeenCalledWith('heart');
  });

  it('does not let you choose what is hidden', () => {
    show();
    const legs = screen.getByRole('button', { name: 'Legs, hidden' }) as HTMLButtonElement;
    expect(legs.disabled).toBe(true);
  });

  it('shoots, takes one back, and looks at the next', () => {
    const on = show();
    fireEvent.click(screen.getByRole('button', { name: 'Shoot 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Take one back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next robot' }));
    expect(on.onGo).toHaveBeenCalled();
    expect(on.onBack).toHaveBeenCalled();
    expect(on.onOther).toHaveBeenCalledWith(1);
  });

  it('has nothing to shoot yet, and only one to look at', () => {
    show({ picks: [], of: 1 });
    expect((screen.getByRole('button', { name: /Shoot/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(screen.getByRole('button', { name: 'Let time go' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Next robot' })).toBeNull();
  });

  it('says whether each shot went in', () => {
    show({ mode: 'play', word: 'miss' });
    expect(screen.getByText('Missed')).toBeTruthy();
    expect(screen.getByText('Heart 72%')).toBeTruthy();
  });

  it('keeps the dials apart and on the screen, wide and tall', () => {
    for (const [w, h] of [
      [900, 420],
      [780, 360],
      [1280, 720],
      [390, 780],
      [360, 640],
    ]) {
      const at = layOut(marks, w, h);
      expect(at).toHaveLength(4);
      for (const a of at) {
        expect(a.dx).toBeGreaterThanOrEqual(40);
        expect(a.dx).toBeLessThanOrEqual(w - 40);
        expect(a.dy).toBeLessThan(h);
        for (const b of at)
          if (a !== b)
            expect(Math.hypot(a.dx - b.dx, a.dy - b.dy), `${w}x${h}`).toBeGreaterThan(110);
      }
    }
  });

  it('tells what a hit does to this one', () => {
    expect(partNote('hat', 'arm')).toBe('cannot shoot');
    expect(partNote('boxer', 'arm')).toBe('half a blow');
    expect(partNote('mask', 'head')).toBe('cannot see');
  });
});
