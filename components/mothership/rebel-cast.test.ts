import { describe, expect, it } from 'vitest';
import { REBEL_SPOTS } from '@/lib/art/faction-towns';
import { REBEL_CAST, YELLOW_ROBOTS } from './rebel-cast';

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

describe('the yellow robots', () => {
  it('has the one-eyed one bare, without lids on his shoulder plates, and the other in a coat', () => {
    const { hero, coat } = YELLOW_ROBOTS;
    expect(hero.choice).toMatchObject({ body: 'shield', discs: false, bare: true, legs: 'thin' });
    expect(coat.choice.bare).toBeFalsy();
    // "those cables … are not necessary"
    for (const { choice } of [hero, coat]) expect(choice.cables).toBeUndefined();
    expect(coat.choice.legs).toBe('thin');
  });
});
