import { describe, expect, it } from 'vitest';
import { type Shot, shotIn } from './bar-shots';

const shot = (time: number): Shot => ({
  at: [0, 0, 0],
  to: [1, 0, 0],
  look: [0, 0, 1],
  fov: 50,
  time,
});

describe('a row of slow pictures', () => {
  it('goes from one to the next, and round again', () => {
    const all = [shot(4), shot(6)];
    expect(shotIn(all, 0)).toMatchObject({ nr: 0, k: 0 });
    expect(shotIn(all, 2)).toMatchObject({ nr: 0, k: 0.5 });
    expect(shotIn(all, 7)).toMatchObject({ nr: 1, k: 0.5 });
    expect(shotIn(all, 12)).toMatchObject({ nr: 0, k: 0.5 });
  });
});
