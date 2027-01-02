import { describe, expect, it, vi } from 'vitest';
import { BENCHES } from '@/lib/art/sky-lab';
import { drawNotes, notes, wrap } from './notes';

/** A pen that only remembers: each letter is as wide as half its size. */
const pen = () => {
  const said: { text: string; x: number; y: number; wide: number }[] = [];
  const c = {
    font: '',
    measureText: (s: string) => ({ width: (s.length * Number(/(\d+)px/.exec(c.font)?.[1])) / 2 }),
    fillText: (text: string, x: number, y: number) =>
      said.push({ text, x, y, wide: c.measureText(text).width }),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    roundRect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
  };
  return { c: c as unknown as CanvasRenderingContext2D, said };
};

describe('the notes beside a bench', () => {
  it('cut a line where it is too long, and lose no word', () => {
    const lines = wrap('one two three four', (s) => s.length < 9);
    expect(lines).toEqual(['one two', 'three', 'four']);
  });
  it('say the question, what is known and what comes next, all on the sheet', () => {
    for (const b of BENCHES) {
      const { c, said } = pen();
      drawNotes(c, b);
      const all = said.map((s) => s.text).join(' ');
      for (const t of [b.name, b.ask, b.know, b.next]) expect(all).toContain(t);
      for (const s of said) {
        expect(s.x + s.wide).toBeLessThan(1024);
        expect(s.y, `${b.name}: ${s.text}`).toBeLessThan(690);
      }
    }
  });
  it('hang as one sheet, also where no pen is to be had', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(notes(BENCHES[0]).geometry.type).toBe('PlaneGeometry');
    vi.restoreAllMocks();
  });
});
