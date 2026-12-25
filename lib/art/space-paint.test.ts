import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SHIP_LOOK,
  SHIP_COLOURS,
  SHIP_GLASSES,
  SHIP_WEARS,
  shipColour,
} from './space-paint';

const light = (hex: string) =>
  [1, 3, 5].reduce((n, i) => n + Number.parseInt(hex.slice(i, i + 2), 16), 0);

describe('ship paint', () => {
  it('offers eight colours, each a light shade over a deeper one', () => {
    expect(SHIP_COLOURS).toHaveLength(16);
    expect(new Set(SHIP_COLOURS.map((c) => c.id)).size).toBe(16);
    expect(new Set(SHIP_COLOURS.map((c) => c.hex)).size).toBe(16);
    for (let i = 0; i < 8; i++)
      expect(light(SHIP_COLOURS[i].hex)).toBeGreaterThan(light(SHIP_COLOURS[i + 8].hex));
  });

  it('starts as clean chrome with black windows, and can be worn', () => {
    expect(DEFAULT_SHIP_LOOK).toEqual({ colour: 'chrome', wear: 'clean', glass: 'black' });
    expect(SHIP_WEARS.map((w) => w.id)).toEqual(['clean', 'worn']);
    expect(SHIP_GLASSES.map((g) => g.id)).toEqual(['black', 'metal', 'none']);
  });

  it('finds a colour, chrome when unknown', () => {
    expect(shipColour('rust').name).toBe('Rust');
    expect(shipColour('nope' as never).id).toBe('chrome');
  });
});
