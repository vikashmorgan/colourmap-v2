import { describe, expect, it } from 'vitest';

import { CREATURES, creatureById, strikePose } from './creatures';

describe('CREATURES', () => {
  it('has three goblins and three lizardmen with unique ids', () => {
    expect(CREATURES.filter((c) => c.kind === 'goblin')).toHaveLength(3);
    expect(CREATURES.filter((c) => c.kind === 'lizard')).toHaveLength(3);
    expect(new Set(CREATURES.map((c) => c.id)).size).toBe(CREATURES.length);
  });

  it('makes lizardmen taller than goblins', () => {
    const tallestGoblin = Math.max(
      ...CREATURES.filter((c) => c.kind === 'goblin').map((c) => c.height),
    );
    for (const c of CREATURES.filter((x) => x.kind === 'lizard'))
      expect(c.height).toBeGreaterThan(tallestGoblin);
  });
});

describe('creatureById', () => {
  it('finds a creature by id', () => {
    expect(creatureById('vyss').name).toBe('Vyss');
  });

  it('falls back to the first creature for an unknown id', () => {
    expect(creatureById('nobody')).toBe(CREATURES[0]);
  });
});

describe('strikePose', () => {
  it('is at rest before and after a swing', () => {
    expect(strikePose(0).crouch).toBeCloseTo(0);
    expect(strikePose(1).crouch).toBeCloseTo(0);
    expect(strikePose(1).shoulder).toBeCloseTo(0.6);
  });

  it('winds the arm back, then swings it through', () => {
    const windUp = strikePose(0.4);
    const end = strikePose(1);
    expect(windUp.shoulder).toBeLessThan(-2);
    expect(end.shoulder).toBeGreaterThan(windUp.shoulder);
  });

  it('clamps strike outside 0..1', () => {
    expect(strikePose(-1)).toEqual(strikePose(0));
    expect(strikePose(2)).toEqual(strikePose(1));
  });
});
