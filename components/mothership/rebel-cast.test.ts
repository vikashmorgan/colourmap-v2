import { describe, expect, it } from 'vitest';
import { REBEL_SPOTS } from '@/lib/art/faction-towns';
import { toBuild } from '@/lib/art/robot-build';
import { TWINS } from '@/lib/art/twins';
import { REBEL_CAST, UNCLE_JIM, YELLOW_ROBOTS } from './rebel-cast';

describe('the robots with a place in the game', () => {
  it('gives a red crest to nobody: the boss wears his hat', () => {
    expect(Object.values(REBEL_CAST).filter((p) => p.choice.dye === 'red')).toEqual([]);
    expect(UNCLE_JIM.build).toMatchObject({ bubble: 'teeth', top: 'none' });
  });

  it('keeps Uncle Jim as he was built: every choice is one the robot builder has', () => {
    expect(toBuild(UNCLE_JIM.build)).toEqual(UNCLE_JIM.build);
    expect(UNCLE_JIM.build).toMatchObject({ eyes: 'lone', coat: 'captain', dye: 'burgundy' });
  });

  it('has somebody for every spot, no two with one head or in step', () => {
    const cast = Object.values(REBEL_CAST);
    expect([...Object.keys(REBEL_CAST), 'uncleJim', ...Object.keys(TWINS)].sort()).toEqual(
      Object.keys(REBEL_SPOTS).sort(),
    );
    expect(new Set(cast.map((p) => p.kind)).size).toBe(cast.length);
    const late = [UNCLE_JIM, ...cast].map((p) => p.manner.late);
    expect(new Set(late).size).toBe(late.length);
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
