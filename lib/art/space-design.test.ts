import { describe, expect, it } from 'vitest';
import { EMBER_KINDS } from './space';
import {
  DEFAULT_SPACE_DESIGN,
  moveCategory,
  moveOption,
  optionIndex,
  optionName,
  parseSpaceDesign,
  SPACE_CATEGORIES,
  sameButPaint,
} from './space-design';

const at = (id: string) => SPACE_CATEGORIES.findIndex((c) => c.id === id);

describe('the space design space', () => {
  it('has a category for every element, each with its variations', () => {
    expect(SPACE_CATEGORIES.map((c) => c.id)).toEqual(Object.keys(DEFAULT_SPACE_DESIGN));
    for (const c of SPACE_CATEGORIES) {
      expect(c.options.length).toBeGreaterThan(1);
      expect(c.options.some((o) => o.id === DEFAULT_SPACE_DESIGN[c.id])).toBe(true);
    }
    // Every Ember ship, the saucer too, can be your ship or your wingmen.
    for (const k of EMBER_KINDS) {
      expect(SPACE_CATEGORIES[at('ship')].options.some((o) => o.id === k)).toBe(true);
      expect(SPACE_CATEGORIES[at('wingmen')].options.some((o) => o.id === k)).toBe(true);
    }
  });

  it('offers your carrier and the pirate mothership in several designs', () => {
    expect(DEFAULT_SPACE_DESIGN.carrier).toBe('ring');
    expect(DEFAULT_SPACE_DESIGN.flagship).toBe('skull');
    expect(SPACE_CATEGORIES[at('carrier')].options.map((o) => o.id)).toEqual([
      'ring',
      'orbit',
      'wing',
      'ark',
      'halo',
      'classic',
    ]);
    expect(SPACE_CATEGORIES[at('flagship')].options.map((o) => o.id)).toContain('classic');
    expect(parseSpaceDesign({ carrier: 'ark', flagship: 'nope' })).toMatchObject({
      carrier: 'ark',
      flagship: 'skull',
    });
  });

  it('keeps what it knows from a saved design and drops the rest', () => {
    expect(parseSpaceDesign(null)).toEqual(DEFAULT_SPACE_DESIGN);
    expect(parseSpaceDesign('nope')).toEqual(DEFAULT_SPACE_DESIGN);
    const d = parseSpaceDesign({ planet: 'saturn', station: 'moon', ship: 'saucer', extra: 1 });
    expect(d.planet).toBe('saturn');
    expect(d.ship).toBe('saucer');
    expect(d.station).toBe('wheel');
    expect('extra' in d).toBe(false);
  });

  it('keeps your ship’s colour and finish, and knows when only they change', () => {
    const d = parseSpaceDesign({ colour: 'rust', wear: 'worn', neon: 'gold', ship: 'dart' });
    expect(d).toMatchObject({ colour: 'rust', wear: 'worn', neon: 'gold', ship: 'dart' });
    // Saved before the middle finish came: the full wear you chose is called Damaged now.
    expect(parseSpaceDesign({ wear: 'worn' }).wear).toBe('damaged');
    expect(parseSpaceDesign({ wear: 'clean' }).wear).toBe('clean');
    expect(parseSpaceDesign({ colour: 'tartan', wear: 1 })).toEqual(DEFAULT_SPACE_DESIGN);
    expect(sameButPaint(d, { ...d, colour: 'sage', wear: 'clean', glass: 'metal' })).toBe(true);
    expect(sameButPaint(d, { ...d, colour: 'sage', ship: 'talon' })).toBe(false);
  });

  it('goes right and left through the categories, round the ends', () => {
    const n = SPACE_CATEGORIES.length;
    expect(moveCategory(0, 1)).toBe(1);
    expect(moveCategory(0, -1)).toBe(n - 1);
    expect(moveCategory(n - 1, 1)).toBe(0);
  });

  it('goes up and down through a category’s variations, round the ends', () => {
    const p = at('planet');
    const up = moveOption(DEFAULT_SPACE_DESIGN, p, 1);
    expect(up.planet).toBe('saturn');
    expect(optionName(up, p)).toBe('Saturn');
    expect(moveOption(DEFAULT_SPACE_DESIGN, p, -1).planet).toBe('none');
    expect(moveOption(moveOption(up, p, 1), p, 1).planet).toBe('jupiter');
    expect(optionIndex(up, p)).toBe(1);
    // The rest of the design stays as it was.
    expect(up.station).toBe(DEFAULT_SPACE_DESIGN.station);
  });
});
