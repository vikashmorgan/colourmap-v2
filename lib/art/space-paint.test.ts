import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SHIP_LOOK,
  isOpenShip,
  SHIP_COLOURS,
  SHIP_ENGINES,
  SHIP_GLASSES,
  SHIP_LINES,
  SHIP_NEONS,
  SHIP_WEARS,
  shipColour,
  shipLook,
} from './space-paint';

const light = (hex: string) =>
  [1, 3, 5].reduce((n, i) => n + Number.parseInt(hex.slice(i, i + 2), 16), 0);

describe('ship paint', () => {
  it('offers five metals, then seven light shades, the eight deep ones, and the story’s three in one', () => {
    expect(SHIP_COLOURS).toHaveLength(21);
    expect(new Set(SHIP_COLOURS.map((c) => c.id)).size).toBe(21);
    expect(new Set(SHIP_COLOURS.map((c) => c.hex)).size).toBe(21);
    expect(SHIP_COLOURS.slice(0, 5).map((c) => c.id)).toEqual([
      'chrome',
      'oldChrome',
      'gold',
      'bronze',
      'pyrite',
    ]);
    // Bone to pale blue stand over sand to night blue.
    for (let i = 5; i < 12; i++)
      expect(light(SHIP_COLOURS[i].hex)).toBeGreaterThan(light(SHIP_COLOURS[i + 8].hex));
  });

  it('offers reactors, neon colours and neon lines, each once', () => {
    for (const list of [SHIP_ENGINES, SHIP_NEONS, SHIP_LINES]) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
      expect(new Set(list.map((x) => x.name)).size).toBe(list.length);
    }
    expect(SHIP_ENGINES).toHaveLength(6);
    // Only the fire's own neon has no colour of its own.
    expect(SHIP_NEONS.filter((n) => !n.hex).map((n) => n.id)).toEqual(['fire']);
  });

  it('takes the look alone out of a whole design', () => {
    expect(shipLook({ ...DEFAULT_SHIP_LOOK, ship: 'dart' } as never)).toEqual(DEFAULT_SHIP_LOOK);
  });

  it('starts as clean chrome with black windows, and can be worn', () => {
    expect(DEFAULT_SHIP_LOOK).toEqual({
      colour: 'chrome',
      wear: 'clean',
      glass: 'black',
      screen: 'none',
      engine: 'turbine',
      neon: 'fire',
      lines: 'edges',
    });
    expect(SHIP_WEARS.map((w) => w.id)).toEqual(['clean', 'worn', 'damaged']);
    expect(SHIP_GLASSES.map((g) => g.id)).toEqual(['black', 'metal', 'open', 'none']);
    expect(SHIP_GLASSES.filter((g) => isOpenShip({ glass: g.id })).map((g) => g.id)).toEqual([
      'open',
      'none',
    ]);
  });

  it('finds a colour, chrome when unknown', () => {
    expect(shipColour('rust').name).toBe('Rust');
    expect(shipColour('nope' as never).id).toBe('chrome');
  });
});
