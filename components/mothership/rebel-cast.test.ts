import { describe, expect, it } from 'vitest';
import { REBEL_SPOTS } from '@/lib/art/faction-towns';
import { REBEL_CAST } from './rebel-cast';

describe('the robots with a place in the game', () => {
  it('gives a red crest to the leader and to nobody else', () => {
    const red = Object.entries(REBEL_CAST).filter(([, p]) => p.choice.dye === 'red');
    expect(red.map(([who]) => who)).toEqual(['leader']);
  });

  it('has somebody for every spot, no two with one head or in step', () => {
    const cast = Object.values(REBEL_CAST);
    expect(Object.keys(REBEL_CAST).sort()).toEqual(Object.keys(REBEL_SPOTS).sort());
    expect(new Set(cast.map((p) => p.kind)).size).toBe(cast.length);
    expect(new Set(cast.map((p) => p.manner.late)).size).toBe(cast.length);
  });
});
