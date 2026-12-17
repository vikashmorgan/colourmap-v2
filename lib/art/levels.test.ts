import { describe, expect, it } from 'vitest';

import {
  FIXED_LEVEL,
  LEVELS,
  levelName,
  levelOf,
  TRANSFORMING,
  transformLevel,
  transforms,
} from './levels';

describe('LEVELS', () => {
  it('makes every level tougher, harder-hitting and better guarded than the one below', () => {
    for (const k of ['hp', 'power', 'guard', 'size'] as const) {
      expect(LEVELS[2][k]).toBeGreaterThan(LEVELS[1][k]);
      expect(LEVELS[3][k]).toBeGreaterThan(LEVELS[2][k]);
    }
    expect(LEVELS[1]).toEqual({ hp: 1, power: 1, guard: 0, size: 1 });
  });
});

describe('fixed and transforming kinds', () => {
  it('ranks the goblins by who they are: the grunt 1, the cleaver 2, the fire mage 3', () => {
    expect(FIXED_LEVEL['creature:skiv']).toBe(1);
    expect(FIXED_LEVEL['creature:grenna']).toBe(2);
    expect(FIXED_LEVEL['creature:murk']).toBe(3);
  });

  it('lets robots and lizardmen transform, and no fixed kind', () => {
    expect(transforms('robot:rusk')).toBe(true);
    expect(transforms('creature:sarrak')).toBe(true);
    expect(transforms('creature:skiv')).toBe(false);
    for (const k of TRANSFORMING) expect(FIXED_LEVEL[k]).toBeUndefined();
  });
});

describe('transformLevel', () => {
  it('starts at level 1 and climbs with the waves', () => {
    expect(transformLevel(1, 0)).toBe(1);
    expect(transformLevel(2, 1)).toBe(1);
    expect(transformLevel(3, 1)).toBe(2);
    expect(transformLevel(3, 0)).toBe(1);
    expect(transformLevel(7, 1)).toBe(3);
    expect(transformLevel(11, 0)).toBe(3);
    expect(transformLevel(40, 0)).toBe(3);
  });

  it('never goes down from one wave to the next', () => {
    for (let w = 1; w < 20; w++)
      for (const i of [0, 1])
        expect(transformLevel(w + 1, i)).toBeGreaterThanOrEqual(transformLevel(w, i));
  });
});

describe('levelOf', () => {
  it('uses the wave for transforming kinds and the kind otherwise', () => {
    expect(levelOf('robot:rusk', 11)).toBe(3);
    expect(levelOf('creature:murk', 1)).toBe(3);
    expect(levelOf('cactus:burr', 20)).toBe(1);
    expect(levelOf('nobody:here')).toBe(1);
  });
});

describe('levelName', () => {
  it('writes levels in Roman numerals', () => {
    expect([1, 2, 3].map((l) => levelName(l as 1 | 2 | 3))).toEqual(['I', 'II', 'III']);
  });
});
